const Activity = require('../models/Activity');
const UserActivity = require('../models/UserActivity');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all activities
// @route   GET /api/v1/activities
// @access  Public
const getActivities = asyncHandler(async (req, res, next) => {
    res.status(200).json(res.advancedResults);
});

// @desc    Get single activity
// @route   GET /api/v1/activities/:id
// @access  Public
const getActivity = asyncHandler(async (req, res, next) => {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
        return next(
            new ErrorResponse(`Activity not found with id of ${req.params.id}`, 404)
        );
    }

    res.status(200).json({
        success: true,
        data: activity
    });
});

// @desc    Create new activity
// @route   POST /api/v1/activities
// @access  Private/Admin
const createActivity = asyncHandler(async (req, res, next) => {
    // Add user to req.body
    req.body.user = req.user.id;

    const activity = await Activity.create(req.body);

    res.status(201).json({
        success: true,
        data: activity
    });
});

// @desc    Update activity
// @route   PUT /api/v1/activities/:id
// @access  Private/Admin
const updateActivity = asyncHandler(async (req, res, next) => {
    let activity = await Activity.findById(req.params.id);

    if (!activity) {
        return next(
            new ErrorResponse(`Activity not found with id of ${req.params.id}`, 404)
        );
    }

    // Make sure user is activity owner or admin
    if (activity.user.toString() !== req.user.id && req.user.role !== 'admin') {
        return next(
            new ErrorResponse(`User ${req.user.id} is not authorized to update this activity`, 401)
        );
    }

    activity = await Activity.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({ success: true, data: activity });
});

// @desc    Delete activity
// @route   DELETE /api/v1/activities/:id
// @access  Private/Admin
const deleteActivity = asyncHandler(async (req, res, next) => {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
        return next(
            new ErrorResponse(`Activity not found with id of ${req.params.id}`, 404)
        );
    }

    // Make sure user is activity owner or admin
    if (activity.user.toString() !== req.user.id && req.user.role !== 'admin') {
        return next(
            new ErrorResponse(`User ${req.user.id} is not authorized to delete this activity`, 401)
        );
    }

    await activity.deleteOne();

    res.status(200).json({ success: true, data: {} });
});

// @desc    Start activity for user
// @route   POST /api/v1/activities/:id/start
// @access  Private
const startActivity = asyncHandler(async (req, res, next) => {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
        return next(
            new ErrorResponse(`Activity not found with id of ${req.params.id}`, 404)
        );
    }

    // Check if user already has an active session for this activity
    const existingActiveSession = await UserActivity.findOne({
        user: req.user.id,
        activity: req.params.id,
        status: 'in-progress'
    });

    if (existingActiveSession) {
        return next(
            new ErrorResponse('You already have an active session for this activity', 400)
        );
    }

    const userActivity = await UserActivity.create({
        user: req.user.id,
        activity: req.params.id,
        startTime: Date.now(),
        status: 'in-progress',
        pointsEarned: 0 // Will be updated when completed
    });

    res.status(201).json({
        success: true,
        data: userActivity
    });
});

// @desc    Complete activity for user
// @route   PUT /api/v1/activities/:id/complete
// @access  Private
const completeActivity = asyncHandler(async (req, res, next) => {
    const { moodBefore, moodAfter, notes } = req.body;
    
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
        return next(
            new ErrorResponse(`Activity not found with id of ${req.params.id}`, 404)
        );
    }

    // Find the active session for this user and activity
    let userActivity = await UserActivity.findOne({
        user: req.user.id,
        activity: req.params.id,
        status: 'in-progress'
    });

    if (!userActivity) {
        return next(
            new ErrorResponse('No active session found for this activity', 400)
        );
    }

    // Calculate duration in minutes
    const endTime = Date.now();
    const duration = Math.floor((endTime - userActivity.startTime) / (1000 * 60));
    
    // Update user activity
    userActivity = await UserActivity.findByIdAndUpdate(
        userActivity._id,
        {
            endTime,
            duration,
            pointsEarned: activity.points, // Use points from activity
            moodBefore,
            moodAfter,
            notes,
            status: 'completed'
        },
        { new: true, runValidators: true }
    );

    // The post-save hook in UserActivity model will update the user's total points

    res.status(200).json({
        success: true,
        data: userActivity
    });
});

// @desc    Get user's activity history
// @route   GET /api/v1/activities/history
// @access  Private
const getActivityHistory = asyncHandler(async (req, res, next) => {
    const userActivities = await UserActivity.find({ user: req.user.id })
        .sort('-startTime')
        .populate('activity', 'title category')
        .lean();

    // Calculate total points
    const totalPoints = userActivities.reduce((sum, activity) => {
        return sum + (activity.pointsEarned || 0);
    }, 0);

    res.status(200).json({
        success: true,
        count: userActivities.length,
        totalPoints,
        data: userActivities
    });
});

module.exports = {
    getActivities,
    getActivity,
    createActivity,
    updateActivity,
    deleteActivity,
    startActivity,
    completeActivity,
    getActivityHistory
};
