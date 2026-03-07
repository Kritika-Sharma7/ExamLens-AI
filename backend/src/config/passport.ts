import passport from 'passport';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { config } from './index';
import { prisma } from '../database';
import { logger } from '../utils/logger';

export const configurePassport = () => {
  // JWT Strategy
  const jwtOptions = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: config.jwt.secret,
  };

  passport.use(
    new JwtStrategy(jwtOptions, async (payload, done) => {
      try {
        const user = await prisma.user.findUnique({
          where: { id: payload.userId },
          select: { id: true, email: true, name: true },
        });

        if (!user) {
          return done(null, false);
        }

        return done(null, user);
      } catch (error) {
        logger.error('JWT Strategy error:', error);
        return done(error, false);
      }
    })
  );

  // Google OAuth Strategy (only if credentials are configured)
  if (config.google.clientId && config.google.clientSecret) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: config.google.clientId,
          clientSecret: config.google.clientSecret,
          callbackURL: config.google.callbackUrl,
          scope: ['profile', 'email'],
        },
        async (accessToken, refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            
            if (!email) {
              return done(new Error('No email provided by Google'), false);
            }

            // Find or create user
            let user = await prisma.user.findFirst({
              where: {
                OR: [
                  { email },
                  { providerId: profile.id, provider: 'GOOGLE' },
                ],
              },
            });

            if (!user) {
              // Create new user
              user = await prisma.user.create({
                data: {
                  email,
                  name: profile.displayName || email.split('@')[0],
                  avatar: profile.photos?.[0]?.value,
                  provider: 'GOOGLE',
                  providerId: profile.id,
                  isVerified: true,
                },
              });
              logger.info(`New user created via Google OAuth: ${email}`);
            } else if (user.provider === 'LOCAL') {
              // Link Google account to existing local account
              user = await prisma.user.update({
                where: { id: user.id },
                data: {
                  providerId: profile.id,
                  avatar: user.avatar || profile.photos?.[0]?.value,
                },
              });
            }

            return done(null, user);
          } catch (error) {
            logger.error('Google Strategy error:', error);
            return done(error as Error, false);
          }
        }
      )
    );
  }
};
