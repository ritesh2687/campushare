import mongoose from 'mongoose';

const jobRoleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    requiredSkills: [
      {
        type: String,
        trim: true,
      },
    ],
    location: {
      type: String,
      trim: true,
      default: 'Remote',
    },
    employmentType: {
      type: String,
      enum: ['internship', 'full-time'],
      default: 'full-time',
    },
    ctcLpa: {
      type: Number,
      min: 0,
    },
    minCgpa: {
      type: Number,
      min: 0,
      max: 10,
    },
    deadline: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

jobRoleSchema.index({ title: 'text', company: 'text', requiredSkills: 'text' });

export default mongoose.model('JobRole', jobRoleSchema);
