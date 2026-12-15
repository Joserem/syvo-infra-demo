export type Role = 'administrador' | 'financeiro' | 'operacional' | 'gestor' | 'consulta';

export type PeriodFilter = 'hoje' | '7dias' | '14dias' | '30dias' | 'este_mes' | 'personalizado';

export type MachineStatus = 'operando' | 'disponivel' | 'manutencao' | 'reservada' | 'inativa' | 'nao_informado';

export type LocationType = 'galpao' | 'projeto' | 'oficina' | 'terceiros' | 'outro';

export type ProjectStatus = 
  | 'planejamento' 
  | 'em_andamento' 
  | 'pausada' 
  | 'concluida' 
  | 'cancelada' 
  | 'ativo' 
  | 'planejado' 
  | 'pausado' 
  | 'concluido';

export type MaintenanceType = 'preventiva' | 'corretiva' | 'inspecao' | 'revisao' | 'preditiva' | 'pneus_esteiras';

export type MaintenanceStatus = 'programada' | 'pendente' | 'em_andamento' | 'concluida' | 'cancelada';

export type FinancialType = 'receita' | 'despesa';

export type FinancialStatus = 'pendente' | 'pago' | 'vencido' | 'parcial' | 'cancelado';

export type FinancialCategory = 
  | 'locacao'
  | 'servico_operacao'
  | 'combustivel'
  | 'manutencao'
  | 'folha'
  | 'pecas'
  | 'transporte'
  | 'administrativo'
  | 'impostos'
  | 'seguros'
  | 'outros';

export type PaymentMethod = 'pix' | 'boleto' | 'transferencia' | 'cartao' | 'dinheiro';

export type RecurrencePeriod = 'mensal' | 'bimestral' | 'trimestral' | 'semestral' | 'anual';

export type DocumentCategory = 
  | 'financeiro'
  | 'fiscal'
  | 'juridico'
  | 'maquinas'
  | 'projetos'
  | 'funcionarios'
  | 'notas_fiscais'
  | 'comprovantes'
  | 'contratos'
  | 'manutencoes'
  | 'obras'
  | 'colaboradores'
  | 'gerais'
  | 'outros';

export type TeamRole = 
  | 'operador' 
  | 'mecanico' 
  | 'supervisor' 
  | 'gerente' 
  | 'administrativo'
  | 'encarregado'
  | 'Mecânico'
  | 'Encarregado';

export type TeamStatus = 'ativo' | 'disponivel' | 'em_projeto' | 'afastado' | 'inativo';

export interface Machine {
  id: string;
  code: string;
  name: string;
  type: string; // Escavadeira, Retroescavadeira, Pá Carregadeira, Motoniveladora, etc.
  category?: string; // Categoria ou agrupador operacional
  brand?: string; // CAT, JCB, Volvo, Komatsu, Bobcat, New Holland, etc.
  model?: string;
  year?: number | null;
  serialNumber?: string;
  chassi?: string;
  licensePlate?: string;
  currentHours: number;
  initialHours: number;
  locationType: LocationType;
  locationName: string;
  projectId?: string;
  currentOperatorId?: string;
  status: MachineStatus;
  powerHp?: number | null;
  operatingWeightTon?: number | null;
  bucketCapacityM3?: number | null;
  fuelType?: string;
  lastServiceHours: number;
  serviceIntervalHours: number;
  lastServiceDate: string;
  nextServiceEstimatedHours: number;
  photoUrl?: string;
  totalMaintenanceCost: number;
  hourlyRateBrl?: number | null;
  hourlyRate?: number | null; // Alias retrocompatível
  totalRevenueGenerated?: number;
  acquisitionDate?: string | null;
  notes?: string;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  client: string;
  clientName?: string;
  clientContact?: string;
  manager: string;
  managerName?: string;
  description: string;
  address: string;
  city: string;
  state: string;
  startDate: string;
  expectedEndDate?: string | null;
  estimatedEndDate: string;
  actualEndDate?: string;
  status: ProjectStatus;
  contractValue: number;
  budget: number;
  budgetLimit?: number | null;
  costCenter: string;
  machinesAllocatedIds: string[];
  operatorsAllocatedIds: string[];
  totalRevenue: number;
  totalCost: number;
  targetMarginPct: number;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type PixKeyType = 'cpf' | 'email' | 'telefone' | 'aleatoria';

export interface TeamMember {
  id: string;
  name: string;
  role: TeamRole;
  phone: string;
  email: string;
  cpf: string;
  cnhNumber?: string;
  cnhCategory?: string;
  cnhExpiry?: string;
  currentMachineId?: string;
  currentProjectId?: string;
  status: TeamStatus;
  admissionDate: string;
  totalHoursLogged?: number;
  certifications?: string[];
  pixKey?: string;
  pixKeyType?: PixKeyType;
  pixHolderName?: string;
  notes?: string;
}

export interface Maintenance {
  id: string;
  code: string;
  maintenanceCode?: string;
  machineId: string;
  machineName?: string;
  machineCode?: string;
  machineType?: string;
  type: MaintenanceType;
  maintenanceType?: MaintenanceType;
  title: string;
  description: string;
  problemDescription?: string;
  serviceDescription?: string;
  dateScheduled: string;
  scheduledDate?: string;
  serviceDate?: string; // Alias
  dateCompleted?: string;
  completedAt?: string | null;
  startedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string;
  requiresMachineStop?: boolean;
  horimeterAtService?: number;
  responsibleTechnician: string;
  responsibleName?: string;
  workshopSupplier: string;
  workshopName?: string;
  serviceProvider?: string; // Alias
  partsUsed?: string;
  partsDescription?: string;
  partsCost: number;
  laborCost: number;
  totalCost: number;
  nextServiceHoursTarget?: number;
  status: MaintenanceStatus;
  invoiceNumber?: string;
  projectIdCharged?: string;
  notes?: string;
  documentCount?: number;
}

export interface FinancialEntry {
  id: string;
  code: string;
  type: FinancialType;
  category: FinancialCategory;
  entityName: string; // Cliente ou Fornecedor
  projectId?: string;
  projectCode?: string;
  projectName?: string;
  machineId?: string;
  machineCode?: string;
  machineName?: string;
  maintenanceId?: string;
  maintenanceCode?: string;
  description: string;
  competencyDate: string;
  competenceMonth?: string; // YYYY-MM
  dueDate: string;
  paymentDate?: string;
  amount: number;
  paidAmount: number;
  status: FinancialStatus;
  paymentMethod?: PaymentMethod;
  invoiceNumber?: string;
  receiptDocUrl?: string;
  isRecurring?: boolean;
  recurrenceId?: string;
  recurrencePeriod?: RecurrencePeriod;
  originType?: 'manual' | 'recorrente';
  notes?: string;
}

export type RecurrenceType = 'receita' | 'despesa';
export type RecurrenceStatus = 'ativa' | 'inativa' | 'pausada' | 'cancelada';

export interface FinancialRecurrence {
  id: string;
  code: string;
  type: RecurrenceType;
  entityName: string; // Fornecedor ou Cliente
  description: string;
  category: FinancialCategory;
  amount: number;
  dueDay: number; // 1 a 31
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  paymentMethod?: PaymentMethod;
  projectId?: string;
  machineId?: string;
  status: RecurrenceStatus;
  createdAt: string;
  updatedAt?: string;
  notes?: string;
}

export interface MachineMovement {
  id: string;
  machineId: string;
  origin: string;
  destination: string;
  originType: LocationType;
  destinationType: LocationType;
  projectId?: string;
  date: string;
  horimeter: number;
  operatorId?: string;
  responsibleUser: string;
  transportMethod?: string;
  notes?: string;
}

export interface HorimeterLog {
  id: string;
  machineId: string;
  reading: number;
  previousReading: number;
  deltaHours: number;
  date: string;
  operatorId?: string;
  projectId?: string;
  notes?: string;
}

export type CollaboratorDocSubcategory = 
  | 'identificacao'
  | 'certificados'
  | 'endereco'
  | 'bancario_pix'
  | 'trabalhistas'
  | 'outros';

export interface AppDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  relatedType: 'maquina' | 'projeto' | 'operador' | 'financeiro' | 'manutencao' | 'geral' | 'obra' | 'colaborador';
  relatedId?: string;
  relatedName?: string;
  subCategory?: CollaboratorDocSubcategory | string;
  fileType: 'PDF' | 'DOCX' | 'XLSX' | 'JPG' | 'PNG' | 'DWG' | 'WEBP';
  fileSize: string;
  uploadDate: string;
  expiryDate?: string;
  status: 'valido' | 'vencendo' | 'vencido' | 'sem_validade';
  responsible: string;
  version?: number;
  fileName?: string;
  url?: string;
  notes?: string;
  projectId?: string;
  machineId?: string;
  teamMemberId?: string;
  maintenanceId?: string;
  financialEntryId?: string;
}

export interface AppNotification {
  id: string;
  type: 'warning' | 'danger' | 'info' | 'success';
  title: string;
  message: string;
  relatedModule: 'maquinas' | 'financeiro' | 'projetos' | 'documentos' | 'manutencoes' | 'equipe';
  relatedId?: string;
  date: string;
  read: boolean;
}

export type ActiveNavTab = 
  | 'overview'
  | 'finance'
  | 'projects'
  | 'machines'
  | 'maintenance'
  | 'team'
  | 'documents'
  | 'reports'
  | 'settings'
  | 'users';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  initials: string;
}

export type UserRole = 'administrador' | 'gestor' | 'operacional';
export type UserStatus = 'ativo' | 'inativo';

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  initials: string;
  department: string;
  createdAt: string;
  lastLoginAt?: string;
  passwordHash?: string;
}

