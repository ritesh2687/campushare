import mongoose from 'mongoose';
import { z } from 'zod';

export const createScanSchema = z.object({
  jobRoleId: z
    .string({ required_error: 'jobRoleId is required' })
    .trim()
    .min(1, 'jobRoleId is required')
    .refine((val) => mongoose.Types.ObjectId.isValid(val), {
      message: 'Invalid jobRoleId format',
    }),
});

export const llmScanOutputSchema = z.object({
  heuristicScore: z.coerce.number().min(0).max(100),
  matchedSkills: z.array(z.string().trim()),
  missingSkills: z.array(z.string().trim()),
  feedback: z.string().trim().min(1, 'Feedback is required'),
});
