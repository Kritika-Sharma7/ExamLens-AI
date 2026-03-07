import OpenAI from 'openai';
import { config } from '../config';
import { cacheService } from './redis';
import { logger } from '../utils/logger';

interface ExtractedTopic {
  name: string;
  description?: string;
  importanceScore: number;
  subtopics?: string[];
}

interface GeneratedQuestion {
  questionText: string;
  questionType: 'MCQ' | 'SUBJECTIVE' | 'SHORT_ANSWER' | 'LONG_ANSWER';
  marks: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  topicName?: string;
  options?: string[];
  correctAnswer?: string;
  explanation?: string;
}

interface ClassifiedQuestion {
  questionText: string;
  topic: string;
  marks: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
}

// Initialize OpenAI client
const openai = config.openai.apiKey
  ? new OpenAI({ apiKey: config.openai.apiKey })
  : null;

// Log OpenAI initialization status
if (openai) {
  logger.info('OpenAI client initialized successfully');
} else {
  logger.warn('OpenAI API key not configured - using mock responses');
}

export class AIService {
  static async chat(
    systemPrompt: string,
    userPrompt: string,
    cacheKey?: string
  ): Promise<string> {
    // Check cache
    if (cacheKey) {
      const cached = await cacheService.get<string>(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for AI response: ${cacheKey}`);
        return cached;
      }
    }

    if (!openai) {
      logger.warn('OpenAI not configured, returning mock response');
      return this.getMockResponse(systemPrompt);
    }

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
        max_tokens: 4000,
      });

      const content = response.choices[0]?.message?.content || '';

      // Cache response
      if (cacheKey && content) {
        await cacheService.set(cacheKey, content, config.cache.aiResponseTTL);
      }

      return content;
    } catch (error) {
      logger.error('OpenAI API error:', error);
      throw error;
    }
  }

  private static getMockResponse(systemPrompt: string): string {
    // Return mock data for development without API key
    if (systemPrompt.includes('extract topics')) {
      return JSON.stringify({
        topics: [
          {
            name: 'Linear Regression',
            description: 'A statistical method for modeling relationships between variables',
            importance_score: 0.95,
            subtopics: ['Simple Linear Regression', 'Multiple Linear Regression', 'Gradient Descent', 'Cost Function'],
          },
          {
            name: 'Gradient Descent',
            description: 'An optimization algorithm used to minimize the cost function',
            importance_score: 0.90,
            subtopics: ['Learning Rate', 'Convergence', 'Batch vs Stochastic'],
          },
          {
            name: 'Bias vs Variance',
            description: 'The tradeoff between model complexity and generalization',
            importance_score: 0.85,
            subtopics: ['Underfitting', 'Overfitting', 'Model Selection'],
          },
          {
            name: 'Regularization',
            description: 'Techniques to prevent overfitting by adding penalty terms',
            importance_score: 0.80,
            subtopics: ['L1 Regularization', 'L2 Regularization', 'Elastic Net'],
          },
        ],
      });
    }

    if (systemPrompt.includes('generate questions')) {
      return JSON.stringify({
        questions: [
          {
            question_text: 'What is the purpose of the cost function in linear regression?',
            question_type: 'MCQ',
            marks: 2,
            difficulty: 'EASY',
            topic_name: 'Linear Regression',
            options: ['To measure prediction error', 'To increase model complexity', 'To reduce features', 'To normalize data'],
            correct_answer: 'To measure prediction error',
            explanation: 'The cost function measures how well the model predictions match the actual values.',
          },
          {
            question_text: 'Explain the bias-variance tradeoff and its importance in machine learning.',
            question_type: 'LONG_ANSWER',
            marks: 10,
            difficulty: 'MEDIUM',
            topic_name: 'Bias vs Variance',
            explanation: 'The bias-variance tradeoff describes the balance between underfitting and overfitting.',
          },
          {
            question_text: 'What happens when the learning rate in gradient descent is too high?',
            question_type: 'SHORT_ANSWER',
            marks: 5,
            difficulty: 'MEDIUM',
            topic_name: 'Gradient Descent',
            correct_answer: 'The algorithm may overshoot the minimum and fail to converge',
            explanation: 'A high learning rate causes large parameter updates that can skip over optimal values.',
          },
        ],
      });
    }

    if (systemPrompt.includes('visual explanation') || systemPrompt.includes('concept breakdown')) {
      return JSON.stringify({
        explanation: {
          concept: 'Gradient Descent',
          problem_it_solves: 'Finding the optimal parameters that minimize prediction error',
          steps: [
            { step: 1, title: 'Initialize Parameters', description: 'Start with random weights (θ₀, θ₁, ...)' },
            { step: 2, title: 'Compute Predictions', description: 'Calculate ŷ = θ₀ + θ₁x₁ + θ₂x₂ + ...' },
            { step: 3, title: 'Calculate Error', description: 'Compute loss L = (1/2m)Σ(ŷᵢ - yᵢ)²' },
            { step: 4, title: 'Compute Gradients', description: 'Find ∂L/∂θⱼ for each parameter' },
            { step: 5, title: 'Update Parameters', description: 'θⱼ = θⱼ - α × ∂L/∂θⱼ' },
            { step: 6, title: 'Repeat', description: 'Continue until convergence' },
          ],
          key_formulas: [
            { name: 'Cost Function', formula: 'J(θ) = (1/2m)Σ(hθ(xⁱ) - yⁱ)²' },
            { name: 'Gradient', formula: '∂J/∂θⱼ = (1/m)Σ(hθ(xⁱ) - yⁱ)xⱼⁱ' },
            { name: 'Update Rule', formula: 'θⱼ := θⱼ - α∂J/∂θⱼ' },
          ],
          tips: [
            'Use feature scaling for faster convergence',
            'Monitor the cost function to ensure its decreasing',
            'Try different learning rates (0.001, 0.01, 0.1)',
          ],
        },
      });
    }

    if (systemPrompt.includes('study plan') || systemPrompt.includes('revision')) {
      return JSON.stringify({
        study_plan: {
          total_days: 7,
          weak_areas: ['Bias vs Variance', 'Regularization'],
          strong_areas: ['Linear Regression'],
          daily_plan: [
            { day: 1, focus: 'Bias vs Variance', tasks: ['Review lecture notes', 'Practice 5 questions', 'Watch concept video'] },
            { day: 2, focus: 'Regularization', tasks: ['Study L1 and L2 penalties', 'Implement from scratch', 'Compare results'] },
            { day: 3, focus: 'Gradient Descent', tasks: ['Deep dive into optimization', 'Implement batch and stochastic', 'Tune learning rates'] },
            { day: 4, focus: 'Practice Test 1', tasks: ['Take mock test', 'Review wrong answers', 'Note weak concepts'] },
            { day: 5, focus: 'Weak Area Review', tasks: ['Focus on mistakes', 'Re-read relevant slides', 'Practice more questions'] },
            { day: 6, focus: 'Full Syllabus Review', tasks: ['Quick revision of all topics', 'Formula sheet prep', 'Summary notes'] },
            { day: 7, focus: 'Final Practice', tasks: ['Full mock test', 'Time management practice', 'Confidence building'] },
          ],
          recommendations: [
            'Focus 60% of time on weak areas',
            'Practice past year questions daily',
            'Use active recall instead of passive reading',
          ],
        },
      });
    }

    if (systemPrompt.includes('analyze performance') || systemPrompt.includes('feedback')) {
      return JSON.stringify({
        analysis: {
          overall_score: 72,
          grade: 'B',
          topic_performance: [
            { topic: 'Linear Regression', accuracy: 85, status: 'strong' },
            { topic: 'Gradient Descent', accuracy: 70, status: 'moderate' },
            { topic: 'Bias vs Variance', accuracy: 55, status: 'weak' },
            { topic: 'Regularization', accuracy: 60, status: 'weak' },
          ],
          feedback: [
            'Great understanding of core regression concepts',
            'Need more practice with bias-variance tradeoff scenarios',
            'Review regularization techniques and when to apply them',
          ],
          suggested_resources: [
            { topic: 'Bias vs Variance', resource: 'Lecture 4 - Model Selection' },
            { topic: 'Regularization', resource: 'Lecture 7 - Preventing Overfitting' },
          ],
          improvement_areas: ['Mathematical derivations', 'Real-world application examples'],
        },
      });
    }

    return JSON.stringify({ result: 'Mock response' });
  }

  static async extractTopics(content: string, courseId: string): Promise<ExtractedTopic[]> {
    const systemPrompt = `You are an expert at analyzing academic content and extracting key topics.
Your task is to extract topics from lecture slides or educational content.

Return a JSON object with this structure:
{
  "topics": [
    {
      "name": "Topic Name",
      "description": "Brief description of the topic",
      "importance_score": 0.85,
      "subtopics": ["Subtopic 1", "Subtopic 2"]
    }
  ]
}

Rules:
- Extract 3-10 main topics
- importance_score should be between 0 and 1 based on how central the topic is
- Include 2-5 subtopics per main topic
- Be specific and academic in naming`;

    const userPrompt = `Extract the key topics from this educational content:\n\n${content.slice(0, 8000)}`;

    const cacheKey = cacheService.generateKey('ai', 'topics', courseId, this.hashContent(content));
    const response = await this.chat(systemPrompt, userPrompt, cacheKey);

    try {
      const parsed = JSON.parse(response);
      return (parsed.topics || []).map((t: any) => ({
        name: t.name,
        description: t.description,
        importanceScore: t.importance_score || 0.5,
        subtopics: t.subtopics || [],
      }));
    } catch (error) {
      logger.error('Failed to parse AI topics response:', error);
      return [];
    }
  }

  static async generateQuestions(
    topics: string[],
    config: {
      count: number;
      marksPerQuestion: number;
      questionType?: string;
      difficulty?: string;
    }
  ): Promise<GeneratedQuestion[]> {
    const systemPrompt = `You are an expert exam question generator.
Generate exam questions based on given topics.

Return a JSON object with this structure:
{
  "questions": [
    {
      "question_text": "The question text",
      "question_type": "MCQ|SUBJECTIVE|SHORT_ANSWER|LONG_ANSWER",
      "marks": 5,
      "difficulty": "EASY|MEDIUM|HARD",
      "topic_name": "The topic this question covers",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_answer": "Option A",
      "explanation": "Why this is correct"
    }
  ]
}

Rules:
- For MCQ questions, always include 4 options
- Match the specified marks and difficulty level
- Questions should be clear and unambiguous
- Include explanations for answers`;

    const userPrompt = `Generate ${config.count} ${config.difficulty || 'MEDIUM'} difficulty questions worth ${config.marksPerQuestion} marks each.
Question type: ${config.questionType || 'SUBJECTIVE'}
Topics to cover: ${topics.join(', ')}`;

    const response = await this.chat(systemPrompt, userPrompt);

    try {
      const parsed = JSON.parse(response);
      return (parsed.questions || []).map((q: any) => ({
        questionText: q.question_text,
        questionType: q.question_type || 'SUBJECTIVE',
        marks: q.marks || config.marksPerQuestion,
        difficulty: q.difficulty || 'MEDIUM',
        topicName: q.topic_name,
        options: q.options,
        correctAnswer: q.correct_answer,
        explanation: q.explanation,
      }));
    } catch (error) {
      logger.error('Failed to parse AI questions response:', error);
      return [];
    }
  }

  static async classifyQuestions(
    questions: string[],
    availableTopics: string[]
  ): Promise<ClassifiedQuestion[]> {
    const systemPrompt = `You are an expert at analyzing exam questions and classifying them.
Classify each question by topic, estimated marks, and difficulty.

Return a JSON object with this structure:
{
  "classified_questions": [
    {
      "question_text": "Original question text",
      "topic": "The matched topic",
      "marks": 5,
      "difficulty": "EASY|MEDIUM|HARD"
    }
  ]
}

Available topics: ${availableTopics.join(', ')}`;

    const userPrompt = `Classify these questions:\n\n${questions.map((q, i) => `${i + 1}. ${q}`).join('\n\n')}`;

    const response = await this.chat(systemPrompt, userPrompt);

    try {
      const parsed = JSON.parse(response);
      return (parsed.classified_questions || []).map((q: any) => ({
        questionText: q.question_text,
        topic: q.topic,
        marks: q.marks || 5,
        difficulty: q.difficulty || 'MEDIUM',
      }));
    } catch (error) {
      logger.error('Failed to parse AI classification response:', error);
      return [];
    }
  }

  static async summarizeContent(content: string): Promise<string> {
    const systemPrompt = `You are an expert at summarizing academic content.
Create a clear, concise summary that captures key points.

Return a JSON object with this structure:
{
  "summary": "The summary text"
}`;

    const userPrompt = `Summarize this content:\n\n${content.slice(0, 6000)}`;

    const response = await this.chat(systemPrompt, userPrompt);

    try {
      const parsed = JSON.parse(response);
      return parsed.summary || '';
    } catch (error) {
      logger.error('Failed to parse AI summary response:', error);
      return '';
    }
  }

  static async generateFlashcards(
    topic: string,
    content?: string
  ): Promise<Array<{ front: string; back: string }>> {
    const systemPrompt = `You are an expert at creating educational flashcards.
Generate flashcards for learning and revision.

Return a JSON object with this structure:
{
  "flashcards": [
    {
      "front": "Question or term",
      "back": "Answer or definition"
    }
  ]
}

Create 5-10 flashcards that cover key concepts.`;

    const userPrompt = content
      ? `Create flashcards about "${topic}" based on this content:\n\n${content.slice(0, 4000)}`
      : `Create flashcards about "${topic}"`;

    const response = await this.chat(systemPrompt, userPrompt);

    try {
      const parsed = JSON.parse(response);
      return parsed.flashcards || [];
    } catch (error) {
      logger.error('Failed to parse AI flashcards response:', error);
      return [];
    }
  }

  static async getVisualExplanation(topic: string, content?: string): Promise<any> {
    const systemPrompt = `You are an expert educator who creates visual explanation breakdowns.
Create a step-by-step visual breakdown of the concept that's easy to understand.

Return a JSON object with this structure:
{
  "explanation": {
    "concept": "Concept Name",
    "problem_it_solves": "What problem does this solve?",
    "steps": [
      { "step": 1, "title": "Step Title", "description": "What happens in this step" }
    ],
    "key_formulas": [
      { "name": "Formula Name", "formula": "The formula" }
    ],
    "tips": ["Helpful tip 1", "Helpful tip 2"],
    "real_world_example": "A practical example"
  }
}`;

    const userPrompt = content
      ? `Create a visual concept breakdown for "${topic}" based on:\n\n${content.slice(0, 4000)}`
      : `Create a visual concept breakdown for "${topic}"`;

    const response = await this.chat(systemPrompt, userPrompt);

    try {
      const parsed = JSON.parse(response);
      return parsed.explanation || null;
    } catch (error) {
      logger.error('Failed to parse visual explanation response:', error);
      return null;
    }
  }

  static async generateStudyPlan(
    weakTopics: string[],
    strongTopics: string[],
    daysAvailable: number = 7
  ): Promise<any> {
    const systemPrompt = `You are an expert study planner who creates personalized revision schedules.
Create a study plan focused on weak areas while maintaining strong areas.

Return a JSON object with this structure:
{
  "study_plan": {
    "total_days": 7,
    "weak_areas": ["Topic 1"],
    "strong_areas": ["Topic 2"],
    "daily_plan": [
      { "day": 1, "focus": "Topic Name", "tasks": ["Task 1", "Task 2"] }
    ],
    "recommendations": ["Tip 1", "Tip 2"]
  }
}`;

    const userPrompt = `Create a ${daysAvailable}-day study plan.
Weak areas needing focus: ${weakTopics.join(', ')}
Strong areas for quick review: ${strongTopics.join(', ')}`;

    const response = await this.chat(systemPrompt, userPrompt);

    try {
      const parsed = JSON.parse(response);
      return parsed.study_plan || null;
    } catch (error) {
      logger.error('Failed to parse study plan response:', error);
      return null;
    }
  }

  static async analyzePerformance(
    topicScores: Array<{ topic: string; score: number; total: number }>,
    overallScore: number
  ): Promise<any> {
    const systemPrompt = `You are an expert educator analyzing student performance.
Provide detailed feedback and actionable improvement suggestions.

Return a JSON object with this structure:
{
  "analysis": {
    "overall_score": 72,
    "grade": "B",
    "topic_performance": [
      { "topic": "Topic Name", "accuracy": 85, "status": "strong|moderate|weak" }
    ],
    "feedback": ["Feedback point 1"],
    "suggested_resources": [
      { "topic": "Topic", "resource": "What to review" }
    ],
    "improvement_areas": ["Area 1"]
  }
}`;

    const topicDetails = topicScores.map(t => 
      `${t.topic}: ${t.score}/${t.total} (${Math.round(t.score/t.total*100)}%)`
    ).join('\n');

    const userPrompt = `Analyze this test performance:
Overall Score: ${overallScore}%

Topic-wise breakdown:
${topicDetails}`;

    const response = await this.chat(systemPrompt, userPrompt);

    try {
      const parsed = JSON.parse(response);
      return parsed.analysis || null;
    } catch (error) {
      logger.error('Failed to parse performance analysis response:', error);
      return null;
    }
  }

  static async getExamInsights(
    topicFrequency: Array<{ topic: string; count: number }>,
    totalQuestions: number
  ): Promise<any> {
    const systemPrompt = `You are an exam pattern analyst who identifies important topics.
Analyze the topic frequency from past papers and provide exam insights.

Return a JSON object with this structure:
{
  "insights": {
    "high_priority_topics": ["Topic 1", "Topic 2"],
    "medium_priority_topics": ["Topic 3"],
    "low_priority_topics": ["Topic 4"],
    "predictions": ["Prediction 1"],
    "study_recommendations": ["Recommendation 1"]
  }
}`;

    const topicData = topicFrequency.map(t => 
      `${t.topic}: appeared ${t.count} times (${Math.round(t.count/totalQuestions*100)}%)`
    ).join('\n');

    const userPrompt = `Analyze this exam pattern from ${totalQuestions} past paper questions:
${topicData}`;

    const response = await this.chat(systemPrompt, userPrompt);

    try {
      const parsed = JSON.parse(response);
      return parsed.insights || null;
    } catch (error) {
      logger.error('Failed to parse exam insights response:', error);
      return null;
    }
  }

  private static hashContent(content: string): string {
    // Simple hash for cache key
    let hash = 0;
    for (let i = 0; i < Math.min(content.length, 1000); i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }
}
