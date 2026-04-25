/**
 * Task Model
 * Stores tasks with scheduling, priority, and categorization fields
 */
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    default: '',
    maxlength: 2000
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed'],
    default: 'pending'
  },
  category: {
    type: String,
    default: 'General',
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  deadline: { type: Date },
  scheduledDate: { type: Date },
  scheduledStartTime: { type: String },  // "09:00"
  scheduledEndTime: { type: String },    // "10:00"
  estimatedDuration: {
    type: Number,
    default: 60,  // minutes
    min: 5,
    max: 480
  },
  completedAt: { type: Date },
  order: { type: Number, default: 0 }
}, { timestamps: true });

// Compound indexes for common queries
taskSchema.index({ userId: 1, status: 1 });
taskSchema.index({ userId: 1, deadline: 1 });
taskSchema.index({ userId: 1, scheduledDate: 1 });

module.exports = mongoose.model('Task', taskSchema);
