const { prisma, toPlain, parseId } = require('../config/prisma');
const { AppError, translatePrismaError } = require('../utils/AppError');

const ALLOWED_STATUSES = ['Pending', 'In Progress', 'Completed', 'Cancelled'];

const NOT_FOUND = [404, 'Замовлення не знайдено'];
const FOREIGN_ORDER = [403, 'Це замовлення призначене іншому майстру'];

const WRITE_ERRORS = {
    P2003: [400, 'Вказаний пристрій, майстер або послуга не існує'],
    P2002: [409, 'Одна й та сама послуга додана до замовлення декілька разів']
};

function isTechnician(user) {
    return user?.role === 'technician';
}

function checkOwnership(order, user) {
    if (isTechnician(user) && order.technician_id !== user.technician_id) {
        throw new AppError(...FOREIGN_ORDER);
    }
}

function servicesCost(orderServices) {
    return orderServices.reduce(
        (sum, item) => sum + item.quantity * Number(item.unit_price), 0
    );
}

function completedAt(status, previous = null) {
    return status === 'Completed' ? (previous ?? new Date()) : null;
}

async function checkTechnicianAssignable(technicianId, currentTechnicianId = null) {
    if (!technicianId) return;

    const technician = await prisma.technician.findUnique({
        where: { technician_id: technicianId },
        select: { is_active: true }
    });

    if (!technician) {
        throw new AppError(400, 'Вказаний майстер не існує');
    }

    if (!technician.is_active && currentTechnicianId !== technicianId) {
        throw new AppError(400, 'Цей майстер звільнений — оберіть іншого майстра');
    }
}

function validateOrder(body, { statusRequired }) {
    const { device_id, technician_id, problem_description, parts_cost, status, services } = body;

    if (!device_id || !problem_description?.trim()) {
        throw new AppError(400, 'Оберіть пристрій та вкажіть опис проблеми');
    }

    const partsCost = Number(parts_cost ?? 0);

    if (!Number.isFinite(partsCost) || partsCost < 0) {
        throw new AppError(400, 'Вартість запчастин повинна бути невід’ємним числом');
    }

    const orderStatus = statusRequired ? status : (status || 'Pending');

    if (!ALLOWED_STATUSES.includes(orderStatus)) {
        throw new AppError(400, 'Некоректний статус замовлення');
    }

    if (technician_id && !Number.isInteger(Number(technician_id))) {
        throw new AppError(400, 'Некоректний ID майстра');
    }

    if (!Array.isArray(services)) {
        throw new AppError(400, 'Некоректний список послуг');
    }

    const parsedServices = services.map(service => {
        const serviceId = Number(service.service_id);
        const quantity = Number(service.quantity);
        const unitPrice = Number(service.unit_price);

        if (!Number.isInteger(serviceId) || !Number.isInteger(quantity) || quantity <= 0 ||
            !Number.isFinite(unitPrice) || unitPrice < 0) {
            throw new AppError(400, 'Некоректні дані послуги');
        }

        return { service_id: serviceId, quantity, unit_price: unitPrice };
    });

    return {
        data: {
            device_id: Number(device_id),
            technician_id: technician_id ? Number(technician_id) : null,
            problem_description: problem_description.trim(),
            parts_cost: partsCost,
            status: orderStatus
        },
        services: parsedServices
    };
}

async function getAll(user) {
    const orders = await prisma.repairOrder.findMany({
        where: isTechnician(user) ? { technician_id: user.technician_id } : {},
        orderBy: { order_id: 'desc' },
        include: {
            device: { include: { client: true } },
            technician: true,
            order_services: true
        }
    });

    return orders.map(order => ({
        order_id: order.order_id,
        device_id: order.device_id,
        technician_id: order.technician_id,
        problem_description: order.problem_description,
        parts_cost: Number(order.parts_cost),
        status: order.status,
        received_at: order.received_at,
        completed_at: order.completed_at,

        device_type: order.device.device_type,
        brand: order.device.brand,
        model: order.device.model,

        client_name: order.device.client.full_name,
        client_phone: order.device.client.phone,

        technician_name: order.technician ? order.technician.full_name : null,

        services_cost: servicesCost(order.order_services)
    }));
}

async function getById(rawId, user) {
    const id = parseId(rawId);

    const order = id
        ? await prisma.repairOrder.findUnique({
            where: { order_id: id },
            include: {
                order_services: {
                    include: { service: { select: { service_name: true } } },
                    orderBy: { service: { service_name: 'asc' } }
                }
            }
        })
        : null;

    if (!order) {
        throw new AppError(...NOT_FOUND);
    }

    checkOwnership(order, user);

    const { order_services, ...orderData } = order;

    return toPlain({
        ...orderData,
        services: order_services.map(item => ({
            service_id: item.service_id,
            service_name: item.service.service_name,
            quantity: item.quantity,
            unit_price: item.unit_price
        }))
    });
}

async function create(body) {
    const { data, services } = validateOrder(body, { statusRequired: false });

    await checkTechnicianAssignable(data.technician_id);

    try {
        const order = await prisma.repairOrder.create({
            data: {
                ...data,
                completed_at: completedAt(data.status),
                order_services: { create: services }
            }
        });

        return toPlain(order);
    } catch (error) {
        translatePrismaError(error, WRITE_ERRORS);
    }
}

async function update(rawId, body) {
    const id = parseId(rawId);
    const { data, services } = validateOrder(body, { statusRequired: true });

    const existing = id
        ? await prisma.repairOrder.findUnique({ where: { order_id: id } })
        : null;

    if (!existing) {
        throw new AppError(...NOT_FOUND);
    }

    await checkTechnicianAssignable(data.technician_id, existing.technician_id);

    try {
        const order = await prisma.$transaction(async tx => {
            const updated = await tx.repairOrder.update({
                where: { order_id: id },
                data: {
                    ...data,
                    completed_at: completedAt(data.status, existing.completed_at)
                }
            });

            await tx.orderService.deleteMany({ where: { order_id: id } });

            if (services.length > 0) {
                await tx.orderService.createMany({
                    data: services.map(service => ({ ...service, order_id: id }))
                });
            }

            return updated;
        });

        return toPlain(order);
    } catch (error) {
        translatePrismaError(error, WRITE_ERRORS);
    }
}

async function changeStatus(rawId, status, user) {
    const id = parseId(rawId);

    if (!ALLOWED_STATUSES.includes(status)) {
        throw new AppError(400, 'Некоректний статус замовлення');
    }

    const existing = id
        ? await prisma.repairOrder.findUnique({
            where: { order_id: id },
            select: { technician_id: true, completed_at: true }
        })
        : null;

    if (!existing) {
        throw new AppError(...NOT_FOUND);
    }

    checkOwnership(existing, user);

    try {
        return await prisma.repairOrder.update({
            where: { order_id: id },
            data: {
                status,
                completed_at: completedAt(status, existing.completed_at)
            },
            select: { order_id: true, status: true, completed_at: true }
        });
    } catch (error) {
        translatePrismaError(error, { P2025: NOT_FOUND });
    }
}

async function remove(rawId) {
    const id = parseId(rawId);

    if (!id) {
        throw new AppError(...NOT_FOUND);
    }

    try {
        await prisma.$transaction([
            prisma.orderService.deleteMany({ where: { order_id: id } }),
            prisma.repairOrder.delete({ where: { order_id: id } })
        ]);
    } catch (error) {
        translatePrismaError(error, { P2025: NOT_FOUND });
    }
}

module.exports = { getAll, getById, create, update, changeStatus, remove };
