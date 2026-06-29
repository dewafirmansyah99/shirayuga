const { MongoClient } = require('mongodb');
const dotenv = require('dotenv');
dotenv.config();

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

let dbConnection;

const connectDB = async () => {
  try {
    await client.connect();
    // Jika uri mencakup nama db (e.g. mongodb://.../yugioh), client.db() akan menggunakannya
    dbConnection = client.db();
    console.log(`MongoDB Connected successfully`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

const getDb = () => {
  if (!dbConnection) {
    throw new Error('Database not connected. Call connectDB first.');
  }
  return dbConnection;
};

module.exports = { connectDB, getDb };
