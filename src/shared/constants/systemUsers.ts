import { Role, SystemUser, UserRole, UserStatus } from '../types';

export interface SystemUserAccount {
  id: string;
  name: string;
  email: string;
  username: string;
  password?: string;
  passwordHash?: string;
  role: Role;
  status: UserStatus;
  initials: string;
  department: string;
  createdAt: string;
  lastLoginAt?: string;
}

export const INITIAL_SYSTEM_USERS: SystemUser[] = [
  {
    id: 'USR-01',
    name: 'Gabriel Barbosa',
    email: 'admin@syvoinfra.example.com',
    username: 'admin',
    role: 'administrador',
    status: 'ativo',
    initials: 'SY',
    department: 'Diretoria & Gestão Geral',
    createdAt: '2025-01-15T08:00:00Z',
    lastLoginAt: '2026-10-22T10:15:00Z',
    passwordHash: '$argon2id$mock$e3b0c44298fc1c149afbf4c8996fb924'
  },
  {
    id: 'USR-02',
    name: 'Gabriel Barbosa (Master)',
    email: 'gabriel@syvoinfra.example.com',
    username: 'gabriel',
    role: 'administrador',
    status: 'ativo',
    initials: 'SY',
    department: 'Diretoria Executiva',
    createdAt: '2025-01-15T08:00:00Z',
    lastLoginAt: '2026-10-21T18:30:00Z',
    passwordHash: '$argon2id$mock$e3b0c44298fc1c149afbf4c8996fb924'
  },
  {
    id: 'USR-03',
    name: 'Patrícia Mendes',
    email: 'financeiro@syvoinfra.example.com',
    username: 'financeiro',
    role: 'gestor',
    status: 'ativo',
    initials: 'PM',
    department: 'Controladoria & Financeiro',
    createdAt: '2025-02-10T09:30:00Z',
    lastLoginAt: '2026-10-22T08:45:00Z',
    passwordHash: '$argon2id$mock$e3b0c44298fc1c149afbf4c8996fb924'
  },
  {
    id: 'USR-04',
    name: 'Carlos Eduardo Lima',
    email: 'operacional@syvoinfra.example.com',
    username: 'operacoes',
    role: 'operacional',
    status: 'ativo',
    initials: 'CL',
    department: 'Operações & Logística de Obras',
    createdAt: '2025-03-01T14:00:00Z',
    lastLoginAt: '2026-10-21T16:20:00Z',
    passwordHash: '$argon2id$mock$e3b0c44298fc1c149afbf4c8996fb924'
  },
  {
    id: 'USR-05',
    name: 'Mariana Souza',
    email: 'mariana@syvoinfra.example.com',
    username: 'mariana',
    role: 'gestor',
    status: 'ativo',
    initials: 'MS',
    department: 'Gestão de Canteiros & Frota',
    createdAt: '2025-04-18T10:00:00Z',
    lastLoginAt: '2026-10-20T11:10:00Z',
    passwordHash: '$argon2id$mock$e3b0c44298fc1c149afbf4c8996fb924'
  },
  {
    id: 'USR-06',
    name: 'Roberto Albuquerque',
    email: 'roberto@syvoinfra.example.com',
    username: 'roberto',
    role: 'operacional',
    status: 'inativo',
    initials: 'RA',
    department: 'Operação de Campo',
    createdAt: '2025-05-12T08:00:00Z',
    lastLoginAt: '2026-09-15T15:20:00Z',
    passwordHash: '$argon2id$mock$e3b0c44298fc1c149afbf4c8996fb924'
  }
];

// Alias para retrocompatibilidade
export const SYSTEM_USERS: SystemUserAccount[] = INITIAL_SYSTEM_USERS.map(u => ({
  ...u,
  password: '123'
}));

export const MASTER_PASSWORDS = ['123', '123456', 'admin123', 'gb2026', 'gbadmin2026'];
