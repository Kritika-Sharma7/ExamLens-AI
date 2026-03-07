import { z } from 'zod';

// Auth Schemas
export const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    name: z.string().min(2, 'Name must be at least 2 characters'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters').optional(),
    avatar: z.string().url('Invalid avatar URL').optional(),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters'),
  }),
});

// Course Schemas
export const createCourseSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Course name is required'),
    description: z.string().optional(),
    code: z.string().optional(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
    icon: z.string().optional(),
  }),
});

export const updateCourseSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Course name is required').optional(),
    description: z.string().optional(),
    code: z.string().optional(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid color format').optional(),
    icon: z.string().optional(),
  }),
  params: z.object({
    courseId: z.string().uuid('Invalid course ID'),
  }),
});

export const courseIdParamSchema = z.object({
  params: z.object({
    courseId: z.string().uuid('Invalid course ID'),
  }),
});

// Mock Test Schemas
export const generateMockTestSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Test name is required'),
    duration: z.number().min(5, 'Duration must be at least 5 minutes').optional(),
    totalMarks: z.number().min(1, 'Total marks must be positive').optional(),
    sections: z.array(z.object({
      name: z.string().min(1, 'Section name is required'),
      questionCount: z.number().min(1, 'Must have at least 1 question'),
      marksPerQuestion: z.number().min(1, 'Marks must be positive'),
      questionType: z.enum(['MCQ', 'SUBJECTIVE', 'SHORT_ANSWER', 'LONG_ANSWER']).optional(),
      difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
    })).optional(),
  }),
  params: z.object({
    courseId: z.string().uuid('Invalid course ID'),
  }),
});

export const submitMockTestSchema = z.object({
  body: z.object({
    responses: z.array(z.object({
      questionId: z.string().uuid('Invalid question ID'),
      answer: z.string().optional(),
      isMarkedForReview: z.boolean().optional(),
    })),
  }),
  params: z.object({
    attemptId: z.string().uuid('Invalid attempt ID'),
  }),
});

// PYQ Analysis Schemas
export const uploadPyqSchema = z.object({
  body: z.object({
    year: z.number().min(1900).max(2100).optional(),
    examType: z.string().optional(),
  }),
  params: z.object({
    courseId: z.string().uuid('Invalid course ID'),
  }),
});

// Pagination Schema
export const paginationSchema = z.object({
  query: z.object({
    page: z.string().regex(/^\d+$/).transform(Number).optional(),
    limit: z.string().regex(/^\d+$/).transform(Number).optional(),
    sortBy: z.string().optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  }),
});

// Types
export type RegisterInput = z.infer<typeof registerSchema>['body'];
export type LoginInput = z.infer<typeof loginSchema>['body'];
export type CreateCourseInput = z.infer<typeof createCourseSchema>['body'];
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>['body'];
export type GenerateMockTestInput = z.infer<typeof generateMockTestSchema>['body'];
export type SubmitMockTestInput = z.infer<typeof submitMockTestSchema>['body'];
