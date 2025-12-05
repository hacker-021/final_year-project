const express = require('express');
const router = express.Router();

// Import route files
const authRoutes = require('./auth');
const userRoutes = require('./users');
const activityRoutes = require('./activities');

// Root route
router.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to the MindCare API',
        version: '1.0.0',
        endpoints: {
            auth: '/api/v1/auth',
            users: '/api/v1/users',
            activities: '/api/v1/activities'
        }
    });
});

// Mount routers
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/activities', activityRoutes);

module.exports = router;
