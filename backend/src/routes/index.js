const express = require('express');
const authRoutes = require('./authRoutes');
const readingRoutes = require('./readingRoutes');
const reportRoutes = require('./reportRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'sweety-api' });
});

router.use('/auth', authRoutes);
router.use('/readings', readingRoutes);
router.use('/reports', reportRoutes);

module.exports = router;
