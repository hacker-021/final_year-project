const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all users
// @route   GET /api/v1/users
// @access  Private/Admin
exports.getUsers = asyncHandler(async (req, res, next) => {
    res.status(200).json(res.advancedResults);
});

// @desc    Get single user
// @route   GET /api/v1/users/:id
// @access  Private/Admin
exports.getUser = asyncHandler(async (req, res, next) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        return next(
            new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
        );
    }

    res.status(200).json({
        success: true,
        data: user
    });
});

// @desc    Create user
// @route   POST /api/v1/users
// @access  Private/Admin
exports.createUser = asyncHandler(async (req, res, next) => {
    const user = await User.create(req.body);

    res.status(201).json({
        success: true,
        data: user
    });
});

// @desc    Update user
// @route   PUT /api/v1/users/:id
// @access  Private/Admin
exports.updateUser = asyncHandler(async (req, res, next) => {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true
    });

    if (!user) {
        return next(
            new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
        );
    }

    res.status(200).json({
        success: true,
        data: user
    });
});

// @desc    Delete user
// @route   DELETE /api/v1/users/:id
// @access  Private/Admin
exports.deleteUser = asyncHandler(async (req, res, next) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        return next(
            new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
        );
    }

    await user.remove();

    res.status(200).json({
        success: true,
        data: {}
    });
});

// @desc    Get user profile
// @route   GET /api/v1/users/me
// @access  Private
exports.getUserProfile = asyncHandler(async (req, res, next) => {
    const user = await User.findById(req.user.id);

    res.status(200).json({
        success: true,
        data: user
    });
});

// @desc    Update user profile
// @route   PUT /api/v1/users/me
// @access  Private
exports.updateUserProfile = asyncHandler(async (req, res, next) => {
    // Only allow certain fields to be updated
    const { name, email } = req.body;
    
    const user = await User.findByIdAndUpdate(
        req.user.id,
        { name, email },
        {
            new: true,
            runValidators: true
        }
    );

    res.status(200).json({
        success: true,
        data: user
    });
});

// @desc    Get user activity stats
// @route   GET /api/v1/users/me/activity-stats
// @access  Private
exports.getUserActivityStats = asyncHandler(async (req, res, next) => {
    const stats = await User.aggregate([
        {
            $match: { _id: req.user._id }
        },
        {
            $lookup: {
                from: 'useractivities',
                localField: '_id',
                foreignField: 'user',
                as: 'activities'
            }
        },
        {
            $project: {
                _id: 1,
                name: 1,
                email: 1,
                points: 1,
                totalActivities: { $size: '$activities' },
                completedActivities: {
                    $size: {
                        $filter: {
                            input: '$activities',
                            as: 'activity',
                            cond: { $eq: ['$$activity.status', 'completed'] }
                        }
                    }
                },
                inProgressActivities: {
                    $size: {
                        $filter: {
                            input: '$activities',
                            as: 'activity',
                            cond: { $eq: ['$$activity.status', 'in-progress'] }
                        }
                    }
                },
                lastActivity: { $max: '$activities.updatedAt' }
            }
        }
    ]);

    res.status(200).json({
        success: true,
        data: stats[0] || {}
    });
});
