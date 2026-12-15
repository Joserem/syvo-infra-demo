import { http, HttpResponse } from 'msw';
import { getDemoDb, saveDemoDb } from '../db';
import type {
  CreateProjectPayload,
  ProjectDTO,
  UpdateProjectPayload,
  UpdateProjectStatusPayload,
} from '@/shared/services/api/projectsApi';

export const projectsHandlers = [
  // Rota fixa /summary ANTES de /:id
  http.get('*/api/v1/projects/summary', () => {
    const db = getDemoDb();
    const p = db.projects;
    const totalContractValue = p.reduce((acc, item) => acc + (Number(item.contractValue) || 0), 0);
    return HttpResponse.json({
      success: true,
      data: {
        total: p.length,
        planning: p.filter((x) => x.status === 'planejamento' || x.status === 'planejado').length,
        inProgress: p.filter((x) => x.status === 'em_andamento' || x.status === 'ativo').length,
        paused: p.filter((x) => x.status === 'pausada' || x.status === 'pausado').length,
        completed: p.filter((x) => x.status === 'concluida' || x.status === 'concluido').length,
        canceled: p.filter((x) => x.status === 'cancelada').length,
        totalContractValue,
      },
    });
  }),

  http.get('*/api/v1/projects', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const status = url.searchParams.get('status');
    const client = url.searchParams.get('client');
    const city = url.searchParams.get('city');
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.max(1, Number(url.searchParams.get('limit') || 50));

    let list = [...db.projects];
    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.code.toLowerCase().includes(search) ||
          p.clientName.toLowerCase().includes(search) ||
          (p.city || '').toLowerCase().includes(search)
      );
    }
    if (status && status !== 'todos') {
      list = list.filter((p) => p.status === status);
    }
    if (client) {
      list = list.filter((p) => p.clientName.toLowerCase().includes(client.toLowerCase()));
    }
    if (city) {
      list = list.filter((p) => (p.city || '').toLowerCase().includes(city.toLowerCase()));
    }

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const data = list.slice(start, start + limit);

    return HttpResponse.json({
      success: true,
      data,
      meta: { total, page, limit, totalPages },
    });
  }),

  http.get('*/api/v1/projects/:id', ({ params }) => {
    const db = getDemoDb();
    const project = db.projects.find((p) => p.id === params.id);
    if (!project) {
      return HttpResponse.json({ success: false, message: 'Obra não encontrada' }, { status: 404 });
    }
    return HttpResponse.json({ success: true, data: project });
  }),

  http.post('*/api/v1/projects', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as CreateProjectPayload;
    const seq = db.counters.project++;
    const code = body.code || `OBR-${String(seq).padStart(3, '0')}`;
    const now = new Date().toISOString();

    const newProject: ProjectDTO = {
      id: `proj-${Date.now()}`,
      code,
      name: body.name,
      clientName: body.clientName,
      client: body.clientName,
      clientContact: body.clientContact || '',
      managerName: body.managerName || '',
      manager: body.managerName || '',
      description: body.description || '',
      address: body.address || '',
      city: body.city || '',
      state: body.state || '',
      contractValue: body.contractValue ?? null,
      budgetLimit: body.budgetLimit ?? null,
      budget: body.budgetLimit ?? null,
      costCenter: `CC-${code}`,
      startDate: body.startDate ?? null,
      expectedEndDate: body.expectedEndDate ?? null,
      estimatedEndDate: body.expectedEndDate ?? null,
      actualEndDate: null,
      status: body.status || 'planejamento',
      notes: body.notes || '',
      createdAt: now,
      updatedAt: now,
    };

    db.projects.unshift(newProject);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newProject }, { status: 201 });
  }),

  http.put('*/api/v1/projects/:id', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.projects.findIndex((p) => p.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Obra não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateProjectPayload;
    const updated: ProjectDTO = {
      ...db.projects[idx],
      ...body,
      client: body.clientName ?? db.projects[idx].client,
      manager: body.managerName ?? db.projects[idx].manager,
      estimatedEndDate: body.expectedEndDate ?? db.projects[idx].estimatedEndDate,
      budget: body.budgetLimit ?? db.projects[idx].budget,
      updatedAt: new Date().toISOString(),
    };
    db.projects[idx] = updated;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: updated });
  }),

  http.patch('*/api/v1/projects/:id/status', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.projects.findIndex((p) => p.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Obra não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateProjectStatusPayload;
    db.projects[idx] = {
      ...db.projects[idx],
      status: body.status,
      updatedAt: new Date().toISOString(),
    };
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: db.projects[idx] });
  }),

  http.delete('*/api/v1/projects/:id', ({ params }) => {
    const db = getDemoDb();
    const idx = db.projects.findIndex((p) => p.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Obra não encontrada' }, { status: 404 });
    }
    db.projects.splice(idx, 1);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: null });
  }),
];
