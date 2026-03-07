import { Request, Response } from 'express';
import { MockTestService } from '../services/mocktest.service';
import { asyncHandler } from '../utils/asyncHandler';

export class MockTestController {
  static generate = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;
    const config = req.body;

    const mockTest = await MockTestService.generateMockTest(courseId, userId, config);

    res.status(201).json({
      status: 'success',
      message: 'Mock test generated successfully',
      data: { mockTest },
    });
  });

  static getAllUserMockTests = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;

    const mockTests = await MockTestService.getAllUserMockTests(userId);

    res.json({
      status: 'success',
      data: { mockTests },
    });
  });

  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;

    const mockTests = await MockTestService.getMockTests(courseId, userId);

    res.json({
      status: 'success',
      data: { mockTests },
    });
  });

  static getById = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { mockTestId } = req.params;

    const mockTest = await MockTestService.getMockTestById(mockTestId, userId);

    res.json({
      status: 'success',
      data: { mockTest },
    });
  });

  static startAttempt = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { mockTestId } = req.params;

    const attempt = await MockTestService.startAttempt(mockTestId, userId);

    res.status(201).json({
      status: 'success',
      message: 'Attempt started',
      data: { attempt },
    });
  });

  static getAttempt = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { attemptId } = req.params;

    const attempt = await MockTestService.getAttempt(attemptId, userId);

    res.json({
      status: 'success',
      data: { attempt },
    });
  });

  static saveResponse = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { attemptId } = req.params;
    const { questionId, answer, isMarkedForReview } = req.body;

    const response = await MockTestService.saveResponse(
      attemptId,
      userId,
      questionId,
      answer,
      isMarkedForReview
    );

    res.json({
      status: 'success',
      data: { response },
    });
  });

  static submitAttempt = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { attemptId } = req.params;
    const { responses } = req.body;

    const result = await MockTestService.submitAttempt(attemptId, userId, responses);

    res.json({
      status: 'success',
      message: 'Test submitted successfully',
      data: { result },
    });
  });

  static getAttemptResults = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { attemptId } = req.params;

    const results = await MockTestService.getAttemptResults(attemptId, userId);

    res.json({
      status: 'success',
      data: { results },
    });
  });

  static getUserAttempts = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.query;

    const attempts = await MockTestService.getUserAttempts(
      userId,
      courseId as string | undefined
    );

    res.json({
      status: 'success',
      data: { attempts },
    });
  });
}
