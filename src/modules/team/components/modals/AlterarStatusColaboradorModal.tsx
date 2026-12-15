import React, { useState } from 'react';
import { RefreshCw, X, Loader2, AlertCircle, CheckCircle2, UserX } from 'lucide-react';
import { TeamMember } from '@/shared/types';
import { getTeamStatusBadge } from '@/shared/utils/formatters';

interface AlterarStatusColaboradorModalProps {
  member: TeamMember;
  onClose: () => void;
  onSubmit: (id: string, status: 'ativo' | 'inativo') => Promise<{ success: boolean; message?: string }> | void;
}

export const AlterarStatusColaboradorModal: React.FC<AlterarStatusColaboradorModalProps> = ({ 
  member, 
  onClose, 
  onSubmit 
}) => {
  const currentStatusNormalized: 'ativo' | 'inativo' = member.status === 'inativo' ? 'inativo' : 'ativo';
  const [status, setStatus] = useState<'ativo' | 'inativo'>(currentStatusNormalized);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await onSubmit(member.id, status);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao alterar status no servidor.');
          setIsSubmitting(false);
          return;
        }
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro inesperado ao conectar com o servidor.');
      setIsSubmitting(false);
    }
  };

  const currentBadge = getTeamStatusBadge(member.status);
  const targetBadge = getTeamStatusBadge(status);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Alterar Status Cadastral</h3>
            <p className="text-xs text-neutral-500 font-mono">
              {member.name} • {member.role}
            </p>
          </div>
        </div>
        <button 
          type="button" 
          onClick={onClose} 
          disabled={isSubmitting}
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Conteúdo */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-neutral-700">
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <strong>Não foi possível alterar o status:</strong> {errorMessage}
            </div>
          </div>
        )}

        {/* Status Atual vs Novo Status */}
        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] text-neutral-400 block font-medium">Status Atual</span>
            <div className="mt-1">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${currentBadge.bg}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${currentBadge.dot}`} />
                {currentBadge.label}
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] text-neutral-400 block font-medium">Novo Status Selecionado</span>
            <div className="mt-1">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${targetBadge.bg}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${targetBadge.dot}`} />
                {targetBadge.label}
              </span>
            </div>
          </div>
        </div>

        {/* Seleção do Novo Status */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-neutral-900">
            Selecione a Nova Situação Cadastral:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label 
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                status === 'ativo' 
                  ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20' 
                  : 'border-neutral-200 hover:border-neutral-300 bg-white'
              }`}
            >
              <input
                type="radio"
                name="team_status"
                value="ativo"
                checked={status === 'ativo'}
                onChange={() => setStatus('ativo')}
                className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
              />
              <div className="space-y-0.5">
                <span className="font-bold text-neutral-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Ativo</span>
                </span>
                <p className="text-[11px] text-neutral-500">
                  Colaborador em atividade cadastral na GB Locações.
                </p>
              </div>
            </label>

            <label 
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                status === 'inativo' 
                  ? 'border-neutral-500 bg-neutral-100 ring-2 ring-neutral-500/20' 
                  : 'border-neutral-200 hover:border-neutral-300 bg-white'
              }`}
            >
              <input
                type="radio"
                name="team_status"
                value="inativo"
                checked={status === 'inativo'}
                onChange={() => setStatus('inativo')}
                className="mt-0.5 text-neutral-600 focus:ring-neutral-500"
              />
              <div className="space-y-0.5">
                <span className="font-bold text-neutral-900 flex items-center gap-1.5">
                  <UserX className="w-4 h-4 text-neutral-600" />
                  <span>Inativo</span>
                </span>
                <p className="text-[11px] text-neutral-500">
                  Colaborador desativado do quadro ativo (sem exclusão).
                </p>
              </div>
            </label>
          </div>
        </div>

        <p className="text-[11px] text-neutral-500 leading-relaxed">
          * O status cadastral representa se o colaborador faz parte do quadro ativo da empresa.
        </p>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 hover:bg-neutral-200/60 rounded-lg transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Atualizando Status...</span>
            </>
          ) : (
            <span>Salvar Novo Status</span>
          )}
        </button>
      </div>
    </form>
  );
};

export default AlterarStatusColaboradorModal;
