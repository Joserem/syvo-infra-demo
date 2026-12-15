import { fakerPT_BR as faker } from '@faker-js/faker';
import type { SystemUser, MachineStatus, LocationType, ProjectStatus } from '@/shared/types';
import type { MachineDTO } from '@/shared/services/api/machinesApi';
import type { ProjectDTO } from '@/shared/services/api/projectsApi';
import type { TeamMemberDTO } from '@/shared/services/api/teamApi';
import type { MachineAllocationDetail, TeamAllocationDetail } from '@/shared/services/api/allocationsApi';
import type { MachineMaintenanceDetailDTO, MaintenanceType, MaintenanceStatus } from '@/shared/services/api/maintenancesApi';
import type {
  FinancialEntryDTO,
  FinancialRecurrenceDTO,
  PaymentHistoryItemDTO,
} from '@/shared/services/api/financialApi';
import type {
  DocumentDTO,
  DocumentAuditLogDTO,
  BackendDocCategory,
  BackendDocEntityType,
  BackendDocExpiryStatus,
} from '@/shared/services/api/documentsApi';

export const DEMO_DB_STORAGE_KEY = 'demo-db';
const FAKER_SEED = 20261215;

export interface DemoDb {
  users: SystemUser[];
  machines: MachineDTO[];
  projects: ProjectDTO[];
  teamMembers: TeamMemberDTO[];
  machineAllocations: MachineAllocationDetail[];
  teamAllocations: TeamAllocationDetail[];
  maintenances: MachineMaintenanceDetailDTO[];
  financialEntries: FinancialEntryDTO[];
  paymentHistory: PaymentHistoryItemDTO[];
  financialRecurrences: FinancialRecurrenceDTO[];
  documents: DocumentDTO[];
  documentAuditLogs: DocumentAuditLogDTO[];
  counters: {
    machine: number;
    project: number;
    maintenance: number;
    financialEntry: number;
    financialRecurrence: number;
    document: number;
  };
}

export const DEMO_SESSION_USER: SystemUser = {
  id: 'usr-demo-001',
  name: 'Usuário Demo',
  email: 'demo@syvoinfra.example.com',
  username: 'demo',
  role: 'administrador',
  status: 'ativo',
  initials: 'UD',
  department: 'Diretoria / Operações',
  createdAt: '2025-01-10T09:00:00.000Z',
  lastLoginAt: new Date().toISOString(),
};

function padCode(prefix: string, num: number, width = 3): string {
  return `${prefix}-${String(num).padStart(width, '0')}`;
}

function isoDateOffset(daysOffset: number, baseDate = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().substring(0, 10);
}

function isoDateTimeOffset(daysOffset: number, baseDate = new Date()): string {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString();
}

function formatCpf(raw: string): string {
  const digits = raw.replace(/\D/g, '').padStart(11, '0').slice(0, 11);
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

function createSeededDb(): DemoDb {
  faker.seed(FAKER_SEED);
  const now = new Date();

  // 1. Usuários do sistema
  const users: SystemUser[] = [
    { ...DEMO_SESSION_USER, lastLoginAt: now.toISOString() },
    {
      id: 'usr-demo-002',
      name: 'Mariana Costa',
      email: 'mariana.costa@syvoinfra.example.com',
      username: 'mariana.costa',
      role: 'gestor',
      status: 'ativo',
      initials: 'MC',
      department: 'Gestão de Obras',
      createdAt: '2025-02-15T10:30:00.000Z',
      lastLoginAt: isoDateTimeOffset(-1, now),
    },
    {
      id: 'usr-demo-003',
      name: 'Rafael Almeida',
      email: 'rafael.almeida@syvoinfra.example.com',
      username: 'rafael.almeida',
      role: 'operacional',
      status: 'ativo',
      initials: 'RA',
      department: 'Frota & Manutenção',
      createdAt: '2025-03-20T14:00:00.000Z',
      lastLoginAt: isoDateTimeOffset(-3, now),
    },
    {
      id: 'usr-demo-004',
      name: 'Camila Ferreira',
      email: 'camila.ferreira@syvoinfra.example.com',
      username: 'camila.ferreira',
      role: 'gestor',
      status: 'inativo',
      initials: 'CF',
      department: 'Financeiro',
      createdAt: '2025-04-05T09:15:00.000Z',
    },
  ];

  // 2. Obras / Projetos
  const projectTemplates: Array<{
    name: string;
    clientName: string;
    status: ProjectStatus;
    contractValue: number;
    startOffset: number;
    endOffset: number;
    city: string;
    state: string;
  }> = [
    {
      name: 'Terraplanagem Loteamento Vista Verde',
      clientName: 'Construtora Horizonte Ltda',
      status: 'em_andamento',
      contractValue: 485000,
      startOffset: -120,
      endOffset: 90,
      city: 'Campinas',
      state: 'SP',
    },
    {
      name: 'Duplicação Rodovia Estadual Km 42',
      clientName: 'Vias & Pavimentos S.A.',
      status: 'em_andamento',
      contractValue: 920000,
      startOffset: -180,
      endOffset: 150,
      city: 'Sorocaba',
      state: 'SP',
    },
    {
      name: 'Infraestrutura Parque Logístico Sul',
      clientName: 'Grupo Industrial Delta',
      status: 'em_andamento',
      contractValue: 640000,
      startOffset: -75,
      endOffset: 110,
      city: 'Jundiaí',
      state: 'SP',
    },
    {
      name: 'Drenagem Urbana Bairro Novo Tempo',
      clientName: 'Prefeitura Municipal / Consórcio Águas',
      status: 'planejamento',
      contractValue: 350000,
      startOffset: 15,
      endOffset: 180,
      city: 'Piracicaba',
      state: 'SP',
    },
    {
      name: 'Escavação e Contenção Edifício Atlas',
      clientName: 'Incorporadora Atlas S.A.',
      status: 'pausada',
      contractValue: 290000,
      startOffset: -95,
      endOffset: 45,
      city: 'São Paulo',
      state: 'SP',
    },
    {
      name: 'Pavimentação Distrito Industrial Norte',
      clientName: 'Engenharia Progresso Ltda',
      status: 'concluida',
      contractValue: 410000,
      startOffset: -260,
      endOffset: -30,
      city: 'Ribeirão Preto',
      state: 'SP',
    },
  ];

  const projects: ProjectDTO[] = projectTemplates.map((tpl, idx) => {
    const code = padCode('OBR', idx + 1);
    const id = `proj-${String(idx + 1).padStart(3, '0')}`;
    const startDate = isoDateOffset(tpl.startOffset, now);
    const expectedEndDate = isoDateOffset(tpl.endOffset, now);
    const actualEndDate = tpl.status === 'concluida' ? isoDateOffset(tpl.endOffset - 2, now) : null;
    const managerName = faker.person.fullName();
    return {
      id,
      code,
      name: tpl.name,
      clientName: tpl.clientName,
      client: tpl.clientName,
      clientContact: faker.phone.number({ style: 'national' }),
      managerName,
      manager: managerName,
      description: `Locação de equipamentos pesados e operação assistida para ${tpl.name.toLowerCase()}.`,
      address: faker.location.streetAddress(),
      city: tpl.city,
      state: tpl.state,
      contractValue: tpl.contractValue,
      budgetLimit: Math.round(tpl.contractValue * 0.68),
      budget: Math.round(tpl.contractValue * 0.68),
      costCenter: `CC-${code}`,
      startDate,
      expectedEndDate,
      estimatedEndDate: expectedEndDate,
      actualEndDate,
      status: tpl.status,
      notes: tpl.status === 'pausada' ? 'Aguardando liberação de licença ambiental complementar.' : '',
      createdAt: isoDateTimeOffset(tpl.startOffset - 10, now),
      updatedAt: isoDateTimeOffset(-2, now),
    };
  });

  // 3. Máquinas / Frota
  const machineCatalog: Array<{
    name: string;
    type: string;
    category: string;
    brand: string;
    model: string;
    year: number;
    hourlyRateBrl: number;
    powerHp: number;
    weightTon: number;
    bucketM3: number | null;
    status: MachineStatus;
    projectIdx: number | null;
  }> = [
    {
      name: 'Escavadeira Hidráulica CAT 320',
      type: 'Escavadeira',
      category: 'Linha Amarela',
      brand: 'Caterpillar',
      model: '320 GC',
      year: 2022,
      hourlyRateBrl: 320,
      powerHp: 145,
      weightTon: 20.5,
      bucketM3: 1.19,
      status: 'operando',
      projectIdx: 0,
    },
    {
      name: 'Retroescavadeira JCB 3CX',
      type: 'Retroescavadeira',
      category: 'Linha Amarela',
      brand: 'JCB',
      model: '3CX 4x4',
      year: 2023,
      hourlyRateBrl: 195,
      powerHp: 92,
      weightTon: 8.1,
      bucketM3: 1.0,
      status: 'operando',
      projectIdx: 0,
    },
    {
      name: 'Pá Carregadeira Volvo L60F',
      type: 'Pá Carregadeira',
      category: 'Linha Amarela',
      brand: 'Volvo',
      model: 'L60F',
      year: 2021,
      hourlyRateBrl: 260,
      powerHp: 155,
      weightTon: 12.2,
      bucketM3: 2.1,
      status: 'operando',
      projectIdx: 1,
    },
    {
      name: 'Motoniveladora Caterpillar 120K',
      type: 'Motoniveladora',
      category: 'Terraplanagem',
      brand: 'Caterpillar',
      model: '120K',
      year: 2020,
      hourlyRateBrl: 290,
      powerHp: 145,
      weightTon: 13.8,
      bucketM3: null,
      status: 'operando',
      projectIdx: 1,
    },
    {
      name: 'Rolo Compactador Dynapac CA250',
      type: 'Rolo Compactador',
      category: 'Compactação',
      brand: 'Dynapac',
      model: 'CA250D',
      year: 2022,
      hourlyRateBrl: 210,
      powerHp: 110,
      weightTon: 11.5,
      bucketM3: null,
      status: 'operando',
      projectIdx: 2,
    },
    {
      name: 'Escavadeira Hidráulica Komatsu PC200',
      type: 'Escavadeira',
      category: 'Linha Amarela',
      brand: 'Komatsu',
      model: 'PC200-8',
      year: 2021,
      hourlyRateBrl: 310,
      powerHp: 148,
      weightTon: 20.0,
      bucketM3: 1.15,
      status: 'operando',
      projectIdx: 2,
    },
    {
      name: 'Mini Escavadeira Bobcat E35',
      type: 'Mini Escavadeira',
      category: 'Compactos',
      brand: 'Bobcat',
      model: 'E35',
      year: 2024,
      hourlyRateBrl: 165,
      powerHp: 33,
      weightTon: 3.5,
      bucketM3: 0.14,
      status: 'disponivel',
      projectIdx: null,
    },
    {
      name: 'Retroescavadeira Case 580N',
      type: 'Retroescavadeira',
      category: 'Linha Amarela',
      brand: 'Case',
      model: '580N',
      year: 2022,
      hourlyRateBrl: 190,
      powerHp: 85,
      weightTon: 7.9,
      bucketM3: 0.96,
      status: 'disponivel',
      projectIdx: null,
    },
    {
      name: 'Caminhão Basculante MB Axor 3131',
      type: 'Caminhão Basculante',
      category: 'Transporte',
      brand: 'Mercedes-Benz',
      model: 'Axor 3131 6x4',
      year: 2021,
      hourlyRateBrl: 230,
      powerHp: 310,
      weightTon: 14.5,
      bucketM3: 14.0,
      status: 'disponivel',
      projectIdx: null,
    },
    {
      name: 'Pá Carregadeira XCMG LW300KV',
      type: 'Pá Carregadeira',
      category: 'Linha Amarela',
      brand: 'XCMG',
      model: 'LW300KV',
      year: 2023,
      hourlyRateBrl: 240,
      powerHp: 125,
      weightTon: 10.6,
      bucketM3: 1.8,
      status: 'manutencao',
      projectIdx: null,
    },
    {
      name: 'Trator de Esteiras Caterpillar D6T',
      type: 'Trator de Esteiras',
      category: 'Terraplanagem',
      brand: 'Caterpillar',
      model: 'D6T XL',
      year: 2020,
      hourlyRateBrl: 380,
      powerHp: 200,
      weightTon: 21.0,
      bucketM3: null,
      status: 'manutencao',
      projectIdx: null,
    },
    {
      name: 'Minicarregadeira Bobcat S570',
      type: 'Minicarregadeira',
      category: 'Compactos',
      brand: 'Bobcat',
      model: 'S570',
      year: 2023,
      hourlyRateBrl: 155,
      powerHp: 61,
      weightTon: 2.9,
      bucketM3: 0.45,
      status: 'reservada',
      projectIdx: null,
    },
    {
      name: 'Caminhão Pipa Ford Cargo 2429',
      type: 'Caminhão Pipa',
      category: 'Transporte',
      brand: 'Ford',
      model: 'Cargo 2429',
      year: 2019,
      hourlyRateBrl: 185,
      powerHp: 290,
      weightTon: 11.0,
      bucketM3: null,
      status: 'inativa',
      projectIdx: null,
    },
  ];

  const machines: MachineDTO[] = machineCatalog.map((m, idx) => {
    const id = `maq-${String(idx + 1).padStart(3, '0')}`;
    const code = padCode('MAQ', idx + 1);
    let locationType: LocationType = 'galpao';
    let locationName = 'Galpão Central';
    if (m.status === 'operando' && m.projectIdx !== null) {
      locationType = 'projeto';
      locationName = projects[m.projectIdx].name;
    } else if (m.status === 'manutencao') {
      locationType = 'oficina';
      locationName = 'Oficina Central';
    }

    return {
      id,
      code,
      name: m.name,
      type: m.type,
      category: m.category,
      brand: m.brand,
      model: m.model,
      year: m.year,
      serialNumber: `SN-${m.brand.slice(0, 3).toUpperCase()}-${faker.string.alphanumeric(8).toUpperCase()}`,
      chassi: faker.vehicle.vin(),
      licensePlate: m.type.includes('Caminhão') ? faker.vehicle.vrm() : undefined,
      status: m.status,
      locationType,
      locationName,
      hourlyRateBrl: m.hourlyRateBrl,
      hourlyRate: m.hourlyRateBrl,
      fuelType: 'Diesel S10',
      powerHp: m.powerHp,
      operatingWeightTon: m.weightTon,
      bucketCapacityM3: m.bucketM3,
      acquisitionDate: `${m.year}-04-15`,
      notes: '',
      createdAt: isoDateTimeOffset(-300 + idx * 5, now),
      updatedAt: isoDateTimeOffset(-1, now),
    };
  });

  // 4. Equipe e Operadores
  const teamSpecs: Array<{
    role: string;
    cnhCategory: string;
    certs: string[];
    status: 'ativo' | 'inativo';
    projectIdx: number | null;
  }> = [
    { role: 'operador', cnhCategory: 'D', certs: ['NR-11', 'NR-12', 'Escavadeira Hidráulica'], status: 'ativo', projectIdx: 0 },
    { role: 'operador', cnhCategory: 'C', certs: ['NR-11', 'Retroescavadeira'], status: 'ativo', projectIdx: 0 },
    { role: 'operador', cnhCategory: 'D', certs: ['NR-11', 'Pá Carregadeira'], status: 'ativo', projectIdx: 1 },
    { role: 'operador', cnhCategory: 'E', certs: ['NR-11', 'Motoniveladora'], status: 'ativo', projectIdx: 1 },
    { role: 'operador', cnhCategory: 'D', certs: ['NR-11', 'Rolo Compactador'], status: 'ativo', projectIdx: 2 },
    { role: 'operador', cnhCategory: 'D', certs: ['NR-11', 'NR-12', 'Escavadeira Hidráulica'], status: 'ativo', projectIdx: 2 },
    { role: 'operador', cnhCategory: 'E', certs: ['NR-11', 'MOPP', 'Caminhão Basculante'], status: 'ativo', projectIdx: null },
    { role: 'mecanico', cnhCategory: 'B', certs: ['Mecânica Diesel', 'Hidráulica Pesada'], status: 'ativo', projectIdx: null },
    { role: 'mecanico', cnhCategory: 'C', certs: ['Elétrica de Máquinas', 'NR-12'], status: 'ativo', projectIdx: null },
    { role: 'encarregado', cnhCategory: 'B', certs: ['Gestão de Frentes', 'NR-18'], status: 'ativo', projectIdx: 0 },
    { role: 'supervisor', cnhCategory: 'B', certs: ['NR-18', 'NR-35', 'Gestão de Obras'], status: 'ativo', projectIdx: 1 },
    { role: 'operador', cnhCategory: 'C', certs: ['NR-11'], status: 'inativo', projectIdx: null },
  ];

  const teamMembers: TeamMemberDTO[] = teamSpecs.map((spec, idx) => {
    const id = `tm-${String(idx + 1).padStart(3, '0')}`;
    const name = faker.person.fullName();
    const email = faker.internet.email({ firstName: name.split(' ')[0], lastName: name.split(' ').slice(-1)[0], provider: 'syvoinfra.example.com' }).toLowerCase();
    const cpf = formatCpf(faker.string.numeric(11));
    return {
      id,
      name,
      role: spec.role,
      phone: faker.phone.number({ style: 'national' }),
      email,
      cpf,
      admissionDate: isoDateOffset(-400 + idx * 20, now),
      status: spec.status,
      notes: '',
      pixKeyType: 'cpf',
      pixKey: cpf,
      pixHolderName: name,
      cnhNumber: faker.string.numeric(11),
      cnhCategory: spec.cnhCategory,
      cnhExpiry: isoDateOffset(180 + idx * 35, now),
      certifications: spec.certs,
      createdAt: isoDateTimeOffset(-350 + idx * 10, now),
      updatedAt: isoDateTimeOffset(-3, now),
    };
  });

  // 5. Alocações (máquinas + equipe + vínculo operador<->máquina)
  const machineAllocations: MachineAllocationDetail[] = [];
  const teamAllocations: TeamAllocationDetail[] = [];

  // Alocações ativas para máquinas em operação
  let allocSeq = 1;
  machineCatalog.forEach((mSpec, mIdx) => {
    if (mSpec.status === 'operando' && mSpec.projectIdx !== null) {
      const machine = machines[mIdx];
      const project = projects[mSpec.projectIdx];
      // Encontra operador alocado no mesmo projeto
      const opIdx = teamSpecs.findIndex(
        (ts, tIdx) => ts.projectIdx === mSpec.projectIdx && ts.role === 'operador' && !teamAllocations.some((ta) => ta.teamMemberId === teamMembers[tIdx].id)
      );
      const opMember = opIdx >= 0 ? teamMembers[opIdx] : null;
      const machineAllocId = `alloc-m-${String(allocSeq).padStart(3, '0')}`;
      const teamAllocId = `alloc-t-${String(allocSeq).padStart(3, '0')}`;
      const assignmentId = `asg-${String(allocSeq).padStart(3, '0')}`;
      const allocatedAt = isoDateTimeOffset(-45 + mIdx * 4, now);

      if (opMember) {
        teamAllocations.push({
          id: teamAllocId,
          teamMemberId: opMember.id,
          memberName: opMember.name,
          memberRole: opMember.role,
          memberPhone: opMember.phone,
          projectId: project.id,
          projectCode: project.code,
          projectName: project.name,
          allocatedAt,
          releasedAt: null,
          roleOnProject: 'Operador de Equipamento',
          notes: 'Mobilização inicial da frente de obra',
          assignedMachine: {
            assignmentId,
            machineId: machine.id,
            code: machine.code,
            name: machine.name,
            type: machine.type,
            assignedAt: allocatedAt,
          },
          createdBy: DEMO_SESSION_USER.id,
          releasedBy: null,
          createdAt: allocatedAt,
          updatedAt: allocatedAt,
        });
      }

      machineAllocations.push({
        id: machineAllocId,
        machineId: machine.id,
        machineCode: machine.code,
        machineName: machine.name,
        machineType: machine.type,
        projectId: project.id,
        projectCode: project.code,
        projectName: project.name,
        allocatedAt,
        releasedAt: null,
        notes: 'Equipamento mobilizado e em operação normal',
        activeOperator: opMember
          ? {
              assignmentId,
              teamMemberId: opMember.id,
              memberName: opMember.name,
              name: opMember.name,
              memberRole: opMember.role,
              role: opMember.role,
              phone: opMember.phone,
              assignedAt: allocatedAt,
            }
          : null,
        createdBy: DEMO_SESSION_USER.id,
        releasedBy: null,
        createdAt: allocatedAt,
        updatedAt: allocatedAt,
      });

      allocSeq++;
    }
  });

  // Alocações ativas de supervisão / encarregado sem máquina vinculada
  teamSpecs.forEach((ts, tIdx) => {
    if (ts.projectIdx !== null && ts.role !== 'operador') {
      const member = teamMembers[tIdx];
      const project = projects[ts.projectIdx];
      const allocatedAt = isoDateTimeOffset(-60 + tIdx * 2, now);
      teamAllocations.push({
        id: `alloc-t-${String(allocSeq++).padStart(3, '0')}`,
        teamMemberId: member.id,
        memberName: member.name,
        memberRole: member.role,
        memberPhone: member.phone,
        projectId: project.id,
        projectCode: project.code,
        projectName: project.name,
        allocatedAt,
        releasedAt: null,
        roleOnProject: ts.role === 'supervisor' ? 'Supervisor de Campo' : 'Encarregado de Frente',
        notes: 'Acompanhamento diário de produção',
        assignedMachine: null,
        createdBy: DEMO_SESSION_USER.id,
        releasedBy: null,
        createdAt: allocatedAt,
        updatedAt: allocatedAt,
      });
    }
  });

  // Alocações históricas (já desmobilizadas) na obra concluída (projects[5])
  const completedProject = projects[5];
  machineAllocations.push({
    id: 'alloc-m-hist-001',
    machineId: machines[6].id,
    machineCode: machines[6].code,
    machineName: machines[6].name,
    machineType: machines[6].type,
    projectId: completedProject.id,
    projectCode: completedProject.code,
    projectName: completedProject.name,
    allocatedAt: isoDateTimeOffset(-240, now),
    releasedAt: isoDateTimeOffset(-35, now),
    notes: 'Desmobilizada ao término da pavimentação',
    activeOperator: null,
    createdBy: DEMO_SESSION_USER.id,
    releasedBy: DEMO_SESSION_USER.id,
    createdAt: isoDateTimeOffset(-240, now),
    updatedAt: isoDateTimeOffset(-35, now),
  });
  teamAllocations.push({
    id: 'alloc-t-hist-001',
    teamMemberId: teamMembers[6].id,
    memberName: teamMembers[6].name,
    memberRole: teamMembers[6].role,
    memberPhone: teamMembers[6].phone,
    projectId: completedProject.id,
    projectCode: completedProject.code,
    projectName: completedProject.name,
    allocatedAt: isoDateTimeOffset(-240, now),
    releasedAt: isoDateTimeOffset(-35, now),
    roleOnProject: 'Operador de Apoio',
    notes: 'Encerramento de frente de trabalho',
    assignedMachine: null,
    createdBy: DEMO_SESSION_USER.id,
    releasedBy: DEMO_SESSION_USER.id,
    createdAt: isoDateTimeOffset(-240, now),
    updatedAt: isoDateTimeOffset(-35, now),
  });

  // 6. Manutenções
  const maintSpecs: Array<{
    machineIdx: number;
    type: MaintenanceType;
    status: MaintenanceStatus;
    title: string;
    description: string;
    daysOffset: number;
    partsCost: number;
    laborCost: number;
    requiresStop: boolean;
    projectIdx: number | null;
  }> = [
    {
      machineIdx: 9, // XCMG LW300KV (em manutenção)
      type: 'corretiva',
      status: 'em_andamento',
      title: 'Substituição de mangueiras hidráulicas do braço',
      description: 'Vazamento identificado no cilindro de elevação durante inspeção.',
      daysOffset: -2,
      partsCost: 3450,
      laborCost: 1200,
      requiresStop: true,
      projectIdx: null,
    },
    {
      machineIdx: 10, // Trator D6T (em manutenção)
      type: 'preventiva',
      status: 'em_andamento',
      title: 'Revisão programada de 2.000 horas',
      description: 'Troca de óleo de transmissão, filtros de combustível e inspeção de esteiras.',
      daysOffset: -1,
      partsCost: 5800,
      laborCost: 1950,
      requiresStop: true,
      projectIdx: null,
    },
    {
      machineIdx: 0, // CAT 320
      type: 'preventiva',
      status: 'pendente',
      title: 'Troca de óleo e filtros - 500h',
      description: 'Manutenção preventiva agendada em campo sem parada prolongada.',
      daysOffset: 5,
      partsCost: 1650,
      laborCost: 600,
      requiresStop: false,
      projectIdx: 0,
    },
    {
      machineIdx: 2, // Volvo L60F
      type: 'preventiva',
      status: 'concluida',
      title: 'Revisão de sistema de arrefecimento',
      description: 'Limpeza do radiador e substituição da válvula termostática.',
      daysOffset: -18,
      partsCost: 1420,
      laborCost: 780,
      requiresStop: true,
      projectIdx: 1,
    },
    {
      machineIdx: 4, // Dynapac CA250
      type: 'corretiva',
      status: 'concluida',
      title: 'Reparo no sistema vibratório do tambor',
      description: 'Troca de coxins e rolamento excêntrico.',
      daysOffset: -32,
      partsCost: 4200,
      laborCost: 1600,
      requiresStop: true,
      projectIdx: 2,
    },
    {
      machineIdx: 1, // JCB 3CX
      type: 'preventiva',
      status: 'concluida',
      title: 'Lubrificação geral e troca de dentes da caçamba',
      description: 'Substituição de 5 dentes e pinos de travamento.',
      daysOffset: -48,
      partsCost: 980,
      laborCost: 450,
      requiresStop: false,
      projectIdx: 0,
    },
    {
      machineIdx: 8, // Caminhão MB Axor
      type: 'corretiva',
      status: 'concluida',
      title: 'Troca de lonas de freio e cuíca traseira',
      description: 'Manutenção corretiva no eixo traseiro.',
      daysOffset: -70,
      partsCost: 2750,
      laborCost: 950,
      requiresStop: true,
      projectIdx: null,
    },
  ];

  const maintenances: MachineMaintenanceDetailDTO[] = maintSpecs.map((ms, idx) => {
    const id = `mnt-${String(idx + 1).padStart(3, '0')}`;
    const maintenanceCode = padCode('OS', idx + 1);
    const machine = machines[ms.machineIdx];
    const project = ms.projectIdx !== null ? projects[ms.projectIdx] : null;
    const totalCost = ms.partsCost + ms.laborCost;
    const scheduledDate = isoDateOffset(ms.daysOffset, now);
    const startedAt = ms.status === 'em_andamento' || ms.status === 'concluida' ? isoDateTimeOffset(ms.daysOffset, now) : null;
    const completedAt = ms.status === 'concluida' ? isoDateTimeOffset(ms.daysOffset + 2, now) : null;

    return {
      id,
      machineId: machine.id,
      maintenanceCode,
      maintenanceType: ms.type,
      status: ms.status,
      title: ms.title,
      description: ms.description,
      problemDescription: ms.type === 'corretiva' ? ms.description : undefined,
      serviceDescription: ms.status === 'concluida' ? `${ms.description} Testes operacionais aprovados.` : undefined,
      workshopName: ms.projectIdx !== null ? 'Equipe Volante em Campo' : 'Oficina Central',
      responsibleName: teamMembers[7 + (idx % 2)].name,
      scheduledDate,
      startedAt,
      completedAt,
      cancelledAt: null,
      requiresMachineStop: ms.requiresStop,
      projectId: project ? project.id : null,
      partsDescription: 'Kit filtros, vedações e componentes originais',
      partsCost: ms.partsCost,
      laborCost: ms.laborCost,
      totalCost,
      notes: '',
      createdBy: DEMO_SESSION_USER.id,
      completedBy: ms.status === 'concluida' ? DEMO_SESSION_USER.id : null,
      createdAt: isoDateTimeOffset(ms.daysOffset - 3, now),
      updatedAt: isoDateTimeOffset(ms.daysOffset, now),
      machineCode: machine.code,
      machineName: machine.name,
      machineType: machine.type,
      projectCode: project ? project.code : null,
      projectName: project ? project.name : null,
      createdByName: DEMO_SESSION_USER.name,
      completedByName: ms.status === 'concluida' ? DEMO_SESSION_USER.name : null,
    };
  });

  // 7. Lançamentos Financeiros dos últimos 12 meses (até o mês atual)
  const financialEntries: FinancialEntryDTO[] = [];
  const paymentHistory: PaymentHistoryItemDTO[] = [];
  let finSeq = 1;
  let paySeq = 1;

  const activeProjects = projects.filter((p) => p.status === 'em_andamento' || p.status === 'concluida');

  for (let monthsAgo = 11; monthsAgo >= 0; monthsAgo--) {
    const refDate = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    const year = refDate.getFullYear();
    const month = refDate.getMonth(); // 0-11
    const ym = `${year}-${String(month + 1).padStart(2, '0')}`;

    // Receitas de locação para obras ativas
    activeProjects.slice(0, 3).forEach((proj, pIdx) => {
      const code = padCode('FIN', finSeq, 4);
      const id = `fin-${String(finSeq).padStart(4, '0')}`;
      const machine = machines[(pIdx * 2) % 6];
      const day = Math.min(10 + pIdx * 5, 25);
      const competencyDate = `${ym}-${String(day).padStart(2, '0')}`;
      const dueDate = `${ym}-${String(Math.min(day + 5, 28)).padStart(2, '0')}`;
      const amount = Math.round(18000 + faker.number.int({ min: 2500, max: 14500 }));

      let status: FinancialEntryDTO['status'] = 'pago';
      let paidAmount = amount;
      let paymentDate: string | null = dueDate;

      if (monthsAgo === 0 && pIdx === 2) {
        status = 'pendente';
        paidAmount = 0;
        paymentDate = null;
      } else if (monthsAgo === 0 && pIdx === 1) {
        status = 'parcial';
        paidAmount = Math.round(amount * 0.5);
        paymentDate = `${ym}-12`;
      } else if (monthsAgo === 1 && pIdx === 2) {
        status = 'vencido';
        paidAmount = 0;
        paymentDate = null;
      }

      financialEntries.push({
        id,
        code,
        type: 'receita',
        category: pIdx % 2 === 0 ? 'locacao' : 'servico_operacao',
        entityName: proj.clientName,
        description: `Medição mensal de locação - ${proj.name}`,
        competencyDate,
        dueDate,
        paymentDate,
        amount,
        paidAmount,
        status,
        paymentMethod: status === 'pendente' || status === 'vencido' ? null : 'boleto',
        invoiceNumber: `NF-${year}${String(month + 1).padStart(2, '0')}-${100 + finSeq}`,
        isRecurring: true,
        originType: 'recorrente',
        projectId: proj.id,
        projectCode: proj.code,
        projectName: proj.name,
        machineId: machine.id,
        machineCode: machine.code,
        machineName: machine.name,
        createdBy: DEMO_SESSION_USER.id,
        createdByName: DEMO_SESSION_USER.name,
        createdAt: `${competencyDate}T10:00:00.000Z`,
        updatedAt: `${competencyDate}T10:00:00.000Z`,
      });

      if (paidAmount > 0 && paymentDate) {
        paymentHistory.push({
          id: `pay-${String(paySeq++).padStart(4, '0')}`,
          financialEntryId: id,
          amount: paidAmount,
          paymentDate,
          paymentMethod: 'boleto',
          notes: status === 'parcial' ? 'Parcela inicial recebida' : 'Liquidação integral',
          createdBy: DEMO_SESSION_USER.id,
          createdAt: `${paymentDate}T14:00:00.000Z`,
        });
      }

      finSeq++;
    });

    // Despesas operacionais (combustível, folha, manutenção/peças, administrativo)
    const expenseTemplates = [
      {
        category: 'combustivel',
        entityName: 'Auto Posto Rodoviário Ltda',
        description: `Abastecimento Diesel S10 - Frota (${ym})`,
        amount: Math.round(6200 + faker.number.int({ min: 400, max: 2200 })),
        projectIdx: 0,
        machineIdx: 0,
        day: 8,
      },
      {
        category: 'folha',
        entityName: 'Folha de Pagamento Operadores',
        description: `Salários e encargos equipe operacional (${ym})`,
        amount: Math.round(14500 + faker.number.int({ min: 0, max: 1800 })),
        projectIdx: 1,
        machineIdx: null,
        day: 5,
      },
      {
        category: 'pecas',
        entityName: 'Distribuidora Peças Pesadas S.A.',
        description: `Filtros, lubrificantes e peças de reposição (${ym})`,
        amount: Math.round(2800 + faker.number.int({ min: 300, max: 2500 })),
        projectIdx: 2,
        machineIdx: 4,
        day: 14,
      },
      {
        category: 'administrativo',
        entityName: 'Seguradora & Gestão Corporativa',
        description: `Seguro de frota e despesas administrativas (${ym})`,
        amount: 3400,
        projectIdx: null,
        machineIdx: null,
        day: 18,
      },
    ];

    expenseTemplates.forEach((exp, eIdx) => {
      const code = padCode('FIN', finSeq, 4);
      const id = `fin-${String(finSeq).padStart(4, '0')}`;
      const competencyDate = `${ym}-${String(exp.day).padStart(2, '0')}`;
      const dueDate = `${ym}-${String(Math.min(exp.day + 4, 28)).padStart(2, '0')}`;
      const isPendingCurrent = monthsAgo === 0 && eIdx >= 2;
      const status: FinancialEntryDTO['status'] = isPendingCurrent ? 'pendente' : 'pago';
      const paidAmount = isPendingCurrent ? 0 : exp.amount;
      const paymentDate = isPendingCurrent ? null : dueDate;
      const proj = exp.projectIdx !== null ? projects[exp.projectIdx] : null;
      const mach = exp.machineIdx !== null ? machines[exp.machineIdx] : null;

      financialEntries.push({
        id,
        code,
        type: 'despesa',
        category: exp.category,
        entityName: exp.entityName,
        description: exp.description,
        competencyDate,
        dueDate,
        paymentDate,
        amount: exp.amount,
        paidAmount,
        status,
        paymentMethod: isPendingCurrent ? null : eIdx === 0 ? 'cartao' : 'pix',
        isRecurring: eIdx === 1 || eIdx === 3,
        originType: eIdx === 1 || eIdx === 3 ? 'recorrente' : 'manual',
        projectId: proj ? proj.id : null,
        projectCode: proj ? proj.code : undefined,
        projectName: proj ? proj.name : undefined,
        machineId: mach ? mach.id : null,
        machineCode: mach ? mach.code : undefined,
        machineName: mach ? mach.name : undefined,
        createdBy: DEMO_SESSION_USER.id,
        createdByName: DEMO_SESSION_USER.name,
        createdAt: `${competencyDate}T09:00:00.000Z`,
        updatedAt: `${competencyDate}T09:00:00.000Z`,
      });

      if (paidAmount > 0 && paymentDate) {
        paymentHistory.push({
          id: `pay-${String(paySeq++).padStart(4, '0')}`,
          financialEntryId: id,
          amount: paidAmount,
          paymentDate,
          paymentMethod: eIdx === 0 ? 'cartao' : 'pix',
          notes: 'Pagamento efetuado',
          createdBy: DEMO_SESSION_USER.id,
          createdAt: `${paymentDate}T16:00:00.000Z`,
        });
      }

      finSeq++;
    });
  }

  // Vincular despesas às manutenções concluídas
  maintenances
    .filter((m) => m.status === 'concluida')
    .forEach((m) => {
      const code = padCode('FIN', finSeq, 4);
      const id = `fin-${String(finSeq).padStart(4, '0')}`;
      const compDate = m.scheduledDate;
      financialEntries.push({
        id,
        code,
        type: 'despesa',
        category: 'manutencao',
        entityName: m.workshopName,
        description: `OS ${m.maintenanceCode} - ${m.title}`,
        competencyDate: compDate,
        dueDate: compDate,
        paymentDate: compDate,
        amount: m.totalCost,
        paidAmount: m.totalCost,
        status: 'pago',
        paymentMethod: 'transferencia',
        isRecurring: false,
        originType: 'manual',
        projectId: m.projectId || null,
        projectCode: m.projectCode || undefined,
        projectName: m.projectName || undefined,
        machineId: m.machineId,
        machineCode: m.machineCode,
        machineName: m.machineName,
        maintenanceId: m.id,
        maintenanceCode: m.maintenanceCode,
        createdBy: DEMO_SESSION_USER.id,
        createdByName: DEMO_SESSION_USER.name,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt,
      });
      finSeq++;
    });

  // 8. Recorrências Financeiras
  const financialRecurrences: FinancialRecurrenceDTO[] = [
    {
      id: 'rec-001',
      code: 'REC-001',
      type: 'receita',
      entityName: projects[0].clientName,
      description: `Contrato mensal de locação - ${projects[0].name}`,
      category: 'locacao',
      amount: 24500,
      dueDay: 15,
      startDate: projects[0].startDate || isoDateOffset(-120, now),
      endDate: projects[0].expectedEndDate || null,
      paymentMethod: 'boleto',
      status: 'ativa',
      projectId: projects[0].id,
      machineId: machines[0].id,
      createdBy: DEMO_SESSION_USER.id,
      createdAt: isoDateTimeOffset(-120, now),
      updatedAt: isoDateTimeOffset(-5, now),
    },
    {
      id: 'rec-002',
      code: 'REC-002',
      type: 'receita',
      entityName: projects[1].clientName,
      description: `Contrato mensal de locação - ${projects[1].name}`,
      category: 'locacao',
      amount: 29800,
      dueDay: 20,
      startDate: projects[1].startDate || isoDateOffset(-180, now),
      endDate: projects[1].expectedEndDate || null,
      paymentMethod: 'boleto',
      status: 'ativa',
      projectId: projects[1].id,
      machineId: machines[2].id,
      createdBy: DEMO_SESSION_USER.id,
      createdAt: isoDateTimeOffset(-180, now),
      updatedAt: isoDateTimeOffset(-5, now),
    },
    {
      id: 'rec-003',
      code: 'REC-003',
      type: 'despesa',
      entityName: 'Seguradora & Gestão Corporativa',
      description: 'Seguro Patrimonial e Responsabilidade Civil da Frota',
      category: 'seguros',
      amount: 3400,
      dueDay: 18,
      startDate: isoDateOffset(-360, now),
      endDate: null,
      paymentMethod: 'pix',
      status: 'ativa',
      projectId: null,
      machineId: null,
      createdBy: DEMO_SESSION_USER.id,
      createdAt: isoDateTimeOffset(-360, now),
      updatedAt: isoDateTimeOffset(-5, now),
    },
    {
      id: 'rec-004',
      code: 'REC-004',
      type: 'despesa',
      entityName: 'Pátio Logístico Central Ltda',
      description: 'Aluguel do Galpão e Oficina Central',
      category: 'administrativo',
      amount: 5800,
      dueDay: 10,
      startDate: isoDateOffset(-360, now),
      endDate: null,
      paymentMethod: 'transferencia',
      status: 'ativa',
      projectId: null,
      machineId: null,
      createdBy: DEMO_SESSION_USER.id,
      createdAt: isoDateTimeOffset(-360, now),
      updatedAt: isoDateTimeOffset(-5, now),
    },
  ];

  // 9. Documentos
  const docSpecs: Array<{
    title: string;
    category: BackendDocCategory;
    documentType: string;
    entityType: BackendDocEntityType;
    projectIdx?: number;
    machineIdx?: number;
    teamIdx?: number;
    maintIdx?: number;
    expiryOffset: number | null;
    fileName: string;
  }> = [
    {
      title: 'Contrato de Locação - Vista Verde',
      category: 'obras',
      documentType: 'Contrato',
      entityType: 'obra',
      projectIdx: 0,
      expiryOffset: 120,
      fileName: 'contrato-vista-verde.pdf',
    },
    {
      title: 'ART de Execução e Terraplanagem',
      category: 'obras',
      documentType: 'ART',
      entityType: 'obra',
      projectIdx: 1,
      expiryOffset: 22,
      fileName: 'art-rodovia-km42.pdf',
    },
    {
      title: 'CRLV / Nota Fiscal CAT 320 GC',
      category: 'maquinas',
      documentType: 'Nota Fiscal',
      entityType: 'maquina',
      machineIdx: 0,
      expiryOffset: null,
      fileName: 'nf-cat-320.pdf',
    },
    {
      title: 'Laudo Técnico NR-12 - Volvo L60F',
      category: 'maquinas',
      documentType: 'Laudo Técnico',
      entityType: 'maquina',
      machineIdx: 2,
      expiryOffset: -12,
      fileName: 'laudo-nr12-volvo-l60f.pdf',
    },
    {
      title: 'Certificado NR-11 e CNH - Operador',
      category: 'colaboradores',
      documentType: 'Certificado',
      entityType: 'colaborador',
      teamIdx: 0,
      expiryOffset: 18,
      fileName: 'certificado-nr11-operador.pdf',
    },
    {
      title: 'ASO Admissional / Periódico',
      category: 'colaboradores',
      documentType: 'ASO',
      entityType: 'colaborador',
      teamIdx: 2,
      expiryOffset: 210,
      fileName: 'aso-periodico.pdf',
    },
    {
      title: 'Relatório Técnico OS-004 (Volvo L60F)',
      category: 'manutencoes',
      documentType: 'Laudo de Manutenção',
      entityType: 'manutencao',
      maintIdx: 3,
      expiryOffset: null,
      fileName: 'relatorio-os-004.pdf',
    },
    {
      title: 'Apólice de Seguro Anual da Frota',
      category: 'juridico',
      documentType: 'Apólice',
      entityType: 'geral',
      expiryOffset: 95,
      fileName: 'apolice-seguro-frota.pdf',
    },
  ];

  const documents: DocumentDTO[] = docSpecs.map((ds, idx) => {
    const id = `doc-${String(idx + 1).padStart(3, '0')}`;
    const code = padCode('DOC', idx + 1);
    const project = ds.projectIdx !== undefined ? projects[ds.projectIdx] : undefined;
    const machine = ds.machineIdx !== undefined ? machines[ds.machineIdx] : undefined;
    const teamMember = ds.teamIdx !== undefined ? teamMembers[ds.teamIdx] : undefined;
    const maint = ds.maintIdx !== undefined ? maintenances[ds.maintIdx] : undefined;

    let expiryStatus: BackendDocExpiryStatus = 'sem_validade';
    let expiryDate: string | undefined;
    let daysRemaining: number | undefined;
    if (ds.expiryOffset !== null) {
      expiryDate = isoDateOffset(ds.expiryOffset, now);
      daysRemaining = ds.expiryOffset;
      if (ds.expiryOffset < 0) expiryStatus = 'vencido';
      else if (ds.expiryOffset <= 30) expiryStatus = 'vencendo';
      else expiryStatus = 'valido';
    }

    return {
      id,
      code,
      title: ds.title,
      description: `Documento corporativo (${ds.documentType}) cadastrado no ambiente de demonstração.`,
      category: ds.category,
      documentType: ds.documentType,
      fileName: ds.fileName,
      fileExtension: 'pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 184320 + idx * 24576,
      fileHash: faker.string.hexadecimal({ length: 32, prefix: '' }),
      issueDate: isoDateOffset(-60, now),
      expiryDate,
      responsible: DEMO_SESSION_USER.name,
      entityType: ds.entityType,
      projectId: project?.id,
      projectCode: project?.code,
      projectName: project?.name,
      machineId: machine?.id,
      machineCode: machine?.code,
      machineName: machine?.name,
      teamMemberId: teamMember?.id,
      teamMemberName: teamMember?.name,
      maintenanceId: maint?.id,
      maintenanceCode: maint?.maintenanceCode,
      version: 1,
      isCurrentVersion: true,
      status: expiryStatus === 'vencido' ? 'expirado' : 'ativo',
      notes: '',
      uploadedBy: DEMO_SESSION_USER.id,
      uploadedByName: DEMO_SESSION_USER.name,
      createdAt: isoDateTimeOffset(-30 + idx * 3, now),
      updatedAt: isoDateTimeOffset(-2, now),
      daysRemaining,
      expiryStatus,
    };
  });

  const documentAuditLogs: DocumentAuditLogDTO[] = documents.map((doc, idx) => ({
    id: `aud-${String(idx + 1).padStart(3, '0')}`,
    documentId: doc.id,
    userId: DEMO_SESSION_USER.id,
    userName: DEMO_SESSION_USER.name,
    action: 'upload',
    ipAddress: '127.0.0.1',
    userAgent: 'Demo Browser',
    details: { fileName: doc.fileName, version: 1 },
    createdAt: doc.createdAt,
  }));

  return {
    users,
    machines,
    projects,
    teamMembers,
    machineAllocations,
    teamAllocations,
    maintenances,
    financialEntries,
    paymentHistory,
    financialRecurrences,
    documents,
    documentAuditLogs,
    counters: {
      machine: machines.length + 1,
      project: projects.length + 1,
      maintenance: maintenances.length + 1,
      financialEntry: finSeq,
      financialRecurrence: financialRecurrences.length + 1,
      document: documents.length + 1,
    },
  };
}

let cachedDb: DemoDb | null = null;

export function getDemoDb(): DemoDb {
  if (cachedDb) return cachedDb;

  try {
    const raw = localStorage.getItem(DEMO_DB_STORAGE_KEY);
    if (raw) {
      cachedDb = JSON.parse(raw) as DemoDb;
      return cachedDb;
    }
  } catch {
    // fallback to fresh seed
  }

  cachedDb = createSeededDb();
  saveDemoDb(cachedDb);
  return cachedDb;
}

export function saveDemoDb(db: DemoDb): void {
  cachedDb = db;
  try {
    localStorage.setItem(DEMO_DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

export function resetDemoDb(): DemoDb {
  const fresh = createSeededDb();
  saveDemoDb(fresh);
  return fresh;
}
