import React, { useState } from 'react';
import { Users, X, Loader2, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { Project } from '@/shared/types';
import { allocationsApi, TeamAllocationDetail } from '@/shared/services/api/allocationsApi';

interface TransferirColaboradorModalProps {
  allocation: TeamAllocationDetail;
  availableProjects: Project[];
  onClose: () => void;
  onSuccess: () => void;
}

export const TransferirColaboradorModal: React.FC<TransferirColaboradorModalProps> = ({
  allocation,
  availableProjects,
  onClose,
  onSuccess,
}) => {
  // Filtra obras elegíveis excluindo a obra atual de origem
  const eligibleProjects = availableProjects.filter(
    p => p.id !== allocation.projectId && (p.status === 'planejamento' || p.status === 'em_andamento' || p.status === 'ativo' || p.status === 'planejado')
  );

  const [targetProjectId, setTargetProjectId] = useState<string>(
    eligibleProjects.length > 0 ? eligibleProjects[0].id : ''
  );
  const [roleOnProject, setRoleOnProject] = useState(allocation.roleOnProject || allocation.memberRole || '');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const targetProject = eligibleProjects.find(p => p.id === targetProjectId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!targetProjectId) {
      setErrorMessage('Selecione uma obra de destino elegível.');
      return;
    }

    setIsSubmitting(true);
    try {
      await allocationsApi.transferTeamMember(allocation.id, {
        targetProjectId,
        roleOnProject: roleOnProject.trim() || undefined,
        notes: notes.trim(),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao transferir colaborador entre obras.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-neutral-100 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">Transferir Colaborador</h2>
              <p className="text-xs text-neutral-500">
                {allocation.memberName} ({allocation.memberRole})
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-100 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Diagrama de Transferência */}
          <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200/60 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="space-y-0.5 max-w-[45%]">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Obra de Origem</span>
                <strong className="text-neutral-900 block truncate">{allocation.projectCode}</strong>
                <span className="text-neutral-500 block truncate">{allocation.projectName}</span>
              </div>

              <div className="p-2 rounded-full bg-white shadow-xs text-orange-600 border border-neutral-200 shrink-0">
                <ArrowRight className="w-4 h-4" />
              </div>

              <div className="space-y-0.5 max-w-[45%] text-right">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Obra de Destino</span>
                {targetProject ? (
                  <>
                    <strong className="text-neutral-900 block truncate">{targetProject.code}</strong>
                    <span className="text-neutral-500 block truncate">{targetProject.name}</span>
                  </>
                ) : (
                  <span className="text-neutral-400 italic">Selecione abaixo</span>
                )}
              </div>
            </div>

            {allocation.assignedMachine && (
              <p className="text-[11px] text-amber-700 bg-amber-50/70 p-2 rounded-lg border border-amber-200/50">
                Atenção: A vinculação com a máquina <strong>{allocation.assignedMachine.code} ({allocation.assignedMachine.name})</strong> da obra anterior será automaticamente encerrada.
              </p>
            )}
          </div>

          {eligibleProjects.length === 0 ? (
            <div className="p-4 bg-amber-50 rounded-xl text-amber-800 text-xs flex items-center gap-2 border border-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Não existem outras obras em planejamento ou em andamento elegíveis para receber este profissional.</span>
            </div>
          ) : (
            <>
              {/* Seleção de Obra Destino */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-800 block">
                  Selecione a Obra de Destino *
                </label>
                <select
                  value={targetProjectId}
                  onChange={(e) => setTargetProjectId(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-neutral-800"
                  required
                >
                  {eligibleProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name} ({p.client})
                    </option>
                  ))}
                </select>
              </div>

              {/* Função na Nova Obra */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-800 block">
                  Função / Atividade na Nova Obra
                </label>
                <input
                  type="text"
                  value={roleOnProject}
                  onChange={(e) => setRoleOnProject(e.target.value)}
                  placeholder="Ex: Operador Titular de Retroescavadeira..."
                  className="w-full px-3 py-2.5 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium placeholder:text-neutral-400"
                />
              </div>

              {/* Observações */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-800 block">
                  Motivo / Observações da Transferência
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Transferido para reforçar o canteiro principal..."
                  rows={2}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:text-neutral-400 resize-none"
                />
              </div>
            </>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            {eligibleProjects.length > 0 && (
              <button
                type="submit"
                disabled={isSubmitting || !targetProjectId}
                className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-50 disabled:pointer-events-none rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Transferindo...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirmar Transferência</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
