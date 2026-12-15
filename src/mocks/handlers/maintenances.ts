import { http, HttpResponse } from 'msw';
import { DEMO_SESSION_USER, getDemoDb, saveDemoDb } from '../db';
import type {
  CancelMaintenancePayload,
  CompleteMaintenancePayload,
  CreateMaintenancePayload,
  MachineCostSummaryDTO,
  MachineMaintenanceDetailDTO,
  UpdateMaintenancePayload,
} from '@/shared/services/api/maintenancesApi';

function filterByPeriod(list: MachineMaintenanceDetailDTO[], period?: string | null, startDate?: string | null, endDate?: string | null) {
  const now = new Date();
  let filtered = [...list];

  if (period && period !== 'todos') {
    const daysMap: Record<string, number> = {
      hoje: 0,
      '7dias': 7,
      '14dias': 14,
      '30dias': 30,
    };
    if (period === 'este_mes') {
      const ym = now.toISOString().substring(0, 7);
      filtered = filtered.filter((m) => m.scheduledDate.startsWith(ym));
    } else if (period in daysMap) {
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - daysMap[period]);
      const cutoffStr = cutoff.toISOString().substring(0, 10);
      filtered = filtered.filter((m) => m.scheduledDate >= cutoffStr);
    }
  }

  if (startDate) {
    filtered = filtered.filter((m) => m.scheduledDate >= startDate);
  }
  if (endDate) {
    filtered = filtered.filter((m) => m.scheduledDate <= endDate);
  }

  return filtered;
}

export const maintenancesHandlers = [
  // Rotas fixas ANTES de /:id
  http.get('*/api/v1/maintenances/summary', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const list = filterByPeriod(
      db.maintenances,
      url.searchParams.get('period'),
      url.searchParams.get('startDate'),
      url.searchParams.get('endDate')
    );

    const machinesInMaintenance = db.machines.filter((m) => m.status === 'manutencao').length;
    const ongoingMaintenances = list.filter((m) => m.status === 'em_andamento').length;
    const completedMaintenances = list.filter((m) => m.status === 'concluida').length;
    const totalPeriodCost = list
      .filter((m) => m.status !== 'cancelada')
      .reduce((acc, m) => acc + (Number(m.totalCost) || 0), 0);

    return HttpResponse.json({
      success: true,
      data: {
        machinesInMaintenance,
        ongoingMaintenances,
        inProgressCount: ongoingMaintenances,
        completedMaintenances,
        completedCount: completedMaintenances,
        totalPeriodCost,
      },
    });
  }),

  http.get('*/api/v1/maintenances/costs-by-machine', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const list = filterByPeriod(
      db.maintenances,
      url.searchParams.get('period'),
      url.searchParams.get('startDate'),
      url.searchParams.get('endDate')
    ).filter((m) => m.status !== 'cancelada');

    const map = new Map<string, MachineCostSummaryDTO>();
    list.forEach((m) => {
      const machine = db.machines.find((x) => x.id === m.machineId);
      const current = map.get(m.machineId) || {
        machineId: m.machineId,
        code: m.machineCode,
        name: m.machineName,
        category: machine?.category || m.machineType,
        preventiveCount: 0,
        correctiveCount: 0,
        totalPartsCost: 0,
        totalLaborCost: 0,
        totalCost: 0,
        totalOsCount: 0,
      };
      if (m.maintenanceType === 'preventiva') current.preventiveCount += 1;
      else current.correctiveCount += 1;
      current.totalPartsCost += Number(m.partsCost) || 0;
      current.totalLaborCost += Number(m.laborCost) || 0;
      current.totalCost += Number(m.totalCost) || 0;
      current.totalOsCount += 1;
      map.set(m.machineId, current);
    });

    return HttpResponse.json({
      success: true,
      data: Array.from(map.values()).sort((a, b) => b.totalCost - a.totalCost),
    });
  }),

  http.get('*/api/v1/machines/:machineId/maintenances', ({ params }) => {
    const db = getDemoDb();
    const list = db.maintenances.filter((m) => m.machineId === params.machineId);
    return HttpResponse.json({ success: true, data: list });
  }),

  http.get('*/api/v1/maintenances', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const machineId = url.searchParams.get('machineId');
    const type = url.searchParams.get('type');
    const status = url.searchParams.get('status');
    const projectId = url.searchParams.get('projectId');
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') || 50));

    let list = filterByPeriod(
      db.maintenances,
      url.searchParams.get('period'),
      url.searchParams.get('startDate'),
      url.searchParams.get('endDate')
    );

    if (machineId && machineId !== 'todos') list = list.filter((m) => m.machineId === machineId);
    if (type && type !== 'todos') list = list.filter((m) => m.maintenanceType === type);
    if (status && status !== 'todos') list = list.filter((m) => m.status === status);
    if (projectId && projectId !== 'todos') list = list.filter((m) => m.projectId === projectId);
    if (search) {
      list = list.filter(
        (m) =>
          m.maintenanceCode.toLowerCase().includes(search) ||
          m.title.toLowerCase().includes(search) ||
          m.machineName.toLowerCase().includes(search) ||
          m.workshopName.toLowerCase().includes(search) ||
          m.responsibleName.toLowerCase().includes(search)
      );
    }

    const total = list.length;
    const start = (page - 1) * pageSize;
    const data = list.slice(start, start + pageSize);

    return HttpResponse.json({
      success: true,
      data,
      meta: { page, pageSize, total },
    });
  }),

  http.get('*/api/v1/maintenances/:id', ({ params }) => {
    const db = getDemoDb();
    const maint = db.maintenances.find((m) => m.id === params.id);
    if (!maint) {
      return HttpResponse.json({ success: false, message: 'Ordem de serviço não encontrada' }, { status: 404 });
    }
    return HttpResponse.json({ success: true, data: maint });
  }),

  http.post('*/api/v1/maintenances', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as CreateMaintenancePayload;
    const machine = db.machines.find((m) => m.id === body.machineId);
    if (!machine) {
      return HttpResponse.json({ success: false, message: 'Máquina não encontrada' }, { status: 404 });
    }
    const project = body.projectId ? db.projects.find((p) => p.id === body.projectId) : null;
    const seq = db.counters.maintenance++;
    const now = new Date().toISOString();
    const partsCost = Number(body.partsCost) || 0;
    const laborCost = Number(body.laborCost) || 0;
    const totalCost = body.totalCost !== undefined ? Number(body.totalCost) : partsCost + laborCost;
    const status = body.status || 'pendente';

    const newMaint: MachineMaintenanceDetailDTO = {
      id: `mnt-${Date.now()}`,
      machineId: machine.id,
      machineCode: machine.code,
      machineName: machine.name,
      machineType: machine.type,
      maintenanceCode: `OS-${String(seq).padStart(3, '0')}`,
      maintenanceType: body.maintenanceType,
      status,
      title: body.title,
      description: body.description || '',
      problemDescription: body.problemDescription,
      serviceDescription: body.serviceDescription,
      workshopName: body.workshopName || 'Oficina Central',
      responsibleName: body.responsibleName || 'Equipe Técnica',
      scheduledDate: body.scheduledDate,
      startedAt: status === 'em_andamento' ? now : null,
      completedAt: status === 'concluida' ? now : null,
      cancelledAt: null,
      requiresMachineStop: Boolean(body.requiresMachineStop),
      projectId: project?.id || null,
      projectCode: project?.code || null,
      projectName: project?.name || null,
      partsDescription: body.partsDescription,
      partsCost,
      laborCost,
      totalCost,
      notes: body.notes || '',
      createdBy: DEMO_SESSION_USER.id,
      createdByName: DEMO_SESSION_USER.name,
      createdAt: now,
      updatedAt: now,
    };

    if (status === 'em_andamento' && newMaint.requiresMachineStop) {
      machine.status = 'manutencao';
      machine.locationType = 'oficina';
      machine.locationName = newMaint.workshopName;
      machine.updatedAt = now;
    }

    db.maintenances.unshift(newMaint);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newMaint }, { status: 201 });
  }),

  http.put('*/api/v1/maintenances/:id', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.maintenances.findIndex((m) => m.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'OS não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateMaintenancePayload;
    const current = db.maintenances[idx];
    const partsCost = body.partsCost !== undefined ? Number(body.partsCost) : current.partsCost;
    const laborCost = body.laborCost !== undefined ? Number(body.laborCost) : current.laborCost;
    const totalCost = body.totalCost !== undefined ? Number(body.totalCost) : partsCost + laborCost;

    const updated: MachineMaintenanceDetailDTO = {
      ...current,
      ...body,
      partsCost,
      laborCost,
      totalCost,
      updatedAt: new Date().toISOString(),
    };
    db.maintenances[idx] = updated;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: updated });
  }),

  http.post('*/api/v1/maintenances/:id/start', ({ params }) => {
    const db = getDemoDb();
    const maint = db.maintenances.find((m) => m.id === params.id);
    if (!maint) {
      return HttpResponse.json({ success: false, message: 'OS não encontrada' }, { status: 404 });
    }
    const now = new Date().toISOString();
    maint.status = 'em_andamento';
    maint.startedAt = now;
    maint.updatedAt = now;

    if (maint.requiresMachineStop) {
      const machine = db.machines.find((m) => m.id === maint.machineId);
      if (machine) {
        machine.status = 'manutencao';
        machine.locationType = 'oficina';
        machine.locationName = maint.workshopName;
        machine.updatedAt = now;
      }
    }

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: maint });
  }),

  http.post('*/api/v1/maintenances/:id/complete', async ({ params, request }) => {
    const db = getDemoDb();
    const maint = db.maintenances.find((m) => m.id === params.id);
    if (!maint) {
      return HttpResponse.json({ success: false, message: 'OS não encontrada' }, { status: 404 });
    }
    const body = (await request.json().catch(() => ({}))) as CompleteMaintenancePayload;
    const now = new Date().toISOString();
    maint.status = 'concluida';
    maint.completedAt = body.completedAt || now;
    maint.completedBy = DEMO_SESSION_USER.id;
    maint.completedByName = DEMO_SESSION_USER.name;
    if (body.serviceDescription) maint.serviceDescription = body.serviceDescription;
    if (body.finalCost !== undefined) maint.totalCost = Number(body.finalCost);
    if (body.notes) maint.notes = body.notes;
    maint.updatedAt = now;

    const machine = db.machines.find((m) => m.id === maint.machineId);
    if (machine && machine.status === 'manutencao') {
      const activeAlloc = db.machineAllocations.find((a) => a.machineId === machine.id && !a.releasedAt);
      if (activeAlloc) {
        machine.status = 'operando';
        machine.locationType = 'projeto';
        machine.locationName = activeAlloc.projectName;
      } else {
        machine.status = 'disponivel';
        machine.locationType = 'galpao';
        machine.locationName = 'Galpão Central';
      }
      machine.updatedAt = now;
    }

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: maint });
  }),

  http.post('*/api/v1/maintenances/:id/cancel', async ({ params, request }) => {
    const db = getDemoDb();
    const maint = db.maintenances.find((m) => m.id === params.id);
    if (!maint) {
      return HttpResponse.json({ success: false, message: 'OS não encontrada' }, { status: 404 });
    }
    const body = (await request.json().catch(() => ({}))) as CancelMaintenancePayload;
    const now = new Date().toISOString();
    maint.status = 'cancelada';
    maint.cancelledAt = now;
    maint.cancelledBy = DEMO_SESSION_USER.id;
    maint.cancelledByName = DEMO_SESSION_USER.name;
    maint.cancellationReason = body.reason || 'Cancelada pelo usuário';
    maint.updatedAt = now;

    const machine = db.machines.find((m) => m.id === maint.machineId);
    if (machine && machine.status === 'manutencao') {
      const hasOtherStopping = db.maintenances.some(
        (m) => m.id !== maint.id && m.machineId === machine.id && m.status === 'em_andamento' && m.requiresMachineStop
      );
      if (!hasOtherStopping) {
        machine.status = 'disponivel';
        machine.locationType = 'galpao';
        machine.locationName = 'Galpão Central';
        machine.updatedAt = now;
      }
    }

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: maint });
  }),
];
