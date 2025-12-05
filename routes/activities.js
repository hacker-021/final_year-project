const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const advancedResults = require('../middleware/advancedResults');
const Activity = require('../models/Activity');
const UserActivity = require('../models/UserActivity');
const {
    getActivities,
    getActivity,
    createActivity,
    updateActivity,
    deleteActivity,
    startActivity,
    completeActivity,
    getUserActivities,
    getUserActivityStats
} = require('../controllers/activities');

// Public routes
router
    .route('/')
    .get(advancedResults(Activity, 'category'), getActivities);

router
    .route('/:id')
    .get(getActivity);

// Protected routes (require authentication)
router.use(protect);

// User activity routes
router.get('/user/me', getUserActivities);
router.get('/user/stats', getUserActivityStats);
router.post('/:id/start', startActivity);
router.put('/complete/:userActivityId', completeActivity);

// Admin routes
router.use(authorize('admin'));

router
    .route('/')
    .post(createActivity);

router
    .route('/:id')
    .put(updateActivity)
    .delete(deleteActivity);

module.exports = router;
