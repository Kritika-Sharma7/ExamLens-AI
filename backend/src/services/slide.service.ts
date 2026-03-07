import pdf from 'pdf-parse';
import fs from 'fs';
import { prisma } from '../database';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { AIService } from './ai.service';
import { addJob } from '../jobs';
import { logger } from '../utils/logger';

export class SlideService {
  static async uploadSlide(
    courseId: string,
    userId: string,
    file: Express.Multer.File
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

    // Create slide entry
    const slide = await prisma.slide.create({
      data: {
        fileName: file.filename,
        originalName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        courseId,
        status: 'PENDING',
      },
    });

    // Add processing job
    await addJob('SLIDE_PROCESSING', {
      slideId: slide.id,
      filePath: file.path,
      courseId,
    });

    return slide;
  }

  static async processSlide(slideId: string, filePath: string) {
    try {
      // Update status to processing
      await prisma.slide.update({
        where: { id: slideId },
        data: { status: 'PROCESSING' },
      });

      // Read PDF file
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdf(dataBuffer);

      // Update page count
      await prisma.slide.update({
        where: { id: slideId },
        data: { pageCount: data.numpages },
      });

      // Split text into chunks (by pages or sections)
      const chunks = this.splitIntoChunks(data.text, data.numpages);

      // Store chunks
      for (let i = 0; i < chunks.length; i++) {
        await prisma.slideChunk.create({
          data: {
            slideId,
            pageNumber: i + 1,
            content: chunks[i],
          },
        });
      }

      // Extract topics using AI
      const slide = await prisma.slide.findUnique({
        where: { id: slideId },
        include: { course: true },
      });

      if (slide) {
        const topics = await AIService.extractTopics(data.text, slide.courseId);
        
        // Save extracted topics
        for (const topic of topics) {
          const existingTopic = await prisma.extractedTopic.findFirst({
            where: {
              name: topic.name,
              courseId: slide.courseId,
            },
          });

          if (existingTopic) {
            // Update importance score (average with existing)
            await prisma.extractedTopic.update({
              where: { id: existingTopic.id },
              data: {
                importanceScore: (existingTopic.importanceScore + topic.importanceScore) / 2,
              },
            });
          } else {
            const newTopic = await prisma.extractedTopic.create({
              data: {
                name: topic.name,
                description: topic.description,
                importanceScore: topic.importanceScore,
                courseId: slide.courseId,
                slideId,
              },
            });

            // Save subtopics
            for (const subtopic of topic.subtopics || []) {
              await prisma.subtopic.create({
                data: {
                  name: subtopic,
                  topicId: newTopic.id,
                },
              });
            }
          }
        }
      }

      // Update slide status
      await prisma.slide.update({
        where: { id: slideId },
        data: {
          status: 'COMPLETED',
          processedAt: new Date(),
        },
      });

      logger.info(`Slide processed successfully: ${slideId}`);
    } catch (error) {
      logger.error(`Failed to process slide ${slideId}:`, error);
      await prisma.slide.update({
        where: { id: slideId },
        data: { status: 'FAILED' },
      });
      throw error;
    }
  }

  private static splitIntoChunks(text: string, pageCount: number): string[] {
    // Simple chunking strategy - split by estimated page boundaries
    const avgCharsPerPage = Math.ceil(text.length / pageCount);
    const chunks: string[] = [];
    
    for (let i = 0; i < pageCount; i++) {
      const start = i * avgCharsPerPage;
      const end = Math.min((i + 1) * avgCharsPerPage, text.length);
      const chunk = text.slice(start, end).trim();
      if (chunk) {
        chunks.push(chunk);
      }
    }

    return chunks.length > 0 ? chunks : [text];
  }

  static async getSlides(courseId: string, userId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundError('Course not found');
    }

    if (course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this course');
    }

    return prisma.slide.findMany({
      where: { courseId },
      include: {
        _count: {
          select: { topics: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getSlideTopics(slideId: string, userId: string) {
    const slide = await prisma.slide.findUnique({
      where: { id: slideId },
      include: {
        course: true,
        topics: {
          include: {
            subtopics: true,
          },
        },
      },
    });

    if (!slide) {
      throw new NotFoundError('Slide not found');
    }

    if (slide.course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this slide');
    }

    return slide.topics;
  }

  static async deleteSlide(slideId: string, userId: string) {
    const slide = await prisma.slide.findUnique({
      where: { id: slideId },
      include: { course: true },
    });

    if (!slide) {
      throw new NotFoundError('Slide not found');
    }

    if (slide.course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this slide');
    }

    // Delete file
    if (fs.existsSync(slide.filePath)) {
      fs.unlinkSync(slide.filePath);
    }

    // Delete slide (cascades to chunks and topics)
    await prisma.slide.delete({
      where: { id: slideId },
    });
  }

  static async getSlideDetails(slideId: string, userId: string) {
    const slide = await prisma.slide.findUnique({
      where: { id: slideId },
      include: {
        course: true,
        slideChunks: {
          orderBy: { pageNumber: 'asc' },
        },
        topics: {
          include: {
            subtopics: true,
          },
        },
      },
    });

    if (!slide) {
      throw new NotFoundError('Slide not found');
    }

    if (slide.course.userId !== userId) {
      throw new ForbiddenError('You do not have access to this slide');
    }

    return slide;
  }
}
