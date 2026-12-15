import React, { useState, useMemo } from 'react';
import { 
  Users, 
  UserCheck, 
  UserX, 
  ShieldCheck, 
  Plus, 
  Search, 
  Filter, 
  Pencil, 
  KeyRound, 
  Power, 
  CheckCircle2, 
  AlertCircle, 
  ShieldAlert,
  Clock,
  Briefcase,
  HardHat
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SystemUser, UserRole, UserStatus } from '@/shared/types';
import { canManageUsers, getRoleBadge, ROLE_DESCRIPTIONS } from '@/shared/security/permissions';
import { NovoUsuarioModal } from './components/NovoUsuarioModal';
import { EditarUsuarioModal } from './components/EditarUsuarioModal';
import { RedefinirSenhaModal } from './components/RedefinirSenhaModal';

export const UsersModule: React.FC = () => {
  const { 
    currentUser, 
    systemUsers, 
    toggleUserStatus 
  } = useApp();

  // Search and Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('todos');

  // Modals state
  const [isNovoModalOpen, setIsNovoModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);
  const [passwordResetUser, setPasswordResetUser] = useState<SystemUser | null>(null);

  // Toast / Feedback message
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const isAdmin = canManageUsers(currentUser?.role);

  // Security barrier: non-admin users cannot access management
  if (!isAdmin) {
    return (
      <div className="w-full flex items-center justify-center py-20 px-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full border border-neutral-200/80 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200/60">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-neutral-900">Acesso Restrito</h2>
          <p className="text-xs text-neutral-600 leading-relaxed">
            Apenas usuários com perfil de <strong className="text-neutral-900">Administrador</strong> possuem autorização para visualizar e gerenciar os usuários e credenciais do sistema SYVO Infra.
          </p>
          <div className="pt-2">
            <span className="inline-block text-[11px] font-semibold text-neutral-500 bg-neutral-100 px-3 py-1 rounded-full">
              Seu perfil atual: {currentUser?.role || 'Operacional'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Statistics
  const totalUsers = systemUsers.length;
  const activeUsers = systemUsers.filter(u => u.status === 'ativo').length;
  const inactiveUsers = systemUsers.filter(u => u.status === 'inativo').length;
  const adminUsers = systemUsers.filter(u => u.role === 'administrador').length;

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return systemUsers.filter(u => {
      // Role filter
      if (roleFilter !== 'todos' && u.role !== roleFilter) return false;
      // Status filter
      if (statusFilter !== 'todos' && u.status !== statusFilter) return false;
      // Search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesName = u.name.toLowerCase().includes(query);
        const matchesEmail = u.email.toLowerCase().includes(query);
        const matchesDept = u.department?.toLowerCase().includes(query);
        return matchesName || matchesEmail || matchesDept;
      }
      return true;
    });
  }, [systemUsers, roleFilter, statusFilter, searchTerm]);

  const handleToggleStatus = async (targetUser: SystemUser) => {
    const isSelf = currentUser && (targetUser.id === currentUser.id || targetUser.email.toLowerCase() === currentUser.email.toLowerCase());
    if (isSelf) {
      showToast('Você não pode desativar o seu próprio usuário logado.', 'error');
      return;
    }

    const actionText = targetUser.status === 'ativo' ? 'desativar' : 'ativar';
    const confirmAction = window.confirm(`Deseja realmente ${actionText} o acesso de ${targetUser.name}?`);
    if (!confirmAction) return;

    try {
      const result = await toggleUserStatus(targetUser.id);
      if (result.success) {
        showToast(result.message || 'Status do usuário atualizado com sucesso!', 'success');
      } else {
        showToast(result.message || 'Não foi possível alterar o status.', 'error');
      }
    } catch (e: any) {
      showToast(e.message || 'Erro ao comunicar com o servidor.', 'error');
    }
  };

  const formatLastAccess = (dateStr?: string) => {
    if (!dateStr) return 'Nunca acessou';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'Nunca acessou';
      
      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      const timeStr = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

      if (isToday) {
        return `Hoje às ${timeStr}`;
      }
      return `${d.toLocaleDateString('pt-BR')} às ${timeStr}`;
    } catch {
      return 'Data indisponível';
    }
  };

  return (
    <div id="users-management-view" className="space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Toast Alert */}
      {feedback && (
        <div 
          className={`fixed top-5 right-5 z-50 p-4 rounded-2xl shadow-xl flex items-center gap-3 border text-xs font-bold transition-all animate-in slide-in-from-top-3 ${
            feedback.type === 'success' 
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="bg-white p-6 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <span>Gestão de Usuários</span>
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Gerencie os usuários e as permissões de acesso ao sistema.
          </p>
        </div>

        <button
          id="btn-novo-usuario"
          onClick={() => setIsNovoModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#000819] hover:bg-[#354b60] active:scale-95 text-white font-bold text-xs md:text-sm shadow-xs transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Novo Usuário</span>
        </button>
      </div>

      {/* KPI Indicators */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Total de Usuários</p>
            <p className="text-xl sm:text-2xl font-bold text-neutral-900 mt-0.5">{totalUsers}</p>
          </div>
        </div>

        {/* Ativos */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Usuários Ativos</p>
            <p className="text-xl sm:text-2xl font-bold text-emerald-600 mt-0.5">{activeUsers}</p>
          </div>
        </div>

        {/* Inativos */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Acessos Inativos</p>
            <p className="text-xl sm:text-2xl font-bold text-neutral-700 mt-0.5">{inactiveUsers}</p>
          </div>
        </div>

        {/* Administradores */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Administradores</p>
            <p className="text-xl sm:text-2xl font-bold text-purple-700 mt-0.5">{adminUsers}</p>
          </div>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Pesquisar por nome, e-mail corporativo ou departamento..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#000819] focus:ring-2 focus:ring-[#354b60]/20 outline-none transition-all"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
            <Filter className="w-3.5 h-3.5 text-neutral-500" />
            <span className="font-semibold text-neutral-500">Perfil:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-transparent font-bold text-neutral-800 outline-none cursor-pointer"
            >
              <option value="todos">Todos</option>
              <option value="administrador">Administrador</option>
              <option value="gestor">Gestor</option>
              <option value="operacional">Operacional</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
            <span className="font-semibold text-neutral-500">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent font-bold text-neutral-800 outline-none cursor-pointer"
            >
              <option value="todos">Todos</option>
              <option value="ativo">Ativos</option>
              <option value="inativo">Inativos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Data Table */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50/80 border-b border-neutral-200 text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                <th className="py-3.5 px-4 sm:px-6">Usuário</th>
                <th className="py-3.5 px-4">E-mail de Acesso</th>
                <th className="py-3.5 px-4">Perfil</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Último Acesso</th>
                <th className="py-3.5 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold">Nenhum usuário encontrado com os filtros selecionados.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const roleBadge = getRoleBadge(user.role);
                  const isSelf = Boolean(currentUser && (user.id === currentUser.id || user.email.toLowerCase() === currentUser.email.toLowerCase()));

                  return (
                    <tr 
                      key={user.id}
                      className="hover:bg-neutral-50/60 transition-colors group"
                    >
                      {/* Name and Avatar */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#111B22] text-white flex items-center justify-center font-bold text-xs tracking-wider shrink-0 shadow-xs">
                            {user.initials}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-neutral-900">{user.name}</span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                                  Você
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-neutral-500 font-medium block">
                              {user.department || 'Operações SYVO'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-3.5 px-4">
                        <span className="font-medium text-neutral-700 font-mono text-[11px]">
                          {user.email}
                        </span>
                      </td>

                      {/* Role Badge */}
                      <td className="py-3.5 px-4">
                        <span 
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${roleBadge.bg} ${roleBadge.text} ${roleBadge.border}`}
                          title={ROLE_DESCRIPTIONS[user.role]?.summary}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${roleBadge.dot}`} />
                          <span>{roleBadge.label}</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {user.status === 'ativo' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Ativo</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-600 border border-neutral-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-400" />
                            <span>Inativo</span>
                          </span>
                        )}
                      </td>

                      {/* Last Login */}
                      <td className="py-3.5 px-4 text-neutral-500">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <Clock className="w-3.5 h-3.5 text-neutral-400" />
                          <span>{formatLastAccess(user.lastLoginAt)}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Edit Details */}
                          <button
                            onClick={() => setEditingUser(user)}
                            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                            title="Editar informações do usuário"
                            aria-label={`Editar ${user.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {/* Reset Password */}
                          <button
                            onClick={() => setPasswordResetUser(user)}
                            className="p-1.5 rounded-lg text-neutral-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Redefinir senha de acesso"
                            aria-label={`Redefinir senha de ${user.name}`}
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>

                          {/* Toggle Active / Inactive */}
                          <button
                            onClick={() => handleToggleStatus(user)}
                            disabled={isSelf}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isSelf 
                                ? 'opacity-30 cursor-not-allowed text-neutral-400' 
                                : user.status === 'ativo'
                                  ? 'text-neutral-500 hover:text-rose-600 hover:bg-rose-50'
                                  : 'text-neutral-500 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={isSelf ? 'Você não pode desativar seu próprio usuário' : (user.status === 'ativo' ? 'Desativar acesso' : 'Ativar acesso')}
                            aria-label={user.status === 'ativo' ? 'Desativar acesso' : 'Ativar acesso'}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="px-6 py-3.5 bg-neutral-50/50 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
          <span>Mostrando <strong>{filteredUsers.length}</strong> de <strong>{totalUsers}</strong> usuários</span>
          <span className="hidden sm:inline">Senhas criptografadas com hash seguro</span>
        </div>
      </div>

      {/* Modals */}
      <NovoUsuarioModal
        isOpen={isNovoModalOpen}
        onClose={() => setIsNovoModalOpen(false)}
        onSuccess={(name) => showToast(`Usuário ${name} cadastrado com sucesso!`)}
      />

      <EditarUsuarioModal
        isOpen={Boolean(editingUser)}
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onSuccess={(name) => showToast(`Dados de ${name} atualizados com sucesso!`)}
      />

      <RedefinirSenhaModal
        isOpen={Boolean(passwordResetUser)}
        user={passwordResetUser}
        onClose={() => setPasswordResetUser(null)}
        onSuccess={(name) => showToast(`Senha de ${name} redefinida com sucesso!`)}
      />
    </div>
  );
};

export default UsersModule;
