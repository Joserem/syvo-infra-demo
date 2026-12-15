import { http, HttpResponse } from 'msw';
import { getDemoDb, saveDemoDb } from '../db';
import type {
  CreateMachinePayload,
  MachineDTO,
  UpdateMachinePayload,
  UpdateMachineStatusPayload,
} from '@/shared/services/api/machinesApi';

export const machinesHandlers = [
  // Rota fixa /summary ANTES de /:id
  http.get('*/api/v1/machines/summary', () => {
    const db = getDemoDb();
    const m = db.machines;
    return HttpResponse.json({
      success: true,
      data: {
        total: m.length,
        operating: m.filter((x) => x.status === 'operando').length,
        available: m.filter((x) => x.status === 'disponivel').length,
        maintenance: m.filter((x) => x.status === 'manutencao').length,
        reserved: m.filter((x) => x.status === 'reservada').length,
        inactive: m.filter((x) => x.status === 'inativa').length,
        notInformed: m.filter((x) => x.status === 'nao_informado').length,
      },
    });
  }),

  http.get('*/api/v1/machines', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const type = url.searchParams.get('type');
    const category = url.searchParams.get('category');
    const status = url.searchParams.get('status');
    const locationType = url.searchParams.get('location_type');
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.max(1, Number(url.searchParams.get('limit') || 50));

    let list = [...db.machines];
    if (search) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(search) ||
          m.code.toLowerCase().includes(search) ||
          m.type.toLowerCase().includes(search) ||
          (m.brand || '').toLowerCase().includes(search) ||
          (m.model || '').toLowerCase().includes(search) ||
          m.locationName.toLowerCase().includes(search)
      );
    }
    if (type && type !== 'todos') {
      list = list.filter((m) => m.type === type);
    }
    if (category && category !== 'todos') {
      list = list.filter((m) => m.category === category);
    }
    if (status && status !== 'todos') {
      list = list.filter((m) => m.status === status);
    }
    if (locationType && locationType !== 'todos') {
      list = list.filter((m) => m.locationType === locationType);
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

  http.get('*/api/v1/machines/:id', ({ params }) => {
    const db = getDemoDb();
    const machine = db.machines.find((m) => m.id === params.id);
    if (!machine) {
      return HttpResponse.json({ success: false, message: 'Máquina não encontrada' }, { status: 404 });
    }
    return HttpResponse.json({ success: true, data: machine });
  }),

  http.post('*/api/v1/machines', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as CreateMachinePayload;
    const seq = db.counters.machine++;
    const now = new Date().toISOString();
    const newMachine: MachineDTO = {
      id: `maq-${Date.now()}`,
      code: body.code || `MAQ-${String(seq).padStart(3, '0')}`,
      name: body.name,
      type: body.type,
      category: 'Linha Amarela',
      brand: body.brand || '',
      model: body.model || '',
      year: body.year ?? null,
      serialNumber: body.serialNumber || '',
      chassi: body.chassi || '',
      licensePlate: body.licensePlate || '',
      status: body.status || 'disponivel',
      locationType: body.locationType || 'galpao',
      locationName: body.locationName || 'Galpão Central',
      hourlyRateBrl: body.hourlyRateBrl ?? null,
      hourlyRate: body.hourlyRateBrl ?? null,
      fuelType: body.fuelType || 'Diesel S10',
      powerHp: body.powerHp ?? null,
      operatingWeightTon: body.operatingWeightTon ?? null,
      bucketCapacityM3: body.bucketCapacityM3 ?? null,
      photoUrl: body.photoUrl,
      acquisitionDate: body.acquisitionDate ?? null,
      notes: body.notes || '',
      createdAt: now,
      updatedAt: now,
    };
    db.machines.unshift(newMachine);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newMachine }, { status: 201 });
  }),

  http.put('*/api/v1/machines/:id', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.machines.findIndex((m) => m.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Máquina não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateMachinePayload;
    const updated: MachineDTO = {
      ...db.machines[idx],
      ...body,
      hourlyRate: body.hourlyRateBrl !== undefined ? body.hourlyRateBrl : db.machines[idx].hourlyRate,
      updatedAt: new Date().toISOString(),
    };
    db.machines[idx] = updated;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: updated });
  }),

  http.patch('*/api/v1/machines/:id/status', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.machines.findIndex((m) => m.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Máquina não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateMachineStatusPayload;
    db.machines[idx] = {
      ...db.machines[idx],
      status: body.status,
      locationType: body.locationType ?? db.machines[idx].locationType,
      locationName: body.locationName ?? db.machines[idx].locationName,
      updatedAt: new Date().toISOString(),
    };
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: db.machines[idx] });
  }),

  http.delete('*/api/v1/machines/:id', ({ params }) => {
    const db = getDemoDb();
    const idx = db.machines.findIndex((m) => m.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Máquina não encontrada' }, { status: 404 });
    }
    if (db.machines[idx].status === 'operando') {
      return HttpResponse.json(
        { success: false, message: 'Não é possível excluir uma máquina em operação.' },
        { status: 400 }
      );
    }
    db.machines.splice(idx, 1);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: null });
  }),
];
