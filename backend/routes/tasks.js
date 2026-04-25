/**
 * Task Routes
 * Full CRUD operations with filtering, search, scheduling, and stats
 */
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const Task = require('../models/Task');
const { generateSchedule, getProductivityStats } = require('../utils/scheduler');

// All task routes require authentication
router.use(auth);

// GET /api/tasks - List tasks with optional filtering
router.get('/', async (req, res) => {
  try {
    const { status, priority, category, search, startDate, endDate, tags } = req.query;
    const filter = { userId: req.user.id };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (tags) filter.tags = { $in: tags.split(',') };

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (startDate || endDate) {
      filter.deadline = {};
      if (startDate) filter.deadline.$gte = new Date(startDate);
      if (endDate) filter.deadline.$lte = new Date(endDate);
    }

    const tasks = await Task.find(filter).sort({ order: 1, deadline: 1, createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    console.error('Get tasks error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/tasks/stats - Productivity statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await getProductivityStats(req.user.id);
    res.json(stats);
  } catch (err) {
    console.error('Get stats error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/tasks/schedule - Smart schedule suggestions
router.get('/schedule', async (req, res) => {
  try {
    const { date } = req.query;
    const schedule = await generateSchedule(req.user.id, date ? new Date(date) : new Date());
    res.json(schedule);
  } catch (err) {
    console.error('Get schedule error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/tasks/calendar - Tasks grouped by date for calendar view
router.get('/calendar', async (req, res) => {
  try {
    const { month, year } = req.query;
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);

    const tasks = await Task.find({
      userId: req.user.id,
      $or: [
        { deadline: { $gte: startOfMonth, $lte: endOfMonth } },
        { scheduledDate: { $gte: startOfMonth, $lte: endOfMonth } }
      ]
    }).sort({ deadline: 1 });

    // Group tasks by date
    const calendar = {};
    tasks.forEach(task => {
      const dateKey = (task.scheduledDate || task.deadline)?.toISOString().split('T')[0];
      if (dateKey) {
        if (!calendar[dateKey]) calendar[dateKey] = [];
        calendar[dateKey].push(task);
      }
    });

    res.json(calendar);
  } catch (err) {
    console.error('Get calendar error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/tasks/:id - Get single task
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user.id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (err) {
    console.error('Get task error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/tasks - Create new task
router.post('/', [
  body('title').trim().notEmpty().withMessage('Task title is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const taskData = { ...req.body, userId: req.user.id };
    const task = new Task(taskData);
    await task.save();

    res.status(201).json(task);
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/tasks/:id - Update task
router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user.id });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Track completion timestamp
    if (req.body.status === 'completed' && task.status !== 'completed') {
      req.body.completedAt = new Date();
    } else if (req.body.status && req.body.status !== 'completed') {
      req.body.completedAt = null;
    }

    Object.assign(task, req.body);
    await task.save();
    res.json(task);
  } catch (err) {
    console.error('Update task error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/tasks/:id - Delete task
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    console.error('Delete task error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/tasks/reorder/batch - Reorder tasks (drag-and-drop)
router.put('/reorder/batch', async (req, res) => {
  try {
    const { tasks } = req.body;
    if (!Array.isArray(tasks)) {
      return res.status(400).json({ message: 'Tasks array is required' });
    }

    const bulkOps = tasks.map(t => ({
      updateOne: {
        filter: { _id: t.id, userId: req.user.id },
        update: { order: t.order, scheduledDate: t.scheduledDate }
      }
    }));

    await Task.bulkWrite(bulkOps);
    res.json({ message: 'Tasks reordered successfully' });
  } catch (err) {
    console.error('Reorder error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
