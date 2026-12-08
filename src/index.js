import { handleIssueCoupon } from "./api/issueCoupon.js";
import { handleValidateCoupon, handleRedeemCoupon } from "./api/validateAndRedeem.js";
import { handleAdminSummary, handleAdminCoupons } from "./api/admin.js";

export default {
	async fetch(request, env) {
		const url = new URL(request.url);

		// Health check
		if (url.pathname === "/api/health" && request.method === "GET") {
			try {
				const result = await env.aster_coupon_db
					.prepare("SELECT COUNT(*) AS available_serials FROM coupon_serials WHERE status = 'AVAILABLE'")
					.first();

				return Response.json({
					status: "ok",
					database: "connected",
					available_serials: result.available_serials,
				});
			} catch (error) {
				return Response.json(
					{ status: "error", message: "Database query failed" },
					{ status: 500 }
				);
			}
		}

		// Issue a new coupon
		if (url.pathname === "/api/coupons/issue" && request.method === "POST") {
			return handleIssueCoupon(request, env);
		}

		// Validate a coupon by QR token
		if (url.pathname === "/api/coupons/validate" && request.method === "GET") {
			return handleValidateCoupon(request, env);
		}

		// Redeem a coupon by QR token
		if (url.pathname === "/api/coupons/redeem" && request.method === "POST") {
			return handleRedeemCoupon(request, env);
		}

		// Admin summary
		if (url.pathname === "/api/admin/summary" && request.method === "GET") {
			return handleAdminSummary(env);
		}

		// Admin coupon list & search
		if (url.pathname === "/api/admin/coupons" && request.method === "GET") {
			return handleAdminCoupons(request, env);
		}

		return Response.json({ error: "Not found" }, { status: 404 });
	},
};