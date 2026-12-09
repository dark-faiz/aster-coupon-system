export async function handleIssueCoupon(request, env) {
	let body;
	try {
		body = await request.json();
	} catch {
		return Response.json({ error: "Invalid JSON body" }, { status: 400 });
	}

	const customerName = String(body.customer_name || "").trim();
	// Normalize mobile number by removing spaces and hyphens
	const mobileNumber = String(body.mobile_number || "").trim().replace(/[\s-]/g, "");
	const rawAmount = body.transaction_amount;
	const transactionAmount =
		rawAmount !== undefined && rawAmount !== null && String(rawAmount).trim() !== ""
			? Number(rawAmount)
			: 0;

	// 1. Validate inputs (no minimum transaction amount required)
	if (!customerName) {
		return Response.json({ error: "Customer name is required" }, { status: 400 });
	}
	if (!mobileNumber || !/^\+?\d{10,15}$/.test(mobileNumber)) {
		return Response.json({ error: "Enter a valid mobile number (10 to 15 digits)" }, { status: 400 });
	}
	if (Number.isNaN(transactionAmount) || transactionAmount < 0) {
		return Response.json({ error: "Enter a valid transaction amount" }, { status: 400 });
	}

	try {
		// 2. Enforce one coupon per mobile number
		const existingCoupon = await env.aster_coupon_db
			.prepare(
				`SELECT c.id, c.status, s.serial_number
				 FROM coupons c
				 JOIN coupon_serials s ON c.serial_id = s.id
				 WHERE c.mobile_number = ?
				 LIMIT 1`
			)
			.bind(mobileNumber)
			.first();

		if (existingCoupon) {
			return Response.json(
				{
					error: `This mobile number already received a coupon (${existingCoupon.serial_number}, Status: ${existingCoupon.status}). Only one coupon per customer is allowed.`,
				},
				{ status: 409 }
			);
		}

		// 3. Find one available serial number
		const availableSerial = await env.aster_coupon_db
			.prepare("SELECT id, serial_number FROM coupon_serials WHERE status = 'AVAILABLE' ORDER BY id ASC LIMIT 1")
			.first();

		if (!availableSerial) {
			return Response.json({ error: "No available coupons remaining" }, { status: 409 });
		}

		// 4. Generate a secure random QR token (no personal info)
		const qrToken = crypto.randomUUID();

		// 5. Mark serial as ISSUED and create coupon record in one transaction
		await env.aster_coupon_db.batch([
			env.aster_coupon_db
				.prepare("UPDATE coupon_serials SET status = 'ISSUED' WHERE id = ? AND status = 'AVAILABLE'")
				.bind(availableSerial.id),
			env.aster_coupon_db
				.prepare(
					`INSERT INTO coupons (serial_id, customer_name, mobile_number, transaction_amount, qr_token, status)
					 VALUES (?, ?, ?, ?, ?, 'ISSUED')`
				)
				.bind(availableSerial.id, customerName, mobileNumber, transactionAmount, qrToken),
		]);

		// 6. Return the issued coupon details
		return Response.json(
			{
				serial_number: availableSerial.serial_number,
				customer_name: customerName,
				mobile_number: mobileNumber,
				transaction_amount: transactionAmount,
				qr_token: qrToken,
				original_fee: 200,
				discount_amount: 100,
				final_payable: 100,
				status: "ISSUED",
			},
			{ status: 201 }
		);
	} catch (error) {
		console.error("Issue coupon error:", error);
		return Response.json(
			{ error: `Failed to issue coupon: ${error.message}` },
			{ status: 500 }
		);
	}
}