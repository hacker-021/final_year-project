const UserActivity = require('../models/UserActivity');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all user activities
// @route   GET /api/v1/user-activities
// @route   GET /api/v1/activities/:activityId/user-activities
// @access  Private
const getUserActivities = asyncHandler(async (req, res, next) => {
    if (req.params.activityId) {
        const activities = await UserActivity.find({ activity: req.params.activityId })
            .populate({
                path: 'user',
                select: 'name email'
            });

        return res.status(200).json({
            success: true,
            count: activities.length,
            data: activities
        });
    } else {
        res.status(200).json(res.advancedResults);
    }
});

// @desc    Get single user activity
// @route   GET /api/v1/user-activities/:id
// @access  Private
const getUserActivity = asyncHandler(async (req, res, next) => {
    const userActivity = await UserActivity.findById(req.params.id)
        .populate({
            path: 'activity',
            select: 'title description category'
        })
        .populate({
            path: 'user',
            select: 'name email'
        });

    if (!userActivity) {
        return next(
            new ErrorResponse(`No user activity found with the id of ${req.params.id}`, 404)
        );
    }

    // Make sure user is activity owner or admin
    if (userActivity.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
        return next(
            new ErrorResponse(`Not authorized to access this user activity`, 401)
        );
    }

    res.status(200).json({
        success: true,
        data: userActivity
    });
});

// @desc    Create user activity
// @route   POST /api/v1/activities/:activityId/user-activities
// @access  Private
const createUserActivity = asyncHandler(async (req, res, next) => {
    // Add user and activity to req.body
    req.body.user = req.user.id;
    req.body.activity = req.params.activityId;

    const activity = await UserActivity.create(req.body);

    res.status(201).json({
        success: true,
        data: activity
    });
});

// @desc    Update user activity
// @route   PUT /api/v1/user-activities/:id
// @access  Private
const updateUserActivity = asyncHandler(async (req, res, next) => {
    let userActivity = await UserActivity.findById(req.params.id);

    if (!userActivity) {
        return next(
            new ErrorResponse(`No user activity with the id of ${req.params.id}`, 404)
        );
    }

    // Make sure user is activity owner or admin
    if (userActivity.user.toString() !== req.user.id && req.user.role !== 'admin') {
        return next(
            new ErrorResponse(`Not authorized to update this user activity`, 401)
        );
    }

    userActivity = await UserActivity.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    res.status(200).json({
        success: true,
        data: userActivity
    });
});

// @desc    Delete user activity
// @route   DELETE /api/v1/user-activities/:id
// @access  Private
const deleteUserActivity = asyncHandler(async (req, res, next) => {
    const userActivity = await UserActivity.findById(req.params.id);

    if (!userActivity) {
        return next(
            new ErrorResponse(`No user activity with the id of ${req.params.id}`, 404)
        );
    }

    // Make sure user is activity owner or admin
    if (userActivity.user.toString() !== req.user.id && req.user.role !== 'admin') {
        return next(
            new ErrorResponse(`Not authorized to delete this user activity`, 401)
        );
    }

    await userActivity.deleteOne();

    res.status(200).json({
        success: true,
        data: {}
    });
});

module.exports = {
    getUserActivities,
    getUserActivity,
    createUserActivity,
    updateUserActivity,
    deleteUserActivity
};
