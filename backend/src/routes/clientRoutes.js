const express = require('express');
const router = express.Router();

const clientService = require('../services/clientService');
const { handle } = require('../utils/handle');

router.get('/', handle('Не вдалося отримати список клієнтів', async (req, res) => {
    res.json(await clientService.getAll());
}));

router.get('/:id/details', handle('Не вдалося завантажити картку клієнта', async (req, res) => {
    res.json(await clientService.getDetails(req.params.id));
}));

router.post('/', handle('Не вдалося додати клієнта', async (req, res) => {
    res.status(201).json(await clientService.create(req.body));
}));

router.put('/:id', handle('Не вдалося оновити дані клієнта', async (req, res) => {
    res.json(await clientService.update(req.params.id, req.body));
}));

router.delete('/:id', handle('Не вдалося видалити клієнта', async (req, res) => {
    await clientService.remove(req.params.id);
    res.json({ message: 'Клієнта успішно видалено' });
}));

module.exports = router;
