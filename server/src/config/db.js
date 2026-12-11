const dns = require('dns');
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Optional: override the DNS servers Node uses, e.g. when the system
    // resolver refuses the SRV lookups that mongodb+srv:// URIs need.
    if (process.env.DNS_SERVERS) {
      const servers = process.env.DNS_SERVERS.split(',')
        .map((server) => server.trim())
        .filter(Boolean);

      if (servers.length > 0) {
        dns.setServers(servers);
        console.log(`Using DNS servers: ${servers.join(', ')}`);
      }
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
