import React, { useState } from 'react';
import { RefreshCw, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Project, ProjectStatus } from '@/shared/types';
import { getProjectStatusBadge } from '@/shared/utils/formatters';

interface AlterarStatusProjetoModalProps {
  project: Project;
  onClose: () => void;
  onSubmit: (id: string, status: ProjectStatus) => Promise<{ success: boolean; message?: string }> | void;
}

const STATUS_OPTIONS: { id: ProjectStatus; title: string; desc: string }[] = [
  {
    id: 'planejamento',
    title: 'Planejamento',
    desc: 'Obra em fase de estruturação e preparação de recursos.',
  },
  {
    id: 'em_andamento',
    title: 'Em Andamento',
    desc: 'Operação ativa em campo com execução de serviços.',
  },
  {
    id: 'pausada',
    title: 'Pausada',
    desc: 'Atividades temporariamente paralisadas por clima ou solicitação do cliente.',
  },
  {
    id: 'concluida',
    title: 'Concluída',
    desc: 'Serviços integralmente executados e entregues ao cliente.',
  },
  {
    id: 'cancelada',
    title: 'Cancelada',
    desc: 'Contrato cancelado ou execução descontinuada definitivamente.',
  },
];

export const AlterarStatusProjetoModal: React.FC<AlterarStatusProjetoModalProps> = ({
  project,
  onClose,
  onSubmit,
}) => {
  // Normalizar status atual para canônico
  const normalizeStatus = (s: string): ProjectStatus => {
    if (s === 'planejado') return 'planejamento';
    if (s === 'ativo') return 'em_andamento';
    if (s === 'pausado') return 'pausada';
    if (s === 'concluido') return 'concluida';
    if (s === 'cancelado') return 'cancelada';
    return (s as ProjectStatus) || 'planejamento';
  };

  const currentCanonical = normalizeStatus(project.status);
  const [selectedStatus, setSelectedStatus] = useState<ProjectStatus>(
    currentCanonical === 'concluida' ? 'em_andamento' : currentCanonical
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (currentCanonical === 'concluida') {
      setErrorMessage('Obras concluídas só podem ser reabertas através da ação específica "Reabrir Obra".');
      return;
    }

    if (selectedStatus === 'concluida') {
      setErrorMessage('Para finalizar uma obra, utilize o botão "Finalizar Obra" na barra superior, que verifica a desmobilização de máquinas e colaboradores.');
      return;
    }

    if (selectedStatus === currentCanonical) {
      onClose();
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSubmit(project.id, selectedStatus);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao alterar status da obra.');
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

  const currentBadge = getProjectStatusBadge(project.status);
  const targetBadge = getProjectStatusBadge(selectedStatus);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-50/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-orange-50 text-orange-600 border border-orange-200">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Alterar Status da Obra</h3>
            <p className="text-xs text-neutral-500 font-mono">
              Código: {project.code} • {project.name}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <strong>Não foi possível alterar o status:</strong> {errorMessage}
            </div>
          </div>
        )}

        {currentCanonical === 'concluida' && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
            <strong>Obra já Concluída:</strong> Esta obra foi finalizada operacionalmente. Para reativá-la, utilize a ação exclusiva <strong>Reabrir Obra</strong> (disponível para Administradores).
          </div>
        )}

        {/* Comparativo de Status */}
        <div className="p-3.5 bg-neutral-50 border border-neutral-200 rounded-xl flex items-center justify-between">
          <div>
            <span className="block text-[11px] font-medium text-neutral-500 mb-1">Status Atual:</span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${currentBadge.bg}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${currentBadge.dot}`} />
              {currentBadge.label}
            </span>
          </div>

          <div className="text-neutral-400 font-bold text-base">→</div>

          <div>
            <span className="block text-[11px] font-medium text-neutral-500 mb-1 text-right">Novo Status:</span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${targetBadge.bg}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${targetBadge.dot}`} />
              {targetBadge.label}
            </span>
          </div>
        </div>

        {/* Opções de Seleção */}
        <div className="space-y-2 pt-1">
          <label className="block text-xs font-bold text-neutral-800">
            Selecione o novo status operacional:
          </label>
          <div className="space-y-2">
            {STATUS_OPTIONS.map(opt => {
              const isSelected = selectedStatus === opt.id;
              const isConcluida = opt.id === 'concluida';
              const isDisabled = isSubmitting || currentCanonical === 'concluida' || isConcluida;
              const badge = getProjectStatusBadge(opt.id);

              return (
                <div
                  key={opt.id}
                  onClick={() => !isDisabled && setSelectedStatus(opt.id)}
                  className={`p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    isDisabled ? 'opacity-60 bg-neutral-50 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    isSelected
                      ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500/20'
                      : !isDisabled ? 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50/50' : 'border-neutral-200'
                  }`}
                >
                  <div className="mt-0.5">
                    <input
                      type="radio"
                      name="projectStatus"
                      checked={isSelected}
                      onChange={() => !isDisabled && setSelectedStatus(opt.id)}
                      disabled={isDisabled}
                      className="accent-orange-600 w-4 h-4 cursor-pointer"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-bold text-neutral-900 text-xs">{opt.title}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${badge.bg}`}>
                        {badge.label}
                      </span>
                      {isConcluida && (
                        <span className="text-[10px] text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full font-semibold">
                          Requer botão "Finalizar Obra"
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500 leading-relaxed">
                      {isConcluida 
                        ? 'O encerramento exige desmobilização prévia de máquinas e equipes através do botão "Finalizar Obra".'
                        : opt.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting || selectedStatus === currentCanonical}
          className="px-5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Atualizando Status...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Salvar Novo Status</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
