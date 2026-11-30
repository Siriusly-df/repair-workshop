const bcrypt = require('bcryptjs');
const { prisma, parseId, uniqueTarget } = require('../config/prisma');
const { AppError, translatePrismaError } = require('../utils/AppError');

const BCRYPT_ROUNDS = 10;
const LOGIN_PATTERN = /^[a-zA-Z0-9._-]{3,50}$/;
const PASSWORD_MIN = 6;
const PASSWORD_MAX = 72; 

const TECHNICIAN_NOT_FOUND = [404, 'Майстра не знайдено'];

function validatePassword(password) {
    if (typeof password !== 'string' || password.length < PASSWORD_MIN) {
        throw new AppError(400, `Пароль повинен містити щонайменше ${PASSWORD_MIN} символів`);
    }

    if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX) {
        throw new AppError(400, 'Пароль занадто довгий');
    }
}

const PUBLIC_FIELDS = { user_id: true, login: true, role: true, technician_id: true, is_active: true, created_at: true };

async function createForTechnician(rawTechnicianId, { login, password } = {}) {
    const technicianId = parseId(rawTechnicianId);

    if (!technicianId) {
        throw new AppError(...TECHNICIAN_NOT_FOUND);
    }

    const loginValue = typeof login === 'string' ? login.trim() : '';

    if (!LOGIN_PATTERN.test(loginValue)) {
        throw new AppError(400,
            'Логін повинен містити від 3 до 50 символів: латинські літери, цифри, крапка, дефіс або підкреслення');
    }

    validatePassword(password);

    const technician = await prisma.technician.findUnique({
        where: { technician_id: technicianId },
        select: { is_active: true }
    });

    if (!technician) {
        throw new AppError(...TECHNICIAN_NOT_FOUND);
    }

    if (!technician.is_active) {
        throw new AppError(400, 'Майстра звільнено — спочатку відновіть його');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    try {
        return await prisma.user.create({
            data: {
                login: loginValue,
                password_hash: passwordHash,
                role: 'technician',
                technician_id: technicianId
            },
            select: PUBLIC_FIELDS
        });
    } catch (error) {
        translatePrismaError(error, {
            P2002: err => uniqueTarget(err).includes('login')
                ? [409, 'Такий логін уже зайнятий — оберіть інший']
                : [409, 'У цього майстра вже є обліковий запис'],
            P2003: TECHNICIAN_NOT_FOUND
        });
    }
}

async function resetTechnicianPassword(rawTechnicianId, { password } = {}) {
    const technicianId = parseId(rawTechnicianId);

    if (!technicianId) {
        throw new AppError(...TECHNICIAN_NOT_FOUND);
    }

    validatePassword(password);

    const account = await prisma.user.findUnique({
        where: { technician_id: technicianId },
        select: { user_id: true }
    });

    if (!account) {
        throw new AppError(404, 'У цього майстра ще немає облікового запису');
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    return prisma.user.update({
        where: { user_id: account.user_id },
        data: { password_hash: passwordHash },
        select: PUBLIC_FIELDS
    });
}

module.exports = { createForTechnician, resetTechnicianPassword };
