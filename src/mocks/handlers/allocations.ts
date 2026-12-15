import { http, HttpResponse } from 'msw';
import { DEMO_SESSION_USER, getDemoDb, saveDemoDb } from '../db';
import type {
  AssignOperatorPayload,
  CompleteProjectPayload,
  DemobilizeMachinePayload,
  DemobilizeTeamMemberPayload,
  MachineAllocationDetail,
  MobilizeMachinePayload,
  MobilizeTeamMemberPayload,
  ReopenProjectPayload,
  TeamAllocationDetail,
  TransferMachinePayload,
  TransferTeamMemberPayload,
  UnassignOperatorPayload,
} from '@/shared/services/api/allocationsApi';

export const allocationsHandlers = [
  // Mobilizar máquina
  http.post('*/api/v1/allocations/machines/mobilize', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as MobilizeMachinePayload;
    const machine = db.machines.find((m) => m.id === body.machineId);
    const project = db.projects.find((p) => p.id === body.projectId);
    if (!machine || !project) {
      return HttpResponse.json({ success: false, message: 'Máquina ou obra não encontrada' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const allocatedAt = body.allocatedAt || now;
    const allocId = `alloc-m-${Date.now()}`;

    let activeOperator: MachineAllocationDetail['activeOperator'] = null;
    if (body.operatorTeamMemberId) {
      const op = db.teamMembers.find((t) => t.id === body.operatorTeamMemberId);
      if (op) {
        const asgId = `asg-${Date.now()}`;
        activeOperator = {
          assignmentId: asgId,
          teamMemberId: op.id,
          memberName: op.name,
          name: op.name,
          memberRole: op.role,
          role: op.role,
          phone: op.phone,
          assignedAt: allocatedAt,
        };
        const existingTeamAlloc = db.teamAllocations.find(
          (ta) => ta.teamMemberId === op.id && ta.projectId === project.id && !ta.releasedAt
        );
        if (existingTeamAlloc) {
          existingTeamAlloc.assignedMachine = {
            assignmentId: asgId,
            machineId: machine.id,
            code: machine.code,
            name: machine.name,
            type: machine.type,
            assignedAt: allocatedAt,
          };
        } else {
          db.teamAllocations.unshift({
            id: `alloc-t-${Date.now()}`,
            teamMemberId: op.id,
            memberName: op.name,
            memberRole: op.role,
            memberPhone: op.phone,
            projectId: project.id,
            projectCode: project.code,
            projectName: project.name,
            allocatedAt,
            releasedAt: null,
            roleOnProject: 'Operador',
            notes: body.notes || '',
            assignedMachine: {
              assignmentId: asgId,
              machineId: machine.id,
              code: machine.code,
              name: machine.name,
              type: machine.type,
              assignedAt: allocatedAt,
            },
            createdBy: DEMO_SESSION_USER.id,
            releasedBy: null,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    }

    const detail: MachineAllocationDetail = {
      id: allocId,
      machineId: machine.id,
      machineCode: machine.code,
      machineName: machine.name,
      machineType: machine.type,
      machinePhoto: machine.photoUrl,
      projectId: project.id,
      projectCode: project.code,
      projectName: project.name,
      allocatedAt,
      releasedAt: null,
      notes: body.notes || '',
      activeOperator,
      createdBy: DEMO_SESSION_USER.id,
      releasedBy: null,
      createdAt: now,
      updatedAt: now,
    };

    db.machineAllocations.unshift(detail);
    machine.status = 'operando';
    machine.locationType = 'projeto';
    machine.locationName = project.name;
    machine.updatedAt = now;

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: detail }, { status: 201 });
  }),

  // Desmobilizar máquina
  http.post('*/api/v1/allocations/machines/:allocId/demobilize', async ({ params, request }) => {
    const db = getDemoDb();
    const alloc = db.machineAllocations.find((a) => a.id === params.allocId);
    if (!alloc) {
      return HttpResponse.json({ success: false, message: 'Alocação não encontrada' }, { status: 404 });
    }
    const body = (await request.json().catch(() => ({}))) as DemobilizeMachinePayload;
    const now = new Date().toISOString();
    alloc.releasedAt = body.releasedAt || now;
    alloc.releasedBy = DEMO_SESSION_USER.id;
    alloc.updatedAt = now;
    if (body.notes) alloc.notes = body.notes;

    if (alloc.activeOperator) {
      const asgId = alloc.activeOperator.assignmentId;
      const ta = db.teamAllocations.find((t) => t.assignedMachine?.assignmentId === asgId);
      if (ta) ta.assignedMachine = null;
      alloc.activeOperator = null;
    }

    const machine = db.machines.find((m) => m.id === alloc.machineId);
    if (machine) {
      machine.status = body.targetStatus || 'disponivel';
      machine.locationType = body.locationType || 'galpao';
      machine.locationName = body.locationName || 'Galpão Central';
      machine.updatedAt = now;
    }

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: null });
  }),

  // Transferir máquina
  http.post('*/api/v1/allocations/machines/:allocId/transfer', async ({ params, request }) => {
    const db = getDemoDb();
    const oldAlloc = db.machineAllocations.find((a) => a.id === params.allocId);
    if (!oldAlloc) {
      return HttpResponse.json({ success: false, message: 'Alocação não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as TransferMachinePayload;
    const targetProject = db.projects.find((p) => p.id === body.targetProjectId);
    if (!targetProject) {
      return HttpResponse.json({ success: false, message: 'Obra destino não encontrada' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const transferDate = body.transferDate || now;
    oldAlloc.releasedAt = transferDate;
    oldAlloc.releasedBy = DEMO_SESSION_USER.id;
    oldAlloc.activeOperator = null;
    oldAlloc.updatedAt = now;

    const newAlloc: MachineAllocationDetail = {
      id: `alloc-m-${Date.now()}`,
      machineId: oldAlloc.machineId,
      machineCode: oldAlloc.machineCode,
      machineName: oldAlloc.machineName,
      machineType: oldAlloc.machineType,
      machinePhoto: oldAlloc.machinePhoto,
      projectId: targetProject.id,
      projectCode: targetProject.code,
      projectName: targetProject.name,
      allocatedAt: transferDate,
      releasedAt: null,
      notes: body.notes || `Transferida de ${oldAlloc.projectName}`,
      activeOperator: null,
      createdBy: DEMO_SESSION_USER.id,
      releasedBy: null,
      createdAt: now,
      updatedAt: now,
    };
    db.machineAllocations.unshift(newAlloc);

    const machine = db.machines.find((m) => m.id === oldAlloc.machineId);
    if (machine) {
      machine.status = 'operando';
      machine.locationType = 'projeto';
      machine.locationName = targetProject.name;
      machine.updatedAt = now;
    }

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newAlloc });
  }),

  // Mobilizar colaborador
  http.post('*/api/v1/allocations/team/mobilize', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as MobilizeTeamMemberPayload;
    const member = db.teamMembers.find((m) => m.id === body.teamMemberId);
    const project = db.projects.find((p) => p.id === body.projectId);
    if (!member || !project) {
      return HttpResponse.json({ success: false, message: 'Colaborador ou obra não encontrada' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const allocatedAt = body.allocatedAt || now;
    let assignedMachine: TeamAllocationDetail['assignedMachine'] = null;

    if (body.assignToMachineAllocationId) {
      const mAlloc = db.machineAllocations.find((a) => a.id === body.assignToMachineAllocationId && !a.releasedAt);
      if (mAlloc) {
        const asgId = `asg-${Date.now()}`;
        assignedMachine = {
          assignmentId: asgId,
          machineId: mAlloc.machineId,
          code: mAlloc.machineCode,
          name: mAlloc.machineName,
          type: mAlloc.machineType,
          assignedAt: allocatedAt,
        };
        mAlloc.activeOperator = {
          assignmentId: asgId,
          teamMemberId: member.id,
          memberName: member.name,
          name: member.name,
          memberRole: member.role,
          role: member.role,
          phone: member.phone,
          assignedAt: allocatedAt,
        };
      }
    }

    const detail: TeamAllocationDetail = {
      id: `alloc-t-${Date.now()}`,
      teamMemberId: member.id,
      memberName: member.name,
      memberRole: member.role,
      memberPhone: member.phone,
      projectId: project.id,
      projectCode: project.code,
      projectName: project.name,
      allocatedAt,
      releasedAt: null,
      roleOnProject: body.roleOnProject || member.role,
      notes: body.notes || '',
      assignedMachine,
      createdBy: DEMO_SESSION_USER.id,
      releasedBy: null,
      createdAt: now,
      updatedAt: now,
    };

    db.teamAllocations.unshift(detail);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: detail }, { status: 201 });
  }),

  // Desmobilizar colaborador
  http.post('*/api/v1/allocations/team/:allocId/demobilize', async ({ params, request }) => {
    const db = getDemoDb();
    const alloc = db.teamAllocations.find((a) => a.id === params.allocId);
    if (!alloc) {
      return HttpResponse.json({ success: false, message: 'Alocação não encontrada' }, { status: 404 });
    }
    const body = (await request.json().catch(() => ({}))) as DemobilizeTeamMemberPayload;
    const now = new Date().toISOString();
    alloc.releasedAt = body.releasedAt || now;
    alloc.releasedBy = DEMO_SESSION_USER.id;
    alloc.updatedAt = now;
    if (body.notes) alloc.notes = body.notes;

    if (alloc.assignedMachine) {
      const asgId = alloc.assignedMachine.assignmentId;
      const ma = db.machineAllocations.find((m) => m.activeOperator?.assignmentId === asgId);
      if (ma) ma.activeOperator = null;
      alloc.assignedMachine = null;
    }

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: null });
  }),

  // Transferir colaborador
  http.post('*/api/v1/allocations/team/:allocId/transfer', async ({ params, request }) => {
    const db = getDemoDb();
    const oldAlloc = db.teamAllocations.find((a) => a.id === params.allocId);
    if (!oldAlloc) {
      return HttpResponse.json({ success: false, message: 'Alocação não encontrada' }, { status: 404 });
    }
    const body = (await request.json()) as TransferTeamMemberPayload;
    const targetProject = db.projects.find((p) => p.id === body.targetProjectId);
    if (!targetProject) {
      return HttpResponse.json({ success: false, message: 'Obra destino não encontrada' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const transferDate = body.transferDate || now;
    oldAlloc.releasedAt = transferDate;
    oldAlloc.releasedBy = DEMO_SESSION_USER.id;
    if (oldAlloc.assignedMachine) {
      const asgId = oldAlloc.assignedMachine.assignmentId;
      const ma = db.machineAllocations.find((m) => m.activeOperator?.assignmentId === asgId);
      if (ma) ma.activeOperator = null;
      oldAlloc.assignedMachine = null;
    }
    oldAlloc.updatedAt = now;

    const newAlloc: TeamAllocationDetail = {
      id: `alloc-t-${Date.now()}`,
      teamMemberId: oldAlloc.teamMemberId,
      memberName: oldAlloc.memberName,
      memberRole: oldAlloc.memberRole,
      memberPhone: oldAlloc.memberPhone,
      projectId: targetProject.id,
      projectCode: targetProject.code,
      projectName: targetProject.name,
      allocatedAt: transferDate,
      releasedAt: null,
      roleOnProject: body.roleOnProject || oldAlloc.roleOnProject,
      notes: body.notes || `Transferido de ${oldAlloc.projectName}`,
      assignedMachine: null,
      createdBy: DEMO_SESSION_USER.id,
      releasedBy: null,
      createdAt: now,
      updatedAt: now,
    };

    db.teamAllocations.unshift(newAlloc);
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: newAlloc });
  }),

  // Designar operador <-> máquina
  http.post('*/api/v1/allocations/operators/assign', async ({ request }) => {
    const db = getDemoDb();
    const body = (await request.json()) as AssignOperatorPayload;
    const mAlloc = db.machineAllocations.find((a) => a.id === body.machineAllocationId);
    const tAlloc = db.teamAllocations.find((a) => a.id === body.teamAllocationId);
    if (!mAlloc || !tAlloc) {
      return HttpResponse.json({ success: false, message: 'Alocação de máquina ou colaborador não encontrada' }, { status: 404 });
    }

    const assignedAt = body.assignedAt || new Date().toISOString();
    const asgId = `asg-${Date.now()}`;

    mAlloc.activeOperator = {
      assignmentId: asgId,
      teamMemberId: tAlloc.teamMemberId,
      memberName: tAlloc.memberName,
      name: tAlloc.memberName,
      memberRole: tAlloc.memberRole,
      role: tAlloc.memberRole,
      phone: tAlloc.memberPhone,
      notes: body.notes,
      assignedAt,
    };
    tAlloc.assignedMachine = {
      assignmentId: asgId,
      machineId: mAlloc.machineId,
      code: mAlloc.machineCode,
      name: mAlloc.machineName,
      type: mAlloc.machineType,
      assignedAt,
    };

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: null });
  }),

  // Remover designação de operador
  http.post('*/api/v1/allocations/operators/:assignmentId/unassign', async ({ params, request }) => {
    const db = getDemoDb();
    await request.json().catch(() => ({} as UnassignOperatorPayload));
    const asgId = params.assignmentId;

    db.machineAllocations.forEach((ma) => {
      if (ma.activeOperator?.assignmentId === asgId) {
        ma.activeOperator = null;
      }
    });
    db.teamAllocations.forEach((ta) => {
      if (ta.assignedMachine?.assignmentId === asgId) {
        ta.assignedMachine = null;
      }
    });

    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: null });
  }),

  // Listagens por obra / histórico
  http.get('*/api/v1/allocations/projects/:projectId/machines', ({ params, request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const activeOnly = url.searchParams.get('active_only') !== 'false';
    const list = db.machineAllocations.filter(
      (a) => a.projectId === params.projectId && (!activeOnly || !a.releasedAt)
    );
    return HttpResponse.json({ success: true, data: list });
  }),

  http.get('*/api/v1/allocations/projects/:projectId/team', ({ params, request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const activeOnly = url.searchParams.get('active_only') !== 'false';
    const list = db.teamAllocations.filter(
      (a) => a.projectId === params.projectId && (!activeOnly || !a.releasedAt)
    );
    return HttpResponse.json({ success: true, data: list });
  }),

  http.get('*/api/v1/allocations/machines/:machineId/history', ({ params }) => {
    const db = getDemoDb();
    const list = db.machineAllocations.filter((a) => a.machineId === params.machineId);
    return HttpResponse.json({ success: true, data: list });
  }),

  http.get('*/api/v1/allocations/team/:memberId/history', ({ params }) => {
    const db = getDemoDb();
    const list = db.teamAllocations.filter((a) => a.teamMemberId === params.memberId);
    return HttpResponse.json({ success: true, data: list });
  }),

  // Encerramento e reabertura de obras
  http.get('*/api/v1/projects/:projectId/completion-check', ({ params }) => {
    const db = getDemoDb();
    const project = db.projects.find((p) => p.id === params.projectId);
    if (!project) {
      return HttpResponse.json({ success: false, message: 'Obra não encontrada' }, { status: 404 });
    }
    const pendingMachines = db.machineAllocations.filter(
      (a) => a.projectId === project.id && !a.releasedAt
    );
    const pendingTeamMembers = db.teamAllocations.filter(
      (a) => a.projectId === project.id && !a.releasedAt
    );
    const activeAssignmentsCount = pendingMachines.filter((m) => m.activeOperator).length;
    const blockingIssues: string[] = [];
    if (pendingMachines.length > 0) {
      blockingIssues.push(`${pendingMachines.length} máquina(s) ainda mobilizada(s) nesta obra.`);
    }
    if (pendingTeamMembers.length > 0) {
      blockingIssues.push(`${pendingTeamMembers.length} colaborador(es) ainda alocado(s) nesta obra.`);
    }

    return HttpResponse.json({
      success: true,
      data: {
        projectId: project.id,
        projectCode: project.code,
        projectName: project.name,
        currentStatus: project.status,
        canComplete: pendingMachines.length === 0 && pendingTeamMembers.length === 0,
        activeMachinesCount: pendingMachines.length,
        activeTeamMembersCount: pendingTeamMembers.length,
        activeAssignmentsCount,
        pendingMachines,
        pendingTeamMembers,
        blockingIssues,
      },
    });
  }),

  http.post('*/api/v1/projects/:projectId/complete', async ({ params, request }) => {
    const db = getDemoDb();
    const project = db.projects.find((p) => p.id === params.projectId);
    if (!project) {
      return HttpResponse.json({ success: false, message: 'Obra não encontrada' }, { status: 404 });
    }
    const body = (await request.json().catch(() => ({}))) as CompleteProjectPayload;
    const now = new Date().toISOString();
    project.status = 'concluida';
    project.actualEndDate = body.completedAt || now.substring(0, 10);
    if (body.notes) project.notes = body.notes;
    project.updatedAt = now;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: project });
  }),

  http.post('*/api/v1/projects/:projectId/reopen', async ({ params, request }) => {
    const db = getDemoDb();
    const project = db.projects.find((p) => p.id === params.projectId);
    if (!project) {
      return HttpResponse.json({ success: false, message: 'Obra não encontrada' }, { status: 404 });
    }
    const body = (await request.json().catch(() => ({}))) as ReopenProjectPayload;
    const now = new Date().toISOString();
    project.status = body.targetStatus || 'em_andamento';
    project.actualEndDate = null;
    if (body.reason) project.notes = body.reason;
    project.updatedAt = now;
    saveDemoDb(db);
    return HttpResponse.json({ success: true, data: project });
  }),
];
