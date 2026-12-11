
import mongoose from 'mongoose';

const uri = process.env.MONGO_URI;

if (!uri) {
  console.error('MONGO_URI is missing');
  process.exit(1);
}

try {
  console.log('Testing MongoDB connection...');

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000
  });

  console.log('SUCCESS: MongoDB connected!');
  console.log('Database:', mongoose.connection.name);
  console.log('Host:', mongoose.connection.host);

  await mongoose.disconnect();
  process.exit(0);
} catch (error) {
  console.error('CONNECTION FAILED:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
}
