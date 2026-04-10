const router = require('express').Router();
const authController = require('./auth.controller');
const { validate, registerSchema, loginSchema, updateProfileSchema } = require('./auth.validation');
const authenticate = require('../../shared/middleware/authenticate');
const { authLimiter } = require('../../shared/middleware/rateLimiter');

// Public routes (with stricter rate limiting)
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authController.refresh);

// Protected routes
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.put('/me', authenticate, validate(updateProfileSchema), authController.updateMe);

module.exports = router;
