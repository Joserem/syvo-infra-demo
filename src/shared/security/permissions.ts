import { UserRole, ActiveNavTab } from '../types';

export type SystemModule = 
  | 'overview' 
  | 'projects' 
  | 'machines' 
  | 'maintenance' 
  | 'finance' 
  | 'team' 
  | 'documents' 
  | 'reports' 
  | 'users';

export type SystemAction = 'view' | 'create' | 'edit' | 'delete' | 'manage_access';

export interface ModulePermission {
  module: SystemModule;
  actions: SystemAction[];
}

export const ROLE_PERMISSIONS: Record<UserRole, Record<SystemModule, SystemAction[]>> = {
  administrador: {
    overview: ['view', 'create', 'edit', 'delete', 'manage_access'],
    projects: ['view', 'create', 'edit', 'delete', 'manage_access'],
    machines: ['view', 'create', 'edit', 'delete', 'manage_access'],
    maintenance: ['view', 'create', 'edit', 'delete', 'manage_access'],
    finance: ['view', 'create', 'edit', 'delete', 'manage_access'],
    team: ['view', 'create', 'edit', 'delete', 'manage_access'],
    documents: ['view', 'create', 'edit', 'delete', 'manage_access'],
    reports: ['view', 'create', 'edit', 'delete', 'manage_access'],
    users: ['view', 'create', 'edit', 'delete', 'manage_access'],
  },
  gestor: {
    overview: ['view'],
    projects: ['view', 'create', 'edit'],
    machines: ['view', 'create', 'edit'],
    maintenance: ['view', 'create', 'edit'],
    finance: ['view', 'create', 'edit'],
    team: ['view', 'create', 'edit'],
    documents: ['view', 'create', 'edit'],
    reports: ['view'],
    users: [], // Gestor não possui permissão para gerenciar usuários
  },
  operacional: {
    overview: ['view'],
    projects: ['view'],
    machines: ['view'], // Apenas consulta de equipamentos (sem cadastro, edição ou exclusão)
    maintenance: ['view', 'create'], // Abertura de ordens de serviço
    team: ['view'],
    documents: ['view'],
    finance: [],
    reports: [],
    users: [],
  }
};

export const ROLE_DESCRIPTIONS: Record<UserRole, { label: string; summary: string; scope: string }> = {
  administrador: {
    label: 'Administrador',
    summary: 'Acesso irrestrito a todos os módulos, cadastros, relatórios e controle de acessos da equipe.',
    scope: 'Acesso total + Gestão de Usuários'
  },
  gestor: {
    label: 'Gestor',
    summary: 'Acesso operacional e gerencial a frotas, canteiros, manutenções, equipe e fluxo de caixa.',
    scope: 'Operações, Obras, Frota & Financeiro'
  },
  operacional: {
    label: 'Operacional',
    summary: 'Acesso restrito a lançamentos de campo: horímetros, consulta de máquinas e abertura de manutenções.',
    scope: 'Canteiro, Máquinas & Manutenções'
  }
};

/**
 * Normaliza uma role para UserRole
 */
export function normalizeRole(role?: string): UserRole {
  if (!role) return 'operacional';
  const clean = role.toLowerCase().trim();
  if (clean === 'admin' || clean === 'administrador') return 'administrador';
  if (clean === 'gestor' || clean === 'gerente' || clean === 'financeiro') return 'gestor';
  return 'operacional';
}

/**
 * Valida se um determinado perfil possui ação permitida no módulo
 */
export function hasPermission(role: string | undefined, module: SystemModule, action: SystemAction): boolean {
  const normRole = normalizeRole(role);
  const actions = ROLE_PERMISSIONS[normRole]?.[module] || [];
  return actions.includes(action);
}

/**
 * Valida se o usuário pode acessar a aba
 */
export function canAccessTab(role: string | undefined, tab: ActiveNavTab): boolean {
  const normRole = normalizeRole(role);
  if (normRole === 'administrador') return true;

  if (tab === 'settings' || tab === 'users') {
    return false; // Apenas administradores gerenciam usuários
  }

  if (normRole === 'gestor') {
    return true; // Gestor acessa todos os módulos exceto gestão de usuários
  }

  // Operacional não acessa financeiro nem relatórios
  if (normRole === 'operacional') {
    return tab !== 'finance' && tab !== 'reports';
  }

  return false;
}

/**
 * Valida se o usuário tem privilégio de administrador para gerenciar usuários
 */
export function canManageUsers(role?: string): boolean {
  return normalizeRole(role) === 'administrador';
}

/**
 * Valida se o usuário tem permissão para visualizar dados sensíveis de colaboradores (CPF, Pix, Documentos)
 * Apenas Administrador e Gestor têm acesso.
 */
export function canViewSensitiveTeamData(role?: string): boolean {
  const normRole = normalizeRole(role);
  return normRole === 'administrador' || normRole === 'gestor';
}

/**
 * Valida se o usuário pode cadastrar ou editar colaboradores e documentos
 */
export function canEditTeam(role?: string): boolean {
  const normRole = normalizeRole(role);
  return normRole === 'administrador' || normRole === 'gestor';
}

/**
 * Valida se o usuário pode excluir colaboradores (exclusão lógica restrita a Administrador)
 */
export function canDeleteTeam(role?: string): boolean {
  return normalizeRole(role) === 'administrador';
}

/**
 * Valida se o usuário pode cadastrar, editar ou alterar status de obras
 * Administrador e Gestor têm permissão.
 */
export function canEditProjects(role?: string): boolean {
  const normRole = normalizeRole(role);
  return normRole === 'administrador' || normRole === 'gestor';
}

/**
 * Valida se o usuário pode mobilizar, desmobilizar, transferir ou designar operadores
 * Administrador e Gestor têm permissão total de movimentação de recursos.
 */
export function canAllocate(role?: string): boolean {
  const normRole = normalizeRole(role);
  return normRole === 'administrador' || normRole === 'gestor';
}

/**
 * Valida se o usuário pode finalizar obras
 * Administrador e Gestor têm permissão após liberação completa de recursos.
 */
export function canCompleteProject(role?: string): boolean {
  const normRole = normalizeRole(role);
  return normRole === 'administrador' || normRole === 'gestor';
}

/**
 * Valida se o usuário pode reabrir obras concluídas
 * RESTRITO EXCLUSIVAMENTE a Administrador (Gestor e Operacional não têm permissão).
 */
export function canReopenProject(role?: string): boolean {
  return normalizeRole(role) === 'administrador';
}

/**
 * Valida se o usuário pode excluir obras (exclusão lógica restrita a Administrador)
 */
export function canDeleteProjects(role?: string): boolean {
  return normalizeRole(role) === 'administrador';
}

/**
 * Retorna as classes visuais da badge de perfil
 */
export function getRoleBadge(role?: string) {
  const normRole = normalizeRole(role);
  switch (normRole) {
    case 'administrador':
      return {
        label: 'Administrador',
        bg: 'bg-purple-50',
        text: 'text-purple-700',
        border: 'border-purple-200',
        dot: 'bg-purple-600'
      };
    case 'gestor':
      return {
        label: 'Gestor',
        bg: 'bg-blue-50',
        text: 'text-blue-700',
        border: 'border-blue-200',
        dot: 'bg-blue-600'
      };
    case 'operacional':
    default:
      return {
        label: 'Operacional',
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-200',
        dot: 'bg-emerald-600'
      };
  }
}
