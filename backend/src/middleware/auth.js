const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function authenticate(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({
            message: 'Потрібно увійти в систему'
        });
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
        next();
    } catch {
        return res.status(401).json({
            message: 'Сесія завершилась або токен недійсний. Увійдіть знову'
        });
    }
}

function authorize(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'Недостатньо прав для виконання цієї дії'
            });
        }

        next();
    };
}

function adminForWrites(req, res, next) {
    if (req.method !== 'GET' && req.user?.role !== 'admin') {
        return res.status(403).json({
            message: 'Змінювати ці дані може лише адміністратор'
        });
    }

    next();
}

module.exports = { authenticate, authorize, adminForWrites, JWT_SECRET };
