import Bull, { Queue, Job } from 'bull';
import { config } from '../config';
import { logger } from '../utils/logger';
import { prisma } from '../database';
import { SlideService } from '../services/slide.service';
import { PYQService } from '../services/pyq.service';

type JobType = 'SLIDE_PROCESSING' | 'PYQ_PROCESSING' | 'MOCK_GENERATION' | 'TOPIC_EXTRACTION' | 'FLASHCARD_GENERATION';

interface ProcessingJob {
  type: JobType;
  payload: any;
}

let slideQueue: Queue | null = null;
let pyqQueue: Queue | null = null;

// Parse Redis URL for Bull queue options (needed for TLS with Upstash)
const getRedisConfig = () => {
  const redisUrl = config.redis.url;
  if (redisUrl.startsWith('rediss://')) {
    // TLS connection (Upstash)
    return {
      redis: {
        tls: { rejectUnauthorized: false },
      },
    };
  }
  return {};
};

export const initializeJobQueue = async (): Promise<void> => {
  try {
    const redisConfig = getRedisConfig();
    
    // Create queues
    slideQueue = new Bull('slide-processing', config.redis.url, {
      ...redisConfig,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    });

    pyqQueue = new Bull('pyq-processing', config.redis.url, {
      ...redisConfig,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    });

    // Process slide queue
    slideQueue.process(async (job: Job) => {
      const { slideId, filePath } = job.data;
      logger.info(`Processing slide: ${slideId}`);
      
      await updateJobStatus(job.id as string, 'SLIDE_PROCESSING', 'PROCESSING');
      
      try {
        await SlideService.processSlide(slideId, filePath);
        await updateJobStatus(job.id as string, 'SLIDE_PROCESSING', 'COMPLETED');
      } catch (error) {
        await updateJobStatus(job.id as string, 'SLIDE_PROCESSING', 'FAILED', error);
        throw error;
      }
    });

    // Process PYQ queue
    pyqQueue.process(async (job: Job) => {
      const { pyqId, filePath, courseId } = job.data;
      logger.info(`Processing PYQ: ${pyqId}`);
      
      await updateJobStatus(job.id as string, 'PYQ_PROCESSING', 'PROCESSING');
      
      try {
        await PYQService.processPYQ(pyqId, filePath, courseId);
        await updateJobStatus(job.id as string, 'PYQ_PROCESSING', 'COMPLETED');
      } catch (error) {
        await updateJobStatus(job.id as string, 'PYQ_PROCESSING', 'FAILED', error);
        throw error;
      }
    });

    // Event handlers
    slideQueue.on('completed', (job) => {
      logger.info(`Slide processing completed: ${job.id}`);
    });

    slideQueue.on('failed', (job, error) => {
      logger.error(`Slide processing failed: ${job.id}`, error);
    });

    pyqQueue.on('completed', (job) => {
      logger.info(`PYQ processing completed: ${job.id}`);
    });

    pyqQueue.on('failed', (job, error) => {
      logger.error(`PYQ processing failed: ${job.id}`, error);
    });

    logger.info('Job queues initialized');
  } catch (error) {
    logger.warn('Redis connection failed, using synchronous processing:', error);
    // Queues will remain null, and processing will happen synchronously
  }
};

export const addJob = async (type: JobType, payload: any): Promise<string> => {
  let queue: Queue | null = null;
  
  switch (type) {
    case 'SLIDE_PROCESSING':
    case 'TOPIC_EXTRACTION':
      queue = slideQueue;
      break;
    case 'PYQ_PROCESSING':
    case 'MOCK_GENERATION':
    case 'FLASHCARD_GENERATION':
      queue = pyqQueue;
      break;
  }

  if (queue) {
    const job = await queue.add(payload);
    
    // Track job in database
    await prisma.jobQueue.create({
      data: {
        jobId: job.id as string,
        type,
        status: 'PENDING',
        payload,
      },
    });

    return job.id as string;
  } else {
    // Fallback to synchronous processing if Redis is unavailable
    logger.warn(`Processing ${type} synchronously (Redis unavailable)`);
    
    if (type === 'SLIDE_PROCESSING') {
      await SlideService.processSlide(payload.slideId, payload.filePath);
    } else if (type === 'PYQ_PROCESSING') {
      await PYQService.processPYQ(payload.pyqId, payload.filePath, payload.courseId);
    }

    return 'sync-' + Date.now();
  }
};

const updateJobStatus = async (
  jobId: string,
  type: JobType,
  status: 'PROCESSING' | 'COMPLETED' | 'FAILED',
  error?: any
): Promise<void> => {
  try {
    await prisma.jobQueue.update({
      where: { jobId },
      data: {
        status,
        startedAt: status === 'PROCESSING' ? new Date() : undefined,
        completedAt: status === 'COMPLETED' || status === 'FAILED' ? new Date() : undefined,
        error: error?.message || undefined,
      },
    });
  } catch (err) {
    logger.error(`Failed to update job status: ${jobId}`, err);
  }
};

export const getJobStatus = async (jobId: string): Promise<any> => {
  return prisma.jobQueue.findUnique({
    where: { jobId },
  });
};

export const closeQueues = async (): Promise<void> => {
  if (slideQueue) await slideQueue.close();
  if (pyqQueue) await pyqQueue.close();
};
