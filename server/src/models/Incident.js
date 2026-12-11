const mongoose = require('mongoose');
const { SEVERITIES, STATUSES, SERVICES } = require('../utils/constants');

const updateSchema = new mongoose.Schema({
  message: {
    type: String,
    required: [true, 'Update message is required'],
    trim: true,
    maxlength: [500, 'Update message cannot exceed 500 characters'],
  },
  status: {
    type: String,
    enum: {
      values: STATUSES,
      message: `Update status must be one of ${STATUSES.join(', ')}`,
    },
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [5, 'Title must be between 5 and 100 characters'],
      maxlength: [100, 'Title must be between 5 and 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    service: {
      type: String,
      required: [true, 'Service is required'],
      enum: {
        values: SERVICES,
        message: `Service must be one of ${SERVICES.join(', ')}`,
      },
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: {
        values: SEVERITIES,
        message: `Severity must be one of ${SEVERITIES.join(', ')}`,
      },
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: `Status must be one of ${STATUSES.join(', ')}`,
      },
      default: 'Open',
    },
    reportedBy: {
      type: String,
      required: [true, 'Reported by is required'],
      trim: true,
      maxlength: [50, 'Reported by cannot exceed 50 characters'],
    },
    rootCause: {
      type: String,
      trim: true,
      maxlength: [1000, 'Root cause cannot exceed 1000 characters'],
    },
    resolvedAt: {
      type: Date,
    },
    updates: [updateSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Incident', incidentSchema);
