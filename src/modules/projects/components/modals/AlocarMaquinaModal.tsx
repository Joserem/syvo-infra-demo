import React, { useState } from 'react';
import { Truck, X, Loader2, AlertCircle, CheckCircle2, User } from 'lucide-react';
import { Machine, TeamMember } from '@/shared/types';
import { allocationsApi, TeamAllocationDetail } from '@/shared/services/api/allocationsApi';

interface AlocarMaquinaModalProps {
  projectId: string;
  projectName: string;
  projectCode: string;
  availableMachines: Machine[];
  projectTeam?: TeamAllocationDetail[];
  availableOperators?: TeamMember[];
  onClose: () => void;
  onSuccess: () => void;
}

export const AlocarMaquinaModal: React.FC<AlocarMaquinaModalProps> = ({
  projectId,
  projectName,
  projectCode,
  availableMachines,
  projectTeam,
  availableOperators = [],
  onClose,
  onSuccess,
}) => {
  const [selectedMachineId, setSelectedMachineId] = useState<string>(
    availableMachines.length > 0 ? availableMachines[0].id : ''
  );
  const [selectedOperatorId, setSelectedOperatorId] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedMachine = availableMachines.find(m => m.id === selectedMachineId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedMachineId) {
      setErrorMessage('Selecione uma máquina disponível para mobilizar.');
      return;
    }

    setIsSubmitting(true);
    try {
      await allocationsApi.mobilizeMachine({
        machineId: selectedMachineId,
        projectId,
        notes: notes.trim(),
        operatorTeamMemberId: selectedOperatorId || undefined,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao alocar máquina na obra.');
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
            <div className="p-2.5 rounded-xl bg-orange-50 text-orange-600 border border-orange-100">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">Alocar Máquina na Obra</h2>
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-100 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {availableMachines.length === 0 ? (
            <div className="p-6 bg-neutral-50 rounded-xl text-center space-y-2 border border-neutral-200/60">
              <AlertCircle className="w-8 h-8 text-neutral-400 mx-auto" />
              <h4 className="text-sm font-bold text-neutral-900">Nenhuma máquina disponível no momento</h4>
              <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                Todas as máquinas cadastradas já se encontram alocadas em outras obras ou em manutenção.
              </p>
            </div>
          ) : (
            <>
              {/* Seleção de Máquina */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-700 block">
                  Selecione o Equipamento Disponível *
                </label>
                <select
                  value={selectedMachineId}
                  onChange={(e) => setSelectedMachineId(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium text-neutral-800"
                  required
                >
                  {availableMachines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.code} — {m.name} ({m.type})
                    </option>
                  ))}
                </select>
              </div>

              {/* Card de Resumo da Máquina Selecionada */}
              {selectedMachine && (
                <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/60 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-neutral-800">{selectedMachine.code} — {selectedMachine.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Disponível
                    </span>
                  </div>
                  <p className="text-neutral-500 text-[11px]">
                    Tipo: <strong>{selectedMachine.type}</strong> {selectedMachine.brand ? `• Marca: ${selectedMachine.brand}` : ''} {selectedMachine.model ? `• Modelo: ${selectedMachine.model}` : ''}
                  </p>
                </div>
              )}

              {/* Designação Opcional de Operador */}
              {projectTeam !== undefined ? (
                projectTeam.length > 0 ? (
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-bold text-neutral-700 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-neutral-500" />
                        <span>Designar Operador da Obra (Opcional)</span>
                      </span>
                      <span className="text-[10px] font-normal text-neutral-400">Vinculação imediata</span>
                    </label>
                    <select
                      value={selectedOperatorId}
                      onChange={(e) => setSelectedOperatorId(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium text-neutral-800"
                    >
                      <option value="">Nenhum operador designado no momento</option>
                      {projectTeam.map((op) => (
                        <option key={op.id} value={op.id}>
                          {op.memberName} ({op.roleOnProject || op.memberRole}) {op.assignedMachine ? `— [Já operando ${op.assignedMachine.code}]` : '— [Disponível]'}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200/60 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-neutral-700">
                      <User className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Operador Responsável</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 leading-relaxed">
                      Nenhum colaborador alocado nesta obra até o momento. O equipamento será mobilizado sem operador inicial e você poderá designar um operador na aba <strong>Equipe em Campo</strong> ou pelo botão <strong>Designar Operador</strong>.
                    </p>
                  </div>
                )
              ) : availableOperators.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-bold text-neutral-700 flex items-center justify-between">
                    <span>Designar Operador da Obra (Opcional)</span>
                    <span className="text-[10px] font-normal text-neutral-400">Vinculação imediata</span>
                  </label>
                  <select
                    value={selectedOperatorId}
                    onChange={(e) => setSelectedOperatorId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium text-neutral-800"
                  >
                    <option value="">Nenhum operador designado no momento</option>
                    {availableOperators.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.name} ({op.role})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              {/* Observações */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-700 block">
                  Observações Operacionais
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Mobilizada para frente de terraplenagem do setor norte..."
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
            {availableMachines.length > 0 && (
              <button
                type="submit"
                disabled={isSubmitting || !selectedMachineId}
                className="px-5 py-2 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 active:scale-95 disabled:opacity-50 disabled:pointer-events-none rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mobilizando...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirmar Alocação</span>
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
