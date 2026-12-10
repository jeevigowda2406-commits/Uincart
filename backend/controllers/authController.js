import { z } from 'zod';
import { User } from '../models/User.js';
import { signToken } from '../utils/token.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  usn: z
    .string()
    .trim()
    .min(4, 'USN must be at least 4 characters')
    .max(20)
    .transform((v) => v.toUpperCase()),
  email: z.string().trim().email('Valid college email is required').toLowerCase(),
  phone: z.string().trim().max(20).optional().default(''),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(2, 'Email or USN is required'),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128),
});

export async function register(req, res, next) {
  try {
    const { name, usn, email, phone, password } = req.validatedBody;

    const existing = await User.findOne({ $or: [{ email }, { usn }] });
    if (existing) {
      const conflictField = existing.email === email ? 'Email' : 'USN';
      return res.status(409).json({
        success: false,
        message: `${conflictField} is already registered.`,
      });
    }

    const user = await User.create({
      name,
      usn,
      email,
      phone,
      password,
      role: 'student',
    });

    const token = signToken(user);

    return res.status(201).json({
      success: true,
      message: 'Student account created successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { identifier, password } = req.validatedBody;
    const normalized = identifier.trim();

    const user = await User.findOne({
      $or: [{ email: normalized.toLowerCase() }, { usn: normalized.toUpperCase() }],
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact campus store admin.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials.',
      });
    }

    const token = signToken(user);

    return res.json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user.toSafeObject(),
  });
}

export async function logout(_req, res) {
  return res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.validatedBody;
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    return res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
}
