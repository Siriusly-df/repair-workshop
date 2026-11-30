const { prisma, toPlain, parseId } = require('../config/prisma');
const { AppError, translatePrismaError } = require('../utils/AppError');

const NOT_FOUND = [404, 'Послугу не знайдено'];

function validateService({ service_name, base_price }) {
    if (!service_name?.trim() || base_price === undefined ||
        base_price === null || base_price === '') {
        throw new AppError(400, 'Заповніть назву та вартість послуги');
    }

    const price = Number(base_price);

    if (!Number.isFinite(price) || price < 0) {
        throw new AppError(400, 'Вартість повинна бути невід’ємним числом');
    }
}

function serviceData(body) {
    return {
        service_name: body.service_name.trim(),
        description: body.description?.trim() || null,
        base_price: Number(body.base_price)
    };
}

async function getAll() {
    const services = await prisma.service.findMany({
        orderBy: { service_id: 'asc' }
    });

    return toPlain(services);
}

async function getById(rawId) {
    const id = parseId(rawId);

    const service = id
        ? await prisma.service.findUnique({ where: { service_id: id } })
        : null;

    if (!service) {
        throw new AppError(...NOT_FOUND);
    }

    return toPlain(service);
}

async function create(body) {
    validateService(body);

    const service = await prisma.service.create({ data: serviceData(body) });

    return toPlain(service);
}

async function update(rawId, body) {
    validateService(body);

    const id = parseId(rawId);

    if (!id) {
        throw new AppError(...NOT_FOUND);
    }

    try {
        const service = await prisma.service.update({
            where: { service_id: id },
            data: serviceData(body)
        });

        return toPlain(service);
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
        await prisma.service.delete({ where: { service_id: id } });
    } catch (error) {
        translatePrismaError(error, {
            P2025: NOT_FOUND,
            P2003: [409, 'Неможливо видалити послугу, оскільки вона використовується в ремонтних замовленнях']
        });
    }
}

module.exports = { getAll, getById, create, update, remove };
