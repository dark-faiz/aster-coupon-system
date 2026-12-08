const form = document.getElementById("couponForm");
const generateBtn = document.getElementById("generateBtn");
const previewSampleBtn = document.getElementById("previewSampleBtn");
const statusMessage = document.getElementById("statusMessage");
const previewSection = document.getElementById("previewSection");
const canvas = document.getElementById("couponCanvas");
const downloadBtn = document.getElementById("downloadBtn");

let lastSerial = "";

function showMessage(text, type) {
	statusMessage.textContent = text;
	statusMessage.className = `message ${type}`;
}

function loadImage(src) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => reject(new Error(`Could not load ${src}`));
		img.src = src;
	});
}

async function drawCoupon(coupon) {
	// Load the custom minimal ticket voucher template
	const template = await loadImage("/images/coupon-template.png");

	// Lock canvas to the high-resolution template dimensions
	canvas.width = template.naturalWidth || 2720;
	canvas.height = template.naturalHeight || 1530;

	const ctx = canvas.getContext("2d");
	const w = canvas.width;
	const h = canvas.height;

	// 1. Draw the template background
	ctx.drawImage(template, 0, 0, w, h);

	// 2. Set typography styling
	ctx.textBaseline = "middle";
	ctx.textAlign = "left";

	// Text alignment coordinates tuned precisely to content_f3e64a_6.jpg
	const textX = Math.round(w * 0.228);
	const maxTextWidth = Math.round(w * 0.385);

	// Row 1: Serial Number (Consolas monospace blue)
	ctx.fillStyle = "#0284c7";
	ctx.font = `bold ${Math.round(h * 0.035)}px Consolas, "Courier New", monospace`;
	ctx.fillText(coupon.serial_number, textX, Math.round(h * 0.669), maxTextWidth);

	// Row 2: Patient Name (Segoe UI dark slate)
	ctx.fillStyle = "#0f172a";
	ctx.font = `bold ${Math.round(h * 0.034)}px "Segoe UI", sans-serif`;
	ctx.fillText(String(coupon.customer_name), textX, Math.round(h * 0.751), maxTextWidth);

	// Row 3: Mobile Number (Segoe UI dark slate)
	ctx.fillStyle = "#0f172a";
	ctx.font = `bold ${Math.round(h * 0.034)}px "Segoe UI", sans-serif`;
	ctx.fillText(String(coupon.mobile_number), textX, Math.round(h * 0.833), maxTextWidth);

	// 3. Generate QR Code and center inside the right dashed box
	const qrSize = Math.round(h * 0.295); // Fits snugly inside the dashed square
	const qr = new QRious({
		value: coupon.qr_token,
		size: qrSize,
		foreground: "#0f172a",
		background: "#ffffff",
	});

	const qrImg = await loadImage(qr.toDataURL());
	const qrCenterX = Math.round(w * 0.821);
	const qrCenterY = Math.round(h * 0.536);

	ctx.drawImage(
		qrImg,
		qrCenterX - Math.round(qrSize / 2),
		qrCenterY - Math.round(qrSize / 2),
		qrSize,
		qrSize
	);
}

form.addEventListener("submit", async (event) => {
	event.preventDefault();
	statusMessage.className = "message hidden";

	const customer_name = document.getElementById("customerName").value.trim();
	const mobile_number = document.getElementById("mobileNumber").value.trim();
	const transaction_amount = Number(document.getElementById("transactionAmount").value);

	if (transaction_amount < 1000) {
		showMessage("Transaction amount must be at least ₹1,000 to qualify.", "error");
		return;
	}

	generateBtn.disabled = true;
	generateBtn.textContent = "Generating...";

	try {
		const response = await fetch("/api/coupons/issue", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ customer_name, mobile_number, transaction_amount }),
		});

		const data = await response.json();

		if (!response.ok) {
			showMessage(data.error || "Could not generate coupon.", "error");
			return;
		}

		lastSerial = data.serial_number;
		await drawCoupon(data);
		previewSection.classList.remove("hidden");
		showMessage(`Coupon ${data.serial_number} generated successfully.`, "success");
		form.reset();
	} catch (error) {
		console.error(error);
		showMessage(`Error: ${error.message}`, "error");
	} finally {
		generateBtn.disabled = false;
		generateBtn.textContent = "Generate Coupon";
	}
});

if (previewSampleBtn) {
	previewSampleBtn.addEventListener("click", async () => {
		statusMessage.className = "message hidden";
		lastSerial = "SAMPLE-PREVIEW";
		try {
			await drawCoupon({
				serial_number: "AST-SAMPLE-2026-DEMO",
				customer_name: "Rahul Menon",
				mobile_number: "9876543210",
				qr_token: "00000000-0000-0000-0000-000000000000",
			});
			previewSection.classList.remove("hidden");
		} catch (error) {
			showMessage(`Error: ${error.message}`, "error");
		}
	});
}

downloadBtn.addEventListener("click", () => {
	const link = document.createElement("a");
	link.download = `${lastSerial || "nextcare-coupon"}.png`;
	link.href = canvas.toDataURL("image/png");
	link.click();
});