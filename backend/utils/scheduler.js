/**
 * Smart Scheduler Utility
 * Rule-based scheduling engine that suggests optimal task ordering:
 *   - High priority + near deadline = scheduled earlier
 *   - Avoids overloading a single day
 *   - Respects user's working hours
 *   - Provides productivity analytics
 */
const Task = require('../models/Task');
const User = require('../models/User');

// Priority weight map
const PRIORITY_WEIGHTS = { urgent: 100, high: 75, medium: 50, low: 25 };

/**
 * Calculate a scheduling priority score for a task.
 * Higher score = should be scheduled sooner.
 */
function calculatePriorityScore(task) {
  let score = PRIORITY_WEIGHTS[task.priority] || 50;

  if (task.deadline) {
    const hoursUntilDeadline = (new Date(task.deadline) - new Date()) / (1000 * 60 * 60);
    if (hoursUntilDeadline <= 0) score += 200;       // Overdue
    else if (hoursUntilDeadline <= 24) score += 120;  // Due today
    else if (hoursUntilDeadline <= 72) score += 60;   // Due in 3 days
    else if (hoursUntilDeadline <= 168) score += 30;  // Due this week
  }

  // Bonus for in-progress tasks (continue what you started)
  if (task.status === 'in-progress') score += 40;

  return score;
}

/**
 * Format hour number to HH:MM string
 */
function formatTime(hour) {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Generate an optimal daily schedule for the user.
 * Returns time slots with assigned tasks, ordered by priority score.
 */
async function generateSchedule(userId, targetDate = new Date()) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  const { workStartHour = 9, workEndHour = 17, maxTasksPerDay = 8 } = user.preferences || {};
  const totalMinutes = (workEndHour - workStartHour) * 60;

  // Fetch all incomplete tasks
  const tasks = await Task.find({
    userId,
    status: { $ne: 'completed' }
  });

  // Score and sort tasks
  const scoredTasks = tasks
    .map(task => ({
      ...task.toObject(),
      score: calculatePriorityScore(task)
    }))
    .sort((a, b) => b.score - a.score);

  // Build time slots
  const slots = [];
  let currentMinute = workStartHour * 60;
  const endMinute = workEndHour * 60;

  for (const task of scoredTasks) {
    if (slots.length >= maxTasksPerDay) break;
    if (currentMinute >= endMinute) break;

    const duration = Math.min(task.estimatedDuration || 60, endMinute - currentMinute);
    const startHour = currentMinute / 60;
    const endHour = (currentMinute + duration) / 60;

    slots.push({
      taskId: task._id,
      title: task.title,
      priority: task.priority,
      score: task.score,
      deadline: task.deadline,
      estimatedDuration: duration,
      startTime: formatTime(startHour),
      endTime: formatTime(endHour),
      category: task.category,
      tags: task.tags
    });

    // Add 15 min break between tasks
    currentMinute += duration + 15;
  }

  return {
    date: targetDate.toISOString().split('T')[0],
    workHours: { start: formatTime(workStartHour), end: formatTime(workEndHour) },
    totalSlots: slots.length,
    scheduledMinutes: slots.reduce((sum, s) => sum + s.estimatedDuration, 0),
    availableMinutes: totalMinutes,
    slots,
    unscheduledCount: Math.max(0, scoredTasks.length - slots.length)
  };
}

/**
 * Calculate productivity statistics for the user.
 * Returns completion rates, streaks, category breakdowns, and weekly data.
 */
async function getProductivityStats(userId) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

  const allTasks = await Task.find({ userId });
  const recentTasks = allTasks.filter(t => t.createdAt >= thirtyDaysAgo);

  // Basic counts
  const total = allTasks.length;
  const completed = allTasks.filter(t => t.status === 'completed').length;
  const pending = allTasks.filter(t => t.status === 'pending').length;
  const inProgress = allTasks.filter(t => t.status === 'in-progress').length;

  // On-time completion rate
  const completedWithDeadline = allTasks.filter(t =>
    t.status === 'completed' && t.deadline && t.completedAt
  );
  const onTime = completedWithDeadline.filter(t =>
    new Date(t.completedAt) <= new Date(t.deadline)
  ).length;
  const onTimeRate = completedWithDeadline.length > 0
    ? Math.round((onTime / completedWithDeadline.length) * 100)
    : 100;

  // Tasks completed per day (last 7 days)
  const weeklyData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const dayCompleted = allTasks.filter(t =>
      t.completedAt && new Date(t.completedAt) >= dayStart && new Date(t.completedAt) < dayEnd
    ).length;

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    weeklyData.push({
      day: dayNames[dayStart.getDay()],
      date: dayStart.toISOString().split('T')[0],
      completed: dayCompleted
    });
  }

  // Category breakdown
  const categories = {};
  allTasks.forEach(t => {
    const cat = t.category || 'General';
    categories[cat] = (categories[cat] || 0) + 1;
  });

  // Priority breakdown
  const priorities = { low: 0, medium: 0, high: 0, urgent: 0 };
  allTasks.forEach(t => { priorities[t.priority] = (priorities[t.priority] || 0) + 1; });

  // Streak calculation (consecutive days with completed tasks)
  let streak = 0;
  for (let i = 0; i < 30; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

    const hadCompletion = allTasks.some(t =>
      t.completedAt && new Date(t.completedAt) >= dayStart && new Date(t.completedAt) < dayEnd
    );

    if (hadCompletion) streak++;
    else if (i > 0) break; // Allow today to be incomplete
  }

  // Overdue tasks
  const overdue = allTasks.filter(t =>
    t.status !== 'completed' && t.deadline && new Date(t.deadline) < now
  ).length;

  return {
    total, completed, pending, inProgress, overdue,
    completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
    onTimeRate,
    streak,
    weeklyData,
    categories,
    priorities
  };
}

module.exports = { generateSchedule, getProductivityStats, calculatePriorityScore };
