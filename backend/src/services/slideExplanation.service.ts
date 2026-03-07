import { prisma } from '../database';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';

interface SlideExplanationResult {
  simplified: string;
  analogy: string;
  examTip: string;
  potentialQuestion: string;
  keyPoints?: string[];
  relatedTopics?: string[];
}

interface SlideContent {
  slideId: string;
  pageNumber: number;
  text: string;
  title?: string;
}

export class SlideExplanationService {
  /**
   * Get or generate explanation for a slide
   */
  static async getSlideExplanation(
    slideContent: SlideContent
  ): Promise<SlideExplanationResult> {
    try {
      // Check cache first
      const cached = await prisma.slideExplanation.findUnique({
        where: {
          slideId_pageNumber: {
            slideId: slideContent.slideId,
            pageNumber: slideContent.pageNumber
          }
        }
      });

      if (cached) {
        return cached.explanation as unknown as SlideExplanationResult;
      }

      // Generate new explanation
      const explanation = await this.generateExplanation(slideContent);

      // Save to cache
      await prisma.slideExplanation.create({
        data: {
          slideId: slideContent.slideId,
          pageNumber: slideContent.pageNumber,
          explanation: explanation as any
        }
      });

      return explanation;
    } catch (error) {
      logger.error('Error getting slide explanation:', error);
      throw error;
    }
  }

  /**
   * Generate AI explanation for slide content
   */
  private static async generateExplanation(
    slideContent: SlideContent
  ): Promise<SlideExplanationResult> {
    const systemPrompt = `You are an expert educational content explainer. Analyze the slide content and provide:

1. A simplified explanation that a beginner can understand
2. An analogy to relate the concept to everyday life
3. An exam tip about this topic
4. A potential exam question based on this content
5. List of key points
6. Related topics to explore

Return a JSON object:
{
  "simplified": "explanation for beginners",
  "analogy": "real-world analogy",
  "examTip": "how this might appear in exams",
  "potentialQuestion": "a likely exam question",
  "keyPoints": ["point1", "point2"],
  "relatedTopics": ["topic1", "topic2"]
}`;

    const userPrompt = `Page ${slideContent.pageNumber}${slideContent.title ? `: ${slideContent.title}` : ''}

Content:
${slideContent.text}`;

    try {
      const response = await AIService.chat(systemPrompt, userPrompt);
      return JSON.parse(response);
    } catch {
      // Return default explanation if AI fails
      return {
        simplified: `This slide covers content from page ${slideContent.pageNumber}. Review the material for detailed understanding.`,
        analogy: 'Think of this concept as building blocks that connect to form larger structures.',
        examTip: 'Focus on understanding the core concepts and their applications.',
        potentialQuestion: `Explain the key concepts covered on page ${slideContent.pageNumber}.`,
        keyPoints: ['Review the main points on this slide'],
        relatedTopics: ['Related course topics']
      };
    }
  }

  /**
   * Explain a specific concept from slides
   */
  static async explainConcept(
    concept: string,
    courseId: string
  ): Promise<{ explanation: string; examples: string[]; tips: string[] }> {
    // Get related slide content
    const slideChunks = await prisma.slideChunk.findMany({
      where: {
        slide: { courseId },
        content: { contains: concept, mode: 'insensitive' }
      },
      take: 5
    });

    const context = slideChunks.map(s => s.content).join('\n\n');

    const systemPrompt = `Explain the concept "${concept}" using the following course material context.

Context:
${context || 'No specific context available.'}

Provide:
1. A clear explanation
2. Practical examples
3. Study tips

Return JSON: { "explanation": "...", "examples": ["...", "..."], "tips": ["...", "..."] }`;

    try {
      const response = await AIService.chat(systemPrompt, `Explain: ${concept}`);
      return JSON.parse(response);
    } catch {
      return {
        explanation: `${concept} is an important concept in this course. Review your lecture materials for detailed information.`,
        examples: ['See your course slides for examples'],
        tips: ['Focus on understanding the core definition and its applications']
      };
    }
  }

  /**
   * Generate flashcards from slide content
   */
  static async generateFlashcards(
    slideId: string,
    pageNumber: number,
    count: number = 5
  ): Promise<Array<{ front: string; back: string }>> {
    const slideChunk = await prisma.slideChunk.findFirst({
      where: {
        slideId,
        pageNumber
      }
    });

    if (!slideChunk) {
      return [{ front: 'No content available', back: 'Please select a valid slide' }];
    }

    const systemPrompt = `Create ${count} flashcards from this slide content for effective studying.

Content:
${slideChunk.content}

Return JSON array: [{"front": "question/term", "back": "answer/definition"}, ...]`;

    try {
      const response = await AIService.chat(systemPrompt, 'Generate flashcards');
      return JSON.parse(response);
    } catch {
      return [{
        front: 'What are the key concepts on this slide?',
        back: 'Review the slide content for key concepts and definitions.'
      }];
    }
  }

  /**
   * Generate mind map from slide content
   */
  static async generateMindMap(
    slideId: string,
    pageNumber: number
  ): Promise<{ central: string; branches: Array<{ topic: string; subtopics: string[] }> }> {
    const slideChunk = await prisma.slideChunk.findFirst({
      where: {
        slideId,
        pageNumber
      }
    });

    if (!slideChunk) {
      return { central: 'Slide Content', branches: [] };
    }

    const systemPrompt = `Create a mind map structure from this slide content.

Content:
${slideChunk.content}

Return JSON: { "central": "main topic", "branches": [{"topic": "subtopic", "subtopics": ["detail1", "detail2"]}] }`;

    try {
      const response = await AIService.chat(systemPrompt, 'Generate mind map');
      return JSON.parse(response);
    } catch {
      return {
        central: 'Slide Content',
        branches: [{ topic: 'Key Concepts', subtopics: ['Review slide for details'] }]
      };
    }
  }

  /**
   * Batch generate explanations for multiple slides
   */
  static async batchGenerateExplanations(
    slideId: string,
    pageNumbers: number[]
  ): Promise<Map<number, SlideExplanationResult>> {
    const results = new Map<number, SlideExplanationResult>();

    const slideChunks = await prisma.slideChunk.findMany({
      where: {
        slideId,
        pageNumber: { in: pageNumbers }
      }
    });

    for (const chunk of slideChunks) {
      try {
        const explanation = await this.getSlideExplanation({
          slideId,
          pageNumber: chunk.pageNumber,
          text: chunk.content
        });
        results.set(chunk.pageNumber, explanation);
      } catch (error) {
        logger.error(`Error generating explanation for page ${chunk.pageNumber}:`, error);
      }
    }

    return results;
  }

  /**
   * Clear cached explanation for a slide
   */
  static async clearCache(slideId: string, pageNumber?: number): Promise<void> {
    if (pageNumber !== undefined) {
      await prisma.slideExplanation.delete({
        where: {
          slideId_pageNumber: { slideId, pageNumber }
        }
      }).catch(() => {});
    } else {
      await prisma.slideExplanation.deleteMany({
        where: { slideId }
      });
    }
  }
}
