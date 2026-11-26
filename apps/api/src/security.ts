import { createHash, randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from './config/env.js';

export type AppRole = 'candidate' | 'recruiter' | 'admin';
export interface AuthUser { id: string; role: AppRole; email: string; fullName: string }
export interface AuthRequest extends Request { user?: AuthUser }

declare global {
  namespace Express { interface Request { user?: AuthUser } }
}

export function hashToken(value: string): string { return createHash('sha256').update(value).digest('hex'); }
export function makeRefreshToken(user: AuthUser, sessionId: string): string {
  return jwt.sign({ sub: user.id, sid: sessionId, kind: 'refresh' }, env.JWT_SECRET, { expiresIn: '14d', jwtid: randomUUID() });
}
export function makeAccessToken(user: AuthUser): string {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email, fullName: user.fullName, kind: 'access' }, env.JWT_SECRET, { expiresIn: '15m' });
}
export function verifyRefreshToken(token: string): { sub: string; sid: string; kind: string } {
  return jwt.verify(token, env.JWT_SECRET) as { sub: string; sid: string; kind: string };
}

export function requireAuth(request: AuthRequest, response: Response, next: NextFunction): void {
  const token = request.header('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) { response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' } }); return; }
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload & { role?: AppRole; email?: string; fullName?: string; kind?: string };
    if (payload.kind !== 'access' || !payload.sub || !payload.role || !payload.email) throw new Error('Invalid access token');
    request.user = { id: payload.sub, role: payload.role, email: payload.email, fullName: payload.fullName ?? '' };
    next();
  } catch {
    response.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Your session has expired. Sign in again.' } });
  }
}

export function allowRoles(...roles: AppRole[]) {
  return (request: AuthRequest, response: Response, next: NextFunction): void => {
    if (!request.user || !roles.includes(request.user.role)) { response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have permission to perform this action.' } }); return; }
    next();
  };
}

export function requireSameOrigin(request: Request, response: Response, next: NextFunction): void {
  const origin = request.header('origin');
  if (origin && origin !== env.WEB_ORIGIN) { response.status(403).json({ error: { code: 'INVALID_ORIGIN', message: 'Request origin is not allowed.' } }); return; }
  next();
}

export function sendError(response: Response, status: number, code: string, message: string): void {
  response.status(status).json({ error: { code, message } });
}
