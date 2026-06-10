import { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import * as dataImportService from '../services/dataImportService';
import { prisma } from '../config/prisma';

export const preview = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw ApiError.badRequest('No file uploaded (expected multipart field "file")');
  const entityType = z.string().parse(req.body.entityType);
  const csv = req.file.buffer.toString('utf-8');
  const result = dataImportService.parseAndValidateCsv(entityType, csv, req.file.originalname);
  await dataImportService.recordImport(req.user!.id, result, result.invalidRows === result.totalRows ? 'FAILED' : 'VALIDATED');
  res.json(result);
});

export const confirm = asyncHandler(async (req: Request, res: Response) => {
  const id = z.string().parse(req.params.id);
  const record = await prisma.dataImport.findUnique({ where: { id } });
  if (!record) throw ApiError.notFound('Import not found');
  const updated = await prisma.dataImport.update({ where: { id }, data: { status: 'IMPORTED' } });
  res.json({ import: updated });
});

export const history = asyncHandler(async (req: Request, res: Response) => {
  res.json(await dataImportService.listImports(req.user!.id));
});
