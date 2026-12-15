import { http, HttpResponse } from 'msw';
import { DEMO_SESSION_USER, getDemoDb, saveDemoDb } from '../db';
import type {
  BackendDocCategory,
  BackendDocEntityType,
  BackendDocExpiryStatus,
  DocumentDTO,
  UpdateDocumentPayload,
} from '@/shared/services/api/documentsApi';

function computeExpiryStatus(expiryDate?: string): { expiryStatus: BackendDocExpiryStatus; daysRemaining?: number } {
  if (!expiryDate) return { expiryStatus: 'sem_validade' };
  const diffMs = new Date(expiryDate).getTime() - Date.now();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (daysRemaining < 0) return { expiryStatus: 'vencido', daysRemaining };
  if (daysRemaining <= 30) return { expiryStatus: 'vencendo', daysRemaining };
  return { expiryStatus: 'valido', daysRemaining };
}

function buildSamplePdfBytes(title: string, code: string): Uint8Array {
  const safeText = `SYVO Infra | ${code} - ${title}`.replace(/[^\x20-\x7E]/g, '?');
  const content = `BT /F1 14 Tf 50 750 Td (${safeText}) Tj 0 -24 Td /F1 10 Tf (SYVO Infra - Documento gerado em ambiente de demonstracao.) Tj ET`;
  const pdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${content.length} >> stream
${content}
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000380 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
448
%%EOF`;
  return new TextEncoder().encode(pdf);
}

export const documentsHandlers = [
  // Rotas fixas e específicas ANTES de /:id
  http.get('*/api/v1/documents/summary', () => {
    const db = getDemoDb();
    const docs = db.documents.filter((d) => d.isCurrentVersion);
    const vencidos = docs.filter((d) => d.expiryStatus === 'vencido').length;
    const vencendo = docs.filter((d) => d.expiryStatus === 'vencendo').length;

    return HttpResponse.json({
      success: true,
      data: {
        total: docs.length,
        obras: docs.filter((d) => d.category === 'obras' || d.entityType === 'obra').length,
        maquinas: docs.filter((d) => d.category === 'maquinas' || d.entityType === 'maquina').length,
        colaboradores: docs.filter((d) => d.category === 'colaboradores' || d.entityType === 'colaborador').length,
        vencidosOuVencendo: vencidos + vencendo,
        vencidos,
        vencendo,
      },
    });
  }),

  http.get('*/api/v1/documents/entity/:entityType/:entityId', ({ params }) => {
    const db = getDemoDb();
    const { entityType, entityId } = params;
    const list = db.documents.filter((d) => {
      if (!d.isCurrentVersion) return false;
      if (entityType === 'obra') return d.projectId === entityId;
      if (entityType === 'maquina') return d.machineId === entityId;
      if (entityType === 'colaborador') return d.teamMemberId === entityId;
      if (entityType === 'manutencao') return d.maintenanceId === entityId;
      if (entityType === 'financeiro') return d.financialEntryId === entityId;
      return d.entityType === entityType;
    });

    return HttpResponse.json({
      success: true,
      data: list,
      total: list.length,
    });
  }),

  http.get('*/api/v1/documents', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();
    const category = url.searchParams.get('category');
    const entityType = url.searchParams.get('entityType');
    const projectId = url.searchParams.get('projectId');
    const machineId = url.searchParams.get('machineId');
    const teamMemberId = url.searchParams.get('teamMemberId');
    const maintenanceId = url.searchParams.get('maintenanceId');
    const status = url.searchParams.get('status');
    const expiryStatus = url.searchParams.get('expiryStatus');
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') || 100));

    let list = db.documents.filter((d) => d.isCurrentVersion);
    if (search) {
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(search) ||
          d.code.toLowerCase().includes(search) ||
          d.fileName.toLowerCase().includes(search) ||
          d.documentType.toLowerCase().includes(search)
      );
    }
    if (category) list = list.filter((d) => d.category === category);
    if (entityType) list = list.filter((d) => d.entityType === entityType);
    if (projectId) list = list.filter((d) => d.projectId === projectId);
    if (machineId) list = list.filter((d) => d.machineId === machineId);
    if (teamMemberId) list = list.filter((d) => d.teamMemberId === teamMemberId);
    if (maintenanceId) list = list.filter((d) => d.maintenanceId === maintenanceId);
    if (status) list = list.filter((d) => d.status === status);
    if (expiryStatus) list = list.filter((d) => d.expiryStatus === expiryStatus);

    const total = list.length;
    const start = (page - 1) * pageSize;
    const data = list.slice(start, start + pageSize);

    return HttpResponse.json({
      success: true,
      data,
      meta: { page, pageSize, total },
    });
  }),

  http.post('*/api/v1/documents', async ({ request }) => {
    const db = getDemoDb();
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const title = String(formData.get('title') || file?.name || 'Novo Documento');
    const category = (String(formData.get('category') || 'gerais') as BackendDocCategory);
    const entityType = (String(formData.get('entityType') || 'geral') as BackendDocEntityType);
    const documentType = String(formData.get('documentType') || 'Documento');
    const expiryDate = formData.get('expiryDate') ? String(formData.get('expiryDate')) : undefined;
    const issueDate = formData.get('issueDate') ? String(formData.get('issueDate')) : new Date().toISOString().substring(0, 10);
    const projectId = formData.get('projectId') ? String(formData.get('projectId')) : undefined;
    const machineId = formData.get('machineId') ? String(formData.get('machineId')) : undefined;
    const teamMemberId = formData.get('teamMemberId') ? String(formData.get('teamMemberId')) : undefined;
    const maintenanceId = formData.get('maintenanceId') ? String(formData.get('maintenanceId')) : undefined;
    const financialEntryId = formData.get('financialEntryId') ? String(formData.get('financialEntryId')) : undefined;

    const project = projectId ? db.projects.find((p) => p.id === projectId) : undefined;
    const machine = machineId ? db.machines.find((m) => m.id === machineId) : undefined;
    const teamMember = teamMemberId ? db.teamMembers.find((t) => t.id === teamMemberId) : undefined;
    const maint = maintenanceId ? db.maintenances.find((m) => m.id === maintenanceId) : undefined;

    const seq = db.counters.document++;
    const now = new Date().toISOString();
    const id = `doc-${Date.now()}`;
    const fileName = file?.name || `${title.toLowerCase().replace(/\s+/g, '-')}.pdf`;
    const fileExtension = fileName.includes('.') ? fileName.split('.').pop() || 'pdf' : 'pdf';
    const { expiryStatus, daysRemaining } = computeExpiryStatus(expiryDate);

    const newDoc: DocumentDTO = {
      id,
      code: `DOC-${String(seq).padStart(3, '0')}`,
      title,
      description: String(formData.get('description') || ''),
      category,
      documentType,
      subcategory: formData.get('subcategory') ? String(formData.get('subcategory')) : undefined,
      fileName,
      fileExtension,
      mimeType: file?.type || 'application/pdf',
      fileSizeBytes: file?.size || 102400,
      fileHash: `demo-${Date.now()}`,
      issueDate,
      expiryDate,
      responsible: String(formData.get('responsible') || DEMO_SESSION_USER.name),
      entityType,
      projectId,
      projectCode: project?.code,
      projectName: project?.name,
      machineId,
      machineCode: machine?.code,
      machineName: machine?.name,
      teamMemberId,
      teamMemberName: teamMember?.name,
      maintenanceId,
      maintenanceCode: maint?.maintenanceCode,
      financialEntryId,
      version: 1,
      isCurrentVersion: true,
      status: expiryStatus === 'vencido' ? 'expirado' : 'ativo',
      notes: String(formData.get('notes') || ''),
      uploadedBy: DEMO_SESSION_USER.id,
      uploadedByName: DEMO_SESSION_USER.name,
      createdAt: now,
      updatedAt: now,
      daysRemaining,
      expiryStatus,
    };

    db.documents.unshift(newDoc);
    db.documentAuditLogs.unshift({
      id: `aud-${Date.now()}`,
      documentId: id,
      userId: DEMO_SESSION_USER.id,
      userName: DEMO_SESSION_USER.name,
      action: 'upload',
      ipAddress: '127.0.0.1',
      userAgent: 'Demo Browser',
      details: { fileName, version: 1 },
      createdAt: now,
    });

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newDoc, message: 'Documento cadastrado com sucesso' }, { status: 201 });
  }),

  http.get('*/api/v1/documents/:id/preview', ({ params }) => {
    const db = getDemoDb();
    const doc = db.documents.find((d) => d.id === params.id);
    if (!doc) {
      return HttpResponse.json({ success: false, message: 'Documento não encontrado' }, { status: 404 });
    }
    const bytes = buildSamplePdfBytes(doc.title, doc.code);
    return new HttpResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${doc.fileName}"`,
      },
    });
  }),

  http.get('*/api/v1/documents/:id/download', ({ params }) => {
    const db = getDemoDb();
    const doc = db.documents.find((d) => d.id === params.id);
    if (!doc) {
      return HttpResponse.json({ success: false, message: 'Documento não encontrado' }, { status: 404 });
    }
    const bytes = buildSamplePdfBytes(doc.title, doc.code);
    return new HttpResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${doc.fileName}"`,
      },
    });
  }),

  http.post('*/api/v1/documents/:id/replace', async ({ params, request }) => {
    const db = getDemoDb();
    const oldDoc = db.documents.find((d) => d.id === params.id);
    if (!oldDoc) {
      return HttpResponse.json({ success: false, message: 'Documento não encontrado' }, { status: 404 });
    }
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const now = new Date().toISOString();

    oldDoc.isCurrentVersion = false;
    oldDoc.status = 'substituido';
    oldDoc.updatedAt = now;

    const newVersion: DocumentDTO = {
      ...oldDoc,
      id: `doc-${Date.now()}`,
      fileName: file?.name || oldDoc.fileName,
      fileSizeBytes: file?.size || oldDoc.fileSizeBytes,
      version: oldDoc.version + 1,
      isCurrentVersion: true,
      rootDocumentId: oldDoc.rootDocumentId || oldDoc.id,
      replacesDocumentId: oldDoc.id,
      status: 'ativo',
      createdAt: now,
      updatedAt: now,
    };

    db.documents.unshift(newVersion);
    db.documentAuditLogs.unshift({
      id: `aud-${Date.now()}`,
      documentId: newVersion.id,
      userId: DEMO_SESSION_USER.id,
      userName: DEMO_SESSION_USER.name,
      action: 'replace',
      ipAddress: '127.0.0.1',
      userAgent: 'Demo Browser',
      details: { fileName: newVersion.fileName, version: newVersion.version },
      createdAt: now,
    });

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newVersion, message: 'Nova versão registrada com sucesso' });
  }),

  http.get('*/api/v1/documents/:id/versions', ({ params }) => {
    const db = getDemoDb();
    const doc = db.documents.find((d) => d.id === params.id);
    if (!doc) {
      return HttpResponse.json({ success: false, message: 'Documento não encontrado' }, { status: 404 });
    }
    const rootId = doc.rootDocumentId || doc.id;
    const versions = db.documents.filter((d) => d.id === rootId || d.rootDocumentId === rootId || d.id === doc.id);
    return HttpResponse.json({ success: true, data: versions, total: versions.length });
  }),

  http.get('*/api/v1/documents/:id/audit-logs', ({ params }) => {
    const db = getDemoDb();
    const logs = db.documentAuditLogs.filter((l) => l.documentId === params.id);
    return HttpResponse.json({ success: true, data: logs, total: logs.length });
  }),

  http.get('*/api/v1/documents/:id', ({ params }) => {
    const db = getDemoDb();
    const doc = db.documents.find((d) => d.id === params.id);
    if (!doc) {
      return HttpResponse.json({ success: false, message: 'Documento não encontrado' }, { status: 404 });
    }
    return HttpResponse.json({ success: true, data: doc });
  }),

  http.patch('*/api/v1/documents/:id', async ({ params, request }) => {
    const db = getDemoDb();
    const idx = db.documents.findIndex((d) => d.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Documento não encontrado' }, { status: 404 });
    }
    const body = (await request.json()) as UpdateDocumentPayload;
    const expiryDate = body.expiryDate !== undefined ? body.expiryDate : db.documents[idx].expiryDate;
    const { expiryStatus, daysRemaining } = computeExpiryStatus(expiryDate);

    db.documents[idx] = {
      ...db.documents[idx],
      ...body,
      expiryDate,
      expiryStatus,
      daysRemaining,
      updatedAt: new Date().toISOString(),
    };
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: db.documents[idx], message: 'Documento atualizado com sucesso' });
  }),

  http.delete('*/api/v1/documents/:id', ({ params }) => {
    const db = getDemoDb();
    const idx = db.documents.findIndex((d) => d.id === params.id);
    if (idx === -1) {
      return HttpResponse.json({ success: false, message: 'Documento não encontrado' }, { status: 404 });
    }
    db.documents.splice(idx, 1);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, message: 'Documento removido com sucesso' });
  }),
];
