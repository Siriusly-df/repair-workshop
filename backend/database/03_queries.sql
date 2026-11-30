SELECT
    ro.order_id,
    c.full_name                                  AS client_name,
    c.phone                                      AS client_phone,
    d.device_type || ' ' || d.brand || ' ' || d.model AS device,
    COALESCE(t.full_name, 'Не призначено')       AS technician,
    ro.status,
    ro.received_at
FROM repair_orders ro
JOIN devices d      ON ro.device_id = d.device_id
JOIN clients c      ON d.client_id = c.client_id
LEFT JOIN technicians t ON ro.technician_id = t.technician_id
WHERE ro.status IN ('Pending', 'In Progress')
ORDER BY ro.received_at;

SELECT
    ro.order_id,
    ro.status,
    COALESCE(SUM(os.quantity * os.unit_price), 0)                 AS services_cost,
    ro.parts_cost,
    COALESCE(SUM(os.quantity * os.unit_price), 0) + ro.parts_cost AS total_cost
FROM repair_orders ro
LEFT JOIN order_services os ON ro.order_id = os.order_id
GROUP BY ro.order_id
ORDER BY ro.order_id;

SELECT
    status,
    COUNT(*) AS orders_count
FROM repair_orders
GROUP BY status
ORDER BY orders_count DESC;

SELECT
    client_id,
    full_name,
    phone,
    email
FROM clients
WHERE full_name ILIKE '%енко%'
   OR phone LIKE '+38050%'
ORDER BY full_name;

SELECT
    ro.order_id,
    d.brand || ' ' || d.model AS device,
    ro.problem_description,
    ro.status,
    ro.received_at,
    ro.completed_at
FROM clients c
JOIN devices d        ON d.client_id = c.client_id
JOIN repair_orders ro ON ro.device_id = d.device_id
WHERE c.phone = '+380671234501'
ORDER BY ro.received_at DESC;

SELECT
    t.full_name,
    t.specialization,
    COUNT(DISTINCT ro.order_id)                                   AS total_orders,
    COUNT(DISTINCT ro.order_id) FILTER (WHERE ro.status = 'Completed')   AS completed_orders,
    COUNT(DISTINCT ro.order_id) FILTER (WHERE ro.status = 'In Progress') AS in_progress_orders,
    COALESCE(SUM(os.quantity * os.unit_price)
             FILTER (WHERE ro.status = 'Completed'), 0)           AS services_revenue
FROM technicians t
LEFT JOIN repair_orders ro  ON ro.technician_id = t.technician_id
LEFT JOIN order_services os ON os.order_id = ro.order_id
GROUP BY t.technician_id
ORDER BY services_revenue DESC;

SELECT
    s.service_name,
    s.base_price,
    COUNT(os.order_id)                          AS times_ordered,
    COALESCE(SUM(os.quantity * os.unit_price), 0) AS total_amount
FROM services s
LEFT JOIN order_services os ON os.service_id = s.service_id
GROUP BY s.service_id
ORDER BY times_ordered DESC, total_amount DESC;

SELECT
    d.device_type,
    COUNT(*) AS completed_orders,
    ROUND(AVG(EXTRACT(EPOCH FROM (ro.completed_at - ro.received_at)) / 3600)::numeric, 1)
        AS avg_repair_hours
FROM repair_orders ro
JOIN devices d ON ro.device_id = d.device_id
WHERE ro.status = 'Completed'
GROUP BY d.device_type
ORDER BY avg_repair_hours DESC;

SELECT
    ro.order_id,
    c.full_name AS client_name,
    d.device_type || ' ' || d.brand || ' ' || d.model AS device,
    ro.problem_description,
    ro.received_at
FROM repair_orders ro
JOIN devices d ON ro.device_id = d.device_id
JOIN clients c ON d.client_id = c.client_id
WHERE ro.technician_id IS NULL
  AND ro.status <> 'Cancelled'
ORDER BY ro.received_at;

SELECT
    TO_CHAR(DATE_TRUNC('month', ro.completed_at), 'YYYY-MM') AS month,
    COUNT(*)                                                 AS completed_orders,
    SUM(ro.parts_cost + COALESCE(srv.services_cost, 0))      AS revenue
FROM repair_orders ro
LEFT JOIN (
    SELECT order_id, SUM(quantity * unit_price) AS services_cost
    FROM order_services
    GROUP BY order_id
) srv ON srv.order_id = ro.order_id
WHERE ro.status = 'Completed'
GROUP BY DATE_TRUNC('month', ro.completed_at)
ORDER BY month;

SELECT
    c.full_name,
    c.phone,
    COUNT(ro.order_id) AS orders_count
FROM clients c
JOIN devices d        ON d.client_id = c.client_id
JOIN repair_orders ro ON ro.device_id = d.device_id
GROUP BY c.client_id
HAVING COUNT(ro.order_id) > 1
ORDER BY orders_count DESC, c.full_name;
