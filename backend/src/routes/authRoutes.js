const express = require('express');
const router = express.Router();

const authService = require('../services/authService');
const { authenticate } = require('../middleware/auth');
const { handle } = require('../utils/handle');

router.post('/login', handle('Не вдалося виконати вхід', async (req, res) => {
    const { login, password } = req.body;
    res.json(await authService.login(login, password));
}));

router.get('/me', authenticate, (req, res) => {
    const { login, role, technician_id, name } = req.user;
    res.json({ login, role, technician_id, name });
});

module.exports = router;
