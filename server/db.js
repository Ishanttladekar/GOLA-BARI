import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  roomCode: String,
  mode: String,
  winner: String,
  blueScore: Number,
  redScore: Number,
  durationSec: Number,
  players: [
    {
      name: String,
      team: String,
      kills: Number,
      deaths: Number,
      isBot: Boolean,
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

const MatchModel = mongoose.models.Match || mongoose.model('Match', matchSchema);
const memoryMatches = [];
let dbConnected = false;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log('[DB] MONGODB_URI not set — running with in-memory match store.');
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    dbConnected = true;
    console.log('[DB] Connected to MongoDB Atlas.');
    return true;
  } catch (err) {
    console.warn('[DB] MongoDB connection failed, falling back to memory store:', err.message);
    return false;
  }
}

export async function saveMatchResult(record) {
  memoryMatches.unshift({ ...record, createdAt: new Date() });
  if (memoryMatches.length > 50) memoryMatches.pop();

  if (dbConnected) {
    try {
      await MatchModel.create(record);
    } catch (err) {
      console.warn('[DB] Failed to save match:', err.message);
    }
  }
}

export async function getRecentMatches(limit = 10) {
  if (dbConnected) {
    try {
      return await MatchModel.find().sort({ createdAt: -1 }).limit(limit).lean();
    } catch {
      return memoryMatches.slice(0, limit);
    }
  }
  return memoryMatches.slice(0, limit);
}
