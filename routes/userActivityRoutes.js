const express = require('express');
const router = express.Router({ mergeParams: true });
const {
    getUserActivities,
    getUserActivity,
    createUserActivity,
    updateUserActivity,
    deleteUserActivity
} = require('../controllers/userActivityController');

const { protect, authorize } = require('../middleware/auth');
const advancedResults = require('../middleware/advancedResults');
const UserActivity = require('../models/UserActivity');

// Middleware to set user and activity IDs from params
const setActivityUserIds = (req, res, next) => {
    // Allow nested routes
    if (!req.body.activity) req.body.activity = req.params.activityId;
    if (!req.body.user) req.body.user = req.user.id;
    next();
};

router
    .route('/')
    .get(
        advancedResults(UserActivity, {
            path: 'activity user',
            select: 'title name email'
        }),
        getUserActivities
    )
    .post(protect, setActivityUserIds, createUserActivity);

router
    .route('/:id')
    .get(getUserActivity)
    .put(protect, updateUserActivity)
    .delete(protect, deleteUserActivity);

module.exports = router;
