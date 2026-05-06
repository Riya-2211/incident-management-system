import type { Request, Response } from 'express';
import { prisma } from '../config/prisma.js';
import { redis } from '../config/redis.js';
import { RawSignal } from '../services/rawSignal.model.js';
import { rcaSchema } from '../utils/validation.js';
import { canTransition } from '../patterns/stateMachine.js';
import type { IncidentStatus } from '@prisma/client';

export async function getActiveIncidents(_req: Request, res: Response) {
  const cached = await redis.get('dashboard:active_incidents');
  if (cached) return res.json(JSON.parse(cached));

  const incidents = await prisma.workItem.findMany({
    where: { status: { not: 'CLOSED' } },
    orderBy: [{ severity: 'asc' }, { updatedAt: 'desc' }]
  });
  return res.json(incidents);
}

export async function getIncidentDetail(req: Request, res: Response) {
  const { id } = req.params;
  const incident = await prisma.workItem.findUnique({ where: { id }, include: { rca: true } });
  if (!incident) return res.status(404).json({ error: 'Incident not found' });

  const signals = await RawSignal.find({ workItemId: id }).sort({ timestamp: -1 }).limit(200);
  return res.json({ incident, signals });
}

export async function updateIncidentStatus(req: Request, res: Response) {
  const { id } = req.params;
  const { status } = req.body as { status: IncidentStatus };

  const incident = await prisma.workItem.findUnique({ where: { id }, include: { rca: true } });
  if (!incident) return res.status(404).json({ error: 'Incident not found' });

  if (!canTransition(incident.status, status)) {
    return res.status(400).json({ error: `Invalid transition from ${incident.status} to ${status}` });
  }

  if (status === 'CLOSED' && !incident.rca) {
    return res.status(400).json({ error: 'RCA is mandatory before closing an incident' });
  }

  const updated = await prisma.workItem.update({ where: { id }, data: { status } });
  await redis.del('dashboard:active_incidents');
  return res.json(updated);
}

export async function submitRCA(req: Request, res: Response) {
  const { id } = req.params;
  const parsed = rcaSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Incomplete RCA', details: parsed.error.flatten() });
  }

  const incident = await prisma.workItem.findUnique({ where: { id } });
  if (!incident) return res.status(404).json({ error: 'Incident not found' });

  const start = new Date(parsed.data.incidentStartTime);
  const end = new Date(parsed.data.incidentEndTime);
  if (end <= start) return res.status(400).json({ error: 'End time must be after start time' });

  const mttrMinutes = Math.round((end.getTime() - start.getTime()) / 60000);

  const rca = await prisma.rCARecord.upsert({
    where: { workItemId: id },
    update: { ...parsed.data, incidentStartTime: start, incidentEndTime: end, mttrMinutes },
    create: { workItemId: id, ...parsed.data, incidentStartTime: start, incidentEndTime: end, mttrMinutes }
  });

  return res.status(201).json(rca);
}
