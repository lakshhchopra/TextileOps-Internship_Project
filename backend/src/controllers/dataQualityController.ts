import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { getDataQualityReport } from '../services/dataQualityService';

export const dataQuality = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await getDataQualityReport());
});
