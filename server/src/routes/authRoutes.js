const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  updateProfile,
  getDemoUsers,
  forgotPassword,
  resetPassword,
  googleAuth
} = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/securityMiddleware');

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 25 : 500,
  message: 'Too many authentication attempts. Please wait a few minutes and try again.'
});

const resetRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 10 : 100,
  message: 'Too many password reset requests. Please wait 15 minutes and try again.'
});

// Public Auth Routes (rate limited)
router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.post('/forgot-password', resetRateLimiter, forgotPassword);
router.post('/reset-password', resetRateLimiter, resetPassword);
router.post('/google', authRateLimiter, googleAuth);
router.get('/demo-users', getDemoUsers);

// Protected Auth Routes (Requires valid JWT)
router.get('/me', verifyToken, getMe);
router.put('/profile', verifyToken, updateProfile);

module.exports = router;
