const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { prisma } = require('../config/prisma');
const { JWT_SECRET } = require('../middleware/auth');
const { AppError } = require('../utils/AppError');

const TOKEN_LIFETIME = '8h'; 

const DUMMY_HASH = '$2a$10$2h.GzPCb8sHeeBfTuPBrMufhP4hAnk4AV82P6.kXuqnna6/SYEvda';

async function login(loginValue, password) {
    if (!loginValue?.trim() || !password) {
        throw new AppError(400, 'Введіть логін і пароль');
    }

    const user = await prisma.user.findUnique({
        where: { login: loginValue.trim() },
        include: {
            technician: { select: { full_name: true, is_active: true } }
        }
    });

    const passwordMatches = await bcrypt.compare(
        password,
        user ? user.password_hash : DUMMY_HASH
    );

    if (!user || !passwordMatches) {
        throw new AppError(401, 'Невірний логін або пароль');
    }

    const technicianActive = user.technician?.is_active ?? false;

    if (!user.is_active || (user.role === 'technician' && !technicianActive)) {
        throw new AppError(403, 'Обліковий запис заблоковано. Зверніться до адміністратора');
    }

    const displayName = user.role === 'admin' ? 'Адміністратор' : user.technician.full_name;

    const token = jwt.sign(
        {
            user_id: user.user_id,
            login: user.login,
            role: user.role,
            technician_id: user.technician_id,
            name: displayName
        },
        JWT_SECRET,
        { algorithm: 'HS256', expiresIn: TOKEN_LIFETIME }
    );

    return {
        token,
        user: {
            login: user.login,
            role: user.role,
            technician_id: user.technician_id,
            name: displayName
        }
    };
}

module.exports = { login };
