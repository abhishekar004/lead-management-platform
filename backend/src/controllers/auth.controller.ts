import { Request, Response, NextFunction } from 'express';
import { loginUser } from '../services/auth.service';
import { setAuthCookie, clearAuthCookie } from '../utils/jwt';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export const handleLogin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;
    const { user, token } = await loginUser(email, password);

    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      data: {
        user,
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

export const handleLogout = (req: Request, res: Response): void => {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    data: { message: 'Successfully logged out.' }
  });
};

export const handleGetMe = (req: AuthenticatedRequest, res: Response): void => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user
    }
  });
};
