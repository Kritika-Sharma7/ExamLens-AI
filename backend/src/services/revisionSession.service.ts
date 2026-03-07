import { prisma } from '../database';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';
import { RevisionMode } from '@prisma/client';

interface RevisionQuestion {
  id: string;
  question: string;
  options?: string[];
  correctAnswer?: string;
  topicId: string;
  topicName: string;
}

interface SessionResult {
  sessionId: string;
  mode: RevisionMode;
  duration: number;
  questions: RevisionQuestion[];
  topics: string[];
}

interface SessionCompletion {
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  topicsReviewed: string[];
  timeSpent: number;
}

export class RevisionSessionService {
  /**
   * Create a new revision session
   */
  static async createSession(
    userId: string,
    courseId: string,
    mode: RevisionMode,
    topicIds?: string[]
  ): Promise<SessionResult> {
    try {
      // Determine duration based on mode
      const duration = mode === 'QUICK_5' ? 5 : mode === 'MEDIUM_10' ? 10 : 30;
      
      // Get topics to review
      const topics = await prisma.extractedTopic.findMany({
        where: {
          courseId,
          ...(topicIds?.length && { id: { in: topicIds } })
        },
        take: mode === 'QUICK_5' ? 3 : mode === 'MEDIUM_10' ? 5 : 10
      });

      if (topics.length === 0) {
        throw new Error('No topics found for this course');
      }

      // Generate quick questions for each topic
      const questions = await this.generateQuickQuestions(topics, duration);

      // Create session
      const session = await prisma.revisionSession.create({
        data: {
          userId,
          courseId,
          mode,
          duration,
          topics: topics.map(t => ({ id: t.id, name: t.name })),
          questions: questions
        }
      });

      return {
        sessionId: session.id,
        mode,
        duration,
        questions: questions.map(q => ({
          id: q.id,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          topicId: q.topicId,
          topicName: q.topicName
        })),
        topics: topics.map(t => t.name)
      };
    } catch (error) {
      logger.error('Error creating revision session:', error);
      throw error;
    }
  }

  /**
   * Generate quick revision questions
   */
  private static async generateQuickQuestions(
    topics: Array<{ id: string; name: string; description?: string | null }>,
    duration: number
  ): Promise<any[]> {
    const questions: any[] = [];
    const questionsPerTopic = Math.ceil(duration / topics.length);

    for (const topic of topics) {
      // Try to get existing PYQ questions
      const existingQuestions = await prisma.pYQQuestion.findMany({
        where: { topicId: topic.id },
        take: questionsPerTopic,
        include: { topic: true }
      });

      if (existingQuestions.length > 0) {
        questions.push(...existingQuestions.map((q, idx) => ({
          id: `${topic.id}-q-${idx}`,
          question: q.questionText,
          topicId: topic.id,
          topicName: topic.name,
          explanation: q.explanation
        })));
      } else {
        // Generate AI questions
        const aiQuestions = await this.generateAIQuestions(topic, questionsPerTopic);
        questions.push(...aiQuestions);
      }
    }

    return questions.slice(0, duration);
  }

  /**
   * Generate questions using AI
   */
  private static async generateAIQuestions(
    topic: { id: string; name: string; description?: string | null },
    count: number
  ): Promise<any[]> {
    const systemPrompt = `Generate ${count} quick revision questions about "${topic.name}".
${topic.description ? `Description: ${topic.description}` : ''}

Return a JSON array:
[
  {
    "question": "question text",
    "options": ["A", "B", "C", "D"] (optional for MCQ),
    "correctAnswer": "correct answer or option"
  }
]

Make questions concise and suitable for quick revision.`;

    try {
      const response = await AIService.chat(systemPrompt, 'Generate questions');
      const parsed = JSON.parse(response);
      
      return parsed.map((q: any, idx: number) => ({
        id: `${topic.id}-ai-${idx}`,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        topicId: topic.id,
        topicName: topic.name
      }));
    } catch {
      return [{
        id: `${topic.id}-default`,
        question: `Explain the key concepts of ${topic.name}`,
        topicId: topic.id,
        topicName: topic.name
      }];
    }
  }

  /**
   * Complete a revision session
   */
  static async completeSession(
    sessionId: string,
    answers: Array<{ questionId: string; answer: string; isCorrect: boolean }>
  ): Promise<SessionCompletion> {
    try {
      const session = await prisma.revisionSession.findUnique({
        where: { id: sessionId }
      });

      if (!session) {
        throw new Error('Session not found');
      }

      const correctCount = answers.filter(a => a.isCorrect).length;
      const totalCount = answers.length;
      const score = totalCount > 0 ? (correctCount / totalCount) * 100 : 0;

      const topics = session.topics as any[];
      const topicsReviewed = topics.map((t: any) => t.name);

      // Update session
      await prisma.revisionSession.update({
        where: { id: sessionId },
        data: {
          completed: true,
          score,
          completedAt: new Date()
        }
      });

      return {
        score,
        totalQuestions: totalCount,
        correctAnswers: correctCount,
        topicsReviewed,
        timeSpent: session.duration
      };
    } catch (error) {
      logger.error('Error completing session:', error);
      throw error;
    }
  }

  /**
   * Get user's revision history
   */
  static async getUserHistory(
    userId: string,
    courseId?: string
  ): Promise<any[]> {
    return prisma.revisionSession.findMany({
      where: {
        userId,
        completed: true,
        ...(courseId && { courseId })
      },
      orderBy: { startedAt: 'desc' },
      take: 20
    });
  }

  /**
   * Get recommended topics for revision
   */
  static async getRecommendedTopics(
    userId: string,
    courseId: string
  ): Promise<Array<{ id: string; name: string; reason: string }>> {
    // Get recent test performance
    const attempts = await prisma.mockAttempt.findMany({
      where: {
        userId,
        mockTest: { courseId }
      },
      include: {
        responses: {
          include: { question: true }
        }
      },
      take: 5,
      orderBy: { completedAt: 'desc' }
    });

    // Calculate topic performance
    const topicScores: Record<string, { correct: number; total: number; name: string }> = {};

    for (const attempt of attempts) {
      for (const response of attempt.responses) {
        const question = response.question;
        if (question && (question as any).topicId) {
          const topicId = (question as any).topicId;
          if (!topicScores[topicId]) {
            topicScores[topicId] = { correct: 0, total: 0, name: '' };
          }
          topicScores[topicId].total++;
          if (response.isCorrect) {
            topicScores[topicId].correct++;
          }
        }
      }
    }

    // Get topic names
    const topics = await prisma.extractedTopic.findMany({
      where: { courseId }
    });

    for (const topic of topics) {
      if (topicScores[topic.id]) {
        topicScores[topic.id].name = topic.name;
      }
    }

    // Sort by weakness and return top 5
    return Object.entries(topicScores)
      .sort(([, a], [, b]) => {
        const scoreA = a.total > 0 ? a.correct / a.total : 0;
        const scoreB = b.total > 0 ? b.correct / b.total : 0;
        return scoreA - scoreB;
      })
      .slice(0, 5)
      .map(([id, data]) => ({
        id,
        name: data.name || 'Unknown Topic',
        reason: `${Math.round((data.correct / data.total) * 100)}% correct in recent tests`
      }));
  }

  /**
   * Get session details
   */
  static async getSession(sessionId: string): Promise<any> {
    return prisma.revisionSession.findUnique({
      where: { id: sessionId }
    });
  }
}
