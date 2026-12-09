PRAGMA defer_foreign_keys = ON;

CREATE TABLE coupons_new (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	serial_id INTEGER NOT NULL UNIQUE,
	customer_name TEXT NOT NULL,
	mobile_number TEXT NOT NULL,
	transaction_amount REAL NOT NULL DEFAULT 0,
	qr_token TEXT NOT NULL UNIQUE,
	status TEXT NOT NULL DEFAULT 'ISSUED',
	issued_at TEXT NOT NULL DEFAULT (datetime('now')),
	redeemed_at TEXT,
	FOREIGN KEY (serial_id) REFERENCES coupon_serials(id)
);

INSERT INTO coupons_new (
	id, serial_id, customer_name, mobile_number, transaction_amount, qr_token, status, issued_at, redeemed_at
)
SELECT
	id, serial_id, customer_name, mobile_number, transaction_amount, qr_token, status, issued_at, redeemed_at
FROM coupons;

DROP TABLE coupons;
ALTER TABLE coupons_new RENAME TO coupons;

CREATE INDEX IF NOT EXISTS idx_coupons_mobile ON coupons(mobile_number);
CREATE INDEX IF NOT EXISTS idx_coupons_qr_token ON coupons(qr_token);
CREATE INDEX IF NOT EXISTS idx_coupons_status ON coupons(status);