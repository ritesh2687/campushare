import mongoose from 'mongoose';

const resumeScanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },
    jobRoleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobRole',
      required: [true, 'Job role is required'],
    },
    fileName: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'completed',
    },
    heuristicScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    matchedSkills: [
      {
        type: String,
        trim: true,
      },
    ],
    missingSkills: [
      {
        type: String,
        trim: true,
      },
    ],
    feedback: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

resumeScanSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('ResumeScan', resumeScanSchema);
