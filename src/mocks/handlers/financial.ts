import { http, HttpResponse } from 'msw';
import { DEMO_SESSION_USER, getDemoDb, saveDemoDb } from '../db';
import type {
  CategoryBreakdownDTO,
  CostCenterSummaryDTO,
  CreateFinancialEntryPayload,
  CreateRecurrencePayload,
  FinancialEntryDTO,
  FinancialRecurrenceDTO,
  FinancialSummaryDTO,
  MonthlyCashFlowPointDTO,
  RegisterPaymentPayload,
  UpdateFinancialEntryPayload,
  UpdateRecurrencePayload,
} from '@/shared/services/api/financialApi';

function filterEntriesByYearMonth(entries: FinancialEntryDTO[], year?: number, month?: number): FinancialEntryDTO[] {
  return entries.filter((e) => {
    const dateStr = e.competencyDate || e.dueDate || '';
    if (!dateStr) return true;
    const [yStr, mStr] = dateStr.split('-');
    if (year && Number(yStr) !== year) return false;
    if (month && Number(mStr) !== month) return false;
    return true;
  });
}

function computeSummary(allEntries: FinancialEntryDTO[], periodEntries: FinancialEntryDTO[]): FinancialSummaryDTO {
  const activePeriod = periodEntries.filter((e) => e.status !== 'cancelado');

  const receitasRecebidas = activePeriod
    .filter((e) => e.type === 'receita')
    .reduce((acc, e) => acc + (Number(e.paidAmount) || 0), 0);

  const despesasPagas = activePeriod
    .filter((e) => e.type === 'despesa')
    .reduce((acc, e) => acc + (Number(e.paidAmount) || 0), 0);

  const aReceberPendente = activePeriod
    .filter((e) => e.type === 'receita' && (e.status === 'pendente' || e.status === 'parcial' || e.status === 'vencido'))
    .reduce((acc, e) => acc + Math.max(0, (Number(e.amount) || 0) - (Number(e.paidAmount) || 0)), 0);

  const aPagarPendente = activePeriod
    .filter((e) => e.type === 'despesa' && (e.status === 'pendente' || e.status === 'parcial' || e.status === 'vencido'))
    .reduce((acc, e) => acc + Math.max(0, (Number(e.amount) || 0) - (Number(e.paidAmount) || 0)), 0);

  const activeAll = allEntries.filter((e) => e.status !== 'cancelado');
  const totalIn = activeAll.filter((e) => e.type === 'receita').reduce((acc, e) => acc + (Number(e.paidAmount) || 0), 0);
  const totalOut = activeAll.filter((e) => e.type === 'despesa').reduce((acc, e) => acc + (Number(e.paidAmount) || 0), 0);

  return {
    receitasRecebidas,
    despesasPagas,
    resultadoRealizado: receitasRecebidas - despesasPagas,
    aReceberPendente,
    aPagarPendente,
    saldoCaixaAcumulado: totalIn - totalOut,
  };
}

export const financialHandlers = [
  // Indicadores e Relatórios (rotas fixas)
  http.get('*/api/v1/financial/summary', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const year = url.searchParams.get('year') ? Number(url.searchParams.get('year')) : undefined;
    const month = url.searchParams.get('month') ? Number(url.searchParams.get('month')) : undefined;
    const periodEntries = filterEntriesByYearMonth(db.financialEntries, year, month);
    const summary = computeSummary(db.financialEntries, periodEntries);
    return HttpResponse.json({ success: true, data: summary });
  }),

  http.get('*/api/v1/financial/reports', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const now = new Date();
    const year = Number(url.searchParams.get('year') || now.getFullYear());
    const month = Number(url.searchParams.get('month') || now.getMonth() + 1);

    const periodEntries = filterEntriesByYearMonth(db.financialEntries, year, month).filter(
      (e) => e.status !== 'cancelado'
    );
    const summary = computeSummary(db.financialEntries, periodEntries);

    const catMap = new Map<string, CategoryBreakdownDTO>();
    periodEntries.forEach((e) => {
      const key = `${e.type}:${e.category}`;
      const existing = catMap.get(key) || {
        category: e.category,
        type: e.type,
        totalAmount: 0,
        count: 0,
      };
      existing.totalAmount += Number(e.amount) || 0;
      existing.count += 1;
      catMap.set(key, existing);
    });

    const daysInMonth = new Date(year, month, 0).getDate();
    const dailyFlow: MonthlyCashFlowPointDTO[] = [];
    let runningBalance = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEntries = periodEntries.filter((e) => (e.paymentDate || e.competencyDate) === dayStr);
      const income = dayEntries
        .filter((e) => e.type === 'receita')
        .reduce((acc, e) => acc + (Number(e.paidAmount) || Number(e.amount) || 0), 0);
      const expense = dayEntries
        .filter((e) => e.type === 'despesa')
        .reduce((acc, e) => acc + (Number(e.paidAmount) || Number(e.amount) || 0), 0);
      runningBalance += income - expense;
      dailyFlow.push({
        date: `${String(d).padStart(2, '0')}/${String(month).padStart(2, '0')}`,
        income,
        expense,
        balance: runningBalance,
      });
    }

    return HttpResponse.json({
      success: true,
      data: {
        year,
        month,
        summary,
        categoriesBreakdown: Array.from(catMap.values()),
        dailyFlow,
      },
    });
  }),

  http.get('*/api/v1/financial/cost-centers', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const year = url.searchParams.get('year') ? Number(url.searchParams.get('year')) : undefined;
    const month = url.searchParams.get('month') ? Number(url.searchParams.get('month')) : undefined;
    const entries = filterEntriesByYearMonth(db.financialEntries, year, month).filter(
      (e) => e.status !== 'cancelado'
    );

    const map = new Map<string, CostCenterSummaryDTO>();
    entries.forEach((e) => {
      let id = 'general';
      let type: CostCenterSummaryDTO['type'] = 'general';
      let code = 'GERAL';
      let name = 'Despesas Gerais / Administrativo';

      if (e.projectId) {
        const proj = db.projects.find((p) => p.id === e.projectId);
        id = `proj:${e.projectId}`;
        type = 'project';
        code = proj?.code || e.projectCode || 'OBR';
        name = proj?.name || e.projectName || 'Obra';
      } else if (e.machineId) {
        const mach = db.machines.find((m) => m.id === e.machineId);
        id = `mach:${e.machineId}`;
        type = 'machine';
        code = mach?.code || e.machineCode || 'MAQ';
        name = mach?.name || e.machineName || 'Máquina';
      }

      const current = map.get(id) || {
        id,
        type,
        code,
        name,
        totalIncome: 0,
        totalExpense: 0,
        balance: 0,
        entryCount: 0,
      };
      const val = Number(e.amount) || 0;
      if (e.type === 'receita') current.totalIncome += val;
      else current.totalExpense += val;
      current.balance = current.totalIncome - current.totalExpense;
      current.entryCount += 1;
      map.set(id, current);
    });

    return HttpResponse.json({
      success: true,
      data: Array.from(map.values()).sort((a, b) => b.totalIncome - a.totalIncome),
    });
  }),

  // Lançamentos Financeiros
  http.get('*/api/v1/financial/entries', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const year = url.searchParams.get('year') ? Number(url.searchParams.get('year')) : undefined;
    const month = url.searchParams.get('month') ? Number(url.searchParams.get('month')) : undefined;
    const type = url.searchParams.get('type');
    const status = url.searchParams.get('status');
    const category = url.searchParams.get('category');
    const projectId = url.searchParams.get('projectId');
    const machineId = url.searchParams.get('machineId');
    const maintenanceId = url.searchParams.get('maintenanceId');
    const originType = url.searchParams.get('originType');
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') || 100));

    let list = filterEntriesByYearMonth(db.financialEntries, year, month);
    if (type && type !== 'todos') list = list.filter((e) => e.type === type);
    if (status && status !== 'todos') list = list.filter((e) => e.status === status);
    if (category && category !== 'todos') list = list.filter((e) => e.category === category);
    if (projectId && projectId !== 'todos') list = list.filter((e) => e.projectId === projectId);
    if (machineId && machineId !== 'todos') list = list.filter((e) => e.machineId === machineId);
    if (maintenanceId) list = list.filter((e) => e.maintenanceId === maintenanceId);
    if (originType && originType !== 'todos') list = list.filter((e) => e.originType === originType);
    if (search) {
      list = list.filter(
        (e) =>
          e.code.toLowerCase().includes(search) ||
          e.description.toLowerCase().includes(search) ||
          e.entityName.toLowerCase().includes(search) ||
          (e.projectName || '').toLowerCase().includes(search) ||
          (e.machineName || '').toLowerCase().includes(search)
      );
    }

    list.sort((a, b) => (b.competencyDate || '').localeCompare(a.competencyDate || ''));
    const total = list.length;
    const start = (page - 1) * pageSize;
    const data = list.slice(start, start + pageSize);

    return HttpResponse.json({
      success: true,
      data,
      meta: { page, pageSize, total },
    });
  }),

  http.get('*/api/v1/financial/entries/:id/payments', ({ params }) => {
    const db = getDemoDb();
    const list = db.paymentHistory.filter((p) => p.financialEntryId === params.id);
    return HttpResponse.json({ success: true, data: list });
  }),

  http.post('*/api/v1/financial/entries/:id/payments', async ({ params, request }) => {
    const db = getDemoDb();
    const entry = db.financialEntries.find((e) => e.id === params.id);
    if (!entry) {
      return HttpResponse.json({ success: false, message: 'Lançamento não encontrado' }, { status: 404 });
    }
    const body = (await request.json()) as RegisterPaymentPayload;
    const addedAmount = Number(body.paidAmount) || 0;
    const paymentDate = body.paymentDate || new Date().toISOString().substring(0, 10);

    entry.paidAmount = Math.min(Number(entry.amount) || 0, (Number(entry.paidAmount) || 0) + addedAmount);
    entry.paymentDate = paymentDate;
    if (body.paymentMethod) entry.paymentMethod = body.paymentMethod;
    if (body.receiptDocUrl) entry.receiptDocUrl = body.receiptDocUrl;
    entry.status = entry.paidAmount >= entry.amount ? 'pago' : 'parcial';
    entry.updatedAt = new Date().toISOString();

    db.paymentHistory.unshift({
      id: `pay-${Date.now()}`,
      financialEntryId: entry.id,
      amount: addedAmount,
      paymentDate,
      paymentMethod: body.paymentMethod,
      receiptUrl: body.receiptDocUrl,
      notes: body.notes,
      createdBy: DEMO_SESSION_USER.id,
      createdAt: new Date().toISOString(),
    });

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: entry });
  }),

  http.post('*/api/v1/financial/entries/:id/cancel', async ({ params, request }) => {
    const db = getDemoDb();
    const entry = db.financialEntries.find((e) => e.id === params.id);
    if (!entry) {
      return HttpResponse.json({ success: false, message: 'Lançamento não encontrado' }, { status: 404 });
    }
    const body = (await request.json().catch(() => ({}))) as { reason?: string };
    entry.status = 'cancelado';
    if (body.reason) entry.notes = `${entry.notes ? entry.notes + ' | ' : ''}Cancelado: ${body.reason}`;
    entry.updatedAt = new Date().toISOString();
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: { message: 'Lançamento cancelado com sucesso' } });
  }),

  http.get('*/api/v1/financial/entries/:id', ({ params }) => {
    const db = getDemoDb();
    const entry = db.financialEntries.find((e) => e.id === params.id);
    if (!entry) {
      return HttpResponse.json({ success: false, message: 'Lançamento não encontrado' }, { status: 404 });
    }
    return HttpResponse.json({ success: true, data: entry });
  }),

  http.post('*/api/v1/financial/entries', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as CreateFinancialEntryPayload;
    const seq = db.counters.financialEntry++;
    const now = new Date().toISOString();
    const project = body.projectId ? db.projects.find((p) => p.id === body.projectId) : null;
    const machine = body.machineId ? db.machines.find((m) => m.id === body.machineId) : null;
    const maint = body.maintenanceId ? db.maintenances.find((m) => m.id === body.maintenanceId) : null;

    const amount = Number(body.amount) || 0;
    const paidImmediately = Boolean(body.paidImmediately);
    const entryId = `fin-${Date.now()}`;
    const paymentDate = paidImmediately ? body.paymentDate || body.dueDate : null;

    const newEntry: FinancialEntryDTO = {
      id: entryId,
      code: `FIN-${String(seq).padStart(4, '0')}`,
      type: body.type,
      category: body.category,
      entityName: body.entityName,
      description: body.description,
      competencyDate: body.competencyDate,
      dueDate: body.dueDate,
      paymentDate,
      amount,
      paidAmount: paidImmediately ? amount : 0,
      status: paidImmediately ? 'pago' : 'pendente',
      paymentMethod: body.paymentMethod || null,
      invoiceNumber: body.invoiceNumber,
      isRecurring: Boolean(body.isRecurring),
      originType: body.isRecurring ? 'recorrente' : 'manual',
      projectId: project?.id || null,
      projectCode: project?.code,
      projectName: project?.name,
      machineId: machine?.id || null,
      machineCode: machine?.code,
      machineName: machine?.name,
      maintenanceId: maint?.id || null,
      maintenanceCode: maint?.maintenanceCode,
      notes: body.notes || '',
      createdBy: DEMO_SESSION_USER.id,
      createdByName: DEMO_SESSION_USER.name,
      createdAt: now,
      updatedAt: now,
    };

    if (paidImmediately && paymentDate) {
      db.paymentHistory.unshift({
        id: `pay-${Date.now()}`,
        financialEntryId: entryId,
        amount,
        paymentDate,
        paymentMethod: body.paymentMethod,
        notes: 'Pago no lançamento',
        createdBy: DEMO_SESSION_USER.id,
        createdAt: now,
      });
    }

    db.financialEntries.unshift(newEntry);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newEntry }, { status: 201 });
  }),

  http.put('*/api/v1/financial/entries/:id', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.financialEntries.findIndex((e) => e.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Lançamento não encontrado' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateFinancialEntryPayload;
    const project = body.projectId ? db.projects.find((p) => p.id === body.projectId) : undefined;
    const machine = body.machineId ? db.machines.find((m) => m.id === body.machineId) : undefined;

    const updated: FinancialEntryDTO = {
      ...db.financialEntries[idx],
      ...body,
      projectCode: project ? project.code : db.financialEntries[idx].projectCode,
      projectName: project ? project.name : db.financialEntries[idx].projectName,
      machineCode: machine ? machine.code : db.financialEntries[idx].machineCode,
      machineName: machine ? machine.name : db.financialEntries[idx].machineName,
      updatedAt: new Date().toISOString(),
    };
    db.financialEntries[idx] = updated;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: updated });
  }),

  // Recorrências Mensais
  http.get('*/api/v1/financial/recurrences', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const status = url.searchParams.get('status');

    let list = [...db.financialRecurrences];
    if (type && type !== 'todos') list = list.filter((r) => r.type === type);
    if (status && status !== 'todos') list = list.filter((r) => r.status === status);

    return HttpResponse.json({ success: true, data: list });
  }),

  http.get('*/api/v1/financial/recurrences/:id', ({ params }) => {
    const db = getDemoDb();
    const rec = db.financialRecurrences.find((r) => r.id === params.id);
    if (!rec) {
      return HttpResponse.json({ success: false, message: 'Recorrência não encontrada' }, { status: 404 });
    }
    return HttpResponse.json({ success: true, data: rec });
  }),

  http.post('*/api/v1/financial/recurrences', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as CreateRecurrencePayload;
    const seq = db.counters.financialRecurrence++;
    const now = new Date().toISOString();

    const newRec: FinancialRecurrenceDTO = {
      id: `rec-${Date.now()}`,
      code: `REC-${String(seq).padStart(3, '0')}`,
      type: body.type,
      entityName: body.entityName,
      description: body.description,
      category: body.category,
      amount: Number(body.amount) || 0,
      dueDay: Number(body.dueDay) || 10,
      startDate: body.startDate,
      endDate: body.endDate || null,
      paymentMethod: body.paymentMethod || null,
      status: 'ativa',
      projectId: body.projectId || null,
      machineId: body.machineId || null,
      notes: body.notes || '',
      createdBy: DEMO_SESSION_USER.id,
      createdAt: now,
      updatedAt: now,
    };
    db.financialRecurrences.unshift(newRec);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newRec }, { status: 201 });
  }),

  http.put('*/api/v1/financial/recurrences/:id', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.financialRecurrences.findIndex((r) => r.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Recorrência não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateRecurrencePayload;
    const updated: FinancialRecurrenceDTO = {
      ...db.financialRecurrences[idx],
      ...body,
      status: (body.status as FinancialRecurrenceDTO['status']) || db.financialRecurrences[idx].status,
      updatedAt: new Date().toISOString(),
    };
    db.financialRecurrences[idx] = updated;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: updated });
  }),

  http.patch('*/api/v1/financial/recurrences/:id/status', async ({ params, request }) => {
    const db = getDemoDb();
    const rec = db.financialRecurrences.find((r) => r.id === params.id);
    if (!rec) {
      return HttpResponse.json({ success: false, message: 'Recorrência não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as { status: FinancialRecurrenceDTO['status'] };
    rec.status = body.status;
    rec.updatedAt = new Date().toISOString();
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: { message: 'Status da recorrência atualizado' } });
  }),

  http.delete('*/api/v1/financial/recurrences/:id', ({ params }) => {
    const db = getDemoDb();
    const idx = db.financialRecurrences.findIndex((r) => r.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Recorrência não encontrada' }, { status: 404 });
    }
    db.financialRecurrences.splice(idx, 1);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: { message: 'Recorrência removida com sucesso' } });
  }),
];
