const express = require('express');
const router = express.Router();

const deviceService = require('../services/deviceService');
const { handle } = require('../utils/handle');

router.get('/', handle('Не вдалося отримати список пристроїв', async (req, res) => {
    res.json(await deviceService.getAll());
}));

router.post('/', handle('Не вдалося додати пристрій', async (req, res) => {
    res.status(201).json(await deviceService.create(req.body));
}));

router.post('/quick', handle('Не вдалося додати пристрій', async (req, res) => {
    res.status(201).json(await deviceService.quickCreate(req.body));
}));

router.put('/:id', handle('Не вдалося оновити дані пристрою', async (req, res) => {
    res.json(await deviceService.update(req.params.id, req.body));
}));

router.delete('/:id', handle('Не вдалося видалити пристрій', async (req, res) => {
    await deviceService.remove(req.params.id);
    res.json({ message: 'Пристрій успішно видалено' });
}));

module.exports = router;
