const validatorMessage = document.getElementById("validatorMessage");
const resultCard = document.getElementById("resultCard");
const resStatus = document.getElementById("resStatus");
const resSerial = document.getElementById("resSerial");
const resName = document.getElementById("resName");
const resMobile = document.getElementById("resMobile");
const redeemedTimeRow = document.getElementById("redeemedTimeRow");
const resRedeemedAt = document.getElementById("resRedeemedAt");
const redeemBtn = document.getElementById("redeemBtn");
const scanAgainBtn = document.getElementById("scanAgainBtn");

let currentToken = "";
let isValidating = false;
let isHandlingScan = false;

// Initialize QR scanner (camera + image upload)
const scanner = new Html5QrcodeScanner(
	"qrReader",
	{ fps: 10, qrbox: { width: 250, height: 250 } },
	false
);

function showMessage(text, type) {
	validatorMessage.textContent = text;
	validatorMessage.className = `message ${type}`;
}

function resetScannerUI() {
	isHandlingScan = false;
	scanner.render(onScanSuccess, onScanFailure);
}

async function validateToken(token) {
	if (isValidating) return;
	isValidating = true;
	currentToken = token.trim();
	validatorMessage.className = "message hidden";

	try {
		const response = await fetch(`/api/coupons/validate?token=${encodeURIComponent(currentToken)}`);
		const data = await response.json();

		if (!response.ok && data.status === "INVALID") {
			resultCard.classList.add("hidden");
			showMessage("Invalid coupon QR code. No matching record found.", "error");
			resetScannerUI();
			return;
		}

		resStatus.textContent = data.status;
		resSerial.textContent = data.serial_number || "-";
		resName.textContent = data.customer_name || "-";
		resMobile.textContent = data.mobile_number || "-";

		if (data.redeemed_at) {
			resRedeemedAt.textContent = data.redeemed_at;
			redeemedTimeRow.classList.remove("hidden");
		} else {
			redeemedTimeRow.classList.add("hidden");
		}

		if (data.valid) {
			showMessage("Valid coupon. Ready to redeem.", "success");
			redeemBtn.classList.remove("hidden");
		} else {
			showMessage(`Coupon is not valid for redemption (Status: ${data.status}).`, "error");
			redeemBtn.classList.add("hidden");
		}

		resultCard.classList.remove("hidden");
	} catch (error) {
		showMessage("Network error while validating coupon.", "error");
		resetScannerUI();
	} finally {
		isValidating = false;
	}
}

async function onScanSuccess(decodedText) {
	if (isHandlingScan) return;
	isHandlingScan = true;

	// Immediately stop and turn off the camera once a QR code is detected
	try {
		await scanner.clear();
	} catch (error) {
		// Ignore if already cleared or scanned via image file
	}

	await validateToken(decodedText);
}

function onScanFailure() {
	// Ignore routine per-frame scan misses
}

redeemBtn.addEventListener("click", async () => {
	if (!currentToken) return;

	redeemBtn.disabled = true;
	redeemBtn.textContent = "Redeeming...";

	try {
		const response = await fetch("/api/coupons/redeem", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ qr_token: currentToken }),
		});

		const data = await response.json();

		if (!response.ok) {
			showMessage(data.error || "Could not redeem coupon.", "error");
			return;
		}

		resStatus.textContent = "REDEEMED";
		redeemBtn.classList.add("hidden");
		showMessage("Coupon redeemed successfully!", "success");
	} catch (error) {
		showMessage("Network error while redeeming coupon.", "error");
	} finally {
		redeemBtn.disabled = false;
		redeemBtn.textContent = "Confirm & Redeem Coupon";
	}
});

scanAgainBtn.addEventListener("click", () => {
	currentToken = "";
	resultCard.classList.add("hidden");
	validatorMessage.className = "message hidden";
	resetScannerUI();
});

scanner.render(onScanSuccess, onScanFailure);