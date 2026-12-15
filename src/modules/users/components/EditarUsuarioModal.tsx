import React, { useState, useEffect } from 'react';
import { 
  X, 
  User, 
  Mail, 
  ShieldCheck, 
  Briefcase, 
  HardHat, 
  AlertCircle,
  Building,
  Save
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SystemUser, UserRole, UserStatus } from '@/shared/types';
import { ROLE_DESCRIPTIONS } from '@/shared/security/permissions';
import { motion, AnimatePresence } from 'motion/react';
import { modalBackdropVariants, modalContentVariants } from '@/shared/animations/motionVariants';

interface EditarUsuarioModalProps {
  isOpen: boolean;
  user: SystemUser | null;
  onClose: () => void;
  onSuccess: (userName: string) => void;
}

export const EditarUsuarioModal: React.FC<EditarUsuarioModalProps> = ({ 
  isOpen, 
  user, 
  onClose, 
  onSuccess 
}) => {
  const { updateSystemUser, currentUser } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState<UserRole>('operacional');
  const [status, setStatus] = useState<UserStatus>('ativo');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setDepartment(user.department || '');
      setRole(user.role);
      setStatus(user.status);
      setErrorMessage(null);
    }
  }, [user]);

  const isCurrentUser = Boolean(currentUser?.id === user?.id || (currentUser?.email && user?.email && currentUser.email.toLowerCase() === user.email.toLowerCase()));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setErrorMessage('Por favor, informe o nome completo do usuário.');
      return;
    }

    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Por favor, informe um endereço de e-mail corporativo válido.');
      return;
    }

    if (isCurrentUser && status === 'inativo') {
      setErrorMessage('Você não pode desativar seu próprio usuário logado no sistema.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!user) return;
      const result = await updateSystemUser(user.id, {
        name: cleanName,
        email: cleanEmail,
        department: department.trim() || 'Operações SYVO',
        role,
        status
      });

      if (result.success) {
        onSuccess(cleanName);
        onClose();
      } else {
        setErrorMessage(result.message || 'Erro ao atualizar dados do usuário.');
      }
    } catch {
      setErrorMessage('Ocorreu um erro inesperado ao salvar as alterações.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={onClose}
            className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
          />
          <motion.div 
            variants={modalContentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-neutral-200/80 space-y-6 max-h-[90vh] overflow-y-auto relative z-10"
            role="dialog"
            aria-modal="true"
          >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 pb-4">
          <div>
            <h2 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
              <span>Editar Usuário</span>
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Atualize as permissões de acesso e dados cadastrais de <span className="font-semibold text-neutral-700">{user.name}</span>.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Nome e E-mail */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                Nome Completo *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder="Nome do usuário"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 font-medium focus:border-[#000819] focus:ring-2 focus:ring-[#354b60]/20 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                E-mail de Acesso *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="email@syvoinfra.example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 font-medium focus:border-[#000819] focus:ring-2 focus:ring-[#354b60]/20 outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* Departamento e Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                Departamento / Função
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Ex: Almoxarifado / Frota"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 font-medium focus:border-[#000819] focus:ring-2 focus:ring-[#354b60]/20 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                Status do Acesso
              </label>
              <select
                value={status}
                disabled={isCurrentUser}
                onChange={(e) => setStatus(e.target.value as UserStatus)}
                className={`w-full px-3 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 font-semibold focus:border-[#000819] focus:ring-2 focus:ring-[#354b60]/20 outline-none transition-all cursor-pointer bg-white ${
                  isCurrentUser ? 'opacity-60 cursor-not-allowed bg-neutral-50' : ''
                }`}
              >
                <option value="ativo">Ativo (Acesso Liberado)</option>
                <option value="inativo">Inativo (Acesso Bloqueado)</option>
              </select>
              {isCurrentUser && (
                <p className="text-[10px] text-amber-600 mt-1">
                  Não é possível desativar a própria conta em uso.
                </p>
              )}
            </div>
          </div>

          {/* Perfil de Acesso (RBAC) */}
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-2">
              Perfil de Acesso e Permissões *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Administrador */}
              <div
                onClick={() => setRole('administrador')}
                className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                  role === 'administrador'
                    ? 'border-purple-600 bg-purple-50/50 ring-2 ring-purple-600/20'
                    : 'border-neutral-200 hover:border-neutral-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 rounded-lg ${role === 'administrador' ? 'bg-purple-600 text-white' : 'bg-neutral-100 text-neutral-600'}`}>
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-neutral-900">Administrador</span>
                </div>
                <p className="text-[11px] text-neutral-500 leading-tight">
                  {ROLE_DESCRIPTIONS.administrador.scope}
                </p>
              </div>

              {/* Gestor */}
              <div
                onClick={() => setRole('gestor')}
                className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                  role === 'gestor'
                    ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20'
                    : 'border-neutral-200 hover:border-neutral-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 rounded-lg ${role === 'gestor' ? 'bg-blue-600 text-white' : 'bg-neutral-100 text-neutral-600'}`}>
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-neutral-900">Gestor</span>
                </div>
                <p className="text-[11px] text-neutral-500 leading-tight">
                  {ROLE_DESCRIPTIONS.gestor.scope}
                </p>
              </div>

              {/* Operacional */}
              <div
                onClick={() => setRole('operacional')}
                className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                  role === 'operacional'
                    ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-600/20'
                    : 'border-neutral-200 hover:border-neutral-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 rounded-lg ${role === 'operacional' ? 'bg-emerald-600 text-white' : 'bg-neutral-100 text-neutral-600'}`}>
                    <HardHat className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-neutral-900">Operacional</span>
                </div>
                <p className="text-[11px] text-neutral-500 leading-tight">
                  {ROLE_DESCRIPTIONS.operacional.scope}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-neutral-200 text-xs font-bold text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#000819] hover:bg-[#354b60] active:scale-95 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSubmitting ? 'Salvando...' : 'Salvar Alterações'}</span>
            </button>
          </div>
        </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
