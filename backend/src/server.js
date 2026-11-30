const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const clientRoutes = require('./routes/clientRoutes');
const deviceRoutes = require('./routes/deviceRoutes');
const technicianRoutes = require('./routes/technicianRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const orderRoutes = require('./routes/orderRoutes');
const statsRoutes = require('./routes/statsRoutes');
const authRoutes = require('./routes/authRoutes');
const { authenticate, authorize, adminForWrites } = require('./middleware/auth');

const { prisma } = require('./config/prisma');
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));
app.use('/api/auth', authRoutes);

app.use('/api/clients', authenticate, adminForWrites, clientRoutes);
app.use('/api/devices', authenticate, adminForWrites, deviceRoutes);
app.use('/api/technicians', authenticate, authorize('admin'), technicianRoutes);
app.use('/api/services', authenticate, authorize('admin'), serviceRoutes);
app.use('/api/orders', authenticate, orderRoutes);
app.use('/api/stats', authenticate, authorize('admin'), statsRoutes);

app.get('/api/test-db', async (req, res) => {
    try {
        const result = await prisma.$queryRaw`SELECT NOW() AS now`;

        res.json({
            message: 'Database connected successfully!',
            time: result[0].now
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Database connection error'
        });
    }
});

if (!process.env.JWT_SECRET) {
    console.warn('УВАГА: JWT_SECRET не задано в .env — використовується тестовий ключ');
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});