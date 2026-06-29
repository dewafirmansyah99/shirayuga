const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

async function checkDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log('Collections in yugioh DB:');
    collections.forEach(c => console.log(' - ' + c.name));

    // check counts
    for (let c of collections) {
      const count = await db.collection(c.name).countDocuments();
      console.log(`Collection ${c.name} has ${count} documents`);
    }

  } catch (err) {
    console.error(err);
  } finally {
    mongoose.disconnect();
  }
}

checkDB();
