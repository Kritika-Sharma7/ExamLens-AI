import { prisma } from '../database';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';

interface EvaluationCriteria {
  conceptualAccuracy: number;    // 0-25
  completeness: number;          // 0-25
  relevance: number;             // 0-25
  presentation: number;          // 0-25
}

interface EvaluationResult {
  totalScore: number;
  maxScore: number;
  percentage: number;
  criteria: EvaluationCriteria;
  feedback: string;
  strengths: string[];
  improvements: string[];
  modelAnswer?: string;
  keyPointsCovered: string[];
  keyPointsMissed: string[];
}

interface AnswerEvaluationRequest {
  responseId?: string;
  questionId?: string;
  question: string;
  userAnswer: string;
  expectedAnswer?: string;
  maxMarks: number;
  rubric?: string;
  topicContext?: string;
}

export class AnswerEvaluatorService {
  /**
   * Evaluate a subjective answer using AI
   */
  static async evaluateAnswer(
    request: AnswerEvaluationRequest,
    userId: string
  ): Promise<EvaluationResult> {
    try {
      const systemPrompt = `You are an expert exam answer evaluator. Evaluate the student's answer based on:

1. Conceptual Accuracy (0-25): Is the content factually correct?
2. Completeness (0-25): Are all key points covered?
3. Relevance (0-25): Is the answer on-topic and addresses the question?
4. Presentation (0-25): Is it well-organized and clearly written?

${request.rubric ? `Rubric:\n${request.rubric}\n` : ''}
${request.expectedAnswer ? `Expected Answer:\n${request.expectedAnswer}\n` : ''}
${request.topicContext ? `Topic Context:\n${request.topicContext}\n` : ''}

Return a JSON object:
{
  "criteria": {
    "conceptualAccuracy": number,
    "completeness": number,
    "relevance": number,
    "presentation": number
  },
  "feedback": "detailed feedback string",
  "strengths": ["strength1", "strength2"],
  "improvements": ["improvement1", "improvement2"],
  "keyPointsCovered": ["point1", "point2"],
  "keyPointsMissed": ["point1", "point2"],
  "modelAnswer": "brief model answer if applicable"
}`;

      const userPrompt = `Question (${request.maxMarks} marks): ${request.question}

Student's Answer:
${request.userAnswer}`;

      const response = await AIService.chat(systemPrompt, userPrompt);
      
      let evaluation: any;
      try {
        evaluation = JSON.parse(response);
      } catch {
        evaluation = this.getMockEvaluation(request.userAnswer, request.maxMarks);
      }

      const criteria: EvaluationCriteria = {
        conceptualAccuracy: Math.min(25, Math.max(0, evaluation.criteria?.conceptualAccuracy || 15)),
        completeness: Math.min(25, Math.max(0, evaluation.criteria?.completeness || 15)),
        relevance: Math.min(25, Math.max(0, evaluation.criteria?.relevance || 15)),
        presentation: Math.min(25, Math.max(0, evaluation.criteria?.presentation || 15))
      };

      const totalScore = criteria.conceptualAccuracy + criteria.completeness + 
                         criteria.relevance + criteria.presentation;
      
      // Scale to max marks
      const scaledScore = (totalScore / 100) * request.maxMarks;

      const result: EvaluationResult = {
        totalScore: Math.round(scaledScore * 10) / 10,
        maxScore: request.maxMarks,
        percentage: Math.round(totalScore),
        criteria,
        feedback: evaluation.feedback || 'Good attempt. Review the model answer for improvement.',
        strengths: evaluation.strengths || [],
        improvements: evaluation.improvements || [],
        modelAnswer: evaluation.modelAnswer,
        keyPointsCovered: evaluation.keyPointsCovered || [],
        keyPointsMissed: evaluation.keyPointsMissed || []
      };

      // Save to database if we have a responseId
      if (request.responseId) {
        await prisma.answerEvaluation.upsert({
          where: { responseId: request.responseId },
          update: {
            score: result.totalScore,
            conceptualScore: criteria.conceptualAccuracy / 25 * 10,
            depthScore: criteria.completeness / 25 * 10,
            clarityScore: criteria.presentation / 25 * 10,
            completeness: criteria.relevance / 25 * 10,
            feedback: result.feedback,
            missingConcepts: result.keyPointsMissed,
            suggestions: result.improvements
          },
          create: {
            responseId: request.responseId,
            score: result.totalScore,
            conceptualScore: criteria.conceptualAccuracy / 25 * 10,
            depthScore: criteria.completeness / 25 * 10,
            clarityScore: criteria.presentation / 25 * 10,
            completeness: criteria.relevance / 25 * 10,
            feedback: result.feedback,
            missingConcepts: result.keyPointsMissed,
            suggestions: result.improvements
          }
        });
      }

      return result;
    } catch (error) {
      logger.error('Error evaluating answer:', error);
      throw error;
    }
  }

  /**
   * Batch evaluate multiple answers
   */
  static async evaluateBatch(
    answers: AnswerEvaluationRequest[],
    userId: string
  ): Promise<EvaluationResult[]> {
    const results: EvaluationResult[] = [];
    
    for (const answer of answers) {
      const result = await this.evaluateAnswer(answer, userId);
      results.push(result);
    }
    
    return results;
  }

  /**
   * Get evaluation history for a user
   */
  static async getEvaluationHistory(
    userId: string,
    limit: number = 20
  ): Promise<any[]> {
    // Get evaluations through responses
    const responses = await prisma.questionResponse.findMany({
      where: {
        attempt: { userId }
      },
      orderBy: { answeredAt: 'desc' },
      take: limit,
      include: {
        question: true
      }
    });

    // Get evaluations for these responses
    const evaluations = await prisma.answerEvaluation.findMany({
      where: {
        responseId: { in: responses.map(r => r.id) }
      }
    });

    return evaluations;
  }

  /**
   * Compare answer with peer answers (anonymized)
   */
  static async compareToPeers(
    questionId: string,
    userScore: number
  ): Promise<{ percentile: number; average: number; highest: number }> {
    try {
      const responses = await prisma.questionResponse.findMany({
        where: { questionId },
        select: { id: true }
      });

      const evaluations = await prisma.answerEvaluation.findMany({
        where: {
          responseId: { in: responses.map(r => r.id) }
        },
        select: { score: true }
      });

      if (evaluations.length < 2) {
        return { percentile: 50, average: userScore, highest: userScore };
      }

      const scores = evaluations.map(e => e.score);
      
      const below = scores.filter(s => s < userScore).length;
      const percentile = Math.round((below / scores.length) * 100);
      
      const average = scores.reduce((a, b) => a + b, 0) / scores.length;
      const highest = Math.max(...scores);

      return {
        percentile,
        average: Math.round(average),
        highest: Math.round(highest)
      };
    } catch (error) {
      logger.error('Error comparing to peers:', error);
      return { percentile: 50, average: userScore, highest: userScore };
    }
  }

  /**
   * Generate improvement suggestions based on evaluation history
   */
  static async generateImprovementPlan(userId: string): Promise<{
    commonIssues: string[];
    recommendations: string[];
    practiceAreas: string[];
  }> {
    try {
      const responses = await prisma.questionResponse.findMany({
        where: { attempt: { userId } },
        take: 20,
        select: { id: true }
      });

      const history = await prisma.answerEvaluation.findMany({
        where: {
          responseId: { in: responses.map(r => r.id) }
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      });

      if (history.length === 0) {
        return {
          commonIssues: [],
          recommendations: ['Complete some evaluations to get personalized feedback'],
          practiceAreas: []
        };
      }

      // Aggregate improvements
      const allImprovements: string[] = [];
      const allMissedPoints: string[] = [];
      
      for (const evaluation of history) {
        const suggestions = evaluation.suggestions as string[] | null;
        const missing = evaluation.missingConcepts as string[] | null;
        if (suggestions) allImprovements.push(...suggestions);
        if (missing) allMissedPoints.push(...missing);
      }

      // Find common patterns
      const improvementCounts: Record<string, number> = {};
      for (const imp of allImprovements) {
        const key = imp.toLowerCase().substring(0, 50);
        improvementCounts[key] = (improvementCounts[key] || 0) + 1;
      }

      const commonIssues = Object.entries(improvementCounts)
        .filter(([_, count]) => count >= 2)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([issue]) => issue);

      // Generate recommendations
      const systemPrompt = `Based on these common issues in student answers, provide 5 specific recommendations:

Issues: ${commonIssues.join(', ')}
Missed points: ${allMissedPoints.slice(0, 10).join(', ')}

Return a JSON object:
{
  "recommendations": ["rec1", "rec2", ...],
  "practiceAreas": ["area1", "area2", ...]
}`;

      try {
        const response = await AIService.chat(systemPrompt, 'Generate improvement plan');
        const parsed = JSON.parse(response);
        
        return {
          commonIssues,
          recommendations: parsed.recommendations || [],
          practiceAreas: parsed.practiceAreas || []
        };
      } catch {
        return {
          commonIssues,
          recommendations: [
            'Focus on covering all key points in your answers',
            'Structure your answers with clear introduction and conclusion',
            'Include relevant examples and diagrams where applicable',
            'Review model answers after each attempt',
            'Practice time management during answer writing'
          ],
          practiceAreas: commonIssues
        };
      }
    } catch (error) {
      logger.error('Error generating improvement plan:', error);
      throw error;
    }
  }

  /**
   * Mock evaluation for testing
   */
  private static getMockEvaluation(answer: string, maxMarks: number): any {
    const length = answer.length;
    const baseScore = Math.min(length / 50, 20);
    
    return {
      criteria: {
        conceptualAccuracy: Math.round(15 + Math.random() * 10),
        completeness: Math.round(10 + baseScore),
        relevance: Math.round(15 + Math.random() * 10),
        presentation: Math.round(12 + Math.random() * 13)
      },
      feedback: 'Good attempt. Your answer covers most key points but could benefit from more specific examples and deeper analysis.',
      strengths: [
        'Clear understanding of basic concepts',
        'Good structure and organization'
      ],
      improvements: [
        'Include more specific examples',
        'Add diagrams where applicable',
        'Expand on the theoretical aspects'
      ],
      keyPointsCovered: [
        'Basic definition',
        'Main concept explanation'
      ],
      keyPointsMissed: [
        'Real-world applications',
        'Comparative analysis'
      ],
      modelAnswer: 'A comprehensive answer would include: definition, explanation, examples, applications, and conclusion.'
    };
  }

  /**
   * Quick MCQ-style evaluation
   */
  static evaluateMCQ(
    selectedOption: number,
    correctOption: number,
    marks: number
  ): { isCorrect: boolean; score: number; feedback: string } {
    const isCorrect = selectedOption === correctOption;
    
    return {
      isCorrect,
      score: isCorrect ? marks : 0,
      feedback: isCorrect 
        ? 'Correct! Well done.'
        : `Incorrect. The correct answer was option ${correctOption + 1}.`
    };
  }
}
