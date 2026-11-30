const { prisma, parseId, uniqueTarget } = require('../config/prisma');
const { AppError, translatePrismaError } = require('../utils/AppError');

const NOT_FOUND = [404, 'Пристрій не знайдено'];
const SERIAL_TAKEN = [409, 'Пристрій з таким серійним номером вже існує'];
const CLIENT_MISSING = [400, 'Клієнта не знайдено'];

function validateDevice({ client_id, device_type, brand, model }) {
    if (!client_id || !device_type || !brand || !model) {
        throw new AppError(400, 'Вкажіть клієнта, тип, виробника та модель пристрою');
    }
}

function deviceData(body) {
    return {
        client_id: Number(body.client_id),
        device_type: body.device_type,
        brand: body.brand,
        model: body.model,
        serial_number: body.serial_number || null
    };
}

async function getAll() {
    const devices = await prisma.device.findMany({
        orderBy: { device_id: 'asc' },
        include: { client: { select: { full_name: true } } }
    });

    return devices.map(({ client, ...device }) => ({
        ...device,
        client_name: client.full_name
    }));
}

async function create(body) {
    validateDevice(body);

    try {
        return await prisma.device.create({ data: deviceData(body) });
    } catch (error) {
        translatePrismaError(error, { P2002: SERIAL_TAKEN, P2003: CLIENT_MISSING });
    }
}

async function quickCreate(body) {
    const { client_id, client, device_type, brand, model, serial_number } = body;

    if (!device_type?.trim() || !brand?.trim() || !model?.trim()) {
        throw new AppError(400, 'Вкажіть тип, виробника та модель пристрою');
    }

    if (!client_id && !client) {
        throw new AppError(400, 'Оберіть клієнта або введіть дані нового клієнта');
    }

    if (client && (!client.full_name?.trim() || !client.phone?.trim())) {
        throw new AppError(400, 'Для нового клієнта вкажіть ПІБ та телефон');
    }

    try {
        return await prisma.$transaction(async tx => {
            let ownerId = Number(client_id);
            let createdClient = null;

            if (client) {
                createdClient = await tx.client.create({
                    data: {
                        full_name: client.full_name.trim(),
                        phone: client.phone.trim(),
                        email: client.email?.trim() || null
                    }
                });

                ownerId = createdClient.client_id;
            }

            const device = await tx.device.create({
                data: {
                    client_id: ownerId,
                    device_type: device_type.trim(),
                    brand: brand.trim(),
                    model: model.trim(),
                    serial_number: serial_number?.trim() || null
                }
            });

            return { client: createdClient, device };
        });
    } catch (error) {
        translatePrismaError(error, {
            P2002: err => uniqueTarget(err).includes('phone')
                ? [409, 'Клієнт з таким телефоном вже існує — оберіть його зі списку']
                : SERIAL_TAKEN,
            P2003: CLIENT_MISSING
        });
    }
}

async function update(rawId, body) {
    validateDevice(body);

    const id = parseId(rawId);

    if (!id) {
        throw new AppError(...NOT_FOUND);
    }

    try {
        return await prisma.device.update({
            where: { device_id: id },
            data: deviceData(body)
        });
    } catch (error) {
        translatePrismaError(error, { P2025: NOT_FOUND, P2002: SERIAL_TAKEN, P2003: CLIENT_MISSING });
    }
}

async function remove(rawId) {
    const id = parseId(rawId);

    if (!id) {
        throw new AppError(...NOT_FOUND);
    }

    try {
        await prisma.device.delete({ where: { device_id: id } });
    } catch (error) {
        translatePrismaError(error, {
            P2025: NOT_FOUND,
            P2003: [409, 'Неможливо видалити пристрій, оскільки для нього існують ремонтні замовлення']
        });
    }
}

module.exports = { getAll, create, quickCreate, update, remove };
