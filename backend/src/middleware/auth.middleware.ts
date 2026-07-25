import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../utils/jwt';
import { User, IUser, UserRole } from '../models/User';

export interface AuthenticatedRequest extends Request {
  user?: IUser;
}

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    // 1. Check httpOnly cookie first
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    } 
    // 2. Check Authorization Bearer header as fallback (useful for tests / Postman)
    else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      res.status(401).json({
        error: {
          message: 'Authentication token required. Please log in.',
          code: 'UNAUTHORIZED'
        }
      });
      return;
    }

    const decoded: JwtPayload = verifyToken(token);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      res.status(401).json({
        error: {
          message: 'The user belonging to this token no longer exists.',
          code: 'UNAUTHORIZED'
        }
      });
      return;
    }

    req.user = user;
    next();
  } catch (error: any) {
    res.status(401).json({
      error: {
        message: 'Invalid or expired token. Please log in again.',
        code: 'UNAUTHORIZED'
      }
    });
  }
};

export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: {
          message: 'Authentication required.',
          code: 'UNAUTHORIZED'
        }
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: {
          message: `Access denied. Requires one of the following roles: ${allowedRoles.join(', ')}.`,
          code: 'FORBIDDEN'
        }
      });
      return;
    }

    next();
  };
};
