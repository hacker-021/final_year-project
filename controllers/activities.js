const Activity = require('../models/Activity');
const UserActivity = require('../models/UserActivity');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all activities
// @route   GET /api/v1/activities
// @access  Public
exports.getActivities = asyncHandler(async (req, res, next) => {
    res.status(200).json(res.advancedResults);
});

// @desc    Get single activity
// @route   GET /api/v1/activities/:id
// @access  Public
exports.getActivity = asyncHandler(async (req, res, next) => {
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
exports.createActivity = asyncHandler(async (req, res, next) => {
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
exports.updateActivity = asyncHandler(async (req, res, next) => {
    let activity = await Activity.findById(req.params.id);

    if (!activity) {
        return next(
            new ErrorResponse(`Activity not found with id of ${req.params.id}`, 404)
        );
    }

    activity = await Activity.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        data: activity
    });
});

// @desc    Delete activity
// @route   DELETE /api/v1/activities/:id
// @access  Private/Admin
exports.deleteActivity = asyncHandler(async (req, res, next) => {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
        return next(
            new ErrorResponse(`Activity not found with id of ${req.params.id}`, 404)
        );
    }

    await activity.remove();

    res.status(200).json({
        success: true,
        data: {}
    });
});

// @desc    Start an activity
// @route   POST /api/v1/activities/:id/start
// @access  Private
exports.startActivity = asyncHandler(async (req, res, next) => {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
        return next(
            new ErrorResponse(`Activity not found with id of ${req.params.id}`, 404)
        );
    }

    // Check if user already has this activity in progress
    const existingActivity = await UserActivity.findOne({
        user: req.user.id,
        activity: req.params.id,
        status: 'in-progress'
    });

    if (existingActivity) {
        return next(
            new ErrorResponse('You already have this activity in progress', 400)
        );
    }

    const userActivity = await UserActivity.create({
        user: req.user.id,
        activity: req.params.id,
        duration: activity.duration,
        pointsEarned: activity.points,
        status: 'in-progress'
    });

    res.status(200).json({
        success: true,
        data: userActivity
    });
});

// @desc    Complete an activity
// @route   PUT /api/v1/activities/complete/:userActivityId
// @access  Private
exports.completeActivity = asyncHandler(async (req, res, next) => {
    const userActivity = await UserActivity.findById(req.params.userActivityId)
        .populate('activity')
        .populate('user');

    if (!userActivity) {
        return next(
            new ErrorResponse(
                `User activity not found with id of ${req.params.userActivityId}`,
                404
            )
        );
    }

    // Make sure user owns the activity
    if (
        userActivity.user._id.toString() !== req.user.id &&
        req.user.role !== 'admin'
    ) {
        return next(
            new ErrorResponse(
                `User ${req.user.id} is not authorized to update this activity`,
                401
            )
        );
    }

    // Calculate duration in minutes
    const durationInMs = Date.now() - userActivity.startTime;
    const durationInMinutes = Math.floor(durationInMs / 1000 / 60);

    userActivity.endTime = Date.now();
    userActivity.duration = durationInMinutes;
    userActivity.status = 'completed';
    userActivity.moodBefore = req.body.moodBefore;
    userActivity.moodAfter = req.body.moodAfter;
    userActivity.notes = req.body.notes;

    await userActivity.save();

    res.status(200).json({
        success: true,
        data: userActivity
    });
});

// @desc    Get user activities
// @route   GET /api/v1/activities/user/me
// @access  Private
exports.getUserActivities = asyncHandler(async (req, res, next) => {
    const activities = await UserActivity.find({ user: req.user.id })
        .populate('activity')
        .sort({ startTime: -1 });

    res.status(200).json({
        success: true,
        count: activities.length,
        data: activities
    });
});

// @desc    Get user activity stats
// @route   GET /api/v1/activities/user/stats
// @access  Private
exports.getUserActivityStats = asyncHandler(async (req, res, next) => {
    const stats = await UserActivity.aggregate([
        {
            $match: { user: req.user._id, status: 'completed' }
        },
        {
            $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$startTime' } },
                count: { $sum: 1 },
                totalPoints: { $sum: '$pointsEarned' },
                activities: { $push: '$activity' }
            }
        },
        {
            $sort: { _id: -1 }
        }
    ]);

    res.status(200).json({
        success: true,
        data: stats
    });
});
