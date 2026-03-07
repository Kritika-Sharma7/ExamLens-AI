import { prisma } from '../database';
import { NotFoundError, ForbiddenError, BadRequestError } from '../utils/errors';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';

interface MockTestSection {
  name: string;
  questionCount: number;
  marksPerQuestion: number;
  questionType?: 'MCQ' | 'SUBJECTIVE' | 'SHORT_ANSWER' | 'LONG_ANSWER';
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
}

interface MockTestConfig {
  name: string;
  description?: string;
  duration?: number;
  totalMarks?: number;
  sections?: MockTestSection[];
}

export class MockTestService {
  static async generateMockTest(courseId: string, userId: string, config: MockTestConfig) {
    // Verify course ownership
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        extractedTopics: true,
      },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    if (course.extractedTopics.length === 0) {
      throw new BadRequestError('No topics found. Please upload slides first.');
    }

    // Default sections if not provided
    const sections = config.sections || [
      { name: 'Section A - Short Questions', questionCount: 5, marksPerQuestion: 2, questionType: 'SHORT_ANSWER' as const },
      { name: 'Section B - Medium Questions', questionCount: 3, marksPerQuestion: 10, questionType: 'LONG_ANSWER' as const },
      { name: 'Section C - Long Question', questionCount: 1, marksPerQuestion: 20, questionType: 'LONG_ANSWER' as const },
    ];

    // Calculate total marks
    const totalMarks = config.totalMarks || sections.reduce(
      (sum, s) => sum + (s.questionCount * s.marksPerQuestion),
      0
    );

    // Create mock test
    const mockTest = await prisma.mockTest.create({
      data: {
        name: config.name,
        description: config.description,
        duration: config.duration || 60,
        totalMarks,
        courseId,
        isGenerated: true,
      },
    });

    // Get topic names for AI
    const topicNames = course.extractedTopics.map((t) => t.name);

    // Generate questions for each section
    for (let i = 0; i < sections.length; i++) {
      const sectionConfig = sections[i];

      // Create section
      const section = await prisma.mockSection.create({
        data: {
          mockTestId: mockTest.id,
          name: sectionConfig.name,
          order: i,
        },
      });

      // Generate questions using AI
      const questions = await AIService.generateQuestions(topicNames, {
        count: sectionConfig.questionCount,
        marksPerQuestion: sectionConfig.marksPerQuestion,
        questionType: sectionConfig.questionType,
        difficulty: sectionConfig.difficulty,
      });

      // Save questions
      for (let j = 0; j < questions.length; j++) {
        const q = questions[j];
        
        // Find matching topic
        const topic = course.extractedTopics.find(
          (t) => t.name.toLowerCase() === q.topicName?.toLowerCase()
        );

        await prisma.mockQuestion.create({
          data: {
            sectionId: section.id,
            questionText: q.questionText,
            questionType: q.questionType || 'SUBJECTIVE',
            marks: q.marks,
            difficulty: q.difficulty,
            topicId: topic?.id,
            options: q.options ? JSON.stringify(q.options) : undefined,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            order: j,
          },
        });
      }
    }

    // Return complete mock test
    return this.getMockTestById(mockTest.id, userId);
  }

  static async getAllUserMockTests(userId: string) {
    // Get all courses for the user
    const userCourses = await prisma.course.findMany({
      where: { userId },
      select: { id: true },
    });

    const courseIds = userCourses.map((c) => c.id);

    return prisma.mockTest.findMany({
      where: { courseId: { in: courseIds } },
      include: {
        course: {
          select: { id: true, name: true, color: true },
        },
        _count: {
          select: {
            sections: true,
            attempts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getMockTests(courseId: string, userId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    return prisma.mockTest.findMany({
      where: { courseId },
      include: {
        _count: {
          select: {
            sections: true,
            attempts: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getMockTestById(mockTestId: string, userId: string) {
    const mockTest = await prisma.mockTest.findUnique({
      where: { id: mockTestId },
      include: {
        course: true,
        sections: {
          include: {
            questions: {
              include: {
                topic: true,
              },
              orderBy: { order: 'asc' },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!mockTest) {
      throw new NotFoundError('Mock test not found');
    }

    if (mockTest.course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this mock test');
    }

    // Parse options JSON for MCQ questions
    return {
      ...mockTest,
      sections: mockTest.sections.map((section) => ({
        ...section,
        questions: section.questions.map((q) => ({
          ...q,
          options: q.options ? JSON.parse(q.options as string) : null,
        })),
      })),
    };
  }

  static async startAttempt(mockTestId: string, userId: string) {
    const mockTest = await prisma.mockTest.findUnique({
      where: { id: mockTestId },
      include: { course: true },
    });

    if (!mockTest) {
      throw new NotFoundError('Mock test not found');
    }

    if (mockTest.course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this mock test');
    }

    // Check for existing in-progress attempt
    const existingAttempt = await prisma.mockAttempt.findFirst({
      where: {
        mockTestId,
        userId,
        status: 'IN_PROGRESS',
      },
    });

    if (existingAttempt) {
      return existingAttempt;
    }

    // Create new attempt
    return prisma.mockAttempt.create({
      data: {
        mockTestId,
        userId,
        totalMarks: mockTest.totalMarks,
        status: 'IN_PROGRESS',
      },
    });
  }

  static async getAttempt(attemptId: string, userId: string) {
    const attempt = await prisma.mockAttempt.findUnique({
      where: { id: attemptId },
      include: {
        mockTest: {
          include: {
            sections: {
              include: {
                questions: {
                  include: {
                    topic: true,
                  },
                  orderBy: { order: 'asc' },
                },
              },
              orderBy: { order: 'asc' },
            },
          },
        },
        responses: true,
      },
    });

    if (!attempt) {
      throw new NotFoundError('Attempt not found');
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenError('You do not have access to this attempt');
    }

    return {
      ...attempt,
      mockTest: {
        ...attempt.mockTest,
        sections: attempt.mockTest.sections.map((section) => ({
          ...section,
          questions: section.questions.map((q) => ({
            ...q,
            options: q.options ? JSON.parse(q.options as string) : null,
            // Hide correct answer during attempt
            correctAnswer: attempt.status === 'COMPLETED' ? q.correctAnswer : undefined,
            explanation: attempt.status === 'COMPLETED' ? q.explanation : undefined,
          })),
        })),
      },
    };
  }

  static async saveResponse(
    attemptId: string,
    userId: string,
    questionId: string,
    answer?: string,
    isMarkedForReview?: boolean
  ) {
    const attempt = await prisma.mockAttempt.findUnique({
      where: { id: attemptId },
    });

    if (!attempt) {
      throw new NotFoundError('Attempt not found');
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenError('You do not have access to this attempt');
    }

    if (attempt.status !== 'IN_PROGRESS') {
      throw new BadRequestError('Cannot modify a completed attempt');
    }

    // Upsert response
    return prisma.questionResponse.upsert({
      where: {
        attemptId_questionId: {
          attemptId,
          questionId,
        },
      },
      create: {
        attemptId,
        questionId,
        answer,
        isMarkedForReview: isMarkedForReview ?? false,
        answeredAt: answer ? new Date() : undefined,
      },
      update: {
        answer,
        isMarkedForReview: isMarkedForReview ?? undefined,
        answeredAt: answer ? new Date() : undefined,
      },
    });
  }

  static async submitAttempt(
    attemptId: string,
    userId: string,
    responses: Array<{ questionId: string; answer?: string; isMarkedForReview?: boolean }>
  ) {
    const attempt = await prisma.mockAttempt.findUnique({
      where: { id: attemptId },
      include: {
        mockTest: {
          include: {
            sections: {
              include: {
                questions: true,
              },
            },
          },
        },
      },
    });

    if (!attempt) {
      throw new NotFoundError('Attempt not found');
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenError('You do not have access to this attempt');
    }

    if (attempt.status !== 'IN_PROGRESS') {
      throw new BadRequestError('This attempt has already been submitted');
    }

    // Save all responses
    for (const response of responses) {
      await this.saveResponse(attemptId, userId, response.questionId, response.answer, response.isMarkedForReview);
    }

    // Get all questions with correct answers
    const questions = attempt.mockTest.sections.flatMap((s) => s.questions);

    // Calculate score
    let totalScore = 0;
    const updatedResponses = await prisma.questionResponse.findMany({
      where: { attemptId },
    });

    for (const response of updatedResponses) {
      const question = questions.find((q) => q.id === response.questionId);
      if (!question) continue;

      let isCorrect = false;
      let marksAwarded = 0;

      // Check if answer is correct (simple string comparison for MCQ)
      if (question.questionType === 'MCQ' && question.correctAnswer) {
        isCorrect = response.answer?.toLowerCase() === question.correctAnswer.toLowerCase();
        marksAwarded = isCorrect ? question.marks : 0;
      } else if (response.answer) {
        // For subjective questions, give partial marks if answered
        marksAwarded = question.marks * 0.7; // Assume 70% for attempted
        isCorrect = true;
      }

      await prisma.questionResponse.update({
        where: { id: response.id },
        data: { isCorrect, marksAwarded },
      });

      totalScore += marksAwarded;
    }

    // Calculate time taken
    const timeTaken = Math.floor((Date.now() - attempt.startedAt.getTime()) / 1000);

    // Update attempt
    const completedAttempt = await prisma.mockAttempt.update({
      where: { id: attemptId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        score: totalScore,
        timeTaken,
      },
      include: {
        responses: {
          include: {
            question: {
              include: {
                topic: true,
              },
            },
          },
        },
      },
    });

    // Update performance
    await this.updatePerformance(attempt.mockTest.courseId, completedAttempt);

    return completedAttempt;
  }

  private static async updatePerformance(courseId: string, attempt: any) {
    try {
      // Get or create performance record
      let performance = await prisma.performance.findUnique({
        where: { courseId },
      });

      if (!performance) {
        performance = await prisma.performance.create({
          data: { courseId },
        });
      }

      // Update overall performance
      await prisma.performance.update({
        where: { id: performance.id },
        data: {
          totalAttempts: { increment: 1 },
          averageScore: {
            set: (performance.averageScore * performance.totalAttempts + (attempt.score || 0)) /
              (performance.totalAttempts + 1),
          },
          highestScore: Math.max(performance.highestScore, attempt.score || 0),
          lastAttemptAt: new Date(),
        },
      });

      // Update topic-wise performance
      const topicScores = new Map<string, { correct: number; total: number }>();

      for (const response of attempt.responses) {
        if (response.question.topicId) {
          const topicId = response.question.topicId;
          const current = topicScores.get(topicId) || { correct: 0, total: 0 };
          current.total++;
          if (response.isCorrect) current.correct++;
          topicScores.set(topicId, current);
        }
      }

      for (const [topicId, scores] of topicScores) {
        await prisma.topicPerformance.upsert({
          where: {
            performanceId_topicId: {
              performanceId: performance.id,
              topicId,
            },
          },
          create: {
            performanceId: performance.id,
            topicId,
            totalQuestions: scores.total,
            correctAnswers: scores.correct,
            accuracy: scores.total > 0 ? (scores.correct / scores.total) * 100 : 0,
          },
          update: {
            totalQuestions: { increment: scores.total },
            correctAnswers: { increment: scores.correct },
            accuracy: {
              set: 0, // Will be calculated after
            },
          },
        });
      }

      // Recalculate accuracies
      const topicPerfs = await prisma.topicPerformance.findMany({
        where: { performanceId: performance.id },
      });

      for (const tp of topicPerfs) {
        await prisma.topicPerformance.update({
          where: { id: tp.id },
          data: {
            accuracy: tp.totalQuestions > 0 ? (tp.correctAnswers / tp.totalQuestions) * 100 : 0,
          },
        });
      }
    } catch (error) {
      logger.error('Failed to update performance:', error);
    }
  }

  static async getAttemptResults(attemptId: string, userId: string) {
    const attempt = await prisma.mockAttempt.findUnique({
      where: { id: attemptId },
      include: {
        mockTest: true,
        responses: {
          include: {
            question: {
              include: {
                topic: true,
              },
            },
          },
        },
      },
    });

    if (!attempt) {
      throw new NotFoundError('Attempt not found');
    }

    if (attempt.userId !== userId) {
      throw new ForbiddenError('You do not have access to this attempt');
    }

    if (attempt.status !== 'COMPLETED') {
      throw new BadRequestError('Attempt has not been completed yet');
    }

    // Calculate topic-wise performance
    const topicPerformance = new Map<string, { name: string; correct: number; total: number; marks: number; totalMarks: number }>();

    for (const response of attempt.responses) {
      const topicName = response.question.topic?.name || 'Uncategorized';
      const current = topicPerformance.get(topicName) || { name: topicName, correct: 0, total: 0, marks: 0, totalMarks: 0 };
      current.total++;
      current.totalMarks += response.question.marks;
      if (response.isCorrect) {
        current.correct++;
        current.marks += response.marksAwarded || 0;
      }
      topicPerformance.set(topicName, current);
    }

    const topicResults = Array.from(topicPerformance.values()).map((t) => ({
      topic: t.name,
      accuracy: t.total > 0 ? (t.correct / t.total) * 100 : 0,
      correctAnswers: t.correct,
      totalQuestions: t.total,
      marksObtained: t.marks,
      totalMarks: t.totalMarks,
    }));

    // Calculate weak areas
    const weakAreas = topicResults
      .filter((t) => t.accuracy < 50)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 5);

    // Calculate strong areas
    const strongAreas = topicResults
      .filter((t) => t.accuracy >= 70)
      .sort((a, b) => b.accuracy - a.accuracy)
      .slice(0, 5);

    return {
      attempt: {
        id: attempt.id,
        score: attempt.score,
        totalMarks: attempt.totalMarks,
        percentage: attempt.totalMarks ? ((attempt.score || 0) / attempt.totalMarks) * 100 : 0,
        timeTaken: attempt.timeTaken,
        completedAt: attempt.completedAt,
      },
      topicPerformance: topicResults,
      weakAreas,
      strongAreas,
      responses: attempt.responses.map((r) => ({
        questionId: r.questionId,
        questionText: r.question.questionText,
        yourAnswer: r.answer,
        correctAnswer: r.question.correctAnswer,
        isCorrect: r.isCorrect,
        marksAwarded: r.marksAwarded,
        totalMarks: r.question.marks,
        explanation: r.question.explanation,
        topic: r.question.topic?.name,
      })),
    };
  }

  static async getUserAttempts(userId: string, courseId?: string) {
    const where: any = { userId };
    if (courseId) {
      where.mockTest = { courseId };
    }

    return prisma.mockAttempt.findMany({
      where,
      include: {
        mockTest: {
          include: {
            course: true,
          },
        },
      },
      orderBy: { startedAt: 'desc' },
    });
  }
}
