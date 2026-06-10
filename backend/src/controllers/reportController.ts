import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { dateRangeQuerySchema } from '../validators/common';
import { resolveFilters } from '../services/filters';
import * as reportService from '../services/reportService';

export const executive = asyncHandler(async (req: Request, res: Response) => {
  const report = await reportService.buildExecutiveReport(await resolveFilters(dateRangeQuerySchema.parse(req.query)));
  if (req.query.format === 'csv') {
    const flat = [{ ...report.kpis.production, ...report.kpis.revenue, ...report.quality, ...report.downtime }];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="executive-report.csv"');
    res.send(reportService.toCsv(flat as any));
    return;
  }
  res.json(report);
});

export const operational = asyncHandler(async (req: Request, res: Response) => {
  const report = await reportService.buildOperationalReport(await resolveFilters(dateRangeQuerySchema.parse(req.query)));
  if (req.query.format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="operational-report-production.csv"');
    res.send(reportService.toCsv(report.production as any));
    return;
  }
  res.json(report);
});
