const express = require('express');
const router = express.Router();
const {
    getActivities,
    getActivity,
    createActivity,
    updateActivity,
    deleteActivity,
    startActivity,
    completeActivity,
    getActivityHistory
} = require('../controllers/activityController');

const { protect, authorize } = require('../middleware/auth');
const advancedResults = require('../middleware/advancedResults');
const Activity = require('../models/Activity');
const UserActivity = require('../models/UserActivity');

// Include other resource routers
const userActivityRouter = require('./userActivityRoutes');

// Re-route into other resource routers
router.use('/:activityId/user-activities', userActivityRouter);

// Public routes
router
    .route('/')
    .get(
        advancedResults(Activity, {
            path: 'user',
            select: 'name email'
        }),
        getActivities
    )
    .post(protect, authorize('admin'), createActivity);

// Activity history for current user
router
    .route('/history')
    .get(protect, getActivityHistory);

// Activity actions for current user
router
    .route('/:id/start')
    .post(protect, startActivity);

router
    .route('/:id/complete')
    .put(protect, completeActivity);

// Admin routes for activity management
router
    .route('/:id')
    .get(getActivity)
    .put(protect, authorize('admin'), updateActivity)
    .delete(protect, authorize('admin'), deleteActivity);

module.exports = router;
