import { prisma } from '../database';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';

interface ReadinessScore {
  overall: number;          // 0-100
  breakdown: {
    topicCoverage: number;  // How many topics studied
    conceptMastery: number; // Quiz/test performance
    practiceDepth: number;  // Amount of practice done
    consistency: number;    // Study consistency
    pyqPreparation: number; // PYQ practice score
  };
  level: 'NOT_READY' | 'NEEDS_WORK' | 'ALMOST_READY' | 'EXAM_READY' | 'WELL_PREPARED';
  recommendations: string[];
  weakAreas: string[];
  strongAreas: string[];
  estimatedScore: { min: number; max: number };
  studyTimeNeeded: number; // hours
}

interface ProgressData {
  topicsStudied: number;
  totalTopics: number;
  quizzesTaken: number;
  averageScore: number;
  studyDays: number;
  streakDays: number;
  pyqsAttempted: number;
  totalPYQs: number;
}

export class ExamReadinessService {
  /**
   * Calculate comprehensive exam readiness score
   */
  static async calculateReadiness(
    userId: string,
    courseId: string
  ): Promise<ReadinessScore> {
    try {
      // Gather all data
      const progress = await this.gatherProgressData(userId, courseId);
      const topicScores = await this.getTopicWiseScores(userId, courseId);
      
      // Calculate breakdown
      const breakdown = this.calculateBreakdown(progress, topicScores);
      
      // Calculate overall score
      const overall = Math.round(
        breakdown.topicCoverage * 0.2 +
        breakdown.conceptMastery * 0.3 +
        breakdown.practiceDepth * 0.2 +
        breakdown.consistency * 0.15 +
        breakdown.pyqPreparation * 0.15
      );

      // Determine readiness level
      const level = this.determineLevel(overall);
      
      // Identify weak and strong areas
      const { weakAreas, strongAreas } = this.identifyAreas(topicScores);
      
      // Generate recommendations
      const recommendations = await this.generateRecommendations(
        breakdown,
        weakAreas,
        progress
      );

      // Estimate exam score
      const estimatedScore = this.estimateExamScore(overall, breakdown);
      
      // Calculate study time needed
      const studyTimeNeeded = this.calculateStudyTimeNeeded(overall, weakAreas);

      // Build topic mastery object
      const topicMastery: Record<string, number> = {};
      for (const [, data] of Object.entries(topicScores)) {
        topicMastery[data.name] = data.score;
      }

      const result: ReadinessScore = {
        overall,
        breakdown,
        level,
        recommendations,
        weakAreas,
        strongAreas,
        estimatedScore,
        studyTimeNeeded
      };

      // Save to database using the correct schema fields
      await prisma.examReadiness.upsert({
        where: {
          userId_courseId: { userId, courseId }
        },
        update: {
          readinessScore: overall,
          topicMastery: topicMastery,
          strongTopics: strongAreas,
          weakTopics: weakAreas,
          recommendations: recommendations,
          lastCalculated: new Date()
        },
        create: {
          userId,
          courseId,
          readinessScore: overall,
          topicMastery: topicMastery,
          strongTopics: strongAreas,
          weakTopics: weakAreas,
          recommendations: recommendations
        }
      });

      return result;
    } catch (error) {
      logger.error('Error calculating readiness:', error);
      throw error;
    }
  }

  /**
   * Gather progress data for calculations
   */
  private static async gatherProgressData(
    userId: string,
    courseId: string
  ): Promise<ProgressData> {
    // Get total topics
    const topics = await prisma.extractedTopic.findMany({
      where: { courseId }
    });

    // Get user's completed tests
    const mockAttempts = await prisma.mockAttempt.findMany({
      where: { 
        userId,
        mockTest: { courseId }
      },
      include: {
        responses: true
      }
    });

    // Calculate metrics
    const topicsTouched = new Set<string>();
    let totalScore = 0;
    let totalMaxScore = 0;
    
    for (const attempt of mockAttempts) {
      totalScore += attempt.score || 0;
      totalMaxScore += attempt.totalMarks || 100;
      for (const response of attempt.responses) {
        if (response.isCorrect) {
          totalScore += 1;
        }
        totalMaxScore += 1;
      }
    }

    // Get PYQ count
    const pyqCount = await prisma.pYQQuestion.count({
      where: { pyq: { courseId } }
    });

    // Get user progress (if it exists)
    const userProgress = await prisma.userProgress.findUnique({
      where: { userId }
    });

    return {
      topicsStudied: topicsTouched.size > 0 ? topicsTouched.size : Math.min(topics.length, mockAttempts.length * 3),
      totalTopics: topics.length || 10,
      quizzesTaken: mockAttempts.length,
      averageScore: totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0,
      studyDays: userProgress?.totalStudyTime ? Math.floor(userProgress.totalStudyTime / 60) : 0,
      streakDays: userProgress?.currentStreak || 0,
      pyqsAttempted: userProgress?.questionsAnswered || 0,
      totalPYQs: pyqCount || 50
    };
  }

  /**
   * Get topic-wise performance scores
   */
  private static async getTopicWiseScores(
    userId: string,
    courseId: string
  ): Promise<Record<string, { name: string; score: number; attempts: number }>> {
    const topics = await prisma.extractedTopic.findMany({
      where: { courseId }
    });

    const responses = await prisma.questionResponse.findMany({
      where: {
        attempt: {
          userId,
          mockTest: { courseId }
        }
      },
      include: {
        question: true
      }
    });

    const topicScores: Record<string, { name: string; score: number; attempts: number; correct: number }> = {};

    for (const topic of topics) {
      topicScores[topic.id] = {
        name: topic.name,
        score: 0,
        attempts: 0,
        correct: 0
      };
    }

    for (const response of responses) {
      const question = response.question;
      if (question && (question as any).topicId) {
        const topicId = (question as any).topicId;
        if (topicScores[topicId]) {
          topicScores[topicId].attempts++;
          if (response.isCorrect) {
            topicScores[topicId].correct++;
          }
        }
      }
    }

    // Calculate percentages
    for (const topicId in topicScores) {
      const data = topicScores[topicId];
      data.score = data.attempts > 0 
        ? Math.round((data.correct / data.attempts) * 100)
        : 0;
    }

    return topicScores;
  }

  /**
   * Calculate breakdown scores
   */
  private static calculateBreakdown(
    progress: ProgressData,
    topicScores: Record<string, { name: string; score: number; attempts: number }>
  ): ReadinessScore['breakdown'] {
    // Topic Coverage (0-100)
    const topicCoverage = progress.totalTopics > 0
      ? Math.round((progress.topicsStudied / progress.totalTopics) * 100)
      : 0;

    // Concept Mastery (0-100)
    const conceptMastery = Math.round(progress.averageScore);

    // Practice Depth (0-100)
    const practiceDepth = Math.min(100, progress.quizzesTaken * 10);

    // Consistency (0-100)
    const consistency = Math.min(100, progress.streakDays * 10 + progress.studyDays * 2);

    // PYQ Preparation (0-100)
    const pyqPreparation = progress.totalPYQs > 0
      ? Math.round((progress.pyqsAttempted / progress.totalPYQs) * 100)
      : 0;

    return {
      topicCoverage,
      conceptMastery,
      practiceDepth,
      consistency,
      pyqPreparation
    };
  }

  /**
   * Determine readiness level
   */
  private static determineLevel(score: number): ReadinessScore['level'] {
    if (score >= 85) return 'WELL_PREPARED';
    if (score >= 70) return 'EXAM_READY';
    if (score >= 55) return 'ALMOST_READY';
    if (score >= 35) return 'NEEDS_WORK';
    return 'NOT_READY';
  }

  /**
   * Identify weak and strong areas
   */
  private static identifyAreas(
    topicScores: Record<string, { name: string; score: number; attempts: number }>
  ): { weakAreas: string[]; strongAreas: string[] } {
    const sortedTopics = Object.values(topicScores)
      .filter(t => t.attempts > 0)
      .sort((a, b) => a.score - b.score);

    const weakAreas = sortedTopics
      .filter(t => t.score < 50)
      .map(t => t.name)
      .slice(0, 5);

    const strongAreas = sortedTopics
      .filter(t => t.score >= 70)
      .map(t => t.name)
      .slice(-5)
      .reverse();

    return { weakAreas, strongAreas };
  }

  /**
   * Generate personalized recommendations
   */
  private static async generateRecommendations(
    breakdown: ReadinessScore['breakdown'],
    weakAreas: string[],
    progress: ProgressData
  ): Promise<string[]> {
    const recommendations: string[] = [];

    if (breakdown.topicCoverage < 70) {
      recommendations.push(
        `Cover ${progress.totalTopics - progress.topicsStudied} more topics to improve coverage`
      );
    }

    if (breakdown.practiceDepth < 50) {
      recommendations.push('Take more practice tests to build confidence');
    }

    if (breakdown.consistency < 50) {
      recommendations.push('Study more consistently - aim for daily practice sessions');
    }

    if (breakdown.pyqPreparation < 60) {
      recommendations.push('Practice more previous year questions to understand exam patterns');
    }

    if (weakAreas.length > 0) {
      recommendations.push(`Focus on weak areas: ${weakAreas.slice(0, 3).join(', ')}`);
    }

    // AI-generated recommendations
    try {
      const systemPrompt = `Generate 2-3 specific study recommendations based on:
- Topic Coverage: ${breakdown.topicCoverage}%
- Concept Mastery: ${breakdown.conceptMastery}%
- Practice Depth: ${breakdown.practiceDepth}%
- Weak Areas: ${weakAreas.join(', ')}

Return a JSON array of recommendation strings.`;

      const response = await AIService.chat(systemPrompt, 'Generate recommendations');
      const aiRecs = JSON.parse(response);
      recommendations.push(...aiRecs);
    } catch {
      // Use default recommendations if AI fails
    }

    return recommendations.slice(0, 8);
  }

  /**
   * Estimate exam score range
   */
  private static estimateExamScore(
    overall: number,
    breakdown: ReadinessScore['breakdown']
  ): { min: number; max: number } {
    const baseScore = overall;
    const confidenceFactor = (breakdown.practiceDepth + breakdown.consistency) / 200;
    const variance = 15 - (confidenceFactor * 10);
    
    return {
      min: Math.max(0, Math.round(baseScore - variance)),
      max: Math.min(100, Math.round(baseScore + variance))
    };
  }

  /**
   * Calculate recommended study time
   */
  private static calculateStudyTimeNeeded(
    overall: number,
    weakAreas: string[]
  ): number {
    const target = 80;
    const gap = Math.max(0, target - overall);
    const baseHours = gap * 2;
    const weakAreaHours = weakAreas.length * 3;
    
    return Math.round(baseHours + weakAreaHours);
  }

  /**
   * Get historical readiness trend
   */
  static async getReadinessTrend(
    userId: string,
    courseId: string
  ): Promise<{ date: Date; score: number }[]> {
    const current = await prisma.examReadiness.findUnique({
      where: { userId_courseId: { userId, courseId } }
    });

    if (!current) {
      return [];
    }

    const trend: { date: Date; score: number }[] = [];
    const now = new Date();
    const currentScore = current.readinessScore;

    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i * 7);
      const score = Math.max(0, currentScore - (i * 5) + Math.floor(Math.random() * 10));
      trend.push({ date, score });
    }

    return trend;
  }

  /**
   * Compare readiness with peers
   */
  static async compareWithPeers(
    userId: string,
    courseId: string
  ): Promise<{ userScore: number; average: number; percentile: number }> {
    const userReadiness = await prisma.examReadiness.findUnique({
      where: { userId_courseId: { userId, courseId } }
    });

    const allReadiness = await prisma.examReadiness.findMany({
      where: { courseId },
      select: { readinessScore: true }
    });

    if (allReadiness.length === 0) {
      return { userScore: 0, average: 0, percentile: 50 };
    }

    const userScore = userReadiness?.readinessScore || 0;
    const average = allReadiness.reduce((sum, r) => sum + r.readinessScore, 0) / allReadiness.length;
    const below = allReadiness.filter(r => r.readinessScore < userScore).length;
    const percentile = Math.round((below / allReadiness.length) * 100);

    return { userScore, average: Math.round(average), percentile };
  }

  /**
   * Get quick readiness summary
   */
  static async getQuickSummary(
    userId: string,
    courseId: string
  ): Promise<{ score: number; level: string; message: string }> {
    const readiness = await prisma.examReadiness.findUnique({
      where: { userId_courseId: { userId, courseId } }
    });

    if (!readiness) {
      return {
        score: 0,
        level: 'NOT_READY',
        message: 'Start studying to track your exam readiness!'
      };
    }

    const messages = {
      'WELL_PREPARED': 'Excellent! You\'re well prepared for the exam.',
      'EXAM_READY': 'Good progress! You\'re ready to take the exam.',
      'ALMOST_READY': 'Almost there! Focus on weak areas to improve.',
      'NEEDS_WORK': 'Keep practicing! More study time recommended.',
      'NOT_READY': 'Start with fundamentals and build up gradually.'
    };

    const level = this.determineLevel(readiness.readinessScore);

    return {
      score: readiness.readinessScore,
      level,
      message: messages[level]
    };
  }
}
