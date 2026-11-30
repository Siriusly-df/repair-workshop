const express = require('express');
const router = express.Router();

const orderService = require('../services/orderService');
const { authorize } = require('../middleware/auth');
const { handle } = require('../utils/handle');

router.get('/', handle('Не вдалося отримати список ремонтних замовлень', async (req, res) => {
    res.json(await orderService.getAll(req.user));
}));

router.get('/:id', handle('Не вдалося отримати дані замовлення', async (req, res) => {
    res.json(await orderService.getById(req.params.id, req.user));
}));

router.post('/', authorize('admin'), handle('Не вдалося створити ремонтне замовлення', async (req, res) => {
    const order = await orderService.create(req.body);
    res.status(201).json({ message: 'Замовлення успішно створено', order });
}));

router.put('/:id', authorize('admin'), handle('Не вдалося оновити замовлення', async (req, res) => {
    const order = await orderService.update(req.params.id, req.body);
    res.json({ message: 'Замовлення успішно оновлено', order });
}));

router.patch('/:id/status', handle('Не вдалося змінити статус замовлення', async (req, res) => {
    const order = await orderService.changeStatus(req.params.id, req.body.status, req.user);
    res.json({ message: 'Статус замовлення оновлено', order });
}));

router.delete('/:id', authorize('admin'), handle('Не вдалося видалити замовлення', async (req, res) => {
    await orderService.remove(req.params.id);
    res.json({ message: 'Замовлення успішно видалено' });
}));

module.exports = router;
