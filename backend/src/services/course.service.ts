import { prisma } from '../database';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { cacheService } from './redis';
import { config } from '../config';

export interface CreateCourseData {
  name: string;
  description?: string;
  code?: string;
  color?: string;
  icon?: string;
}

export class CourseService {
  static async createCourse(userId: string, data: CreateCourseData) {
    const course = await prisma.course.create({
      data: {
        ...data,
        userId,
      },
      include: {
        _count: {
          select: {
            slides: true,
            pyqs: true,
            mockTests: true,
          },
        },
      },
    });

    // Clear user courses cache
    await cacheService.del(cacheService.generateKey('courses', userId));

    return course;
  }

  static async getCourses(userId: string) {
    // Check cache
    const cacheKey = cacheService.generateKey('courses', userId);
    const cached = await cacheService.get<any[]>(cacheKey);
    
    if (cached) {
      return cached;
    }

    const courses = await prisma.course.findMany({
      where: { userId },
      include: {
        _count: {
          select: {
            slides: true,
            extractedTopics: true,
            pyqs: true,
            mockTests: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Cache results
    await cacheService.set(cacheKey, courses, config.cache.topicsTTL);

    return courses;
  }

  static async getCourseById(courseId: string, userId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        slides: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        extractedTopics: {
          orderBy: { importanceScore: 'desc' },
          take: 10,
          include: {
            subtopics: true,
          },
        },
        pyqs: {
          orderBy: { year: 'desc' },
          take: 5,
        },
        mockTests: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        performance: {
          include: {
            topicPerformances: {
              include: {
                topic: true,
              },
            },
          },
        },
        _count: {
          select: {
            slides: true,
            extractedTopics: true,
            pyqs: true,
            mockTests: true,
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    return course;
  }

  static async updateCourse(courseId: string, userId: string, data: Partial<CreateCourseData>) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    const updated = await prisma.course.update({
      where: { id: courseId },
      data,
      include: {
        _count: {
          select: {
            slides: true,
            extractedTopics: true,
            pyqs: true,
            mockTests: true,
          },
        },
      },
    });

    // Clear cache
    await cacheService.del(cacheService.generateKey('courses', userId));
    await cacheService.del(cacheService.generateKey('course', courseId));

    return updated;
  }

  static async deleteCourse(courseId: string, userId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    await prisma.course.delete({
      where: { id: courseId },
    });

    // Clear cache
    await cacheService.del(cacheService.generateKey('courses', userId));
    await cacheService.del(cacheService.generateKey('course', courseId));
  }

  static async getCourseTopics(courseId: string, userId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    const topics = await prisma.extractedTopic.findMany({
      where: { courseId },
      include: {
        subtopics: true,
        relatedTo: {
          include: {
            toTopic: {
              select: {
                id: true,
                name: true,
                importanceScore: true,
              },
            },
          },
        },
      },
      orderBy: { importanceScore: 'desc' },
    });

    return topics;
  }

  static async getCourseAnalytics(courseId: string, userId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    // Get topic distribution
    const topics = await prisma.extractedTopic.findMany({
      where: { courseId },
      select: {
        id: true,
        name: true,
        importanceScore: true,
        _count: {
          select: {
            pyqQuestions: true,
          },
        },
      },
      orderBy: { importanceScore: 'desc' },
    });

    // Get PYQ analysis
    const pyqQuestions = await prisma.pYQQuestion.findMany({
      where: {
        pyq: { courseId },
      },
      include: {
        topic: true,
        pyq: true,
      },
    });

    // Topic frequency
    const topicFrequency = topics.map((topic) => ({
      topic: topic.name,
      frequency: topic._count.pyqQuestions,
      importance: topic.importanceScore,
    }));

    // Difficulty distribution
    const difficultyDistribution = {
      EASY: pyqQuestions.filter((q) => q.difficulty === 'EASY').length,
      MEDIUM: pyqQuestions.filter((q) => q.difficulty === 'MEDIUM').length,
      HARD: pyqQuestions.filter((q) => q.difficulty === 'HARD').length,
    };

    // Marks distribution
    const marksDistribution = pyqQuestions.reduce((acc, q) => {
      const marks = q.marks.toString();
      acc[marks] = (acc[marks] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Year-wise trend
    const yearlyTrend = pyqQuestions.reduce((acc, q) => {
      const year = q.pyq.year?.toString() || 'Unknown';
      if (!acc[year]) {
        acc[year] = { total: 0, topics: {} as Record<string, number> };
      }
      acc[year].total++;
      if (q.topic) {
        acc[year].topics[q.topic.name] = (acc[year].topics[q.topic.name] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, { total: number; topics: Record<string, number> }>);

    return {
      topicFrequency,
      difficultyDistribution,
      marksDistribution,
      yearlyTrend,
      totalTopics: topics.length,
      totalQuestions: pyqQuestions.length,
    };
  }
}
