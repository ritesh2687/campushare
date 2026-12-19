import { z } from 'zod';

export const createJobSchema = z
  .object({
    title: z
      .string({ required_error: 'Job title is required' })
      .trim()
      .min(2, 'Job title must be at least 2 characters')
      .max(120, 'Job title must be at most 120 characters'),
    company: z
      .string({ required_error: 'Company name is required' })
      .trim()
      .min(2, 'Company name must be at least 2 characters')
      .max(120, 'Company name must be at most 120 characters'),
    description: z
      .string({ required_error: 'Job description is required' })
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(5000, 'Description must be at most 5000 characters'),
    requiredSkills: z
      .array(
        z.string().trim().min(1, 'Skill cannot be empty').max(60, 'Skill too long')
      )
      .min(1, 'At least one required skill must be specified')
      .max(30, 'Too many required skills'),
    location: z.string().trim().max(120).optional(),
    employmentType: z.enum(['internship', 'full-time']).optional(),
    ctcLpa: z.coerce.number().min(0).max(500).optional(),
    minCgpa: z.coerce.number().min(0).max(10).optional(),
    deadline: z.string().trim().max(40).optional(),
  })
  .strict();

export const updateJobSchema = createJobSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const jobQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional().default(''),
  sortBy: z
    .enum(['createdAt', 'title', 'company', 'ctcLpa', 'minCgpa'])
    .optional()
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});
