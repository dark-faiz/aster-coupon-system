const statTotal = document.getElementById("statTotal");
const statAvailable = document.getElementById("statAvailable");
const statIssued = document.getElementById("statIssued");
const statRedeemed = document.getElementById("statRedeemed");
const adminMessage = document.getElementById("adminMessage");
const filterForm = document.getElementById("filterForm");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const refreshBtn = document.getElementById("refreshBtn");
const couponsTableBody = document.getElementById("couponsTableBody");

function showMessage(text, type) {
	adminMessage.textContent = text;
	adminMessage.className = `message ${type}`;
}

function escapeHtml(value) {
	return String(value ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

async function loadSummary() {
	const response = await fetch("/api/admin/summary");
	const data = await response.json();

	if (!response.ok) {
		throw new Error(data.error || "Failed to load summary");
	}

	statTotal.textContent = data.total_coupons;
	statAvailable.textContent = data.available_coupons;
	statIssued.textContent = data.issued_coupons;
	statRedeemed.textContent = data.redeemed_coupons;
}

async function loadCoupons() {
	const params = new URLSearchParams();
	const search = searchInput.value.trim();
	const status = statusFilter.value;

	if (search) params.set("search", search);
	if (status) params.set("status", status);

	const response = await fetch(`/api/admin/coupons?${params.toString()}`);
	const data = await response.json();

	if (!response.ok) {
		throw new Error(data.error || "Failed to load coupons");
	}

	if (!data.coupons || data.coupons.length === 0) {
		couponsTableBody.innerHTML = '<tr><td colspan="7">No matching coupon records found.</td></tr>';
		return;
	}

	couponsTableBody.innerHTML = data.coupons
		.map(
			(c) => `
			<tr>
				<td><code>${escapeHtml(c.serial_number)}</code></td>
				<td>${escapeHtml(c.customer_name)}</td>
				<td>${escapeHtml(c.mobile_number)}</td>
				<td>₹${escapeHtml(c.transaction_amount)}</td>
				<td><span class="badge ${escapeHtml(c.status)}">${escapeHtml(c.status)}</span></td>
				<td>${escapeHtml(c.issued_at)}</td>
				<td>${escapeHtml(c.redeemed_at || "-")}</td>
			</tr>`
		)
		.join("");
}

async function refreshAll() {
	adminMessage.className = "message hidden";
	try {
		await Promise.all([loadSummary(), loadCoupons()]);
	} catch (error) {
		showMessage(error.message, "error");
	}
}

filterForm.addEventListener("submit", (event) => {
	event.preventDefault();
	loadCoupons().catch((error) => showMessage(error.message, "error"));
});

statusFilter.addEventListener("change", () => {
	loadCoupons().catch((error) => showMessage(error.message, "error"));
});

refreshBtn.addEventListener("click", refreshAll);

// Load immediately on page open
refreshAll();
