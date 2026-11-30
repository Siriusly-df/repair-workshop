const { prisma, parseId } = require('../config/prisma');
const { AppError, translatePrismaError } = require('../utils/AppError');

const ACTIVE_STATUSES = ['Pending', 'In Progress'];

const PHONE_TAKEN = [409, 'Клієнт з таким номером телефону вже існує'];
const NOT_FOUND = [404, 'Клієнта не знайдено'];

function validateClient({ full_name, phone }) {
    if (!full_name || !phone) {
        throw new AppError(400, 'Вкажіть ПІБ та телефон клієнта');
    }
}

function getAll() {
    return prisma.client.findMany({
        orderBy: { client_id: 'asc' }
    });
}

async function getDetails(rawId) {
    const id = parseId(rawId);

    if (!id) {
        throw new AppError(400, 'Некоректний ID клієнта');
    }

    const client = await prisma.client.findUnique({
        where: { client_id: id },
        include: {
            devices: {
                orderBy: { device_id: 'asc' },
                include: { _count: { select: { repair_orders: true } } }
            }
        }
    });

    if (!client) {
        throw new AppError(...NOT_FOUND);
    }

    const repairOrders = await prisma.repairOrder.findMany({
        where: { device: { client_id: id } },
        orderBy: { received_at: 'desc' },
        include: {
            device: true,
            technician: true,
            order_services: true
        }
    });

    const orders = repairOrders.map(order => {
        const servicesCost = order.order_services.reduce(
            (sum, item) => sum + item.quantity * Number(item.unit_price), 0
        );
        const partsCost = Number(order.parts_cost);

        return {
            order_id: order.order_id,
            problem_description: order.problem_description,
            status: order.status,
            received_at: order.received_at,
            completed_at: order.completed_at,
            parts_cost: partsCost,
            device_type: order.device.device_type,
            brand: order.device.brand,
            model: order.device.model,
            technician_name: order.technician ? order.technician.full_name : null,
            services_cost: servicesCost,
            total_cost: partsCost + servicesCost
        };
    });

    const { devices, ...clientData } = client;

    return {
        client: clientData,
        devices: devices.map(({ _count, ...device }) => ({
            ...device,
            orders_count: _count.repair_orders
        })),
        orders,
        summary: {
            devices_count: devices.length,
            orders_count: orders.length,
            active_orders: orders.filter(order => ACTIVE_STATUSES.includes(order.status)).length,
            total_spent: orders
                .filter(order => order.status === 'Completed')
                .reduce((sum, order) => sum + order.total_cost, 0)
        }
    };
}

async function create(body) {
    validateClient(body);

    try {
        return await prisma.client.create({
            data: {
                full_name: body.full_name,
                phone: body.phone,
                email: body.email || null
            }
        });
    } catch (error) {
        translatePrismaError(error, { P2002: PHONE_TAKEN });
    }
}

async function update(rawId, body) {
    validateClient(body);

    const id = parseId(rawId);

    if (!id) {
        throw new AppError(...NOT_FOUND);
    }

    try {
        return await prisma.client.update({
            where: { client_id: id },
            data: {
                full_name: body.full_name,
                phone: body.phone,
                email: body.email || null
            }
        });
    } catch (error) {
        translatePrismaError(error, { P2025: NOT_FOUND, P2002: PHONE_TAKEN });
    }
}

async function remove(rawId) {
    const id = parseId(rawId);

    if (!id) {
        throw new AppError(...NOT_FOUND);
    }

    try {
        await prisma.client.delete({ where: { client_id: id } });
    } catch (error) {
        translatePrismaError(error, {
            P2025: NOT_FOUND,
            P2003: [409, 'Неможливо видалити клієнта, оскільки за ним зареєстровані пристрої. Спочатку видаліть його пристрої']
        });
    }
}

module.exports = { getAll, getDetails, create, update, remove };
