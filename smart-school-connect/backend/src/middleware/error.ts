import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { HttpError } from '../utils/helpers';

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ message: 'Route not found.' });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err instanceof ZodError) {
    const message = err.issues.map((i) => `${i.path.join('.') || 'value'}: ${i.message}`).join('; ');
    return res.status(400).json({ message });
  }
  const e = err as { name?: string; code?: number; message?: string };
  if (e?.name === 'CastError') return res.status(400).json({ message: 'Invalid id.' });
  if (e?.code === 11000) return res.status(409).json({ message: 'A record with these details already exists.' });
  // Log the message only: never request bodies, tokens or secrets.
  console.error('[error]', e?.name, e?.message);
  const text = `${e?.name ?? ''} ${e?.message ?? ''}`;
  if (/JWT_SECRET/.test(text)) return res.status(500).json({ message: 'Server setting missing: JWT_SECRET must be set (32+ characters) in the backend environment variables.' });
  if (/MONGODB_URI|ServerSelection|MongoNetwork|MongoParse|MongoAPI|ECONNREFUSED|ENOTFOUND|querySrv|bad auth|Authentication failed/i.test(text)) {
    return res.status(503).json({ message: 'Cannot reach the database. Check MONGODB_URI (user, password, database name) and MongoDB Atlas Network Access (allow 0.0.0.0/0).' });
  }
  res.status(500).json({ message: 'Something went wrong on our side. Please try again.' });
}
