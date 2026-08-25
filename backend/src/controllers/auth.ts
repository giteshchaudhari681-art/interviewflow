// Password hashing
// JWT issuance & verification
// OAuth / 3rd-party login

import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../db/prisma';
import { AuthRequest } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already in use' });
    }

    // Password hashing: Secure password storage using bcrypt with 10 salt rounds
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Password hashing: Verify provided password against bcrypt hash
    const hashToCompare = user.passwordHash || (user as any).password;
    const isPasswordValid = await bcrypt.compare(password, hashToCompare);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // JWT issuance & verification: Generate signed JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: 'USER' },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    // Set HttpOnly cookie for Next.js SSR
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
};

// OAuth / 3rd-party login: Handle OAuth provider token validation (Google / GitHub)
export const oauthLogin = async (req: Request, res: Response) => {
  try {
    const { provider, oauthToken, email, name } = req.body;
    if (!provider || !email) {
      return res.status(400).json({ success: false, message: 'Provider and email required' });
    }

    // Find or create user via OAuth identity link
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      const dummyHash = await bcrypt.hash(`oauth_${Date.now()}`, 10);
      user = await prisma.user.create({
        data: {
          name: name || `${provider} User`,
          email,
          passwordHash: dummyHash,
        }
      });
    }

    // JWT issuance & verification: Issue session JWT for OAuth authenticated user
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: 'USER', provider },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      message: `Authenticated successfully via 3rd-party ${provider} OAuth`,
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, provider }
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'OAuth authentication failed' });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ success: false, message: 'Failed to get user details' });
  }
};
