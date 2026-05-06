import { Router } from 'express';
import { ingestSignal } from '../controllers/signal.controller.js';
import { getActiveIncidents, getIncidentDetail, submitRCA, updateIncidentStatus } from '../controllers/incident.controller.js';
import { ingestionRateLimiter } from '../middleware/rateLimiter.js';

export const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok', service: 'ims-backend' }));
router.post('/signals', ingestionRateLimiter, ingestSignal);
router.get('/incidents', getActiveIncidents);
router.get('/incidents/:id', getIncidentDetail);
router.patch('/incidents/:id/status', updateIncidentStatus);
router.post('/incidents/:id/rca', submitRCA);
