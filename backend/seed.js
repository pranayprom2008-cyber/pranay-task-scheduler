/**
 * Database Seeder
 * Creates sample user and tasks for testing
 * Run: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Task = require('./models/Task');

const sampleTasks = [
  {
    title: 'Design Landing Page Mockup',
    description: 'Create a high-fidelity mockup for the new product landing page using Figma',
    priority: 'high',
    status: 'in-progress',
    category: 'Design',
    tags: ['ui', 'figma', 'landing-page'],
    deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    estimatedDuration: 120
  },
  {
    title: 'Write API Documentation',
    description: 'Document all REST API endpoints with request/response examples',
    priority: 'medium',
    status: 'pending',
    category: 'Development',
    tags: ['docs', 'api'],
    deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    estimatedDuration: 90
  },
  {
    title: 'Fix Authentication Bug',
    description: 'Users are getting logged out unexpectedly after 30 minutes',
    priority: 'urgent',
    status: 'pending',
    category: 'Development',
    tags: ['bug', 'auth', 'critical'],
    deadline: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    estimatedDuration: 60
  },
  {
    title: 'Weekly Team Meeting',
    description: 'Discuss sprint progress, blockers, and upcoming features',
    priority: 'medium',
    status: 'pending',
    category: 'Meetings',
    tags: ['team', 'sprint'],
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    estimatedDuration: 45
  },
  {
    title: 'Database Optimization',
    description: 'Add indexes and optimize slow queries identified in monitoring',
    priority: 'high',
    status: 'pending',
    category: 'Development',
    tags: ['database', 'performance'],
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    estimatedDuration: 150
  },
  {
    title: 'User Research Interviews',
    description: 'Conduct 5 user interviews to gather feedback on new feature ideas',
    priority: 'medium',
    status: 'pending',
    category: 'Research',
    tags: ['ux', 'interviews'],
    deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    estimatedDuration: 180
  },
  {
    title: 'Update Privacy Policy',
    description: 'Review and update privacy policy for GDPR compliance',
    priority: 'low',
    status: 'pending',
    category: 'Legal',
    tags: ['legal', 'gdpr'],
    deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    estimatedDuration: 60
  },
  {
    title: 'Setup CI/CD Pipeline',
    description: 'Configure GitHub Actions for automated testing and deployment',
    priority: 'high',
    status: 'completed',
    category: 'DevOps',
    tags: ['ci-cd', 'automation'],
    deadline: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    estimatedDuration: 120
  },
  {
    title: 'Mobile Responsive Testing',
    description: 'Test all pages on various mobile devices and fix layout issues',
    priority: 'medium',
    status: 'completed',
    category: 'QA',
    tags: ['testing', 'mobile', 'responsive'],
    deadline: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    estimatedDuration: 90
  },
  {
    title: 'Quarterly Report Preparation',
    description: 'Compile metrics and prepare the Q2 performance report',
    priority: 'high',
    status: 'pending',
    category: 'Reports',
    tags: ['quarterly', 'metrics'],
    deadline: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
    estimatedDuration: 120
  },
  {
    title: 'Onboard New Team Member',
    description: 'Prepare onboarding materials and schedule introduction meetings',
    priority: 'medium',
    status: 'in-progress',
    category: 'HR',
    tags: ['onboarding', 'team'],
    deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    estimatedDuration: 60
  },
  {
    title: 'Review Pull Requests',
    description: 'Review and merge pending PRs from the development team',
    priority: 'medium',
    status: 'completed',
    category: 'Development',
    tags: ['code-review', 'git'],
    deadline: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    estimatedDuration: 45
  }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Task.deleteMany({});
    console.log('Cleared existing data');

    // Create sample user
    const user = new User({
      name: 'Alex Johnson',
      email: 'alex@example.com',
      password: 'password123',
      preferences: {
        workStartHour: 9,
        workEndHour: 17,
        darkMode: true,
        maxTasksPerDay: 8
      }
    });
    await user.save();
    console.log(`Created user: ${user.email} / password123`);

    // Create sample tasks
    const tasks = sampleTasks.map((t, i) => ({ ...t, userId: user._id, order: i }));
    await Task.insertMany(tasks);
    console.log(`Created ${tasks.length} sample tasks`);

    console.log('\n✅ Seed completed successfully!');
    console.log('Login with: alex@example.com / password123\n');

    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
}

seed();
