import { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler';
import { paginationQuerySchema } from '../validators/common';
import * as adminService from '../services/adminService';
import { prisma } from '../config/prisma';

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'ANALYST', 'MANAGER', 'OPERATOR', 'VIEWER']),
  plantId: z.string().optional(),
});
const updateUserSchema = z.object({
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'ANALYST', 'MANAGER', 'OPERATOR', 'VIEWER']).optional(),
  isActive: z.boolean().optional(),
  plantId: z.string().nullable().optional(),
  fullName: z.string().min(2).optional(),
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  res.json(await adminService.listUsers(paginationQuerySchema.parse(req.query)));
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const body = createUserSchema.parse(req.body);
  const user = await adminService.createUser(body);
  await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'CREATE_USER', entityType: 'User', entityId: user.id } });
  res.status(201).json({ user });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const id = z.string().parse(req.params.id);
  const body = updateUserSchema.parse(req.body);
  const user = await adminService.updateUser(id, body);
  await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'UPDATE_USER', entityType: 'User', entityId: id, metadata: JSON.stringify(body) } });
  res.json({ user });
});

export const auditLogs = asyncHandler(async (req: Request, res: Response) => {
  res.json(await adminService.listAuditLogs(paginationQuerySchema.parse(req.query)));
});

export const plants = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await adminService.listPlants());
});

export const machines = asyncHandler(async (req: Request, res: Response) => {
  res.json(await adminService.listMachinesAdmin(paginationQuerySchema.parse(req.query)));
});

export const products = asyncHandler(async (req: Request, res: Response) => {
  res.json(await adminService.listProductsAdmin(paginationQuerySchema.parse(req.query)));
});

export const dataSources = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await adminService.dataSources());
});
