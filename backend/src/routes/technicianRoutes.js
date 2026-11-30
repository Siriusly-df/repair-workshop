const express = require('express');
const router = express.Router();

const technicianService = require('../services/technicianService');
const accountService = require('../services/accountService');
const { handle } = require('../utils/handle');

router.get('/', handle('Не вдалося отримати список майстрів', async (req, res) => {
    res.json(await technicianService.getAll());
}));

router.get('/:id', handle('Не вдалося отримати дані майстра', async (req, res) => {
    res.json(await technicianService.getById(req.params.id));
}));

router.post('/', handle('Не вдалося додати майстра', async (req, res) => {
    res.status(201).json(await technicianService.create(req.body));
}));

router.put('/:id', handle('Не вдалося оновити дані майстра', async (req, res) => {
    res.json(await technicianService.update(req.params.id, req.body));
}));

router.patch('/:id/active', handle('Не вдалося змінити статус майстра', async (req, res) => {
    const { is_active } = req.body;
    const technician = await technicianService.setActive(req.params.id, is_active);

    res.json({
        message: is_active ? 'Майстра відновлено' : 'Майстра звільнено',
        technician
    });
}));

router.delete('/:id', handle('Не вдалося видалити майстра', async (req, res) => {
    await technicianService.remove(req.params.id);
    res.json({ message: 'Майстра успішно видалено' });
}));

router.post('/:id/account', handle('Не вдалося створити обліковий запис', async (req, res) => {
    const account = await accountService.createForTechnician(req.params.id, req.body);
    res.status(201).json({ message: `Обліковий запис «${account.login}» створено`, account });
}));

router.patch('/:id/account/password', handle('Не вдалося змінити пароль', async (req, res) => {
    const account = await accountService.resetTechnicianPassword(req.params.id, req.body);
    res.json({ message: `Пароль для «${account.login}» змінено`, account });
}));

module.exports = router;
