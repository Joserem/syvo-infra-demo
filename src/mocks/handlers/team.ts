import { http, HttpResponse } from 'msw';
import { getDemoDb, saveDemoDb } from '../db';
import type {
  CreateTeamMemberPayload,
  TeamMemberDTO,
  UpdateTeamMemberPayload,
  UpdateTeamMemberStatusPayload,
} from '@/shared/services/api/teamApi';

export const teamHandlers = [
  // Rota fixa /summary ANTES de /:id
  http.get('*/api/v1/team-members/summary', () => {
    const db = getDemoDb();
    const list = db.teamMembers;
    return HttpResponse.json({
      success: true,
      data: {
        total: list.length,
        active: list.filter((m) => m.status === 'ativo').length,
        inactive: list.filter((m) => m.status === 'inativo').length,
      },
    });
  }),

  http.get('*/api/v1/team-members', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const role = url.searchParams.get('role');
    const status = url.searchParams.get('status');
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.max(1, Number(url.searchParams.get('limit') || 50));

    let list = [...db.teamMembers];
    if (search) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(search) ||
          m.role.toLowerCase().includes(search) ||
          (m.cpf || '').toLowerCase().includes(search) ||
          (m.email || '').toLowerCase().includes(search)
      );
    }
    if (role && role !== 'todos') {
      list = list.filter((m) => m.role.toLowerCase() === role.toLowerCase());
    }
    if (status && status !== 'todos') {
      list = list.filter((m) => m.status === status);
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

  http.get('*/api/v1/team-members/:id', ({ params }) => {
    const db = getDemoDb();
    const member = db.teamMembers.find((m) => m.id === params.id);
    if (!member) {
      return HttpResponse.json({ success: false, message: 'Colaborador não encontrado' }, { status: 404 });
    }
    return HttpResponse.json({ success: true, data: member });
  }),

  http.post('*/api/v1/team-members', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as CreateTeamMemberPayload;
    const now = new Date().toISOString();
    const newMember: TeamMemberDTO = {
      id: `tm-${Date.now()}`,
      name: body.name,
      role: body.role || 'operador',
      phone: body.phone || '',
      email: body.email || '',
      cpf: body.cpf || '',
      admissionDate: body.admissionDate ?? now.substring(0, 10),
      status: body.status || 'ativo',
      notes: body.notes || '',
      pixKeyType: body.pixKeyType as TeamMemberDTO['pixKeyType'],
      pixKey: body.pixKey,
      pixHolderName: body.pixHolderName,
      cnhNumber: body.cnhNumber,
      cnhCategory: body.cnhCategory,
      cnhExpiry: body.cnhExpiry ?? null,
      certifications: body.certifications || [],
      createdAt: now,
      updatedAt: now,
    };
    db.teamMembers.unshift(newMember);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newMember }, { status: 201 });
  }),

  http.put('*/api/v1/team-members/:id', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.teamMembers.findIndex((m) => m.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Colaborador não encontrado' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateTeamMemberPayload;
    const updated: TeamMemberDTO = {
      ...db.teamMembers[idx],
      ...body,
      pixKeyType: (body.pixKeyType as TeamMemberDTO['pixKeyType']) ?? db.teamMembers[idx].pixKeyType,
      updatedAt: new Date().toISOString(),
    };
    db.teamMembers[idx] = updated;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: updated });
  }),

  http.patch('*/api/v1/team-members/:id/status', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.teamMembers.findIndex((m) => m.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Colaborador não encontrado' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateTeamMemberStatusPayload;
    db.teamMembers[idx] = {
      ...db.teamMembers[idx],
      status: body.status,
      updatedAt: new Date().toISOString(),
    };
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: db.teamMembers[idx] });
  }),

  http.delete('*/api/v1/team-members/:id', ({ params }) => {
    const db = getDemoDb();
    const idx = db.teamMembers.findIndex((m) => m.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Colaborador não encontrado' }, { status: 404 });
    }
    db.teamMembers.splice(idx, 1);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: null });
  }),
];
