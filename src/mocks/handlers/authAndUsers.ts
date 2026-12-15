import { http, HttpResponse } from 'msw';
import { DEMO_SESSION_USER, getDemoDb, saveDemoDb } from '../db';
import type { CreateUserPayload, ResetPasswordPayload, UpdateUserPayload } from '@/shared/services/api/usersApi';
import type { SystemUser, UserStatus } from '@/shared/types';

function makeDemoSession() {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  return {
    accessToken: 'demo-access-token-eyJhbGciOiJIUzI1NiJ9',
    expiresAt,
    user: DEMO_SESSION_USER,
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const authAndUsersHandlers = [
  // Auth (rotas fixas)
  http.post('*/api/v1/auth/login', async () => {
    const session = makeDemoSession();
    return HttpResponse.json({
      success: true,
      data: session,
      accessToken: session.accessToken,
      user: session.user,
      message: 'Login realizado em modo demonstração',
    });
  }),

  http.post('*/api/v1/auth/refresh', async () => {
    const session = makeDemoSession();
    return HttpResponse.json({
      success: true,
      data: session,
      accessToken: session.accessToken,
      user: session.user,
    });
  }),

  http.post('*/api/v1/auth/logout', async () => {
    return HttpResponse.json({
      success: true,
      data: { message: 'Sessão encerrada com sucesso' },
    });
  }),

  http.get('*/api/v1/auth/me', async () => {
    return HttpResponse.json({
      success: true,
      data: DEMO_SESSION_USER,
    });
  }),

  // Users
  http.get('*/api/v1/users', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const role = url.searchParams.get('role');
    const status = url.searchParams.get('status');

    let list = [...db.users];
    if (search) {
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          u.username.toLowerCase().includes(search) ||
          (u.department || '').toLowerCase().includes(search)
      );
    }
    if (role && role !== 'todos') {
      list = list.filter((u) => u.role === role);
    }
    if (status && status !== 'todos') {
      list = list.filter((u) => u.status === status);
    }

    return HttpResponse.json({
      success: true,
      data: list,
    });
  }),

  http.get('*/api/v1/users/:id', ({ params }) => {
    const db = getDemoDb();
    const user = db.users.find((u) => u.id === params.id);
    if (!user) {
      return HttpResponse.json({ success: false, message: 'Usuário não encontrado' }, { status: 404 });
    }
    return HttpResponse.json({ success: true, data: user });
  }),

  http.post('*/api/v1/users', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as CreateUserPayload;
    const newUser: SystemUser = {
      id: `usr-${Date.now()}`,
      name: body.name,
      email: body.email,
      username: body.username || body.email.split('@')[0],
      role: body.role || 'operacional',
      status: body.status || 'ativo',
      initials: getInitials(body.name),
      department: body.department || 'Operações',
      createdAt: new Date().toISOString(),
    };
    db.users.unshift(newUser);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newUser }, { status: 201 });
  }),

  http.put('*/api/v1/users/:id', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.users.findIndex((u) => u.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Usuário não encontrado' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateUserPayload;
    const updated: SystemUser = {
      ...db.users[idx],
      ...body,
      initials: body.name ? getInitials(body.name) : db.users[idx].initials,
    };
    db.users[idx] = updated;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: updated });
  }),

  http.patch('*/api/v1/users/:id/status', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.users.findIndex((u) => u.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Usuário não encontrado' }, { status: 404 });
    }
    const body = (await request.json()) as { status: UserStatus };
    db.users[idx] = { ...db.users[idx], status: body.status };
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: db.users[idx] });
  }),

  http.patch('*/api/v1/users/:id/password', async ({ params, request }) => {
    const db = getDemoDb();
    const exists = db.users.some((u) => u.id === params.id);
    if (!exists) {
      return HttpResponse.json({ success: false, message: 'Usuário não encontrado' }, { status: 404 });
    }
    await request.json().catch(() => ({}));
    return HttpResponse.json({
      success: true,
      data: { message: 'Senha atualizada com sucesso' },
    });
  }),
];
