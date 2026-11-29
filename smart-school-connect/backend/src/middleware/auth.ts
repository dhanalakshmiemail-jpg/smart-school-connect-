import { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User } from '../models';
import type { Role } from '../types/auth';
import { HttpError } from '../utils/helpers';

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) throw new HttpError(401, 'Please sign in to continue.');
    let payload: jwt.JwtPayload;
    try {
      payload = jwt.verify(token, env.jwtSecret()) as jwt.JwtPayload;
    } catch {
      throw new HttpError(401, 'Your session has expired. Please sign in again.');
    }
    const user = await User.findById(payload.sub).select('name role active classId childIds');
    if (!user || !user.active) throw new HttpError(401, 'This account is not available.');
    req.user = {
      id: String(user._id),
      role: user.role as Role,
      name: user.name,
      classId: user.classId ? String(user.classId) : undefined,
      childIds: (user.childIds ?? []).map(String),
    };
    next();
  } catch (e) {
    next(e);
  }
}

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(new HttpError(403, 'You do not have access to this resource.'));
    next();
  };
