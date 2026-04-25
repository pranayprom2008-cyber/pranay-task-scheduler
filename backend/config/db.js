/**
 * Database Configuration
 * Connects to MongoDB using Mongoose.
 * Falls back to mongodb-memory-server if no external MongoDB is available.
 */
const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || '';

  // Try connecting to the configured URI first
  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return;
  } catch (_) {
    console.log('⚠️  External MongoDB not available, starting in-memory server...');
  }

  // Fallback: use mongodb-memory-server (great for dev/demo)
  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    const memUri = mongod.getUri();
    const conn = await mongoose.connect(memUri);
    console.log(`✅ In-Memory MongoDB running: ${conn.connection.host}`);
    console.log('   ⚠️  Data will be lost when the server stops.');

    // Auto-seed sample data when using in-memory DB
    await seedData();
  } catch (err) {
    console.error(`❌ MongoDB Connection Error: ${err.message}`);
    process.exit(1);
  }
};

/**
 * Auto-seed sample data for in-memory database
 */
async function seedData() {
  const User = require('../models/User');
  const Task = require('../models/Task');

  const existing = await User.countDocuments();
  if (existing > 0) return;

  const user = new User({
    name: 'Alex Johnson', email: 'alex@example.com', password: 'password123',
    preferences: { workStartHour: 9, workEndHour: 17, darkMode: true, maxTasksPerDay: 8 }
  });
  await user.save();

  const tasks = [
    { title:'Design Landing Page Mockup', description:'Create a high-fidelity mockup for the new product landing page', priority:'high', status:'in-progress', category:'Design', tags:['ui','figma'], deadline:new Date(Date.now()+2*86400000), estimatedDuration:120 },
    { title:'Write API Documentation', description:'Document all REST API endpoints with examples', priority:'medium', status:'pending', category:'Development', tags:['docs','api'], deadline:new Date(Date.now()+5*86400000), estimatedDuration:90 },
    { title:'Fix Authentication Bug', description:'Users getting logged out unexpectedly after 30 minutes', priority:'urgent', status:'pending', category:'Development', tags:['bug','auth','critical'], deadline:new Date(Date.now()+1*86400000), estimatedDuration:60 },
    { title:'Weekly Team Meeting', description:'Discuss sprint progress and blockers', priority:'medium', status:'pending', category:'Meetings', tags:['team','sprint'], deadline:new Date(Date.now()+3*86400000), estimatedDuration:45 },
    { title:'Database Optimization', description:'Add indexes and optimize slow queries', priority:'high', status:'pending', category:'Development', tags:['database','performance'], deadline:new Date(Date.now()+7*86400000), estimatedDuration:150 },
    { title:'User Research Interviews', description:'Conduct 5 user interviews for feedback', priority:'medium', status:'pending', category:'Research', tags:['ux','interviews'], deadline:new Date(Date.now()+10*86400000), estimatedDuration:180 },
    { title:'Update Privacy Policy', description:'Review and update for GDPR compliance', priority:'low', status:'pending', category:'Legal', tags:['legal','gdpr'], deadline:new Date(Date.now()+14*86400000), estimatedDuration:60 },
    { title:'Setup CI/CD Pipeline', description:'Configure GitHub Actions for automated testing', priority:'high', status:'completed', category:'DevOps', tags:['ci-cd','automation'], deadline:new Date(Date.now()-2*86400000), completedAt:new Date(Date.now()-3*86400000), estimatedDuration:120 },
    { title:'Mobile Responsive Testing', description:'Test all pages on mobile devices', priority:'medium', status:'completed', category:'QA', tags:['testing','mobile'], deadline:new Date(Date.now()-1*86400000), completedAt:new Date(Date.now()-1*86400000), estimatedDuration:90 },
    { title:'Quarterly Report', description:'Compile metrics and prepare Q2 report', priority:'high', status:'pending', category:'Reports', tags:['quarterly','metrics'], deadline:new Date(Date.now()+4*86400000), estimatedDuration:120 },
    { title:'Onboard New Member', description:'Prepare onboarding materials and meetings', priority:'medium', status:'in-progress', category:'HR', tags:['onboarding','team'], deadline:new Date(Date.now()+2*86400000), estimatedDuration:60 },
    { title:'Review Pull Requests', description:'Review and merge pending PRs', priority:'medium', status:'completed', category:'Development', tags:['code-review','git'], deadline:new Date(Date.now()-1*86400000), completedAt:new Date(Date.now()-2*86400000), estimatedDuration:45 },
  ].map((t, i) => ({ ...t, userId: user._id, order: i }));

  await Task.insertMany(tasks);
  console.log(`   📦 Seeded ${tasks.length} sample tasks (login: alex@example.com / password123)`);
}

module.exports = connectDB;
