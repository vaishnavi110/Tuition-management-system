const express = require('express');
const router = express.Router();
const { submitClassLog, getMonthlySummary, getAllLogs } = require('../controllers/logController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Protected log endpoints with strict role authorization
router.post('/submit', verifyToken, requireRole('TEACHER', 'ADMIN'), submitClassLog);
router.get('/monthly-summary', verifyToken, getMonthlySummary);
router.get('/all', verifyToken, requireRole('ADMIN'), getAllLogs);

module.exports = router;
