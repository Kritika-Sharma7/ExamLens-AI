import { Request, Response } from 'express';
import { PYQService } from '../services/pyq.service';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequestError } from '../utils/errors';

export class PYQController {
  static upload = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;
    const file = req.file;
    const { year, examType } = req.body;

    if (!file) {
      throw new BadRequestError('No file uploaded');
    }

    const pyq = await PYQService.uploadPYQ(courseId, userId, file, {
      year: year ? parseInt(year, 10) : undefined,
      examType,
    });

    res.status(201).json({
      status: 'success',
      message: 'PYQ uploaded and processing started',
      data: { pyq },
    });
  });

  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;

    const pyqs = await PYQService.getPYQs(courseId, userId);

    res.json({
      status: 'success',
      data: { pyqs },
    });
  });

  static getQuestions = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { pyqId } = req.params;

    const pyq = await PYQService.getPYQQuestions(pyqId, userId);

    res.json({
      status: 'success',
      data: { pyq },
    });
  });

  static getAnalysis = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;

    const analysis = await PYQService.getPYQAnalysis(courseId, userId);

    res.json({
      status: 'success',
      data: { analysis },
    });
  });

  static delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { pyqId } = req.params;

    await PYQService.deletePYQ(pyqId, userId);

    res.json({
      status: 'success',
      message: 'PYQ deleted successfully',
    });
  });
}
