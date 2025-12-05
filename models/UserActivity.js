const mongoose = require('mongoose');

const userActivitySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    activity: {
        type: mongoose.Schema.ObjectId,
        ref: 'Activity',
        required: true
    },
    startTime: {
        type: Date,
        default: Date.now
    },
    endTime: {
        type: Date
    },
    duration: {
        type: Number,
        required: true
    },
    pointsEarned: {
        type: Number,
        required: true
    },
    notes: {
        type: String
    },
    status: {
        type: String,
        enum: ['in-progress', 'completed', 'skipped'],
        default: 'in-progress'
    },
    moodBefore: {
        type: Number,
        min: 1,
        max: 5
    },
    moodAfter: {
        type: Number,
        min: 1,
        max: 5
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Prevent duplicate activities in progress
userActivitySchema.index({ user: 1, activity: 1, status: 1 }, { unique: true, partialFilterExpression: { status: 'in-progress' } });

// Static method to get total points for a user
userActivitySchema.statics.getTotalPoints = async function(userId) {
    const obj = await this.aggregate([
        {
            $match: { user: userId, status: 'completed' }
        },
        {
            $group: {
                _id: '$user',
                totalPoints: { $sum: '$pointsEarned' }
            }
        }
    ]);

    try {
        await this.model('User').findByIdAndUpdate(userId, {
            points: obj[0] ? obj[0].totalPoints : 0
        });
    } catch (err) {
        console.error(err);
    }
};

// Call getTotalPoints after save
userActivitySchema.post('save', async function() {
    if (this.status === 'completed') {
        await this.constructor.getTotalPoints(this.user);
    }
});

// Call getTotalPoints after update
userActivitySchema.post('findOneAndUpdate', async function(doc) {
    if (doc && doc.status === 'completed') {
        await doc.constructor.getTotalPoints(doc.user);
    }
});

module.exports = mongoose.model('UserActivity', userActivitySchema);
