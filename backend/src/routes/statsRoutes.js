const express = require('express');
const router = express.Router();

const statsService = require('../services/statsService');
const { handle } = require('../utils/handle');

router.get('/', handle('Не вдалося отримати статистику', async (req, res) => {
    res.json(await statsService.getDashboard());
}));

module.exports = router;
