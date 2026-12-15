import React, { useState, useEffect } from 'react';
import { 
  X, 
  Lock, 
  Eye, 
  EyeOff, 
  KeyRound, 
  AlertCircle,
  ShieldCheck
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { SystemUser } from '@/shared/types';
import { getRoleBadge } from '@/shared/security/permissions';
import { motion, AnimatePresence } from 'motion/react';
import { modalBackdropVariants, modalContentVariants } from '@/shared/animations/motionVariants';

interface RedefinirSenhaModalProps {
  isOpen: boolean;
  user: SystemUser | null;
  onClose: () => void;
  onSuccess: (userName: string) => void;
}

export const RedefinirSenhaModal: React.FC<RedefinirSenhaModalProps> = ({
  isOpen,
  user,
  onClose,
  onSuccess
}) => {
  const { resetUserPassword } = useApp();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNewPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setErrorMessage(null);
    }
  }, [isOpen, user]);

  const roleBadge = user ? getRoleBadge(user.role) : { bg: '', text: '', border: '', label: '' };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanPass = newPassword.trim();
    if (cleanPass.length < 6) {
      setErrorMessage('A nova senha deve possuir no mínimo 6 caracteres.');
      return;
    }

    if (cleanPass !== confirmPassword.trim()) {
      setErrorMessage('A confirmação não coincide com a nova senha digitada.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!user) return;
      const result = await resetUserPassword(user.id, cleanPass);
      if (result.success) {
        onSuccess(user.name);
        onClose();
      } else {
        setErrorMessage(result.message || 'Erro ao redefinir senha.');
      }
    } catch {
      setErrorMessage('Ocorreu um erro ao processar o hash seguro da nova senha.');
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
            className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-neutral-200/80 space-y-5 relative z-10"
            role="dialog"
            aria-modal="true"
          >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-neutral-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/60">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 tracking-tight">
                Redefinir Senha de Acesso
              </h2>
              <p className="text-xs text-neutral-500">
                Gere uma nova credencial segura para o colaborador.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card Snapshot */}
        <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#111B22] text-white flex items-center justify-center font-bold text-xs shrink-0">
              {user.initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-900 truncate">{user.name}</p>
              <p className="text-[11px] text-neutral-500 truncate">{user.email}</p>
            </div>
          </div>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleBadge.bg} ${roleBadge.text} ${roleBadge.border} shrink-0`}>
            {roleBadge.label}
          </span>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Nova Senha *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Mínimo 6 caracteres"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 font-medium focus:border-[#000819] focus:ring-2 focus:ring-[#354b60]/20 outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
                aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-700 mb-1.5">
              Confirmar Nova Senha *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Repita a nova senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 font-medium focus:border-[#000819] focus:ring-2 focus:ring-[#354b60]/20 outline-none transition-all"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200/60 text-[11px] text-blue-800 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>
              A nova senha será criptografada com hash seguro antes do armazenamento. O usuário poderá utilizá-la no próximo login.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-neutral-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-neutral-200 text-xs font-bold text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-[#000819] hover:bg-[#354b60] active:scale-95 text-white text-xs font-bold shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>{isSubmitting ? 'Atualizando...' : 'Confirmar Nova Senha'}</span>
            </button>
          </div>
        </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
