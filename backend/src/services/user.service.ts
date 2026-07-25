import bcrypt from 'bcryptjs';
import { User, IUser, UserRole } from '../models/User';
import { AppError } from '../middleware/errorHandler';

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export const createUser = async (input: CreateUserInput): Promise<IUser> => {
  const { name, email, password, role } = input;

  if (!name || !email || !password || !role) {
    const error: AppError = new Error('Name, email, password, and role are required.');
    error.statusCode = 400;
    error.code = 'VALIDATION_ERROR';
    throw error;
  }

  if (!['admin', 'member'].includes(role)) {
    const error: AppError = new Error('Role must be either admin or member.');
    error.statusCode = 422;
    error.code = 'INVALID_ROLE';
    throw error;
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    const error: AppError = new Error('A user with this email already exists.');
    error.statusCode = 422;
    error.code = 'EMAIL_ALREADY_EXISTS';
    throw error;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    role
  });

  return user;
};

export const getAllUsers = async (): Promise<IUser[]> => {
  return User.find().select('-password').sort({ createdAt: -1 });
};
