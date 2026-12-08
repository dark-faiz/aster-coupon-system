const form = document.getElementById("couponForm");
const generateBtn = document.getElementById("generateBtn");
const statusMessage = document.getElementById("statusMessage");
const previewSection = document.getElementById("previewSection");
const canvas = document.getElementById("couponCanvas");
const downloadBtn = document.getElementById("downloadBtn");

let lastSerial = "";

function showMessage(text, type) {
	statusMessage.textContent = text;
	statusMessage.className = `message ${type}`;
}

async function drawCoupon(coupon) {
	const ctx = canvas.getContext("2d");
	const w = canvas.width;
	const h = canvas.height;

	// Background
	ctx.fillStyle = "#ffffff";
	ctx.fillRect(0, 0, w, h);

	// Outer border
	ctx.strokeStyle = "#0f4c81";
	ctx.lineWidth = 8;
	ctx.strokeRect(12, 12, w - 24, h - 24);

	// Top header banner
	ctx.fillStyle = "#0f4c81";
	ctx.fillRect(12, 12, w - 24, 96);

	ctx.fillStyle = "#ffffff";
	ctx.font = "bold 32px Segoe UI, sans-serif";
	ctx.fillText("ASTER LABS", 40, 58);

	ctx.font = "18px Segoe UI, sans-serif";
	ctx.fillStyle = "#dbeafe";
	ctx.fillText("In collaboration with NextCare Polyclinic  •  Doctor Consultation Discount Coupon", 40, 88);

	// Left side: Discount highlight box
	ctx.fillStyle = "#e0f2fe";
	ctx.fillRect(40, 130, 540, 90);
	ctx.strokeStyle = "#0284c7";
	ctx.lineWidth = 2;
	ctx.strokeRect(40, 130, 540, 90);

	ctx.fillStyle = "#0c4a6e";
	ctx.font = "bold 28px Segoe UI, sans-serif";
	ctx.fillText("₹100 OFF Doctor Consultation", 60, 170);

	ctx.font = "18px Segoe UI, sans-serif";
	ctx.fillStyle = "#1e293b";
	ctx.fillText("Original Fee: ₹200   |   Discount: ₹100   |   Final Payable: ₹100", 60, 202);

	// Customer & Serial details
	ctx.fillStyle = "#334155";
	ctx.font = "bold 18px Segoe UI, sans-serif";
	ctx.fillText("Serial Number:", 40, 265);
	ctx.fillText("Customer Name:", 40, 305);
	ctx.fillText("Mobile Number:", 40, 345);

	ctx.fillStyle = "#0f172a";
	ctx.font = "20px Consolas, monospace";
	ctx.fillText(coupon.serial_number, 200, 265);

	ctx.font = "20px Segoe UI, sans-serif";
	ctx.fillText(coupon.customer_name, 200, 305);
	ctx.fillText(coupon.mobile_number, 200, 345);

// Right side: QR Code (contains ONLY the secure qr_token)
	const qr = new QRious({
		value: coupon.qr_token,
		size: 220,
		foreground: "#0f172a",
		background: "#ffffff",
	});
	const qrDataUrl = qr.toDataURL();

	const qrImg = new Image();
	await new Promise((resolve, reject) => {
		qrImg.onload = resolve;
		qrImg.onerror = reject;
		qrImg.src = qrDataUrl;
	});

	ctx.drawImage(qrImg, 635, 135, 220, 220);

	ctx.fillStyle = "#475569";
	ctx.font = "14px Segoe UI, sans-serif";
	ctx.textAlign = "center";
	ctx.fillText("Scan at reception to verify", 745, 375);
	ctx.textAlign = "left";

	// Terms & Conditions footer
	ctx.strokeStyle = "#cbd5e1";
	ctx.lineWidth = 1;
	ctx.beginPath();
	ctx.moveTo(40, 405);
	ctx.lineTo(w - 40, 405);
	ctx.stroke();

	ctx.fillStyle = "#64748b";
	ctx.font = "13px Segoe UI, sans-serif";
	ctx.fillText(
		"Terms & Conditions: Valid for one-time doctor consultation discount of ₹100 at NextCare Polyclinic.",
		40,
		432
	);
	ctx.fillText(
		"Non-transferable and cannot be exchanged for cash. Present this coupon with QR code at reception.",
		40,
		454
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

downloadBtn.addEventListener("click", () => {
	const link = document.createElement("a");
	link.download = `${lastSerial || "aster-coupon"}.png`;
	link.href = canvas.toDataURL("image/png");
	link.click();
});