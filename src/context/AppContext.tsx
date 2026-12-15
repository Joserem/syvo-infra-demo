import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Machine, 
  Project, 
  TeamMember, 
  Maintenance, 
  FinancialEntry, 
  MachineMovement, 
  HorimeterLog, 
  AppDocument, 
  AppNotification, 
  LocationType, 
  AuthUser,
  SystemUser,
  FinancialRecurrence
} from '../shared/types';
import { usersApi } from '../shared/services/api/usersApi';
import { apiClient } from '../shared/services/api/apiClient';
import { 
  machinesApi, 
  MachineSummaryDTO, 
  CreateMachinePayload, 
  UpdateMachinePayload, 
  UpdateMachineStatusPayload 
} from '../shared/services/api/machinesApi';
import { 
  teamApi, 
  TeamMemberSummaryDTO, 
  CreateTeamMemberPayload, 
  UpdateTeamMemberPayload 
} from '../shared/services/api/teamApi';
import {
  projectsApi,
  ProjectSummaryDTO,
  CreateProjectPayload,
  UpdateProjectPayload,
  UpdateProjectStatusPayload
} from '../shared/services/api/projectsApi';
import {
  maintenancesApi,
  MaintenanceSummaryDTO,
  CreateMaintenancePayload,
  UpdateMaintenancePayload,
  CompleteMaintenancePayload,
  CancelMaintenancePayload,
  MachineMaintenanceDetailDTO,
  MachineMaintenanceDTO
} from '../shared/services/api/maintenancesApi';
import {
  INITIAL_MACHINES,
  INITIAL_MOVEMENTS
} from '../mocks';
import {
  documentsApi,
  DocumentDTO,
  DocumentSummaryDTO,
  UpdateDocumentPayload
} from '../shared/services/api/documentsApi';
import {
  financialApi,
  FinancialSummaryDTO,
  CreateFinancialEntryPayload,
  UpdateFinancialEntryPayload,
  RegisterPaymentPayload,
  CreateRecurrencePayload,
  UpdateRecurrencePayload,
  mapFinancialEntryDtoToEntity,
  mapFinancialRecurrenceDtoToEntity
} from '../shared/services/api/financialApi';

export const mapDocumentDtoToAppDocument = (dto: DocumentDTO): AppDocument => {
  let category: any = 'outros';
  if (dto.category === 'obras') category = 'contratos';
  else if (dto.category === 'maquinas') category = 'maquinas';
  else if (dto.category === 'colaboradores') category = 'funcionarios';
  else if (dto.category === 'manutencoes') category = 'manutencoes';
  else if (dto.category === 'financeiro') category = 'financeiro';
  else if (dto.category === 'fiscal') category = 'notas_fiscais';
  else if (dto.category === 'juridico') category = 'juridico';
  else category = 'gerais';

  let relatedType: any = 'geral';
  if (dto.entityType === 'obra') relatedType = 'projeto';
  else if (dto.entityType === 'maquina') relatedType = 'maquina';
  else if (dto.entityType === 'colaborador') relatedType = 'operador';
  else if (dto.entityType === 'manutencao') relatedType = 'manutencao';
  else if (dto.entityType === 'financeiro') relatedType = 'financeiro';

  const relatedId = dto.projectId || dto.machineId || dto.teamMemberId || dto.maintenanceId || dto.financialEntryId;
  const relatedName = dto.projectName || dto.machineName || dto.teamMemberName || dto.maintenanceCode || 'Geral (GB Locações)';

  const mb = dto.fileSizeBytes / (1024 * 1024);
  const fileSizeStr = mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(dto.fileSizeBytes / 1024)} KB`;

  const rawExt = (dto.fileExtension || 'pdf').toUpperCase();
  const fileType = (['PDF', 'DOCX', 'XLSX', 'JPG', 'PNG', 'DWG', 'WEBP'].includes(rawExt) ? rawExt : 'PDF') as any;

  return {
    id: dto.id,
    title: dto.title,
    category,
    relatedType,
    relatedId,
    relatedName,
    subCategory: dto.subcategory,
    fileType,
    fileSize: fileSizeStr,
    uploadDate: dto.createdAt ? dto.createdAt.split('T')[0] : new Date().toISOString().split('T')[0],
    expiryDate: dto.expiryDate ? dto.expiryDate.split('T')[0] : undefined,
    status: dto.expiryStatus as any,
    responsible: dto.responsible || dto.uploadedByName || 'GB Locações',
    notes: dto.notes,
    version: dto.version,
    fileName: dto.fileName,
    projectId: dto.projectId,
    machineId: dto.machineId,
    teamMemberId: dto.teamMemberId,
    maintenanceId: dto.maintenanceId,
    financialEntryId: dto.financialEntryId,
  };
};

export const mapMaintenanceDtoToEntity = (dto: MachineMaintenanceDetailDTO | MachineMaintenanceDTO): Maintenance => {
  const detail = dto as MachineMaintenanceDetailDTO;
  return {
    id: dto.id,
    code: dto.maintenanceCode,
    maintenanceCode: dto.maintenanceCode,
    machineId: dto.machineId,
    machineCode: detail.machineCode,
    machineName: detail.machineName,
    machineType: detail.machineType,
    type: dto.maintenanceType,
    maintenanceType: dto.maintenanceType,
    title: dto.title,
    description: dto.description || '',
    problemDescription: dto.problemDescription,
    serviceDescription: dto.serviceDescription,
    dateScheduled: dto.scheduledDate ? dto.scheduledDate.split('T')[0] : '',
    scheduledDate: dto.scheduledDate ? dto.scheduledDate.split('T')[0] : '',
    serviceDate: dto.scheduledDate ? dto.scheduledDate.split('T')[0] : '',
    dateCompleted: dto.completedAt ? dto.completedAt.split('T')[0] : undefined,
    completedAt: dto.completedAt,
    startedAt: dto.startedAt,
    cancelledAt: dto.cancelledAt,
    cancellationReason: dto.cancellationReason,
    requiresMachineStop: dto.requiresMachineStop,
    responsibleTechnician: dto.responsibleName || '',
    responsibleName: dto.responsibleName || '',
    workshopSupplier: dto.workshopName || '',
    workshopName: dto.workshopName || '',
    serviceProvider: dto.workshopName || '',
    partsUsed: dto.partsDescription,
    partsDescription: dto.partsDescription,
    partsCost: dto.partsCost || 0,
    laborCost: dto.laborCost || 0,
    totalCost: dto.totalCost || 0,
    status: dto.status,
    projectIdCharged: dto.projectId || undefined,
    notes: dto.notes || '',
    documentCount: dto.receiptFileUrl ? 1 : 0,
  };
};
import { UIProvider, useUI, UIContextType } from './UIContext';

export { UIProvider, useUI, type UIContextType };

export interface DomainContextType {
  // Auth State
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  isRestoringSession: boolean;
  login: (loginInput: string, passwordInput: string) => Promise<{ success: boolean; user?: AuthUser; message?: string }>;
  completeLogin: (user?: AuthUser) => void;
  logout: () => Promise<void>;

  // Entities
  machines: Machine[];
  machineSummary: MachineSummaryDTO | null;
  isLoadingMachines: boolean;
  refreshMachines: () => Promise<void>;
  projects: Project[];
  projectSummary: ProjectSummaryDTO | null;
  isLoadingProjects: boolean;
  refreshProjects: () => Promise<void>;
  team: TeamMember[];
  teamSummary: TeamMemberSummaryDTO | null;
  isLoadingTeam: boolean;
  refreshTeam: () => Promise<void>;
  maintenances: Maintenance[];
  maintenanceSummary: MaintenanceSummaryDTO | null;
  isLoadingMaintenances: boolean;
  refreshMaintenances: () => Promise<void>;
  financialEntries: FinancialEntry[];
  recurrences: FinancialRecurrence[];
  financialSummary: FinancialSummaryDTO | null;
  isLoadingFinancial: boolean;
  refreshFinancial: (year?: number, month?: number, search?: string) => Promise<void>;
  movements: MachineMovement[];
  horimeterLogs: HorimeterLog[];
  documents: AppDocument[];
  rawDocuments: DocumentDTO[];
  documentSummary: DocumentSummaryDTO | null;
  isLoadingDocuments: boolean;
  refreshDocuments: () => Promise<void>;
  notifications: AppNotification[];

  // Actions
  addMachine: (machine: any) => Promise<{ success: boolean; machine?: Machine; message?: string }> | void;
  updateMachine: (id: string, updates: any) => Promise<{ success: boolean; message?: string }> | void;
  updateMachineStatus: (id: string, updates: any) => Promise<{ success: boolean; message?: string }>;
  deleteMachine: (id: string) => Promise<{ success: boolean; message?: string }>;
  addProject: (project: any) => Promise<{ success: boolean; project?: Project; message?: string }>;
  updateProject: (id: string, updates: any) => Promise<{ success: boolean; message?: string }>;
  updateProjectStatus: (id: string, status: any) => Promise<{ success: boolean; message?: string }>;
  deleteProject: (id: string) => Promise<{ success: boolean; message?: string }>;
  addTeamMember: (member: any) => Promise<{ success: boolean; member?: TeamMember; message?: string }>;
  updateTeamMember: (id: string, updates: any) => Promise<{ success: boolean; message?: string }>;
  updateTeamMemberStatus: (id: string, status: 'ativo' | 'inativo') => Promise<{ success: boolean; message?: string }>;
  deleteTeamMember: (id: string) => Promise<{ success: boolean; message?: string }>;
  addMaintenance: (maintenance: CreateMaintenancePayload | any) => Promise<{ success: boolean; maintenance?: Maintenance; message?: string }>;
  updateMaintenance: (id: string, updates: UpdateMaintenancePayload) => Promise<{ success: boolean; message?: string }>;
  startMaintenance: (id: string) => Promise<{ success: boolean; message?: string }>;
  completeMaintenance: (id: string, payload?: Partial<CompleteMaintenancePayload>) => Promise<{ success: boolean; message?: string }>;
  cancelMaintenance: (id: string, payload: CancelMaintenancePayload) => Promise<{ success: boolean; message?: string }>;
  updateMaintenanceStatus: (id: string, status: Maintenance['status'], completionDate?: string) => Promise<void>;
  addFinancialEntry: (entry: any) => Promise<{ success: boolean; entry?: FinancialEntry; message?: string }>;
  updateFinancialEntry: (id: string, updates: Partial<FinancialEntry>) => Promise<{ success: boolean; message?: string }>;
  deleteFinancialEntry: (id: string, reason?: string) => Promise<{ success: boolean; message?: string }>;
  registerPayment: (id: string, paidAmount: number, paymentDate: string, paymentMethod: any, notes?: string) => Promise<{ success: boolean; message?: string }>;
  addRecurrence: (data: any) => Promise<{ success: boolean; recurrence?: FinancialRecurrence; message?: string }>;
  updateRecurrence: (id: string, updates: any, applyToFuture?: boolean) => Promise<{ success: boolean; message?: string }>;
  toggleRecurrenceStatus: (id: string) => Promise<{ success: boolean; message?: string }>;
  deleteRecurrence: (id: string) => Promise<{ success: boolean; message?: string }>;
  generateRecurrences: (targetMonth?: string) => Promise<void>;
  registerHorimeter: (machineId: string, reading: number, date: string, operatorId?: string, notes?: string) => void;
  moveMachine: (machineId: string, destinationType: LocationType, destinationName: string, projectId?: string, operatorId?: string, notes?: string) => void;
  allocateMachineToProject: (machineId: string, projectId: string, operatorId?: string) => void;
  removeMachineFromProject: (machineId: string, newLocationType: LocationType, newLocationName: string) => void;
  addDocument: (doc: FormData | any) => Promise<{ success: boolean; document?: AppDocument; message?: string }>;
  updateDocument: (id: string, updates: any) => Promise<{ success: boolean; message?: string }>;
  deleteDocument: (id: string) => Promise<{ success: boolean; message?: string }>;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  initialDataReset: () => void;

  // Users Management
  systemUsers: SystemUser[];
  isLoadingUsers: boolean;
  refreshSystemUsers: () => Promise<void>;
  addSystemUser: (user: Omit<SystemUser, 'id' | 'createdAt' | 'initials' | 'lastLoginAt'>, plainPassword?: string) => Promise<{ success: boolean; message?: string }>;
  updateSystemUser: (id: string, updates: Partial<SystemUser>) => Promise<{ success: boolean; message?: string }>;
  toggleUserStatus: (id: string) => Promise<{ success: boolean; message?: string }>;
  resetUserPassword: (id: string, newPasswordPlain: string) => Promise<{ success: boolean; message?: string }>;
}

export type AppContextType = DomainContextType & UIContextType;

const DomainContext = createContext<DomainContextType | undefined>(undefined);

const DomainProviderInner: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setUserRole } = useUI();

  // Auth state
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [pendingAuthUser, setPendingAuthUser] = useState<AuthUser | null>(null);
  const pendingAuthUserRef = React.useRef<AuthUser | null>(null);
  const [isRestoringSession, setIsRestoringSession] = useState<boolean>(true);

  const isAuthenticated = !!currentUser;

  // Restaura sessão segura no carregamento da página via cookie HttpOnly
  useEffect(() => {
    let isMounted = true;

    // Configura callback caso o token expire sem possibilidade de renovação
    apiClient.setOnUnauthorized(() => {
      if (isMounted) {
        pendingAuthUserRef.current = null;
        setPendingAuthUser(null);
        setCurrentUser(null);
        setUserRole('administrador');
      }
    });

    const restoreSession = async () => {
      try {
        const res = await usersApi.refresh();
        const userData = res?.data?.user || (res as any)?.user;
        if (userData && isMounted) {
          const authUser: AuthUser = {
            id: userData.id,
            name: userData.name,
            email: userData.email,
            role: userData.role,
            initials: userData.initials,
          };
          setCurrentUser(authUser);
          setUserRole(authUser.role);
        }
      } catch {
        // Sem sessão ativa (permanece na tela de login)
        if (isMounted) {
          setCurrentUser(null);
        }
      } finally {
        if (isMounted) {
          setIsRestoringSession(false);
        }
      }
    };

    restoreSession();
    return () => {
      isMounted = false;
    };
  }, [setUserRole]);

  const login = async (loginInput: string, passwordInput: string): Promise<{ success: boolean; user?: AuthUser; message?: string }> => {
    const cleanLogin = loginInput.trim();
    const cleanPass = passwordInput.trim();

    if (!cleanLogin || !cleanPass) {
      return { success: false, message: 'Por favor, informe seu usuário/e-mail e senha.' };
    }

    try {
      const res = await usersApi.login(cleanLogin, cleanPass);
      const userData = res?.data?.user || (res as any)?.user;
      if (!userData) {
        return { success: false, message: 'Dados de usuário não recebidos do servidor.' };
      }

      const userAuth: AuthUser = {
        id: userData.id,
        name: userData.name,
        email: userData.email,
        role: userData.role,
        initials: userData.initials,
      };

      // Guarda o usuário autenticado em ref e state para blindagem contra stale closures
      pendingAuthUserRef.current = userAuth;
      setPendingAuthUser(userAuth);
      return { success: true, user: userAuth };
    } catch (err: any) {
      return { 
        success: false, 
        message: err.message || 'Credenciais inválidas. Verifique seu usuário/e-mail e senha.' 
      };
    }
  };

  const completeLogin = React.useCallback((targetUser?: AuthUser) => {
    const userToSet = targetUser || pendingAuthUserRef.current || pendingAuthUser;
    if (userToSet) {
      setCurrentUser(userToSet);
      setUserRole(userToSet.role);
      setPendingAuthUser(null);
      pendingAuthUserRef.current = null;
    }
  }, [pendingAuthUser, setUserRole]);

  const logout = async () => {
    try {
      await usersApi.logout();
    } catch (e) {
      console.warn('Erro ao registrar logout no servidor:', e);
    } finally {
      pendingAuthUserRef.current = null;
      setPendingAuthUser(null);
      setCurrentUser(null);
      setUserRole('administrador');
      setSystemUsers([]);
      setMachines([]);
      setMachineSummary(null);
      setTeam([]);
      setTeamSummary(null);
      setMaintenances([]);
      setMaintenanceSummary(null);
      localStorage.removeItem('gb_team');
    }
  };

  // Entities state
  const [machines, setMachines] = useState<Machine[]>([]);
  const [machineSummary, setMachineSummary] = useState<MachineSummaryDTO | null>(null);
  const [isLoadingMachines, setIsLoadingMachines] = useState<boolean>(false);

  const [team, setTeam] = useState<TeamMember[]>([]);
  const [teamSummary, setTeamSummary] = useState<TeamMemberSummaryDTO | null>(null);
  const [isLoadingTeam, setIsLoadingTeam] = useState<boolean>(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectSummary, setProjectSummary] = useState<ProjectSummaryDTO | null>(null);
  const [isLoadingProjects, setIsLoadingProjects] = useState<boolean>(false);

  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [maintenanceSummary, setMaintenanceSummary] = useState<MaintenanceSummaryDTO | null>(null);
  const [isLoadingMaintenances, setIsLoadingMaintenances] = useState<boolean>(false);

  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>([]);
  const [recurrences, setRecurrences] = useState<FinancialRecurrence[]>([]);
  const [financialSummary, setFinancialSummary] = useState<FinancialSummaryDTO | null>(null);
  const [isLoadingFinancial, setIsLoadingFinancial] = useState<boolean>(false);

  const [movements, setMovements] = useState<MachineMovement[]>(() => {
    const saved = localStorage.getItem('gb_movements');
    return saved ? JSON.parse(saved) : INITIAL_MOVEMENTS;
  });

  const [horimeterLogs, setHorimeterLogs] = useState<HorimeterLog[]>([
    {
      id: 'HOR-01',
      machineId: 'M-01',
      reading: 1988,
      previousReading: 1960,
      deltaHours: 28,
      date: '2026-08-20',
      operatorId: 'OP-01',
      projectId: 'PRJ-01',
      notes: 'Turno padrão diurno na escavação de blocos'
    },
    {
      id: 'HOR-02',
      machineId: 'M-02',
      reading: 2450,
      previousReading: 2432,
      deltaHours: 18,
      date: '2026-08-19',
      operatorId: 'OP-02',
      projectId: 'PRJ-02',
      notes: 'Abertura de ramal sanitário'
    },
    {
      id: 'HOR-03',
      machineId: 'M-04',
      reading: 3620,
      previousReading: 3590,
      deltaHours: 30,
      date: '2026-08-19',
      operatorId: 'OP-04',
      projectId: 'PRJ-03',
      notes: 'Espalhamento na BR-135'
    }
  ]);

  const [documents, setDocuments] = useState<AppDocument[]>([]);
  const [rawDocuments, setRawDocuments] = useState<DocumentDTO[]>([]);
  const [documentSummary, setDocumentSummary] = useState<DocumentSummaryDTO | null>(null);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState<boolean>(false);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Sync to local storage

  useEffect(() => {
    localStorage.setItem('gb_movements', JSON.stringify(movements));
  }, [movements]);

  useEffect(() => {
    localStorage.setItem('gb_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Machines Operations & Synchronization com a API Go + PostgreSQL
  const refreshMachines = React.useCallback(async () => {
    if (!currentUser) return;
    try {
      setIsLoadingMachines(true);
      const res = await machinesApi.getMachines({ limit: 100 });
      const list = res?.data || [];
      const mapped: Machine[] = list.map(m => ({
        id: m.id,
        code: m.code,
        name: m.name,
        type: m.type,
        category: m.type,
        brand: m.brand,
        model: m.model,
        year: m.year,
        serialNumber: m.serialNumber || '',
        chassi: m.chassi || '',
        licensePlate: m.licensePlate || '',
        currentHours: 0,
        initialHours: 0,
        locationType: m.locationType || 'galpao',
        locationName: m.locationName || 'Galpão Matriz',
        status: m.status || 'disponivel',
        powerHp: m.powerHp || 0,
        operatingWeightTon: m.operatingWeightTon || 0,
        bucketCapacityM3: m.bucketCapacityM3 || 0,
        fuelType: m.fuelType || '',
        lastServiceHours: 0,
        serviceIntervalHours: 0,
        lastServiceDate: '',
        nextServiceEstimatedHours: 0,
        photoUrl: m.photoUrl || '',
        totalMaintenanceCost: 0,
        hourlyRateBrl: m.hourlyRateBrl || 0,
        hourlyRate: m.hourlyRate || m.hourlyRateBrl || 0,
        acquisitionDate: m.acquisitionDate,
        notes: m.notes || '',
      }));
      setMachines(mapped);

      try {
        const sumRes = await machinesApi.getMachineSummary();
        if (sumRes?.data) {
          setMachineSummary(sumRes.data);
        }
      } catch (sumErr) {
        console.warn('Falha ao obter sumário de máquinas da frota:', sumErr);
      }
    } catch (e) {
      console.error('Falha ao sincronizar frota de máquinas com o PostgreSQL:', e);
    } finally {
      setIsLoadingMachines(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      refreshMachines();
    } else {
      setMachines([]);
      setMachineSummary(null);
    }
  }, [currentUser, refreshMachines]);

  const addMachine = async (machineData: any): Promise<{ success: boolean; machine?: Machine; message?: string }> => {
    try {
      const payload: CreateMachinePayload = {
        code: machineData.code,
        name: machineData.name,
        type: machineData.type,
        brand: machineData.brand?.trim() || undefined,
        model: machineData.model?.trim() || undefined,
        year: machineData.year !== undefined && machineData.year !== '' && !isNaN(Number(machineData.year)) ? Number(machineData.year) : undefined,
        serialNumber: machineData.serialNumber?.trim() || undefined,
        chassi: machineData.chassi?.trim() || undefined,
        licensePlate: machineData.licensePlate?.trim()?.toUpperCase() || undefined,
        status: machineData.status || 'disponivel',
        locationType: machineData.locationType,
        locationName: machineData.locationName,
        hourlyRateBrl: machineData.hourlyRateBrl !== undefined && machineData.hourlyRateBrl !== '' && !isNaN(Number(machineData.hourlyRateBrl)) ? Number(machineData.hourlyRateBrl) : undefined,
        fuelType: machineData.fuelType?.trim() || undefined,
        powerHp: machineData.powerHp !== undefined && machineData.powerHp !== '' && !isNaN(Number(machineData.powerHp)) ? Number(machineData.powerHp) : undefined,
        operatingWeightTon: machineData.operatingWeightTon !== undefined && machineData.operatingWeightTon !== '' && !isNaN(Number(machineData.operatingWeightTon)) ? Number(machineData.operatingWeightTon) : undefined,
        bucketCapacityM3: machineData.bucketCapacityM3 !== undefined && machineData.bucketCapacityM3 !== '' && !isNaN(Number(machineData.bucketCapacityM3)) ? Number(machineData.bucketCapacityM3) : undefined,
        photoUrl: machineData.photoUrl?.trim() || undefined,
        acquisitionDate: machineData.acquisitionDate || undefined,
        notes: machineData.notes?.trim() || undefined,
      };

      const res = await machinesApi.createMachine(payload);
      await refreshMachines();
      return { success: true, machine: res?.data as any };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao cadastrar máquina no servidor.' };
    }
  };

  const updateMachine = async (id: string, updates: any): Promise<{ success: boolean; message?: string }> => {
    try {
      await machinesApi.updateMachine(id, updates);
      await refreshMachines();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao atualizar dados da máquina.' };
    }
  };

  const updateMachineStatus = async (id: string, updates: any): Promise<{ success: boolean; message?: string }> => {
    try {
      await machinesApi.updateMachineStatus(id, updates);
      await refreshMachines();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao alterar status da máquina.' };
    }
  };

  const deleteMachine = async (id: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await machinesApi.deleteMachine(id);
      await refreshMachines();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao excluir equipamento.' };
    }
  };

  // Project Operations & Synchronization com a API Go + PostgreSQL
  const refreshProjects = React.useCallback(async () => {
    if (!currentUser) return;
    try {
      setIsLoadingProjects(true);
      const res = await projectsApi.getProjects({ limit: 100 });
      const list = res?.data || [];
      const mapped: Project[] = list.map(p => ({
        id: p.id,
        code: p.code,
        name: p.name,
        client: p.clientName || p.client || '',
        clientName: p.clientName,
        clientContact: p.clientContact || '',
        manager: p.managerName || p.manager || '',
        managerName: p.managerName,
        description: p.description || '',
        address: p.address || '',
        city: p.city || '',
        state: p.state || '',
        startDate: p.startDate ? p.startDate.split('T')[0] : '',
        expectedEndDate: p.expectedEndDate ? p.expectedEndDate.split('T')[0] : null,
        estimatedEndDate: p.expectedEndDate ? p.expectedEndDate.split('T')[0] : (p.estimatedEndDate || ''),
        actualEndDate: p.actualEndDate ? p.actualEndDate.split('T')[0] : undefined,
        status: p.status,
        contractValue: p.contractValue || 0,
        budget: p.budgetLimit || p.budget || 0,
        budgetLimit: p.budgetLimit,
        costCenter: p.costCenter || '',
        machinesAllocatedIds: [],
        operatorsAllocatedIds: [],
        totalRevenue: 0,
        totalCost: 0,
        targetMarginPct: 0,
        notes: p.notes || '',
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }));
      setProjects(mapped);

      try {
        const sumRes = await projectsApi.getProjectSummary();
        if (sumRes?.data) {
          setProjectSummary(sumRes.data);
        }
      } catch (sumErr) {
        console.warn('Falha ao obter sumário de obras:', sumErr);
      }
    } catch (e) {
      console.error('Falha ao sincronizar obras com o PostgreSQL:', e);
    } finally {
      setIsLoadingProjects(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      refreshProjects();
    } else {
      setProjects([]);
      setProjectSummary(null);
    }
  }, [currentUser, refreshProjects]);

  const addProject = async (projectData: any): Promise<{ success: boolean; project?: Project; message?: string }> => {
    try {
      const payload: CreateProjectPayload = {
        name: projectData.name,
        clientName: projectData.clientName || projectData.client,
        code: projectData.code?.trim() || undefined,
        clientContact: projectData.clientContact?.trim() || undefined,
        managerName: projectData.managerName?.trim() || projectData.manager?.trim() || undefined,
        address: projectData.address?.trim() || undefined,
        city: projectData.city?.trim() || undefined,
        state: projectData.state?.trim() || undefined,
        startDate: projectData.startDate?.trim() || undefined,
        expectedEndDate: projectData.expectedEndDate?.trim() || projectData.estimatedEndDate?.trim() || undefined,
        contractValue: projectData.contractValue !== undefined && projectData.contractValue !== null && !isNaN(Number(projectData.contractValue)) && Number(projectData.contractValue) > 0 ? Number(projectData.contractValue) : undefined,
        budgetLimit: projectData.budgetLimit !== undefined && projectData.budgetLimit !== null && !isNaN(Number(projectData.budgetLimit)) && Number(projectData.budgetLimit) > 0 ? Number(projectData.budgetLimit) : (projectData.budget !== undefined && projectData.budget !== null && !isNaN(Number(projectData.budget)) && Number(projectData.budget) > 0 ? Number(projectData.budget) : undefined),
        description: projectData.description?.trim() || undefined,
        notes: projectData.notes?.trim() || undefined,
      };

      const res = await projectsApi.createProject(payload);
      await refreshProjects();
      const createdProj: Project | undefined = res?.data ? {
        id: res.data.id,
        code: res.data.code,
        name: res.data.name,
        client: res.data.clientName || res.data.client || '',
        clientName: res.data.clientName,
        clientContact: res.data.clientContact || '',
        manager: res.data.managerName || res.data.manager || '',
        managerName: res.data.managerName,
        description: res.data.description || '',
        address: res.data.address || '',
        city: res.data.city || '',
        state: res.data.state || '',
        startDate: res.data.startDate ? res.data.startDate.split('T')[0] : '',
        expectedEndDate: res.data.expectedEndDate ? res.data.expectedEndDate.split('T')[0] : null,
        estimatedEndDate: res.data.expectedEndDate ? res.data.expectedEndDate.split('T')[0] : (res.data.estimatedEndDate || ''),
        actualEndDate: res.data.actualEndDate ? res.data.actualEndDate.split('T')[0] : undefined,
        status: res.data.status,
        contractValue: res.data.contractValue || 0,
        budget: res.data.budgetLimit || res.data.budget || 0,
        budgetLimit: res.data.budgetLimit,
        costCenter: res.data.costCenter || '',
        machinesAllocatedIds: [],
        operatorsAllocatedIds: [],
        totalRevenue: 0,
        totalCost: 0,
        targetMarginPct: 0,
        notes: res.data.notes || '',
        createdAt: res.data.createdAt,
        updatedAt: res.data.updatedAt,
      } : undefined;

      return { success: true, project: createdProj };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao cadastrar obra.' };
    }
  };

  const updateProject = async (id: string, updates: any): Promise<{ success: boolean; message?: string }> => {
    try {
      const payload: UpdateProjectPayload = {
        name: updates.name,
        clientName: updates.clientName || updates.client,
        clientContact: updates.clientContact?.trim() || undefined,
        managerName: updates.managerName?.trim() || updates.manager?.trim() || undefined,
        address: updates.address?.trim() || undefined,
        city: updates.city?.trim() || undefined,
        state: updates.state?.trim() || undefined,
        startDate: updates.startDate?.trim() || undefined,
        expectedEndDate: updates.expectedEndDate?.trim() || updates.estimatedEndDate?.trim() || undefined,
        contractValue: updates.contractValue !== undefined && updates.contractValue !== null && !isNaN(Number(updates.contractValue)) && Number(updates.contractValue) > 0 ? Number(updates.contractValue) : undefined,
        budgetLimit: updates.budgetLimit !== undefined && updates.budgetLimit !== null && !isNaN(Number(updates.budgetLimit)) && Number(updates.budgetLimit) > 0 ? Number(updates.budgetLimit) : (updates.budget !== undefined && updates.budget !== null && !isNaN(Number(updates.budget)) && Number(updates.budget) > 0 ? Number(updates.budget) : undefined),
        description: updates.description?.trim() || undefined,
        notes: updates.notes?.trim() || undefined,
      };

      await projectsApi.updateProject(id, payload);
      await refreshProjects();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao atualizar dados da obra.' };
    }
  };

  const updateProjectStatus = async (id: string, status: any): Promise<{ success: boolean; message?: string }> => {
    try {
      await projectsApi.updateProjectStatus(id, { status });
      await refreshProjects();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao alterar status da obra.' };
    }
  };

  const deleteProject = async (id: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await projectsApi.deleteProject(id);
      await refreshProjects();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao excluir obra.' };
    }
  };


  // Team Operations & Synchronization com a API Go + PostgreSQL
  const refreshTeam = React.useCallback(async () => {
    if (!currentUser) return;
    try {
      setIsLoadingTeam(true);
      const res = await teamApi.getTeamMembers({ limit: 100 });
      const list = res?.data || [];
      const mapped: TeamMember[] = list.map(m => ({
        id: m.id,
        name: m.name,
        role: m.role as any,
        phone: m.phone || '',
        email: m.email || '',
        cpf: m.cpf || '',
        admissionDate: m.admissionDate || '',
        status: (m.status as any) || 'ativo',
        notes: m.notes || '',
        pixKeyType: m.pixKeyType as any,
        pixKey: m.pixKey || '',
        pixHolderName: m.pixHolderName || '',
        cnhNumber: m.cnhNumber || '',
        cnhCategory: m.cnhCategory || '',
        cnhExpiry: m.cnhExpiry || '',
        certifications: m.certifications || [],
        currentMachineId: undefined,
        currentProjectId: undefined,
        totalHoursLogged: 0,
      }));
      setTeam(mapped);

      try {
        const sumRes = await teamApi.getTeamMemberSummary();
        if (sumRes?.data) {
          setTeamSummary(sumRes.data);
        }
      } catch (sumErr) {
        console.warn('Falha ao obter sumário da equipe:', sumErr);
      }
    } catch (e) {
      console.error('Falha ao sincronizar equipe com o PostgreSQL:', e);
    } finally {
      setIsLoadingTeam(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      refreshTeam();
    } else {
      setTeam([]);
      setTeamSummary(null);
    }
  }, [currentUser, refreshTeam]);

  const addTeamMember = async (memberData: any): Promise<{ success: boolean; member?: TeamMember; message?: string }> => {
    try {
      const payload: CreateTeamMemberPayload = {
        name: memberData.name.trim(),
        role: memberData.role.trim(),
        phone: memberData.phone?.trim() || undefined,
        email: memberData.email?.trim() || undefined,
        cpf: memberData.cpf?.trim() || undefined,
        admissionDate: memberData.admissionDate || undefined,
        status: memberData.status || 'ativo',
        notes: memberData.notes?.trim() || undefined,
        pixKeyType: memberData.pixKeyType || undefined,
        pixKey: memberData.pixKey?.trim() || undefined,
        pixHolderName: memberData.pixHolderName?.trim() || undefined,
        cnhNumber: memberData.cnhNumber?.trim() || undefined,
        cnhCategory: memberData.cnhCategory?.trim()?.toUpperCase() || undefined,
        cnhExpiry: memberData.cnhExpiry || undefined,
        certifications: memberData.certifications,
      };

      const res = await teamApi.createTeamMember(payload);
      await refreshTeam();
      return { success: true, member: res?.data as any };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao cadastrar colaborador no servidor.' };
    }
  };

  const updateTeamMember = async (id: string, updates: any): Promise<{ success: boolean; message?: string }> => {
    try {
      const payload: UpdateTeamMemberPayload = {
        name: updates.name !== undefined ? updates.name.trim() : undefined,
        role: updates.role !== undefined ? updates.role.trim() : undefined,
        phone: updates.phone !== undefined ? updates.phone.trim() : undefined,
        email: updates.email !== undefined ? updates.email.trim() : undefined,
        cpf: updates.cpf !== undefined ? updates.cpf.trim() : undefined,
        admissionDate: updates.admissionDate !== undefined ? (updates.admissionDate || null) : undefined,
        status: updates.status || undefined,
        notes: updates.notes !== undefined ? updates.notes.trim() : undefined,
        pixKeyType: updates.pixKeyType !== undefined ? updates.pixKeyType : undefined,
        pixKey: updates.pixKey !== undefined ? updates.pixKey.trim() : undefined,
        pixHolderName: updates.pixHolderName !== undefined ? updates.pixHolderName.trim() : undefined,
        cnhNumber: updates.cnhNumber !== undefined ? updates.cnhNumber.trim() : undefined,
        cnhCategory: updates.cnhCategory !== undefined ? updates.cnhCategory.trim().toUpperCase() : undefined,
        cnhExpiry: updates.cnhExpiry !== undefined ? (updates.cnhExpiry || null) : undefined,
        certifications: updates.certifications,
      };

      await teamApi.updateTeamMember(id, payload);
      await refreshTeam();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao atualizar dados do colaborador.' };
    }
  };

  const updateTeamMemberStatus = async (id: string, status: 'ativo' | 'inativo'): Promise<{ success: boolean; message?: string }> => {
    try {
      await teamApi.updateTeamMemberStatus(id, { status });
      await refreshTeam();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao alterar status do colaborador.' };
    }
  };

  const deleteTeamMember = async (id: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await teamApi.deleteTeamMember(id);
      await refreshTeam();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao excluir colaborador.' };
    }
  };

  // Maintenance Operations & Synchronization com a API Go + PostgreSQL
  const refreshMaintenances = React.useCallback(async () => {
    if (!currentUser) return;
    try {
      setIsLoadingMaintenances(true);
      const res = await maintenancesApi.getMaintenances({ pageSize: 100 });
      const list = res?.data || [];
      const mapped: Maintenance[] = list.map(mapMaintenanceDtoToEntity);
      setMaintenances(mapped);

      try {
        const sumRes = await maintenancesApi.getSummary();
        if (sumRes?.data) {
          setMaintenanceSummary(sumRes.data);
        }
      } catch (sumErr) {
        console.warn('Falha ao obter sumário de manutenções:', sumErr);
      }
    } catch (e) {
      console.error('Falha ao sincronizar manutenções com o PostgreSQL:', e);
    } finally {
      setIsLoadingMaintenances(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      refreshMaintenances();
    } else {
      setMaintenances([]);
      setMaintenanceSummary(null);
    }
  }, [currentUser, refreshMaintenances]);

  const addMaintenance = async (maintData: any): Promise<{ success: boolean; maintenance?: Maintenance; message?: string }> => {
    try {
      const payload: CreateMaintenancePayload = {
        machineId: maintData.machineId,
        maintenanceType: (maintData.maintenanceType || maintData.type || 'preventiva') as any,
        title: maintData.title.trim(),
        description: maintData.description?.trim() || undefined,
        problemDescription: maintData.problemDescription?.trim() || undefined,
        serviceDescription: maintData.serviceDescription?.trim() || undefined,
        workshopName: maintData.workshopName?.trim() || maintData.workshopSupplier?.trim() || undefined,
        responsibleName: maintData.responsibleName?.trim() || maintData.responsibleTechnician?.trim() || undefined,
        scheduledDate: (maintData.scheduledDate || maintData.dateScheduled || new Date().toISOString().split('T')[0]).split('T')[0],
        status: maintData.status || 'pendente',
        requiresMachineStop: maintData.requiresMachineStop !== undefined ? maintData.requiresMachineStop : true,
        projectId: maintData.projectId || maintData.projectIdCharged || undefined,
        partsDescription: maintData.partsDescription?.trim() || maintData.partsUsed?.trim() || undefined,
        partsCost: Number(maintData.partsCost) || 0,
        laborCost: Number(maintData.laborCost) || 0,
        totalCost: (Number(maintData.partsCost) || 0) + (Number(maintData.laborCost) || 0) > 0
          ? (Number(maintData.partsCost) || 0) + (Number(maintData.laborCost) || 0)
          : (Number(maintData.totalCost) || 0),
        notes: maintData.notes?.trim() || undefined,
      };

      const res = await maintenancesApi.createMaintenance(payload);
      await Promise.all([refreshMaintenances(), refreshMachines()]);
      const created = res.data ? mapMaintenanceDtoToEntity(res.data) : undefined;
      return { success: true, maintenance: created };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao registrar ordem de serviço no servidor.' };
    }
  };

  const updateMaintenance = async (id: string, updates: UpdateMaintenancePayload): Promise<{ success: boolean; message?: string }> => {
    try {
      await maintenancesApi.updateMaintenance(id, updates);
      await Promise.all([refreshMaintenances(), refreshMachines()]);
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao atualizar ordem de serviço.' };
    }
  };

  const startMaintenance = async (id: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await maintenancesApi.startMaintenance(id);
      await Promise.all([refreshMaintenances(), refreshMachines()]);
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao iniciar ordem de serviço.' };
    }
  };

  const completeMaintenance = async (id: string, payload?: Partial<CompleteMaintenancePayload>): Promise<{ success: boolean; message?: string }> => {
    try {
      const finalPayload: CompleteMaintenancePayload = {
        serviceDescription: payload?.serviceDescription?.trim() || 'Serviço concluído conforme ordem de serviço.',
        finalCost: payload?.finalCost,
        completedAt: payload?.completedAt,
        notes: payload?.notes?.trim() || undefined,
      };
      await maintenancesApi.completeMaintenance(id, finalPayload);
      await Promise.all([refreshMaintenances(), refreshMachines()]);
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao concluir ordem de serviço.' };
    }
  };

  const cancelMaintenance = async (id: string, payload: CancelMaintenancePayload): Promise<{ success: boolean; message?: string }> => {
    try {
      await maintenancesApi.cancelMaintenance(id, payload);
      await Promise.all([refreshMaintenances(), refreshMachines()]);
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao cancelar ordem de serviço.' };
    }
  };

  const updateMaintenanceStatus = async (id: string, status: Maintenance['status'], completionDate?: string) => {
    if (status === 'em_andamento') {
      await startMaintenance(id);
    } else if (status === 'concluida') {
      await completeMaintenance(id, { completedAt: completionDate });
    } else if (status === 'cancelada') {
      await cancelMaintenance(id, { reason: 'Cancelada via atualização de status' });
    }
  };

  // Financial Operations & Synchronization com a API Go + PostgreSQL
  const lastFinancialQueryRef = React.useRef<{ year?: number; month?: number; search?: string }>({});
  const financialRequestSeqRef = React.useRef<number>(0);

  const refreshFinancial = React.useCallback(async (year?: number, month?: number, search?: string) => {
    if (!currentUser) return;

    const effectiveYear = year !== undefined ? year : lastFinancialQueryRef.current.year;
    const effectiveMonth = month !== undefined ? month : lastFinancialQueryRef.current.month;
    const effectiveSearch = search !== undefined ? search.trim() : lastFinancialQueryRef.current.search;

    if (year !== undefined || month !== undefined || search !== undefined) {
      lastFinancialQueryRef.current = {
        year: effectiveYear,
        month: effectiveMonth,
        search: effectiveSearch,
      };
    }

    const requestSeq = ++financialRequestSeqRef.current;

    try {
      setIsLoadingFinancial(true);
      const params: any = { pageSize: 500 };
      if (effectiveYear) params.year = effectiveYear;
      if (effectiveMonth) params.month = effectiveMonth;
      if (effectiveSearch) params.search = effectiveSearch;

      const [entriesRes, recsRes, sumRes] = await Promise.all([
        financialApi.getEntries(params),
        financialApi.getRecurrences(),
        financialApi.getSummary(effectiveYear, effectiveMonth)
      ]);

      // Ignora respostas antigas caso uma requisição mais recente já tenha sido disparada
      if (requestSeq !== financialRequestSeqRef.current) {
        return;
      }

      if (entriesRes?.data) {
        setFinancialEntries(entriesRes.data.map(mapFinancialEntryDtoToEntity));
      }
      if (recsRes?.data) {
        setRecurrences(recsRes.data.map(mapFinancialRecurrenceDtoToEntity));
      }
      if (sumRes?.data) {
        setFinancialSummary(sumRes.data);
      }
    } catch (e) {
      if (requestSeq === financialRequestSeqRef.current) {
        console.error('Falha ao sincronizar dados financeiros com o backend:', e);
      }
    } finally {
      if (requestSeq === financialRequestSeqRef.current) {
        setIsLoadingFinancial(false);
      }
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      refreshFinancial();
    } else {
      setFinancialEntries([]);
      setRecurrences([]);
      setFinancialSummary(null);
    }
  }, [currentUser, refreshFinancial]);

  const addFinancialEntry = async (entryData: any): Promise<{ success: boolean; entry?: FinancialEntry; message?: string }> => {
    try {
      const payload: CreateFinancialEntryPayload = {
        type: entryData.type,
        category: entryData.category,
        entityName: entryData.entityName.trim(),
        description: entryData.description.trim(),
        competencyDate: (entryData.competencyDate || entryData.dueDate || new Date().toISOString().split('T')[0]).split('T')[0],
        dueDate: (entryData.dueDate || new Date().toISOString().split('T')[0]).split('T')[0],
        amount: Number(entryData.amount) || 0,
        paymentMethod: entryData.paymentMethod || undefined,
        invoiceNumber: entryData.invoiceNumber?.trim() || undefined,
        projectId: entryData.projectId || undefined,
        machineId: entryData.machineId || undefined,
        maintenanceId: entryData.maintenanceId || undefined,
        isRecurring: Boolean(entryData.isRecurring),
        notes: entryData.notes?.trim() || undefined,
      };

      const res = await financialApi.createEntry(payload);
      await refreshFinancial();
      const created = res.data ? mapFinancialEntryDtoToEntity(res.data) : undefined;
      return { success: true, entry: created };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao registrar lançamento financeiro no servidor.' };
    }
  };

  const updateFinancialEntry = async (id: string, updates: Partial<FinancialEntry>): Promise<{ success: boolean; message?: string }> => {
    try {
      const payload: UpdateFinancialEntryPayload = {
        category: updates.category,
        entityName: updates.entityName?.trim(),
        description: updates.description?.trim(),
        competencyDate: updates.competencyDate ? updates.competencyDate.split('T')[0] : undefined,
        dueDate: updates.dueDate ? updates.dueDate.split('T')[0] : undefined,
        amount: updates.amount !== undefined ? Number(updates.amount) : undefined,
        paymentMethod: updates.paymentMethod,
        invoiceNumber: updates.invoiceNumber?.trim(),
        projectId: updates.projectId,
        machineId: updates.machineId,
        maintenanceId: updates.maintenanceId,
        status: updates.status,
        notes: updates.notes?.trim(),
      };
      await financialApi.updateEntry(id, payload);
      await refreshFinancial();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao atualizar lançamento financeiro.' };
    }
  };

  const deleteFinancialEntry = async (id: string, reason?: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await financialApi.cancelEntry(id, reason);
      await refreshFinancial();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao cancelar lançamento financeiro.' };
    }
  };

  const registerPayment = async (
    id: string,
    paidAmount: number,
    paymentDate: string,
    paymentMethod: any,
    notes?: string
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const payload: RegisterPaymentPayload = {
        paidAmount: Number(paidAmount) || 0,
        paymentDate: (paymentDate || new Date().toISOString().split('T')[0]).split('T')[0],
        paymentMethod: paymentMethod || undefined,
        notes: notes?.trim() || undefined,
      };
      await financialApi.registerPayment(id, payload);
      await refreshFinancial();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao registrar pagamento/liquidação.' };
    }
  };

  const addRecurrence = async (data: any): Promise<{ success: boolean; recurrence?: FinancialRecurrence; message?: string }> => {
    try {
      const payload: CreateRecurrencePayload = {
        type: data.type,
        entityName: data.entityName.trim(),
        description: data.description.trim(),
        category: data.category,
        amount: Number(data.amount) || 0,
        dueDay: Number(data.dueDay) || 10,
        startDate: (data.startDate || new Date().toISOString().split('T')[0]).split('T')[0],
        endDate: data.endDate ? data.endDate.split('T')[0] : undefined,
        paymentMethod: data.paymentMethod || undefined,
        projectId: data.projectId || undefined,
        machineId: data.machineId || undefined,
        notes: data.notes?.trim() || undefined,
      };
      const res = await financialApi.createRecurrence(payload);
      await refreshFinancial();
      const created = res.data ? mapFinancialRecurrenceDtoToEntity(res.data) : undefined;
      return { success: true, recurrence: created };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao criar regra recorrente.' };
    }
  };

  const updateRecurrence = async (id: string, updates: any, applyToFuture: boolean = false): Promise<{ success: boolean; message?: string }> => {
    try {
      const payload: UpdateRecurrencePayload = {
        entityName: updates.entityName?.trim(),
        description: updates.description?.trim(),
        category: updates.category,
        amount: updates.amount !== undefined ? Number(updates.amount) : undefined,
        dueDay: updates.dueDay !== undefined ? Number(updates.dueDay) : undefined,
        endDate: updates.endDate ? updates.endDate.split('T')[0] : undefined,
        paymentMethod: updates.paymentMethod,
        projectId: updates.projectId,
        machineId: updates.machineId,
        status: updates.status,
        notes: updates.notes?.trim(),
        applyToFuture,
      };
      await financialApi.updateRecurrence(id, payload);
      await refreshFinancial();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao atualizar regra recorrente.' };
    }
  };

  const toggleRecurrenceStatus = async (id: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const target = recurrences.find(r => r.id === id);
      if (!target) return { success: false, message: 'Recorrência não encontrada.' };
      const newStatus = target.status === 'ativa' ? 'pausada' : 'ativa';
      await financialApi.updateRecurrenceStatus(id, newStatus);
      await refreshFinancial();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao alterar status da recorrência.' };
    }
  };

  const deleteRecurrence = async (id: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await financialApi.deleteRecurrence(id);
      await refreshFinancial();
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Erro ao excluir regra de recorrência.' };
    }
  };

  const generateRecurrences = async (targetMonth?: string): Promise<void> => {
    if (targetMonth) {
      const parts = targetMonth.split('-');
      if (parts.length >= 2) {
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        await refreshFinancial(y, m);
        return;
      }
    }
    await refreshFinancial();
  };

  const registerHorimeter = (machineId: string, reading: number, date: string, operatorId?: string, notes?: string) => {
    const machine = machines.find(m => m.id === machineId);
    if (!machine) return;

    const delta = Math.max(0, reading - machine.currentHours);

    // Add log
    const newLog: HorimeterLog = {
      id: `HOR-${Date.now()}`,
      machineId,
      reading,
      previousReading: machine.currentHours,
      deltaHours: delta,
      date,
      operatorId: operatorId || machine.currentOperatorId,
      projectId: machine.projectId,
      notes
    };
    setHorimeterLogs(prev => [newLog, ...prev]);

    // Update machine
    const hoursToNextService = machine.nextServiceEstimatedHours - reading;
    setMachines(prev => prev.map(m => {
      if (m.id === machineId) {
        return {
          ...m,
          currentHours: reading
        };
      }
      return m;
    }));

    // Update operator total hours if linked
    if (operatorId || machine.currentOperatorId) {
      const opId = operatorId || machine.currentOperatorId;
      setTeam(prev => prev.map(t => {
        if (t.id === opId) {
          return {
            ...t,
            totalHoursLogged: (t.totalHoursLogged || 0) + delta
          };
        }
        return t;
      }));
    }

    // Trigger alert if close to next service (within 25h)
    if (hoursToNextService <= 25 && hoursToNextService > 0) {
      const newNotif: AppNotification = {
        id: `NOT-${Date.now()}`,
        type: 'warning',
        title: `Revisão Próxima: ${machine.name}`,
        message: `${machine.name} (${machine.code}) atingiu ${reading}h e faltam apenas ${hoursToNextService}h para a revisão de ${machine.nextServiceEstimatedHours}h.`,
        relatedModule: 'maquinas',
        relatedId: machineId,
        date: new Date().toISOString(),
        read: false
      };
      setNotifications(prev => [newNotif, ...prev]);
    }
  };

  const moveMachine = (
    machineId: string, 
    destinationType: LocationType, 
    destinationName: string, 
    projectId?: string, 
    operatorId?: string, 
    notes?: string
  ) => {
    const machine = machines.find(m => m.id === machineId);
    if (!machine) return;

    const oldOrigin = machine.locationName;
    const oldOriginType = machine.locationType;
    const oldProjectId = machine.projectId;

    // Determine new status
    let newStatus: Machine['status'] = 'disponivel';
    if (destinationType === 'projeto') newStatus = 'operando';
    else if (destinationType === 'oficina') newStatus = 'manutencao';
    else if (destinationType === 'galpao') newStatus = 'disponivel';

    // Update machine
    setMachines(prev => prev.map(m => {
      if (m.id === machineId) {
        return {
          ...m,
          locationType: destinationType,
          locationName: destinationName,
          projectId: destinationType === 'projeto' ? projectId : undefined,
          currentOperatorId: operatorId || m.currentOperatorId,
          status: newStatus
        };
      }
      return m;
    }));

    // Update old project machines if it was in a project
    if (oldProjectId && oldProjectId !== projectId) {
      setProjects(prev => prev.map(p => {
        if (p.id === oldProjectId) {
          return {
            ...p,
            machinesAllocatedIds: p.machinesAllocatedIds.filter(id => id !== machineId)
          };
        }
        return p;
      }));
    }

    // Update new project machines
    if (projectId && destinationType === 'projeto') {
      setProjects(prev => prev.map(p => {
        if (p.id === projectId) {
          return {
            ...p,
            machinesAllocatedIds: p.machinesAllocatedIds.includes(machineId) 
              ? p.machinesAllocatedIds 
              : [...p.machinesAllocatedIds, machineId]
          };
        }
        return p;
      }));
    }

    // Add movement log
    const newMov: MachineMovement = {
      id: `MOV-${Date.now()}`,
      machineId,
      origin: oldOrigin,
      destination: destinationName,
      originType: oldOriginType,
      destinationType,
      projectId: destinationType === 'projeto' ? projectId : undefined,
      date: new Date().toISOString().split('T')[0],
      horimeter: machine.currentHours,
      operatorId: operatorId || machine.currentOperatorId,
      responsibleUser: 'Central Operacional GB',
      notes: notes || 'Movimentação registrada via painel'
    };
    setMovements(prev => [newMov, ...prev]);
  };

  const allocateMachineToProject = (machineId: string, projectId: string, operatorId?: string) => {
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    moveMachine(machineId, 'projeto', project.name, projectId, operatorId, `Alocação no projeto ${project.name}`);
  };

  const removeMachineFromProject = (machineId: string, newLocationType: LocationType, newLocationName: string) => {
    moveMachine(machineId, newLocationType, newLocationName, undefined, undefined, `Desmobilização do projeto`);
  };

  // Gestão de Documentos - Sincronização com API Go + PostgreSQL
  const refreshDocuments = React.useCallback(async () => {
    if (!currentUser) return;
    try {
      setIsLoadingDocuments(true);
      const res = await documentsApi.listDocuments({ pageSize: 200 });
      const rawList = res?.data || [];
      setRawDocuments(rawList);
      setDocuments(rawList.map(mapDocumentDtoToAppDocument));

      try {
        const sumRes = await documentsApi.getSummary();
        if (sumRes?.data) {
          setDocumentSummary(sumRes.data);
        }
      } catch (sumErr) {
        console.warn('Falha ao obter sumário de documentos:', sumErr);
      }
    } catch (e) {
      console.error('Falha ao sincronizar documentos com o PostgreSQL:', e);
    } finally {
      setIsLoadingDocuments(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      refreshDocuments();
    } else {
      setDocuments([]);
      setRawDocuments([]);
      setDocumentSummary(null);
    }
  }, [currentUser, refreshDocuments]);

  const addDocument = async (docData: FormData | any): Promise<{ success: boolean; document?: AppDocument; message?: string }> => {
    try {
      let formData: FormData;
      if (docData instanceof FormData) {
        formData = docData;

        // Normalização defensiva caso um FormData legado tenha sido passado
        if (formData.has('relatedEntityType') && !formData.has('entityType')) {
          const rawRel = String(formData.get('relatedEntityType') || '').toLowerCase().trim();
          const ent = rawRel === 'projeto' ? 'obra' 
            : rawRel === 'operador' ? 'colaborador' 
            : (['obra', 'maquina', 'colaborador', 'manutencao', 'financeiro', 'geral'].includes(rawRel) ? rawRel : 'geral');
          formData.set('entityType', ent);
        }
        if (formData.has('relatedEntityId')) {
          const relId = String(formData.get('relatedEntityId') || '').trim();
          const ent = String(formData.get('entityType') || 'geral');
          if (relId) {
            if (ent === 'obra' && !formData.has('projectId')) formData.set('projectId', relId);
            else if (ent === 'maquina' && !formData.has('machineId')) formData.set('machineId', relId);
            else if (ent === 'colaborador' && !formData.has('teamMemberId')) formData.set('teamMemberId', relId);
            else if (ent === 'manutencao' && !formData.has('maintenanceId')) formData.set('maintenanceId', relId);
            else if (ent === 'financeiro' && !formData.has('financialEntryId')) formData.set('financialEntryId', relId);
          }
        }
        if (formData.has('expiresAt') && !formData.has('expiryDate')) {
          formData.set('expiryDate', String(formData.get('expiresAt') || ''));
        }
        if (formData.has('subCategory') && !formData.has('subcategory')) {
          formData.set('subcategory', String(formData.get('subCategory') || ''));
        }
      } else {
        formData = new FormData();
        if (docData.file) {
          formData.append('file', docData.file);
        }

        // Título obrigatório
        formData.append('title', docData.title || docData.name || 'Documento sem título');

        // Mapeamento canônico das 8 categorias suportadas pelo backend Go:
        // obras, maquinas, colaboradores, manutencoes, financeiro, fiscal, juridico, gerais
        const catMap: Record<string, string> = {
          obras: 'obras',
          obra: 'obras',
          contratos: 'obras',
          contrato: 'obras',
          projetos: 'obras',
          projeto: 'obras',
          maquinas: 'maquinas',
          maquina: 'maquinas',
          colaboradores: 'colaboradores',
          colaborador: 'colaboradores',
          funcionarios: 'colaboradores',
          funcionario: 'colaboradores',
          manutencoes: 'manutencoes',
          manutencao: 'manutencoes',
          financeiro: 'financeiro',
          fiscal: 'fiscal',
          notas_fiscais: 'fiscal',
          juridico: 'juridico',
          gerais: 'gerais',
          geral: 'gerais',
          seguranca: 'gerais',
          sst: 'gerais',
          operacional: 'gerais',
          outros: 'gerais'
        };
        const rawCat = String(docData.category || '').toLowerCase().trim();
        const canonicalCat = catMap[rawCat] || 'gerais';
        formData.append('category', canonicalCat);

        // Subcategoria (backend espera 'subcategory')
        const subcat = docData.subcategory || docData.subCategory || docData.type || 'outros';
        formData.append('subcategory', subcat);

        // Descrição e observações
        if (docData.description) formData.append('description', docData.description);
        if (docData.responsible) formData.append('responsible', docData.responsible);
        if (docData.notes) formData.append('notes', docData.notes);

        // Datas formatadas em AAAA-MM-DD
        const issue = docData.issueDate || docData.uploadDate;
        if (issue && typeof issue === 'string' && issue.trim()) {
          formData.append('issueDate', issue.split('T')[0]);
        }
        const expiry = docData.expiryDate || docData.expirationDate;
        if (expiry && typeof expiry === 'string' && expiry.trim()) {
          formData.append('expiryDate', expiry.split('T')[0]);
        }

        // Determinação do tipo canônico de entidade vinculada:
        // 'obra' | 'maquina' | 'colaborador' | 'manutencao' | 'financeiro' | 'geral'
        const rawRelType = String(docData.entityType || docData.relatedType || '').toLowerCase().trim();
        const rawRelId = String(docData.relatedId || '').trim();

        let entityType = 'geral';

        if (rawRelType === 'obra' || rawRelType === 'projeto' || docData.projectId) {
          const pId = docData.projectId || rawRelId;
          if (pId) {
            entityType = 'obra';
            formData.append('projectId', pId);
          } else {
            entityType = 'geral';
          }
        } else if (rawRelType === 'maquina' || docData.machineId) {
          const mId = docData.machineId || rawRelId;
          if (mId) {
            entityType = 'maquina';
            formData.append('machineId', mId);
          } else {
            entityType = 'geral';
          }
        } else if (rawRelType === 'colaborador' || rawRelType === 'operador' || docData.teamMemberId || docData.memberId || docData.employeeId) {
          const tmId = docData.teamMemberId || docData.memberId || docData.employeeId || rawRelId;
          if (tmId) {
            entityType = 'colaborador';
            formData.append('teamMemberId', tmId);
          } else {
            entityType = 'geral';
          }
        } else if (rawRelType === 'manutencao' || docData.maintenanceId) {
          const mtId = docData.maintenanceId || rawRelId;
          if (mtId) {
            entityType = 'manutencao';
            formData.append('maintenanceId', mtId);
          } else {
            entityType = 'geral';
          }
        } else if (rawRelType === 'financeiro' || docData.financialEntryId) {
          entityType = 'financeiro';
          const fnId = docData.financialEntryId || rawRelId;
          if (fnId) {
            formData.append('financialEntryId', fnId);
          }
        } else if (rawRelType === 'geral') {
          entityType = 'geral';
        } else {
          // Inferência por categoria quando nenhum tipo explícito foi passado
          if (canonicalCat === 'obras' && rawRelId) {
            entityType = 'obra';
            formData.append('projectId', rawRelId);
          } else if (canonicalCat === 'maquinas' && rawRelId) {
            entityType = 'maquina';
            formData.append('machineId', rawRelId);
          } else if (canonicalCat === 'colaboradores' && rawRelId) {
            entityType = 'colaborador';
            formData.append('teamMemberId', rawRelId);
          } else if (canonicalCat === 'manutencoes' && rawRelId) {
            entityType = 'manutencao';
            formData.append('maintenanceId', rawRelId);
          } else {
            entityType = 'geral';
          }
        }

        // Campo 'entityType' canônico exigido pelo backend Go
        formData.append('entityType', entityType);
      }

      const res = await documentsApi.uploadDocument(formData);
      if (res?.data) {
        const mapped = mapDocumentDtoToAppDocument(res.data);
        await refreshDocuments();
        return { success: true, document: mapped, message: 'Documento enviado com sucesso!' };
      }
      return { success: false, message: 'Falha ao enviar documento' };
    } catch (err: any) {
      console.error('Erro ao adicionar documento:', err);
      return { success: false, message: err?.message || 'Erro ao enviar documento' };
    }
  };

  const updateDocument = async (id: string, updates: any): Promise<{ success: boolean; message?: string }> => {
    try {
      const payload: UpdateDocumentPayload = {};
      if (updates.title || updates.name) payload.title = updates.title || updates.name;
      if (updates.description !== undefined) payload.description = updates.description;
      if (updates.category) {
        const catMap: Record<string, string> = {
          obras: 'obras',
          obra: 'obras',
          contratos: 'obras',
          contrato: 'obras',
          projetos: 'obras',
          projeto: 'obras',
          maquinas: 'maquinas',
          maquina: 'maquinas',
          colaboradores: 'colaboradores',
          colaborador: 'colaboradores',
          funcionarios: 'colaboradores',
          funcionario: 'colaboradores',
          manutencoes: 'manutencoes',
          manutencao: 'manutencoes',
          financeiro: 'financeiro',
          fiscal: 'fiscal',
          notas_fiscais: 'fiscal',
          juridico: 'juridico',
          gerais: 'gerais',
          geral: 'gerais',
          seguranca: 'gerais',
          operacional: 'gerais',
          outros: 'gerais'
        };
        const rawCat = String(updates.category).toLowerCase().trim();
        payload.category = (catMap[rawCat] || 'gerais') as any;
      }
      if (updates.subCategory || updates.subcategory || updates.type) {
        payload.subcategory = updates.subcategory || updates.subCategory || updates.type;
      }
      if (updates.issueDate) payload.issueDate = updates.issueDate.split('T')[0];
      if (updates.expiryDate !== undefined) payload.expiryDate = updates.expiryDate ? updates.expiryDate.split('T')[0] : undefined;
      if (updates.responsible) payload.responsible = updates.responsible;
      if (updates.notes) payload.notes = updates.notes;

      await documentsApi.updateDocument(id, payload);
      await refreshDocuments();
      return { success: true, message: 'Documento atualizado com sucesso' };
    } catch (err: any) {
      console.error('Erro ao atualizar documento:', err);
      return { success: false, message: err?.message || 'Erro ao atualizar documento' };
    }
  };

  const deleteDocument = async (id: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await documentsApi.deleteDocument(id);
      await refreshDocuments();
      return { success: true, message: 'Documento excluído com sucesso' };
    } catch (err: any) {
      console.error('Erro ao excluir documento:', err);
      return { success: false, message: err?.message || 'Erro ao excluir documento' };
    }
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const initialDataReset = () => {
    localStorage.removeItem('gb_machines');
    localStorage.removeItem('gb_projects');
    localStorage.removeItem('gb_team');
    localStorage.removeItem('gb_movements');
    localStorage.removeItem('gb_notifications');
    localStorage.removeItem('gb_system_users');
    localStorage.removeItem('gb_documents');
    setMachines(INITIAL_MACHINES);
    refreshProjects();
    refreshTeam();
    refreshMaintenances();
    refreshFinancial();
    refreshDocuments();
    setMovements(INITIAL_MOVEMENTS);
    setNotifications([]);
    // Não reinicia usuários do banco PostgreSQL
    if (currentUser?.role === 'administrador') {
      refreshSystemUsers();
    }
  };

  // System Users State & Actions reais no PostgreSQL
  const [systemUsers, setSystemUsers] = useState<SystemUser[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState<boolean>(false);

  const refreshSystemUsers = React.useCallback(async () => {
    if (currentUser?.role !== 'administrador') return;
    try {
      setIsLoadingUsers(true);
      const res = await usersApi.getUsers();
      const list = res?.data || (Array.isArray(res) ? res : []);
      setSystemUsers(list);
    } catch (e) {
      console.error('Falha ao sincronizar usuários com a API:', e);
    } finally {
      setIsLoadingUsers(false);
    }
  }, [currentUser?.role]);

  // Carrega lista de usuários ao logar como Administrador
  useEffect(() => {
    if (currentUser?.role === 'administrador') {
      refreshSystemUsers();
    } else {
      setSystemUsers([]);
    }
  }, [currentUser?.role, refreshSystemUsers]);

  const addSystemUser = async (
    userData: Omit<SystemUser, 'id' | 'createdAt' | 'initials' | 'lastLoginAt'>,
    plainPassword?: string
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await usersApi.createUser({
        name: userData.name,
        email: userData.email,
        username: userData.username,
        role: userData.role,
        department: userData.department,
        status: userData.status,
        password: plainPassword,
      });
      await refreshSystemUsers();
      return { success: true, message: res?.message || 'Usuário cadastrado com sucesso.' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Erro ao cadastrar usuário.' };
    }
  };

  const updateSystemUser = async (
    id: string,
    updates: Partial<SystemUser>
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await usersApi.updateUser(id, {
        name: updates.name,
        username: updates.username,
        email: updates.email,
        role: updates.role,
        department: updates.department,
        status: updates.status,
      });
      await refreshSystemUsers();
      return { success: true, message: res?.message || 'Usuário atualizado com sucesso.' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Erro ao atualizar usuário.' };
    }
  };

  const toggleUserStatus = async (id: string): Promise<{ success: boolean; message?: string }> => {
    const targetUser = systemUsers.find(u => u.id === id);
    if (!targetUser) {
      return { success: false, message: 'Usuário não encontrado.' };
    }

    const newStatus: SystemUser['status'] = targetUser.status === 'ativo' ? 'inativo' : 'ativo';
    try {
      await usersApi.toggleUserStatus(id, newStatus);
      await refreshSystemUsers();
      return { 
        success: true, 
        message: `Usuário ${targetUser.name} foi ${newStatus === 'ativo' ? 'ativado' : 'desativado'} com sucesso.` 
      };
    } catch (err: any) {
      return { success: false, message: err.message || 'Falha ao alterar status.' };
    }
  };

  const resetUserPassword = async (
    id: string,
    newPasswordPlain: string
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await usersApi.resetPassword(id, { newPassword: newPasswordPlain });
      return { success: true, message: res?.message || 'Senha redefinida com sucesso!' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Erro ao redefinir senha.' };
    }
  };

  return (
    <DomainContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        isRestoringSession,
        login,
        completeLogin,
        logout,
        machines,
        machineSummary,
        isLoadingMachines,
        refreshMachines,
        projects,
        projectSummary,
        isLoadingProjects,
        refreshProjects,
        team,
        teamSummary,
        isLoadingTeam,
        refreshTeam,
        maintenances,
        maintenanceSummary,
        isLoadingMaintenances,
        refreshMaintenances,
        financialEntries,
        recurrences,
        financialSummary,
        isLoadingFinancial,
        refreshFinancial,
        movements,
        horimeterLogs,
        documents,
        rawDocuments,
        documentSummary,
        isLoadingDocuments,
        refreshDocuments,
        notifications,
        addMachine,
        updateMachine,
        updateMachineStatus,
        deleteMachine,
        addProject,
        updateProject,
        updateProjectStatus,
        deleteProject,
        addTeamMember,
        updateTeamMember,
        updateTeamMemberStatus,
        deleteTeamMember,
        addMaintenance,
        updateMaintenance,
        startMaintenance,
        completeMaintenance,
        cancelMaintenance,
        updateMaintenanceStatus,
        addFinancialEntry,
        updateFinancialEntry,
        deleteFinancialEntry,
        registerPayment,
        addRecurrence,
        updateRecurrence,
        toggleRecurrenceStatus,
        deleteRecurrence,
        generateRecurrences,
        registerHorimeter,
        moveMachine,
        allocateMachineToProject,
        removeMachineFromProject,
        addDocument,
        updateDocument,
        deleteDocument,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        initialDataReset,
        systemUsers,
        isLoadingUsers,
        refreshSystemUsers,
        addSystemUser,
        updateSystemUser,
        toggleUserStatus,
        resetUserPassword
      }}
    >
      {children}
    </DomainContext.Provider>
  );
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <UIProvider>
      <DomainProviderInner>
        {children}
      </DomainProviderInner>
    </UIProvider>
  );
};

export const useDomain = (): DomainContextType => {
  const context = useContext(DomainContext);
  if (!context) {
    throw new Error('useDomain must be used within an AppProvider');
  }
  return context;
};

export const useApp = (): AppContextType => {
  const domain = useContext(DomainContext);
  const ui = useUI();
  if (!domain) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return {
    ...domain,
    ...ui
  };
};
