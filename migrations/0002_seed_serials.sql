
-- Generate 1000 unique Aster Labs coupon serials

WITH RECURSIVE numbers(n) AS (
    SELECT 1

    UNION ALL

    SELECT n + 1
    FROM numbers
    WHERE n < 1000
)

INSERT INTO coupon_serials (serial_number)
SELECT
    'AST-' ||
    SUBSTR(code, 1, 4) || '-' ||
    SUBSTR(code, 5, 4) || '-' ||
    SUBSTR(code, 9, 4) || '-' ||
    SUBSTR(code, 13, 4)
FROM (
    SELECT UPPER(HEX(RANDOMBLOB(8))) AS code
    FROM numbers
);

