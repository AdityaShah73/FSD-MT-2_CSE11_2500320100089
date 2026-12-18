const dns = require('dns');
const mongoose = require('mongoose');

/**
 * Connects the application to MongoDB using Mongoose.
 */
const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri || mongoUri === 'your_mongodb_connection_string') {
      throw new Error('MONGO_URI is not configured in the .env file.');
    }

    // Fallback to public DNS if Node defaults to loopback (fixes Windows querySrv ECONNREFUSED)
    const currentServers = dns.getServers();
    if (currentServers.length === 0 || currentServers.every((ip) => ip === '127.0.0.1' || ip === '::1')) {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
