import bcrypt from 'bcryptjs';
import { User, IUser } from '../models/User';
import { generateToken } from '../utils/jwt';
import { AppError } from '../middleware/errorHandler';

export interface LoginResult {
  user: IUser;
  token: string;
}

export const loginUser = async (email?: string, password?: string): Promise<LoginResult> => {
  if (!email || !password) {
    const error: AppError = new Error('Please provide both email and password.');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    const error: AppError = new Error('Invalid email or password.');
    error.statusCode = 401;
    error.code = 'INVALID_CREDENTIALS';
    throw error;
  }

  const isPasswordMatch = await bcrypt.compare(password, user.password);
  if (!isPasswordMatch) {
    const error: AppError = new Error('Invalid email or password.');
    error.statusCode = 401;
    error.code = 'INVALID_CREDENTIALS';
    throw error;
  }

  const token = generateToken({
    userId: user._id.toString(),
    role: user.role,
    email: user.email
  });

  return { user, token };
};
