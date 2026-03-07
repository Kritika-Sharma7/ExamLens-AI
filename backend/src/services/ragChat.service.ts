import { prisma } from '../database';
import { AIService } from './ai.service';
import { logger } from '../utils/logger';

interface ChatMessage {
  role: 'USER' | 'ASSISTANT' | 'SYSTEM';
  content: string;
  timestamp: Date;
  metadata?: {
    sources?: string[];
    confidence?: number;
  };
}

interface ChatResponse {
  message: string;
  sources: { title: string; excerpt: string; slideNumber?: number }[];
  suggestedQuestions: string[];
  confidence: number;
  relatedTopics: string[];
}

interface RAGContext {
  content: string;
  source: string;
  relevanceScore: number;
  documentId?: string;
  slideNumber?: number;
}

export class RAGChatService {
  /**
   * Create or get existing chat session
   */
  static async getOrCreateSession(
    userId: string,
    courseId: string
  ): Promise<{ sessionId: string; messages: ChatMessage[] }> {
    try {
      // Check for active session
      let session = await prisma.chatSession.findFirst({
        where: {
          userId,
          courseId,
          isActive: true
        },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            take: 50
          }
        }
      });

      if (!session) {
        // Create new session
        session = await prisma.chatSession.create({
          data: {
            userId,
            courseId,
            title: `Study Session - ${new Date().toLocaleDateString()}`
          },
          include: {
            messages: true
          }
        });
      }

      const messages: ChatMessage[] = session.messages.map(m => ({
        role: m.role as 'USER' | 'ASSISTANT' | 'SYSTEM',
        content: m.content,
        timestamp: m.createdAt,
        metadata: m.metadata as any
      }));

      return { sessionId: session.id, messages };
    } catch (error) {
      logger.error('Error getting chat session:', error);
      throw error;
    }
  }

  /**
   * Send message and get AI response with RAG
   */
  static async sendMessage(
    sessionId: string,
    userMessage: string,
    courseId: string
  ): Promise<ChatResponse> {
    try {
      // Save user message
      await prisma.chatMessage.create({
        data: {
          sessionId,
          role: 'USER',
          content: userMessage
        }
      });

      // Retrieve relevant context using RAG
      const context = await this.retrieveContext(userMessage, courseId);
      
      // Get conversation history
      const history = await prisma.chatMessage.findMany({
        where: { sessionId },
        orderBy: { createdAt: 'desc' },
        take: 10
      });

      // Generate response
      const response = await this.generateResponse(
        userMessage,
        context,
        history.reverse()
      );

      // Save assistant message
      await prisma.chatMessage.create({
        data: {
          sessionId,
          role: 'ASSISTANT',
          content: response.message,
          sources: JSON.parse(JSON.stringify(response.sources)),
          metadata: JSON.parse(JSON.stringify({
            confidence: response.confidence,
            relatedTopics: response.relatedTopics
          }))
        }
      });

      // Update session
      await prisma.chatSession.update({
        where: { id: sessionId },
        data: {
          updatedAt: new Date()
        }
      });

      return response;
    } catch (error) {
      logger.error('Error sending chat message:', error);
      throw error;
    }
  }

  /**
   * Retrieve relevant context for RAG
   */
  private static async retrieveContext(
    query: string,
    courseId: string
  ): Promise<RAGContext[]> {
    const contexts: RAGContext[] = [];

    try {
      // Get course slides
      const slides = await prisma.slide.findMany({
        where: { courseId },
        include: {
          slideChunks: true
        }
      });

      // Get topics
      const topics = await prisma.extractedTopic.findMany({
        where: { courseId }
      });

      // Simple keyword matching for context retrieval
      // In production, this would use vector embeddings
      const queryTerms = query.toLowerCase().split(/\s+/);

      for (const slide of slides) {
        if (slide.slideChunks) {
          for (const chunk of slide.slideChunks) {
            const chunkText = chunk.content?.toLowerCase() || '';
            const matchScore = queryTerms.filter(term => 
              chunkText.includes(term)
            ).length / queryTerms.length;

            if (matchScore > 0.3) {
              contexts.push({
                content: chunk.content,
                source: `${slide.originalName} - Page ${chunk.pageNumber}`,
                relevanceScore: matchScore,
                documentId: slide.id,
                slideNumber: chunk.pageNumber
              });
            }
          }
        }
      }

      // Add topic information
      for (const topic of topics) {
        const topicName = topic.name.toLowerCase();
        if (queryTerms.some(term => topicName.includes(term))) {
          contexts.push({
            content: `Topic: ${topic.name}. ${topic.description || ''}`,
            source: `Course Topics`,
            relevanceScore: 0.8
          });
        }
      }

      // Sort by relevance and take top 5
      return contexts
        .sort((a, b) => b.relevanceScore - a.relevanceScore)
        .slice(0, 5);
    } catch (error) {
      logger.error('Error retrieving context:', error);
      return [];
    }
  }

  /**
   * Generate AI response using context
   */
  private static async generateResponse(
    query: string,
    context: RAGContext[],
    history: any[]
  ): Promise<ChatResponse> {
    const contextText = context.length > 0
      ? context.map(c => `[${c.source}]: ${c.content}`).join('\n\n')
      : 'No specific course content found. Answering from general knowledge.';

    const historyText = history
      .map(m => `${m.role}: ${m.content}`)
      .join('\n');

    const systemPrompt = `You are an AI study assistant helping students understand their course material.

CONTEXT FROM COURSE MATERIALS:
${contextText}

CONVERSATION HISTORY:
${historyText}

INSTRUCTIONS:
1. Answer based primarily on the provided course context
2. If the context doesn't cover the topic, use general knowledge but mention this
3. Be concise but thorough
4. Suggest follow-up questions for deeper understanding
5. Mention related topics the student might want to explore

Return a JSON object:
{
  "message": "your response",
  "sources": [{"title": "source name", "excerpt": "relevant excerpt", "slideNumber": number or null}],
  "suggestedQuestions": ["question1", "question2", "question3"],
  "confidence": 0-1 (how confident you are based on available context),
  "relatedTopics": ["topic1", "topic2"]
}`;

    try {
      const response = await AIService.chat(systemPrompt, query);
      const parsed = JSON.parse(response);
      
      return {
        message: parsed.message || 'I couldn\'t generate a response. Please try rephrasing your question.',
        sources: parsed.sources || context.map(c => ({
          title: c.source,
          excerpt: c.content.substring(0, 100) + '...',
          slideNumber: c.slideNumber
        })),
        suggestedQuestions: parsed.suggestedQuestions || [
          'Can you explain this in more detail?',
          'What are some examples?',
          'How is this related to the exam?'
        ],
        confidence: parsed.confidence || (context.length > 0 ? 0.7 : 0.4),
        relatedTopics: parsed.relatedTopics || []
      };
    } catch {
      return this.getMockResponse(query, context);
    }
  }

  /**
   * Get chat history for a session
   */
  static async getChatHistory(
    sessionId: string,
    limit: number = 50
  ): Promise<ChatMessage[]> {
    const messages = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' },
      take: limit
    });

    return messages.map(m => ({
      role: m.role as 'USER' | 'ASSISTANT' | 'SYSTEM',
      content: m.content,
      timestamp: m.createdAt,
      metadata: m.metadata as any
    }));
  }

  /**
   * Get all sessions for a user
   */
  static async getUserSessions(
    userId: string,
    courseId?: string
  ): Promise<any[]> {
    return prisma.chatSession.findMany({
      where: {
        userId,
        ...(courseId && { courseId })
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: { messages: true }
        }
      }
    });
  }

  /**
   * Archive a chat session
   */
  static async archiveSession(sessionId: string): Promise<void> {
    await prisma.chatSession.update({
      where: { id: sessionId },
      data: { isActive: false }
    });
  }

  /**
   * Generate summary of chat session
   */
  static async summarizeSession(sessionId: string): Promise<string> {
    const messages = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' }
    });

    if (messages.length === 0) {
      return 'No messages in this session.';
    }

    const conversationText = messages
      .map(m => `${m.role}: ${m.content}`)
      .join('\n');

    const systemPrompt = `Summarize this study session conversation in 2-3 sentences, highlighting the main topics discussed:

${conversationText}`;

    try {
      return await AIService.chat(systemPrompt, 'Summarize');
    } catch {
      return `This session covered ${messages.length} messages about course topics.`;
    }
  }

  /**
   * Export chat for study notes
   */
  static async exportAsStudyNotes(sessionId: string): Promise<string> {
    const messages = await prisma.chatMessage.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'asc' }
    });

    let notes = '# Study Session Notes\n\n';
    notes += `Generated: ${new Date().toLocaleString()}\n\n`;
    notes += '---\n\n';

    for (const message of messages) {
      if (message.role === 'USER') {
        notes += `## Question\n${message.content}\n\n`;
      } else if (message.role === 'ASSISTANT') {
        notes += `### Answer\n${message.content}\n\n`;
        
        const sources = message.sources as any[];
        if (sources?.length > 0) {
          notes += '**Sources:**\n';
          for (const source of sources) {
            notes += `- ${source.title}\n`;
          }
          notes += '\n';
        }
        notes += '---\n\n';
      }
    }

    return notes;
  }

  /**
   * Mock response for fallback
   */
  private static getMockResponse(query: string, context: RAGContext[]): ChatResponse {
    return {
      message: `Based on your course materials, I can help you understand this topic. ${context.length > 0 ? `I found relevant information in: ${context.map(c => c.source).join(', ')}.` : ''} For more detailed explanations, please ensure a valid API key is configured.`,
      sources: context.map(c => ({
        title: c.source,
        excerpt: c.content.substring(0, 100) + '...',
        slideNumber: c.slideNumber
      })),
      suggestedQuestions: [
        'Can you give me an example?',
        'How is this relevant to the exam?',
        'What are the key points I should remember?'
      ],
      confidence: context.length > 0 ? 0.6 : 0.3,
      relatedTopics: []
    };
  }

  /**
   * Quick question without session (stateless)
   */
  static async quickAsk(
    question: string,
    courseId: string
  ): Promise<{ answer: string; sources: string[] }> {
    const context = await this.retrieveContext(question, courseId);
    
    const systemPrompt = `Answer this question briefly based on the course context:

Context:
${context.map(c => c.content).join('\n\n')}

Question: ${question}

Provide a concise answer.`;

    try {
      const answer = await AIService.chat(systemPrompt, question);
      return {
        answer,
        sources: context.map(c => c.source)
      };
    } catch {
      return {
        answer: 'Please configure an API key for AI responses.',
        sources: context.map(c => c.source)
      };
    }
  }
}
