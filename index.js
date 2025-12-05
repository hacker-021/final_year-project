const express = require('express');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const helmet = require('helmet');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const colors = require('colors');
const mongoose = require('mongoose');
require('dotenv').config();

// Import database connection
const { connectDb } = require('./config/connectdb');

// Import models
const User = require('./models/User');
const Activity = require('./models/Activity');
const UserActivity = require('./models/UserActivity');

// Import controllers
const { register, login, getMe, updateDetails, updatePassword, forgotPassword, resetPassword } = require('./controllers/auth');
const { getActivities, getActivity, createActivity, updateActivity, deleteActivity, startActivity, completeActivity, getActivityHistory } = require('./controllers/activityController');
const { getUserActivities, getUserActivity, createUserActivity, updateUserActivity, deleteUserActivity } = require('./controllers/userActivityController');

// Import middleware
const errorHandler = require('./middleware/error');
const { protect, authorize } = require('./middleware/auth');
const advancedResults = require('./middleware/advancedResults');

// Initialize express
const app = express();

// Set security headers
app.use(helmet());

// Enable CORS
const corsOptions = {
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5000', 'http://127.0.0.1:5000', 'http://localhost:8080', 'http://127.0.0.1:8080'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
    optionsSuccessStatus: 204
};
app.use(cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 mins
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later'
});
app.use(limiter);

// Prevent http param pollution
app.use(hpp());

// Enable JSON parsing with increased limit
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Cookie parser
app.use(cookieParser());

// Sanitize data against NoSQL injection
app.use(mongoSanitize());

// Prevent XSS attacks
app.use(xss());

// Set static folder
app.use(express.static(path.join(__dirname, 'public')));

// Logging middleware
app.use((req, res, next) => {
    console.log(`${req.method} ${req.protocol}://${req.get('host')}${req.originalUrl}`.blue);
    next();
});

// Define Routes

// Auth routes
app.post('/api/v1/auth/register', register);
app.post('/api/v1/auth/login', login);
app.get('/api/v1/auth/me', protect, getMe);
app.put('/api/v1/auth/updatedetails', protect, updateDetails);
app.put('/api/v1/auth/updatepassword', protect, updatePassword);
app.post('/api/v1/auth/forgotpassword', forgotPassword);
app.put('/api/v1/auth/resetpassword/:resettoken', resetPassword);

// Activity routes
app.get('/api/v1/activities', 
  advancedResults(Activity, {
    path: 'user',
    select: 'name email'
  }), 
  getActivities
);

app.get('/api/v1/activities/history', protect, getActivityHistory);
app.post('/api/v1/activities', protect, authorize('admin'), createActivity);
app.get('/api/v1/activities/:id', getActivity);
app.put('/api/v1/activities/:id', protect, authorize('admin'), updateActivity);
app.delete('/api/v1/activities/:id', protect, authorize('admin'), deleteActivity);
app.post('/api/v1/activities/:id/start', protect, startActivity);
app.put('/api/v1/activities/:id/complete', protect, completeActivity);

// User Activity routes
app.get('/api/v1/user-activities', 
  protect, 
  advancedResults(UserActivity, {
    path: 'activity user',
    select: 'title name email'
  }), 
  getUserActivities
);

app.get('/api/v1/user-activities/:id', 
  protect, 
  getUserActivity
);

app.post('/api/v1/activities/:activityId/user-activities', 
  protect, 
  (req, res, next) => {
    if (!req.body.activity) req.body.activity = req.params.activityId;
    if (!req.body.user) req.body.user = req.user.id;
    next();
  }, 
  createUserActivity
);

app.put('/api/v1/user-activities/:id', 
  protect, 
  updateUserActivity
);

delete('/api/v1/user-activities/:id', 
  protect, 
  deleteUserActivity
);

// Handle 404
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        error: 'Not Found',
        message: `Cannot ${req.method} ${req.originalUrl}`
    });
});

// Error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5001;

// Connect to MongoDB and start the server
const startServer = async () => {
    try {
        await connectDb();
        
        const server = app.listen(PORT, () => {
            console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`.yellow.bold);
        });

        // Handle unhandled promise rejections
        process.on('unhandledRejection', (err, promise) => {
            console.log(`❌ Unhandled Rejection: ${err.message}`.red.bold);
            // Close server & exit process
            server.close(() => process.exit(1));
        });

        // Handle uncaught exceptions
        process.on('uncaughtException', (err) => {
            console.log(`❌ Uncaught Exception: ${err.message}`.red.bold);
            process.exit(1);
        });

    } catch (error) {
        console.error(`❌ Failed to start server: ${error.message}`.red.bold);
        process.exit(1);
    }
};

// Start the server
startServer();
