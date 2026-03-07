import { Request, Response } from 'express';
import { CourseService } from '../services/course.service';
import { asyncHandler } from '../utils/asyncHandler';

export class CourseController {
  static create = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const course = await CourseService.createCourse(userId, req.body);

    res.status(201).json({
      status: 'success',
      message: 'Course created successfully',
      data: { course },
    });
  });

  static getAll = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const courses = await CourseService.getCourses(userId);

    res.json({
      status: 'success',
      data: { courses },
    });
  });

  static getById = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;
    const course = await CourseService.getCourseById(courseId, userId);

    res.json({
      status: 'success',
      data: { course },
    });
  });

  static update = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;
    const course = await CourseService.updateCourse(courseId, userId, req.body);

    res.json({
      status: 'success',
      message: 'Course updated successfully',
      data: { course },
    });
  });

  static delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;
    await CourseService.deleteCourse(courseId, userId);

    res.json({
      status: 'success',
      message: 'Course deleted successfully',
    });
  });

  static getTopics = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;
    const topics = await CourseService.getCourseTopics(courseId, userId);

    res.json({
      status: 'success',
      data: { topics },
    });
  });

  static getAnalytics = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { courseId } = req.params;
    const analytics = await CourseService.getCourseAnalytics(courseId, userId);

    res.json({
      status: 'success',
      data: { analytics },
    });
  });
}
