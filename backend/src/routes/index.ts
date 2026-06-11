import { Router } from 'express';
import multer from 'multer';
import authRoutes from './auth';
import { requireAuth, requireRole } from '../middleware/auth';
import * as analytics from '../controllers/analyticsControllers';
import * as admin from '../controllers/adminController';
import * as dataQuality from '../controllers/dataQualityController';
import * as dataImport from '../controllers/dataImportController';
import * as reports from '../controllers/reportController';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

const router = Router();

router.use('/auth', authRoutes);

// Everything below requires a valid session.
router.use(requireAuth);

router.get('/dashboard', analytics.dashboard);

router.get('/production', analytics.productionOverview);
router.get('/production/records', analytics.productionList);

router.get('/quality', analytics.qualityOverview);
router.get('/quality/records', analytics.qualityList);

router.get('/downtime', analytics.downtimeOverview);
router.get('/downtime/records', analytics.downtimeList);

router.get('/machines', analytics.machineOverview);
router.get('/machines/records', analytics.machineList);
router.get('/machines/:id/telemetry', analytics.machineTelemetry);

router.get('/maintenance', analytics.maintenanceOverview);
router.get('/maintenance/records', analytics.maintenanceList);

router.get('/sales', analytics.salesOverview);
router.get('/sales/records', analytics.salesList);

router.get('/inventory', analytics.inventoryOverview);
router.get('/inventory/records', analytics.inventoryList);

router.get('/costs', analytics.costOverview);
router.get('/energy', analytics.energyOverview);

router.get('/supply-chain', analytics.supplyChainOverview);
router.get('/supply-chain/purchase-orders', analytics.purchaseOrderList);

router.get('/alerts', analytics.alertList);
router.get('/alerts/summary', analytics.alertSummaryHandler);
router.patch('/alerts/:id', requireRole('MANAGER'), analytics.alertResolve);

router.get('/ai-insights', analytics.aiInsights);

router.get('/reports/executive', reports.executive);
router.get('/reports/operational', reports.operational);

router.get('/data-quality', dataQuality.dataQuality);

router.post('/data-import/preview', upload.single('file'), dataImport.preview);
router.post('/data-import/:id/confirm', requireRole('ANALYST'), dataImport.confirm);
router.get('/data-import/history', dataImport.history);

// --- Admin -------------------------------------------------------------
router.get('/admin/users', requireRole('ADMIN'), admin.listUsers);
router.post('/admin/users', requireRole('ADMIN'), admin.createUser);
router.patch('/admin/users/:id', requireRole('ADMIN'), admin.updateUser);
router.get('/admin/audit-logs', requireRole('ADMIN'), admin.auditLogs);
router.get('/admin/plants', requireRole('ANALYST'), admin.plants);
router.get('/admin/machines', requireRole('ANALYST'), admin.machines);
router.get('/admin/products', requireRole('ANALYST'), admin.products);
router.get('/admin/data-sources', requireRole('ANALYST'), admin.dataSources);

export default router;
