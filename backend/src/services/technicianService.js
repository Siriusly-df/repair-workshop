const { prisma, parseId } = require('../config/prisma');
const { AppError, translatePrismaError } = require('../utils/AppError');

const ACTIVE_STATUSES = ['Pending', 'In Progress'];

const NOT_FOUND = [404, 'Майстра не знайдено'];
const PHONE_TAKEN = [409, 'Майстер із таким номером телефону вже існує'];

function validateTechnician({ full_name, phone, specialization }) {
    if (!full_name || !phone || !specialization) {
        throw new AppError(400, 'Заповніть обов’язкові поля');
    }
}

function technicianData(body) {
    return {
        full_name: body.full_name.trim(),
        phone: body.phone.trim(),
        email: body.email?.trim() || null,
        specialization: body.specialization.trim()
    };
}

async function getAll() {
    const [technicians, activeCounts] = await Promise.all([
        prisma.technician.findMany({
            orderBy: { technician_id: 'asc' },
            include: {
                _count: { select: { repair_orders: true } },
                user: { select: { login: true, is_active: true } }
            }
        }),
        prisma.repairOrder.groupBy({
            by: ['technician_id'],
            where: { status: { in: ACTIVE_STATUSES }, technician_id: { not: null } },
            _count: { _all: true }
        })
    ]);

    const activeByTechnician = new Map(
        activeCounts.map(row => [row.technician_id, row._count._all])
    );

    return technicians.map(({ _count, user, ...technician }) => ({
        ...technician,
        account: user,
        orders_count: _count.repair_orders,
        active_orders: activeByTechnician.get(technician.technician_id) || 0
    }));
}

async function getById(rawId) {
    const id = parseId(rawId);

    const technician = id
        ? await prisma.technician.findUnique({ where: { technician_id: id } })
        : null;

    if (!technician) {
        throw new AppError(...NOT_FOUND);
    }

    return technician;
}

async function create(body) {
    validateTechnician(body);

    try {
        return await prisma.technician.create({ data: technicianData(body) });
    } catch (error) {
        translatePrismaError(error, { P2002: PHONE_TAKEN });
    }
}

async function update(rawId, body) {
    validateTechnician(body);

    const id = parseId(rawId);

    if (!id) {
        throw new AppError(...NOT_FOUND);
    }

    try {
        return await prisma.technician.update({
            where: { technician_id: id },
            data: technicianData(body)
        });
    } catch (error) {
        translatePrismaError(error, { P2025: NOT_FOUND, P2002: PHONE_TAKEN });
    }
}

async function setActive(rawId, isActive) {
    if (typeof isActive !== 'boolean') {
        throw new AppError(400, 'Некоректне значення is_active');
    }

    const id = parseId(rawId);

    if (!id) {
        throw new AppError(...NOT_FOUND);
    }

    if (!isActive) {
        const activeOrders = await prisma.repairOrder.count({
            where: { technician_id: id, status: { in: ACTIVE_STATUSES } }
        });

        if (activeOrders > 0) {
            throw new AppError(409,
                `За майстром закріплено активних замовлень: ${activeOrders}. ` +
                'Перед звільненням призначте їх іншому майстру або завершіть.');
        }
    }

    try {
        return await prisma.technician.update({
            where: { technician_id: id },
            data: { is_active: isActive }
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
        await prisma.$transaction(async tx => {
            const ordersCount = await tx.repairOrder.count({ where: { technician_id: id } });

            if (ordersCount > 0) {
                throw new AppError(409,
                    'Неможливо видалити майстра, оскільки з ним пов’язані ремонтні замовлення. ' +
                    'Скористайтеся кнопкою «Звільнити» — історія замовлень збережеться.');
            }

            await tx.user.deleteMany({ where: { technician_id: id } });
            await tx.technician.delete({ where: { technician_id: id } });
        });
    } catch (error) {
        if (error instanceof AppError) throw error;

        translatePrismaError(error, {
            P2025: NOT_FOUND,
            P2003: [409, 'Неможливо видалити майстра, оскільки з ним пов’язані ремонтні замовлення. ' +
                'Скористайтеся кнопкою «Звільнити» — історія замовлень збережеться.']
        });
    }
}

module.exports = { getAll, getById, create, update, setActive, remove };
