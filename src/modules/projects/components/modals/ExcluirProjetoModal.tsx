import React, { useState } from 'react';
import { AlertTriangle, X, Loader2, AlertCircle } from 'lucide-react';
import { Project } from '@/shared/types';
import { getProjectStatusBadge } from '@/shared/utils/formatters';

interface ExcluirProjetoModalProps {
  project: Project;
  onClose: () => void;
  onConfirm: (id: string) => Promise<{ success: boolean; message?: string }> | void;
}

export const ExcluirProjetoModal: React.FC<ExcluirProjetoModalProps> = ({
  project,
  onClose,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isInProgress = project.status === 'em_andamento' || project.status === 'ativo';
  const statusBadge = getProjectStatusBadge(project.status);

  const handleDelete = async () => {
    setErrorMessage(null);

    if (isInProgress) {
      setErrorMessage('Esta obra está em andamento no momento e não pode ser excluída pelo sistema.');
      return;
    }

    setIsDeleting(true);
    try {
      const result = await onConfirm(project.id);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao desativar a obra no servidor.');
          setIsDeleting(false);
          return;
        }
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro inesperado ao excluir a obra.');
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-50/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-red-50 text-red-600 border border-red-200">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Confirmar Exclusão de Obra</h3>
            <p className="text-xs text-neutral-500">Exclusão lógica do cadastro de obras</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isDeleting}
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        {errorMessage && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <strong className="block font-bold mb-0.5">Operação Bloqueada pelo Servidor:</strong>
              {errorMessage}
            </div>
          </div>
        )}

        {isInProgress && !errorMessage && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-amber-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div className="flex-1 text-xs leading-relaxed">
              <strong>Atenção:</strong> Obras com status <strong>Em Andamento</strong> não podem ser excluídas. Para poder excluir, altere previamente o status para <em>Pausada</em>, <em>Concluída</em> ou <em>Cancelada</em>.
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2.5">
          <p className="text-neutral-600 leading-relaxed font-medium">
            Tem certeza que deseja remover a obra abaixo do sistema GB Locações?
          </p>
          <div className="pt-2 border-t border-neutral-200/60 font-medium space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-neutral-600 bg-neutral-200/70 px-2 py-0.5 rounded">
                {project.code}
              </span>
              <p className="text-sm font-bold text-neutral-900">
                {project.name}
              </p>
            </div>
            <p className="text-neutral-500">
              Cliente: <strong className="text-neutral-800">{project.clientName || project.client}</strong>
            </p>
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-neutral-500">Status atual:</span>
              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold border ${statusBadge.bg}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                {statusBadge.label}
              </span>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-neutral-500 leading-relaxed">
          * A exclusão é lógica (soft delete): a obra deixará de aparecer na listagem ativa, mas todo o histórico financeiro, registros e dados cadastrais permanecem preservados no banco de dados para fins de conformidade e auditoria.
        </p>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isDeleting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isDeleting || isInProgress}
          className="px-5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
        >
          {isDeleting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Excluindo Obra...</span>
            </>
          ) : (
            <span>Confirmar Exclusão</span>
          )}
        </button>
      </div>
    </div>
  );
};
