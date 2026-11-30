const { errorCode } = require('../config/prisma');

class AppError extends Error {
    constructor(status, message) {
        super(message);
        this.name = 'AppError';
        this.status = status;
    }
}

function translatePrismaError(error, messages) {
    const code = errorCode(error);
    const entry = code && messages[code];

    if (entry) {
        const [status, message] = typeof entry === 'function' ? entry(error) : entry;
        throw new AppError(status, message);
    }

    throw error;
}

module.exports = { AppError, translatePrismaError };
