import { Request, Response } from 'express';
import passport from 'passport';
import { AuthService } from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { config } from '../config';

export class AuthController {
  static register = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, name } = req.body;

    const result = await AuthService.register(email, password, name);

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: result,
    });
  });

  static login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const result = await AuthService.login(email, password);

    res.json({
      status: 'success',
      message: 'Login successful',
      data: result,
    });
  });

  static refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    const result = await AuthService.refreshAccessToken(refreshToken);

    res.json({
      status: 'success',
      data: result,
    });
  });

  static logout = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { refreshToken } = req.body;

    if (userId) {
      await AuthService.logout(userId, refreshToken);
    }

    res.json({
      status: 'success',
      message: 'Logged out successfully',
    });
  });

  static getProfile = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;

    const user = await AuthService.getProfile(userId);

    res.json({
      status: 'success',
      data: { user },
    });
  });

  static updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { name, avatar } = req.body;

    const user = await AuthService.updateProfile(userId, { name, avatar });

    res.json({
      status: 'success',
      message: 'Profile updated successfully',
      data: { user },
    });
  });

  static changePassword = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const { currentPassword, newPassword } = req.body;

    await AuthService.changePassword(userId, currentPassword, newPassword);

    res.json({
      status: 'success',
      message: 'Password changed successfully',
    });
  });

  static googleAuth = passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  });

  static googleCallback = asyncHandler(async (req: Request, res: Response) => {
    passport.authenticate('google', { session: false }, async (err: any, user: any) => {
      if (err || !user) {
        return res.redirect(`${config.frontendUrl}/auth/error?message=Authentication failed`);
      }

      try {
        const result = await AuthService.handleGoogleCallback(user);
        
        // Redirect to frontend with tokens
        const params = new URLSearchParams({
          accessToken: result.tokens.accessToken,
          refreshToken: result.tokens.refreshToken,
        });

        res.redirect(`${config.frontendUrl}/auth/callback?${params.toString()}`);
      } catch (error) {
        res.redirect(`${config.frontendUrl}/auth/error?message=Authentication failed`);
      }
    })(req, res);
  });
}
