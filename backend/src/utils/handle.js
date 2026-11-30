const { AppError } = require('./AppError');

function handle(fallbackMessage, handler) {
    return async (req, res) => {
        try {
            await handler(req, res);
        } catch (error) {
            if (error instanceof AppError) {
                return res.status(error.status).json({ message: error.message });
            }

            console.error(`${fallbackMessage}:`, error);

            res.status(500).json({ message: fallbackMessage });
        }
    };
}

module.exports = { handle };
