form.addEventListener("submit", async (event) => {
	event.preventDefault();
	statusMessage.className = "message hidden";

	const customer_name = document.getElementById("customerName").value.trim();
	const mobile_number = document.getElementById("mobileNumber").value.trim();
	const amountInput = document.getElementById("transactionAmount");
	const rawAmount = amountInput ? amountInput.value.trim() : "";
	const transaction_amount = rawAmount !== "" ? Number(rawAmount) : 0;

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