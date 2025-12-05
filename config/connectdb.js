const mongoose = require('mongoose');
const colors = require('colors');

const connectDb = async () => {
    try {
        // Remove the old options that are no longer needed
        const conn = await mongoose.connect(process.env.MONGODB_URI);
        
        console.log(`✅ MongoDB Connected: ${conn.connection.host}`.cyan.underline.bold);
        return conn;
    } catch (error) {
        console.error(`❌ Error connecting to MongoDB: ${error.message}`.red.underline.bold);
        console.error('Please check your MongoDB connection string in .env file');
        console.error('Current connection string:', process.env.MONGODB_URI ? '***' : 'Not set');
        process.exit(1);
    }
};

// Handle MongoDB connection events
mongoose.connection.on('connected', () => {
    console.log('✅ Mongoose connected to DB'.green);
});

mongoose.connection.on('error', (err) => {
    console.log(`❌ Mongoose connection error: ${err.message}`.red);
});

mongoose.connection.on('disconnected', () => {
    console.log('ℹ️  Mongoose disconnected'.yellow);
});

// Handle process termination
process.on('SIGINT', async () => {
    try {
        await mongoose.connection.close();
        console.log('ℹ️  Mongoose connection closed through app termination'.yellow);
        process.exit(0);
    } catch (err) {
        console.error('❌ Error closing MongoDB connection:', err);
        process.exit(1);
    }
});

module.exports = { connectDb };
