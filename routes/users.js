const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const advancedResults = require('../middleware/advancedResults');
const User = require('../models/User');
const {
    getUsers,
    getUser,
    createUser,
    updateUser,
    deleteUser,
    getUserProfile,
    updateUserProfile,
    getUserActivityStats
} = require('../controllers/users');

// All routes are protected and require authentication
router.use(protect);

// User profile routes
router.get('/me', getUserProfile);
router.put('/me', updateUserProfile);
router.get('/me/activity-stats', getUserActivityStats);

// Admin routes
router.use(authorize('admin'));

router
    .route('/')
    .get(advancedResults(User), getUsers)
    .post(createUser);

router
    .route('/:id')
    .get(getUser)
    .put(updateUser)
    .delete(deleteUser);

module.exports = router;
