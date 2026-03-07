import bcrypt from 'bcryptjs';
import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../database';
import { config } from '../config';
import { BadRequestError, UnauthorizedError, ConflictError } from '../utils/errors';
import { logger } from '../utils/logger';

interface TokenPayload {
  userId: string;
  email: string;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface UserResponse {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  provider: string;
  isVerified: boolean;
  createdAt: Date;
}

export class AuthService {
  private static generateAccessToken(payload: TokenPayload): string {
    const secret: Secret = config.jwt.secret;
    return jwt.sign(payload, secret, {
      expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  private static generateRefreshToken(): string {
    return uuidv4();
  }

  private static async saveRefreshToken(userId: string, token: string): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

    await prisma.refreshToken.create({
      data: {
        token,
        userId,
        expiresAt,
      },
    });
  }

  private static formatUserResponse(user: any): UserResponse {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      provider: user.provider,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
    };
  }

  static async register(
    email: string,
    password: string,
    name: string
  ): Promise<{ user: UserResponse; tokens: AuthTokens }> {
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        provider: 'LOCAL',
      },
    });

    logger.info(`New user registered: ${email}`);

    // Generate tokens
    const accessToken = this.generateAccessToken({ userId: user.id, email: user.email });
    const refreshToken = this.generateRefreshToken();

    // Save refresh token
    await this.saveRefreshToken(user.id, refreshToken);

    return {
      user: this.formatUserResponse(user),
      tokens: { accessToken, refreshToken },
    };
  }

  static async login(
    email: string,
    password: string
  ): Promise<{ user: UserResponse; tokens: AuthTokens }> {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.password) {
      throw new BadRequestError(
        'This account uses social login. Please sign in with Google.'
      );
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Generate tokens
    const accessToken = this.generateAccessToken({ userId: user.id, email: user.email });
    const refreshToken = this.generateRefreshToken();

    // Save refresh token
    await this.saveRefreshToken(user.id, refreshToken);

    logger.info(`User logged in: ${email}`);

    return {
      user: this.formatUserResponse(user),
      tokens: { accessToken, refreshToken },
    };
  }

  static async refreshAccessToken(
    refreshToken: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    // Find refresh token
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    if (storedToken.expiresAt < new Date()) {
      // Delete expired token
      await prisma.refreshToken.delete({
        where: { id: storedToken.id },
      });
      throw new UnauthorizedError('Refresh token expired');
    }

    // Generate new tokens
    const newAccessToken = this.generateAccessToken({
      userId: storedToken.user.id,
      email: storedToken.user.email,
    });
    const newRefreshToken = this.generateRefreshToken();

    // Delete old token and save new one
    await prisma.refreshToken.delete({
      where: { id: storedToken.id },
    });
    await this.saveRefreshToken(storedToken.user.id, newRefreshToken);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  static async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      // Delete specific refresh token
      await prisma.refreshToken.deleteMany({
        where: { userId, token: refreshToken },
      });
    } else {
      // Delete all refresh tokens for user
      await prisma.refreshToken.deleteMany({
        where: { userId },
      });
    }

    logger.info(`User logged out: ${userId}`);
  }

  static async getProfile(userId: string): Promise<UserResponse> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    return this.formatUserResponse(user);
  }

  static async updateProfile(
    userId: string,
    data: { name?: string; avatar?: string }
  ): Promise<UserResponse> {
    const user = await prisma.user.update({
      where: { id: userId },
      data,
    });

    return this.formatUserResponse(user);
  }

  static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.password) {
      throw new BadRequestError('Cannot change password for this account');
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);

    if (!isValidPassword) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    // Invalidate all refresh tokens
    await prisma.refreshToken.deleteMany({
      where: { userId },
    });

    logger.info(`Password changed for user: ${userId}`);
  }

  static async handleGoogleCallback(user: any): Promise<{ user: UserResponse; tokens: AuthTokens }> {
    const accessToken = this.generateAccessToken({ userId: user.id, email: user.email });
    const refreshToken = this.generateRefreshToken();

    await this.saveRefreshToken(user.id, refreshToken);

    return {
      user: this.formatUserResponse(user),
      tokens: { accessToken, refreshToken },
    };
  }
}
