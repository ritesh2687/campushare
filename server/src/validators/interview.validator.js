import mongoose from 'mongoose';
import { z } from 'zod';

export const startInterviewSchema = z
  .object({
    jobRoleId: z
      .string({ required_error: 'jobRoleId is required' })
      .trim()
      .min(1, 'jobRoleId is required')
      .refine((val) => mongoose.Types.ObjectId.isValid(val), {
        message: 'Invalid jobRoleId format',
      }),
  })
  .strict();

export const submitAnswerSchema = z
  .object({
    answer: z
      .string({ required_error: 'Answer is required' })
      .trim()
      .min(5, 'Answer must be at least 5 characters')
      .max(3000, 'Answer must be at most 3000 characters'),
  })
  .strict();

export const llmEvaluationSchema = z.object({
  score: z.coerce.number().min(0).max(10),
  feedback: z.string().trim().min(1, 'Feedback is required'),
});
