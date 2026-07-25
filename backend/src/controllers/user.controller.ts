import { Request, Response, NextFunction } from 'express';
import { createUser, getAllUsers } from '../services/user.service';

export const handleCreateUser = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await createUser(req.body);
    res.status(201).json({
      success: true,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};

export const handleGetUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const users = await getAllUsers();
    res.status(200).json({
      success: true,
      data: { users }
    });
  } catch (error) {
    next(error);
  }
};
