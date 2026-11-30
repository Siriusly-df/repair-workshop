const { prisma, toPlain } = require('../config/prisma');

async function getDashboard() {
    const summaryResult = await prisma.$queryRaw`
        WITH order_totals AS (
            SELECT
                ro.order_id,
                ro.status,
                ro.completed_at,
                ro.parts_cost + COALESCE(SUM(os.quantity * os.unit_price), 0) AS total_cost
            FROM repair_orders ro
            LEFT JOIN order_services os ON os.order_id = ro.order_id
            GROUP BY ro.order_id
        )
        SELECT
            COUNT(*) FILTER (WHERE status = 'Pending')     AS pending,
            COUNT(*) FILTER (WHERE status = 'In Progress') AS in_progress,

            COUNT(*) FILTER (
                WHERE status = 'Completed'
                  AND completed_at >= DATE_TRUNC('month', CURRENT_DATE)
            ) AS completed_month,

            COALESCE(SUM(total_cost) FILTER (
                WHERE status = 'Completed'
                  AND completed_at >= DATE_TRUNC('month', CURRENT_DATE)
            ), 0) AS revenue_month,

            COUNT(*) FILTER (
                WHERE status = 'Completed'
                  AND completed_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month'
                  AND completed_at <  DATE_TRUNC('month', CURRENT_DATE)
            ) AS completed_prev_month,

            COALESCE(SUM(total_cost) FILTER (
                WHERE status = 'Completed'
                  AND completed_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month'
                  AND completed_at <  DATE_TRUNC('month', CURRENT_DATE)
            ), 0) AS revenue_prev_month
        FROM order_totals
    `;

    const unassignedResult = await prisma.$queryRaw`
        SELECT
            ro.order_id,
            ro.problem_description,
            ro.status,
            ro.received_at,
            c.full_name AS client_name,
            d.device_type || ' ' || d.brand || ' ' || d.model AS device
        FROM repair_orders ro
        JOIN devices d ON d.device_id = ro.device_id
        JOIN clients c ON c.client_id = d.client_id
        WHERE ro.technician_id IS NULL
          AND ro.status IN ('Pending', 'In Progress')
        ORDER BY ro.received_at
    `;

    const techniciansResult = await prisma.$queryRaw`
        SELECT
            t.technician_id,
            t.full_name,
            t.specialization,
            COUNT(ro.order_id) FILTER (
                WHERE ro.status IN ('Pending', 'In Progress')
            ) AS active_orders,
            COUNT(ro.order_id) FILTER (
                WHERE ro.status = 'Completed'
                  AND ro.completed_at >= DATE_TRUNC('month', CURRENT_DATE)
            ) AS completed_month
        FROM technicians t
        LEFT JOIN repair_orders ro ON ro.technician_id = t.technician_id
        GROUP BY t.technician_id
        HAVING t.is_active
            OR COUNT(ro.order_id) FILTER (WHERE ro.status IN ('Pending', 'In Progress')) > 0
        ORDER BY active_orders DESC, t.full_name
    `;

    const recentResult = await prisma.$queryRaw`
        SELECT
            ro.order_id,
            ro.status,
            ro.received_at,
            c.full_name AS client_name,
            d.brand || ' ' || d.model AS device
        FROM repair_orders ro
        JOIN devices d ON d.device_id = ro.device_id
        JOIN clients c ON c.client_id = d.client_id
        ORDER BY ro.received_at DESC
        LIMIT 5
    `;

    const summary = toPlain(summaryResult)[0];

    return {
        summary: {
            pending: Number(summary.pending),
            in_progress: Number(summary.in_progress),
            completed_month: Number(summary.completed_month),
            revenue_month: Number(summary.revenue_month),
            completed_prev_month: Number(summary.completed_prev_month),
            revenue_prev_month: Number(summary.revenue_prev_month)
        },
        unassigned_orders: toPlain(unassignedResult),
        technicians: toPlain(techniciansResult).map(row => ({
            ...row,
            active_orders: Number(row.active_orders),
            completed_month: Number(row.completed_month)
        })),
        recent_orders: toPlain(recentResult)
    };
}

module.exports = { getDashboard };
