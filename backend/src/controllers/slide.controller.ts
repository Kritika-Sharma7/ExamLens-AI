import { Request, Response } from 'express';
import { SlideService } from '../services/slide.service';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequestError } from '../utils/errors';

export class SlideController {
  static upload = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;
    const file = req.file;

    if (!file) {
      throw new BadRequestError('No file uploaded');
    }

    const slide = await SlideService.uploadSlide(courseId, userId, file);

    res.status(201).json({
      status: 'success',
      message: 'Slide uploaded and processing started',
      data: { slide },
    });
  });

  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;

    const slides = await SlideService.getSlides(courseId, userId);

    res.json({
      status: 'success',
      data: { slides },
    });
  });

  static getDetails = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { slideId } = req.params;

    const slide = await SlideService.getSlideDetails(slideId, userId);

    res.json({
      status: 'success',
      data: { slide },
    });
  });

  static getTopics = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { slideId } = req.params;

    const topics = await SlideService.getSlideTopics(slideId, userId);

    res.json({
      status: 'success',
      data: { topics },
    });
  });

  static delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { slideId } = req.params;

    await SlideService.deleteSlide(slideId, userId);

    res.json({
      status: 'success',
      message: 'Slide deleted successfully',
    });
  });
}
