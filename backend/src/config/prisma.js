const { PrismaClient, Prisma } = require('@prisma/client');

const prisma = new PrismaClient();

function toPlain(value) {
    if (value === null || value === undefined) return value;
    if (typeof value === 'bigint') return Number(value);
    if (value instanceof Prisma.Decimal) return value.toNumber();
    if (value instanceof Date) return value;
    if (Array.isArray(value)) return value.map(toPlain);
    if (typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [key, toPlain(item)])
        );
    }
    return value;
}

function errorCode(error) {
    return error instanceof Prisma.PrismaClientKnownRequestError ? error.code : null;
}

function uniqueTarget(error) {
    const target = error?.meta?.target;
    return Array.isArray(target) ? target.join(',') : String(target || '');
}

function parseId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}

module.exports = { prisma, Prisma, toPlain, errorCode, uniqueTarget, parseId };
