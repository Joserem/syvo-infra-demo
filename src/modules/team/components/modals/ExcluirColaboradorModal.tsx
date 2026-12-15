import React, { useState } from 'react';
import { AlertTriangle, X, Loader2, AlertCircle } from 'lucide-react';
import { TeamMember } from '@/shared/types';

interface ExcluirColaboradorModalProps {
  member: TeamMember;
  onClose: () => void;
  onConfirm: (id: string) => Promise<{ success: boolean; message?: string }> | void;
}

export const ExcluirColaboradorModal: React.FC<ExcluirColaboradorModalProps> = ({ 
  member, 
  onClose, 
  onConfirm 
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDelete = async () => {
    setErrorMessage(null);
    setIsDeleting(true);

    try {
      const result = await onConfirm(member.id);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao desativar o colaborador.');
          setIsDeleting(false);
          return;
        }
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro inesperado ao excluir o colaborador.');
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-red-50 text-red-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Confirmar Exclusão de Colaborador</h3>
            <p className="text-xs text-neutral-500">Exclusão lógica do quadro de equipe</p>
          </div>
        </div>
        <button 
          type="button" 
          onClick={onClose} 
          disabled={isDeleting}
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Conteúdo com detalhes e alertas */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        {errorMessage && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <strong className="block font-bold mb-0.5">Operação Bloqueada pelo Servidor:</strong>
              {errorMessage}
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2">
          <p className="text-neutral-600 leading-relaxed">
            Tem certeza que deseja remover o colaborador abaixo da equipe ativa da GB Locações?
          </p>
          <div className="pt-2 border-t border-neutral-200/60 font-medium space-y-1">
            <p className="text-sm font-bold text-neutral-900">
              {member.name}
            </p>
            <p className="text-neutral-500">
              Função: <strong className="text-neutral-800">{member.role}</strong> • Status Atual: <strong className="capitalize text-neutral-800">{member.status}</strong>
            </p>
            {member.phone && (
              <p className="text-neutral-500">
                Telefone: <strong className="text-neutral-800">{member.phone}</strong>
              </p>
            )}
          </div>
        </div>

        <p className="text-[11px] text-neutral-500 leading-relaxed">
          * A exclusão é lógica (soft delete): o profissional não aparecerá mais nas listagens ativas, mas o registro permanece preservado no banco de dados para fins de auditoria, conformidade trabalhista e histórico de operações.
        </p>
      </div>

      {/* Footer com botões de ação */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isDeleting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 hover:bg-neutral-200/60 rounded-lg transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          className="px-5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
        >
          {isDeleting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Excluindo Colaborador...</span>
            </>
          ) : (
            <span>Confirmar Exclusão</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default ExcluirColaboradorModal;
