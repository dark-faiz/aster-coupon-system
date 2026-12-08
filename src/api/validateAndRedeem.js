export async function handleValidateCoupon(request, env) {
	const url = new URL(request.url);
	const qrToken = (url.searchParams.get("token") || "").trim();

	if (!qrToken) {
		return Response.json({ valid: false, status: "INVALID", message: "QR token is required" }, { status: 400 });
	}

	try {
		const coupon = await env.aster_coupon_db
			.prepare(
				`SELECT
					c.id,
					c.customer_name,
					c.mobile_number,
					c.status,
					c.issued_at,
					c.redeemed_at,
					s.serial_number
				 FROM coupons c
				 JOIN coupon_serials s ON c.serial_id = s.id
				 WHERE c.qr_token = ?`
			)
			.bind(qrToken)
			.first();

		if (!coupon) {
			return Response.json(
				{ valid: false, status: "INVALID", message: "Coupon not found" },
				{ status: 404 }
			);
		}

		return Response.json({
			valid: coupon.status === "ISSUED",
			status: coupon.status,
			serial_number: coupon.serial_number,
			customer_name: coupon.customer_name,
			mobile_number: coupon.mobile_number,
			issued_at: coupon.issued_at,
			redeemed_at: coupon.redeemed_at,
			original_fee: 200,
			discount_amount: 100,
			final_payable: 100,
		});
	} catch (error) {
		return Response.json({ error: "Failed to validate coupon" }, { status: 500 });
	}
}

export async function handleRedeemCoupon(request, env) {
	let body;
	try {
		body = await request.json();
	} catch {
		return Response.json({ error: "Invalid JSON body" }, { status: 400 });
	}

	const qrToken = String(body.qr_token || "").trim();
	if (!qrToken) {
		return Response.json({ error: "QR token is required" }, { status: 400 });
	}

	try {
		const coupon = await env.aster_coupon_db
			.prepare(
				`SELECT c.id, c.serial_id, c.customer_name, c.status, c.redeemed_at, s.serial_number
				 FROM coupons c
				 JOIN coupon_serials s ON c.serial_id = s.id
				 WHERE c.qr_token = ?`
			)
			.bind(qrToken)
			.first();

		if (!coupon) {
			return Response.json({ error: "Invalid coupon" }, { status: 404 });
		}

		if (coupon.status !== "ISSUED") {
			return Response.json(
				{
					error: `Coupon cannot be redeemed (status: ${coupon.status})`,
					status: coupon.status,
					redeemed_at: coupon.redeemed_at,
				},
				{ status: 409 }
			);
		}

		// Update both tables atomically, only if still ISSUED
		const results = await env.aster_coupon_db.batch([
			env.aster_coupon_db
				.prepare(
					"UPDATE coupons SET status = 'REDEEMED', redeemed_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'ISSUED'"
				)
				.bind(coupon.id),
			env.aster_coupon_db
				.prepare("UPDATE coupon_serials SET status = 'REDEEMED' WHERE id = ? AND status = 'ISSUED'")
				.bind(coupon.serial_id),
		]);

		if (results[0].meta.changes === 0) {
			return Response.json({ error: "Coupon was already redeemed" }, { status: 409 });
		}

		return Response.json({
			message: "Coupon redeemed successfully",
			serial_number: coupon.serial_number,
			customer_name: coupon.customer_name,
			status: "REDEEMED",
		});
	} catch (error) {
		return Response.json({ error: "Failed to redeem coupon" }, { status: 500 });
	}
}