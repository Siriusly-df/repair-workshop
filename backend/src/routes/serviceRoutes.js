const express = require('express');
const router = express.Router();

const serviceService = require('../services/serviceService');
const { handle } = require('../utils/handle');

router.get('/', handle('Не вдалося отримати список послуг', async (req, res) => {
    res.json(await serviceService.getAll());
}));

router.get('/:id', handle('Не вдалося отримати послугу', async (req, res) => {
    res.json(await serviceService.getById(req.params.id));
}));

router.post('/', handle('Не вдалося додати послугу', async (req, res) => {
    res.status(201).json(await serviceService.create(req.body));
}));

router.put('/:id', handle('Не вдалося оновити послугу', async (req, res) => {
    res.json(await serviceService.update(req.params.id, req.body));
}));

router.delete('/:id', handle('Не вдалося видалити послугу', async (req, res) => {
    await serviceService.remove(req.params.id);
    res.json({ message: 'Послугу успішно видалено' });
}));

module.exports = router;
