import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.isActive) throw ApiError.unauthorized('Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw ApiError.unauthorized('Invalid email or password');

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await prisma.auditLog.create({ data: { userId: user.id, action: 'LOGIN', entityType: 'User', entityId: user.id } });

  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}

export async function register(params: { email: string; password: string; fullName: string; role?: string; plantId?: string | null }) {
  const existing = await prisma.user.findUnique({ where: { email: params.email.toLowerCase() } });
  if (existing) throw ApiError.conflict('A user with this email already exists');

  const passwordHash = await bcrypt.hash(params.password, 10);
  const user = await prisma.user.create({
    data: {
      email: params.email.toLowerCase(),
      passwordHash,
      fullName: params.fullName,
      role: params.role ?? 'VIEWER',
      plantId: params.plantId ?? null,
    },
  });
  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}

function signToken(user: { id: string; email: string; role: string; plantId: string | null }) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, plantId: user.plantId },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn } as jwt.SignOptions,
  );
}

export function sanitizeUser<T extends { passwordHash: string }>(user: T) {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}
