export async function handleAdminSummary(env) {
	try {
		const counts = await env.aster_coupon_db
			.prepare(
				`SELECT
					COUNT(*) AS total_coupons,
					SUM(CASE WHEN status = 'AVAILABLE' THEN 1 ELSE 0 END) AS available_coupons,
					SUM(CASE WHEN status = 'ISSUED' THEN 1 ELSE 0 END) AS issued_coupons,
					SUM(CASE WHEN status = 'REDEEMED' THEN 1 ELSE 0 END) AS redeemed_coupons
				 FROM coupon_serials`
			)
			.first();

		return Response.json({
			total_coupons: counts.total_coupons || 0,
			available_coupons: counts.available_coupons || 0,
			issued_coupons: counts.issued_coupons || 0,
			redeemed_coupons: counts.redeemed_coupons || 0,
		});
	} catch (error) {
		return Response.json({ error: "Failed to load summary" }, { status: 500 });
	}
}

export async function handleAdminCoupons(request, env) {
	const url = new URL(request.url);
	const search = (url.searchParams.get("search") || "").trim();
	const status = (url.searchParams.get("status") || "").trim().toUpperCase();

	const conditions = [];
	const params = [];

	if (search) {
		conditions.push("(s.serial_number LIKE ? OR c.mobile_number LIKE ?)");
		const pattern = `%${search}%`;
		params.push(pattern, pattern);
	}

	if (status && ["ISSUED", "REDEEMED", "EXPIRED", "VOIDED"].includes(status)) {
		conditions.push("c.status = ?");
		params.push(status);
	}

	const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

	try {
		const query = `
			SELECT
				c.id,
				s.serial_number,
				c.customer_name,
				c.mobile_number,
				c.transaction_amount,
				c.status,
				c.issued_at,
				c.redeemed_at
			FROM coupons c
			JOIN coupon_serials s ON c.serial_id = s.id
			${whereClause}
			ORDER BY c.issued_at DESC
			LIMIT 100
		`;

		const { results } = await env.aster_coupon_db
			.prepare(query)
			.bind(...params)
			.all();

		return Response.json({ coupons: results });
	} catch (error) {
		return Response.json({ error: "Failed to load coupons" }, { status: 500 });
	}
}