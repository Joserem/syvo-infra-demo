import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, X, Loader2, Truck, Users, ArrowRight, RefreshCw } from 'lucide-react';
import { 
  allocationsApi, 
  ProjectCompletionCheckDTO, 
  MachineAllocationDetail, 
  TeamAllocationDetail 
} from '@/shared/services/api/allocationsApi';

interface FinalizarObraModalProps {
  projectId: string;
  projectName: string;
  projectCode: string;
  onClose: () => void;
  onSuccess: () => void;
  onRequestDemobilizeMachine?: (machine: MachineAllocationDetail) => void;
  onRequestTransferMachine?: (machine: MachineAllocationDetail) => void;
  onRequestDemobilizeTeam?: (member: TeamAllocationDetail) => void;
  onRequestTransferTeam?: (member: TeamAllocationDetail) => void;
}

export const FinalizarObraModal: React.FC<FinalizarObraModalProps> = ({
  projectId,
  projectName,
  projectCode,
  onClose,
  onSuccess,
  onRequestDemobilizeMachine,
  onRequestTransferMachine,
  onRequestDemobilizeTeam,
  onRequestTransferTeam,
}) => {
  const [checkData, setCheckData] = useState<ProjectCompletionCheckDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const loadCompletionCheck = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await allocationsApi.checkProjectCompletion(projectId);
      if (response && response.data) {
        setCheckData(response.data);
      } else {
        setErrorMessage('Não foi possível obter os dados de verificação da obra.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao consultar verificação de encerramento da obra.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCompletionCheck();
  }, [projectId]);

  const handleConfirmCompletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkData?.canComplete) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await allocationsApi.completeProject(projectId, {
        notes: notes.trim() || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao finalizar obra.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-neutral-100 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              checkData?.canComplete 
                ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                : 'bg-amber-50 text-amber-600 border-amber-100'
            }`}>
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">Finalizar Obra</h2>
              <p className="text-xs text-neutral-500">
                {projectCode} — {projectName}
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

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-neutral-500">
              <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
              <p className="text-xs">Verificando pendências de alocação da obra...</p>
            </div>
          ) : errorMessage ? (
            <div className="p-4 bg-red-50 text-red-700 rounded-xl text-xs space-y-2 border border-red-100">
              <p className="font-semibold">Erro na verificação:</p>
              <p>{errorMessage}</p>
              <button
                type="button"
                onClick={loadCompletionCheck}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 underline cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Tentar novamente
              </button>
            </div>
          ) : checkData ? (
            <>
              {/* Summary Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                  checkData.activeMachinesCount === 0
                    ? 'bg-emerald-50/50 border-emerald-200/60 text-emerald-900'
                    : 'bg-amber-50/50 border-amber-200/60 text-amber-900'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <Truck className="w-4 h-4 opacity-80" />
                    <div>
                      <div className="text-xs font-medium">Máquinas Ativas</div>
                      <div className="text-lg font-bold">{checkData.activeMachinesCount}</div>
                    </div>
                  </div>
                  {checkData.activeMachinesCount === 0 ? (
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Liberadas
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      Pendente
                    </span>
                  )}
                </div>

                <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                  checkData.activeTeamMembersCount === 0
                    ? 'bg-emerald-50/50 border-emerald-200/60 text-emerald-900'
                    : 'bg-amber-50/50 border-amber-200/60 text-amber-900'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 opacity-80" />
                    <div>
                      <div className="text-xs font-medium">Equipe em Campo</div>
                      <div className="text-lg font-bold">{checkData.activeTeamMembersCount}</div>
                    </div>
                  </div>
                  {checkData.activeTeamMembersCount === 0 ? (
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Liberada
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      Pendente
                    </span>
                  )}
                </div>
              </div>

              {/* Blocking issues list if not canComplete */}
              {!checkData.canComplete ? (
                <div className="space-y-4">
                  <div className="p-4 bg-amber-50 rounded-xl border border-amber-200/80 text-amber-900 text-xs flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-amber-800">
                        Não é possível finalizar a obra com recursos mobilizados em campo.
                      </p>
                      <p className="text-amber-700 leading-relaxed">
                        Desmobilize ou transfira todas as máquinas e colaboradores para outra obra antes de concluir o encerramento.
                      </p>
                    </div>
                  </div>

                  {/* List of Pending Machines */}
                  {checkData.pendingMachines && checkData.pendingMachines.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                          Máquinas a Liberar ({checkData.pendingMachines.length})
                        </span>
                        <button
                          type="button"
                          onClick={loadCompletionCheck}
                          className="text-xs text-orange-600 hover:text-orange-700 flex items-center gap-1 font-medium cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Atualizar
                        </button>
                      </div>
                      <div className="divide-y divide-neutral-100 border border-neutral-200/70 rounded-xl overflow-hidden bg-neutral-50/50">
                        {checkData.pendingMachines.map((m) => (
                          <div key={m.id} className="p-3 flex items-center justify-between gap-2 bg-white">
                            <div>
                              <div className="text-xs font-bold text-neutral-900">
                                {m.machineCode} — {m.machineName}
                              </div>
                              <div className="text-[11px] text-neutral-500">
                                Tipo: {m.machineType} • Operador: <span className="font-medium text-neutral-700">{m.activeOperator && (m.activeOperator.memberName || m.activeOperator.name) ? (m.activeOperator.memberName || m.activeOperator.name) : 'Sem operador designado'}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {onRequestDemobilizeMachine && (
                                <button
                                  type="button"
                                  onClick={() => onRequestDemobilizeMachine(m)}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors cursor-pointer"
                                >
                                  Desmobilizar
                                </button>
                              )}
                              {onRequestTransferMachine && (
                                <button
                                  type="button"
                                  onClick={() => onRequestTransferMachine(m)}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors cursor-pointer"
                                >
                                  Transferir
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* List of Pending Team Members */}
                  {checkData.pendingTeamMembers && checkData.pendingTeamMembers.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                          Colaboradores a Retirar ({checkData.pendingTeamMembers.length})
                        </span>
                        <button
                          type="button"
                          onClick={loadCompletionCheck}
                          className="text-xs text-orange-600 hover:text-orange-700 flex items-center gap-1 font-medium cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Atualizar
                        </button>
                      </div>
                      <div className="divide-y divide-neutral-100 border border-neutral-200/70 rounded-xl overflow-hidden bg-neutral-50/50">
                        {checkData.pendingTeamMembers.map((t) => (
                          <div key={t.id} className="p-3 flex items-center justify-between gap-2 bg-white">
                            <div>
                              <div className="text-xs font-bold text-neutral-900">
                                {t.memberName}
                              </div>
                              <div className="text-[11px] text-neutral-500">
                                Função: {t.roleOnProject || t.memberRole}
                                {t.assignedMachine ? ` • Opera ${t.assignedMachine.code} (${t.assignedMachine.name})` : ' • Sem máquina vinculada'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {onRequestDemobilizeTeam && (
                                <button
                                  type="button"
                                  onClick={() => onRequestDemobilizeTeam(t)}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors cursor-pointer"
                                >
                                  Retirar
                                </button>
                              )}
                              {onRequestTransferTeam && (
                                <button
                                  type="button"
                                  onClick={() => onRequestTransferTeam(t)}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors cursor-pointer"
                                >
                                  Transferir
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Ready to Complete Form */
                <form onSubmit={handleConfirmCompletion} className="space-y-4 pt-1">
                  <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200/80 text-emerald-900 text-xs flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-emerald-800">
                        Obra apta para encerramento operacional!
                      </p>
                      <p className="text-emerald-700 mt-0.5 leading-relaxed">
                        Todos os recursos foram desmobilizados ou transferidos. Ao confirmar, o status da obra será alterado para <strong>Concluída</strong>.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                      Observações de Encerramento (Opcional)
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex: Obra entregue conforme escopo acordado com o cliente..."
                      rows={3}
                      className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm text-neutral-800 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-colors resize-none"
                    />
                  </div>
                </form>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-neutral-50/80 border-t border-neutral-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-200/60 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            Fechar
          </button>

          {checkData?.canComplete ? (
            <button
              type="button"
              onClick={handleConfirmCompletion}
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Finalizando Obra...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirmar Finalização da Obra</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              disabled
              className="px-4 py-2 bg-neutral-200 text-neutral-400 rounded-xl text-xs font-medium cursor-not-allowed"
            >
              Resolva as pendências para finalizar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
