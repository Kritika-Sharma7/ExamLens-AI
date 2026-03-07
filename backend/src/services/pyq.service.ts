import pdf from 'pdf-parse';
import fs from 'fs';
import { prisma } from '../database';
import { NotFoundError, ForbiddenError, ConflictError } from '../utils/errors';
import { AIService } from './ai.service';
import { addJob } from '../jobs';
import { logger } from '../utils/logger';

export class PYQService {
  static async uploadPYQ(
    courseId: string,
    userId: string,
    file: Express.Multer.File,
    metadata: { year?: number; examType?: string }
  ) {
    // Verify course ownership
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    // Check if PYQ with same name already exists for this course
    const existingPYQ = await prisma.pYQ.findFirst({
      where: {
        courseId,
        originalName: file.originalname,
      },
    });

    if (existingPYQ) {
      throw new ConflictError(`A PYQ with the name "${file.originalname}" already exists in this course`);
    }

    // Create PYQ entry
    const pyq = await prisma.pYQ.create({
      data: {
        fileName: file.filename,
        originalName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        year: metadata.year,
        examType: metadata.examType,
        courseId,
        status: 'PENDING',
      },
    });

    // Add processing job
    await addJob('PYQ_PROCESSING', {
      pyqId: pyq.id,
      filePath: file.path,
      courseId,
    });

    return pyq;
  }

  static async processPYQ(pyqId: string, filePath: string, courseId: string) {
    try {
      // Update status
      await prisma.pYQ.update({
        where: { id: pyqId },
        data: { status: 'PROCESSING' },
      });

      // Read PDF
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdf(dataBuffer);

      // Extract questions from text
      const extractedQuestions = this.extractQuestionsFromText(data.text);

      // Get course topics for classification
      const topics = await prisma.extractedTopic.findMany({
        where: { courseId },
        select: { id: true, name: true },
      });

      const topicNames = topics.map((t) => t.name);

      // Classify questions using AI
      const classifiedQuestions = topicNames.length > 0
        ? await AIService.classifyQuestions(extractedQuestions, topicNames)
        : extractedQuestions.map((q) => ({
            questionText: q,
            topic: 'Uncategorized',
            marks: 5,
            difficulty: 'MEDIUM' as const,
          }));

      // Save questions
      for (let i = 0; i < classifiedQuestions.length; i++) {
        const q = classifiedQuestions[i];
        const matchingTopic = topics.find(
          (t) => t.name.toLowerCase() === q.topic?.toLowerCase()
        );

        await prisma.pYQQuestion.create({
          data: {
            pyqId,
            questionNumber: i + 1,
            questionText: q.questionText,
            marks: q.marks,
            difficulty: q.difficulty,
            topicId: matchingTopic?.id,
          },
        });
      }

      // Update PYQ status
      await prisma.pYQ.update({
        where: { id: pyqId },
        data: {
          status: 'COMPLETED',
          processedAt: new Date(),
        },
      });

      logger.info(`PYQ processed successfully: ${pyqId}`);
    } catch (error) {
      logger.error(`Failed to process PYQ ${pyqId}:`, error);
      await prisma.pYQ.update({
        where: { id: pyqId },
        data: { status: 'FAILED' },
      });
      throw error;
    }
  }

  private static extractQuestionsFromText(text: string): string[] {
    // Simple question extraction patterns
    const patterns = [
      /(?:Q\.?\s*\d+[.):]\s*)(.*?)(?=(?:Q\.?\s*\d+[.):])|\n\n|\z)/gis,
      /(?:\d+[.):]\s*)(.*?)(?=(?:\d+[.):])|\n\n|\z)/gis,
      /(?:Question\s*\d+[.):]\s*)(.*?)(?=(?:Question\s*\d+[.):])|\n\n|\z)/gis,
    ];

    const questions: string[] = [];

    for (const pattern of patterns) {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        const question = match[1]?.trim();
        if (question && question.length > 20 && question.length < 2000) {
          questions.push(question);
        }
      }
      if (questions.length > 0) break;
    }

    // If no questions found, split by paragraphs
    if (questions.length === 0) {
      const paragraphs = text.split(/\n\n+/)
        .filter((p) => p.trim().length > 50 && p.includes('?'));
      questions.push(...paragraphs.slice(0, 20));
    }

    return questions;
  }

  static async getPYQs(courseId: string, userId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    return prisma.pYQ.findMany({
      where: { courseId },
      include: {
        _count: {
          select: { questions: true },
        },
      },
      orderBy: { year: 'desc' },
    });
  }

  static async getPYQQuestions(pyqId: string, userId: string) {
    const pyq = await prisma.pYQ.findUnique({
      where: { id: pyqId },
      include: {
        course: true,
        questions: {
          include: { topic: true },
          orderBy: { questionNumber: 'asc' },
        },
      },
    });

    if (!pyq) {
      throw new NotFoundError('PYQ not found');
    }

    if (pyq.course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this PYQ');
    }

    return pyq;
  }

  static async getPYQAnalysis(courseId: string, userId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    // Get all PYQ questions
    const questions = await prisma.pYQQuestion.findMany({
      where: {
        pyq: { courseId },
      },
      include: {
        topic: true,
        pyq: true,
      },
    });

    // Topic frequency analysis
    const topicFrequency: Record<string, number> = {};
    const yearlyTopics: Record<string, Record<string, number>> = {};
    const difficultyDistribution: Record<string, number> = { EASY: 0, MEDIUM: 0, HARD: 0 };
    const marksDistribution: Record<number, number> = {};

    for (const q of questions) {
      const topicName = q.topic?.name || 'Uncategorized';
      const year = q.pyq.year?.toString() || 'Unknown';

      // Topic frequency
      topicFrequency[topicName] = (topicFrequency[topicName] || 0) + 1;

      // Yearly topics
      if (!yearlyTopics[year]) yearlyTopics[year] = {};
      yearlyTopics[year][topicName] = (yearlyTopics[year][topicName] || 0) + 1;

      // Difficulty
      difficultyDistribution[q.difficulty]++;

      // Marks
      marksDistribution[q.marks] = (marksDistribution[q.marks] || 0) + 1;
    }

    // Sort topics by frequency
    const sortedTopics = Object.entries(topicFrequency)
      .sort((a, b) => b[1] - a[1])
      .map(([topic, count]) => ({ topic, count, percentage: (count / questions.length) * 100 }));

    // Find recurring questions (similar topics appearing in multiple years)
    const recurringTopics = sortedTopics.filter((t) => {
      const yearsWithTopic = Object.keys(yearlyTopics).filter(
        (year) => yearlyTopics[year][t.topic]
      );
      return yearsWithTopic.length >= 2;
    });

    return {
      totalQuestions: questions.length,
      totalPYQs: new Set(questions.map((q) => q.pyqId)).size,
      topicFrequency: sortedTopics,
      yearlyTrend: Object.entries(yearlyTopics)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([year, topics]) => ({
          year,
          topics: Object.entries(topics).map(([topic, count]) => ({ topic, count })),
          total: Object.values(topics).reduce((sum, c) => sum + c, 0),
        })),
      difficultyDistribution,
      marksDistribution: Object.entries(marksDistribution)
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([marks, count]) => ({ marks: Number(marks), count })),
      recurringTopics,
      suggestedFocusTopics: sortedTopics.slice(0, 5).map((t) => t.topic),
    };
  }

  static async deletePYQ(pyqId: string, userId: string) {
    const pyq = await prisma.pYQ.findUnique({
      where: { id: pyqId },
      include: { course: true },
    });

    if (!pyq) {
      throw new NotFoundError('PYQ not found');
    }

    if (pyq.course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this PYQ');
    }

    // Delete file
    if (fs.existsSync(pyq.filePath)) {
      fs.unlinkSync(pyq.filePath);
    }

    // Delete PYQ (cascades to questions)
    await prisma.pYQ.delete({
      where: { id: pyqId },
    });
  }
}
