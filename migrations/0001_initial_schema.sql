
-- 1. Fixed inventory of 1000 coupon serial numbers

CREATE TABLE coupon_serials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    serial_number TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'AVAILABLE'
        CHECK (status IN ('AVAILABLE', 'ISSUED', 'REDEEMED'))
);

-- 2. Customer coupon records

CREATE TABLE coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    serial_id INTEGER NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    mobile_number TEXT NOT NULL,
    transaction_amount REAL NOT NULL
        CHECK (transaction_amount >= 1000),
    qr_token TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'ISSUED'
        CHECK (status IN ('ISSUED', 'REDEEMED', 'EXPIRED', 'VOIDED')),
    issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    redeemed_at TEXT,

    FOREIGN KEY (serial_id) REFERENCES coupon_serials(id)
);

-- 3. Useful indexes

CREATE INDEX idx_coupons_mobile
ON coupons(mobile_number);

CREATE INDEX idx_coupons_status
ON coupons(status);

CREATE INDEX idx_coupons_token
ON coupons(qr_token);
