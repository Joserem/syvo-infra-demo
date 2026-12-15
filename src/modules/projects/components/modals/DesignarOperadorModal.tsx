import React, { useState } from 'react';
import { UserCheck, X, Loader2, AlertCircle, UserX, Truck, User } from 'lucide-react';
import { allocationsApi, MachineAllocationDetail, TeamAllocationDetail } from '@/shared/services/api/allocationsApi';

interface DesignarOperadorModalProps {
  projectId: string;
  projectName: string;
  projectCode: string;
  machineAllocation?: MachineAllocationDetail | null;
  teamAllocation?: TeamAllocationDetail | null;
  projectMachines: MachineAllocationDetail[];
  projectTeam: TeamAllocationDetail[];
  onClose: () => void;
  onSuccess: () => void;
}

export const DesignarOperadorModal: React.FC<DesignarOperadorModalProps> = ({
  projectName,
  projectCode,
  machineAllocation,
  teamAllocation,
  projectMachines,
  projectTeam,
  onClose,
  onSuccess,
}) => {
  // Se veio a partir de uma máquina
  const isFromMachine = !!machineAllocation;

  // Selected IDs
  const [selectedMachineAllocId, setSelectedMachineAllocId] = useState<string>(
    machineAllocation ? machineAllocation.id : (projectMachines[0]?.id || '')
  );
  const [selectedTeamAllocId, setSelectedTeamAllocId] = useState<string>(
    teamAllocation ? teamAllocation.id : ''
  );
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Current active assignment if from machine
  const currentMachine = machineAllocation || projectMachines.find(m => m.id === selectedMachineAllocId);
  const currentTeam = teamAllocation || projectTeam.find(t => t.id === selectedTeamAllocId);

  const activeAssignmentId = isFromMachine
    ? currentMachine?.activeOperator?.assignmentId
    : currentTeam?.assignedMachine?.assignmentId;

  // Handler para designar
  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const targetMachineAllocId = isFromMachine ? machineAllocation!.id : selectedMachineAllocId;
    const targetTeamAllocId = isFromMachine ? selectedTeamAllocId : teamAllocation!.id;

    if (!targetMachineAllocId) {
      setErrorMessage('Selecione uma máquina da obra.');
      return;
    }
    if (!targetTeamAllocId) {
      setErrorMessage('Selecione um colaborador da obra.');
      return;
    }

    setIsSubmitting(true);
    try {
      await allocationsApi.assignOperator({
        machineAllocationId: targetMachineAllocId,
        teamAllocationId: targetTeamAllocId,
        notes: notes.trim(),
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao vincular operador à máquina.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handler para desvincular
  const handleUnassign = async () => {
    if (!activeAssignmentId) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await allocationsApi.unassignOperator(activeAssignmentId, {
        notes: notes.trim() || 'Desvinculação manual pelo usuário',
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao desvincular operador.');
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
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                {isFromMachine ? 'Designar Operador da Máquina' : 'Vincular Máquina ao Colaborador'}
              </h2>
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

        {/* Content */}
        <div className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-100 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Target Resource Card */}
          {isFromMachine && currentMachine ? (
            <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/70 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white border border-neutral-200 text-neutral-700">
                <Truck className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-neutral-900">{currentMachine.machineCode}</span>
                  <span className="text-xs text-neutral-500">• {currentMachine.machineType}</span>
                </div>
                <p className="text-xs text-neutral-600 truncate">{currentMachine.machineName}</p>
                {currentMachine.activeOperator ? (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                    <User className="w-3.5 h-3.5" />
                    <span>Operador atual: <strong>{currentMachine.activeOperator.memberName || currentMachine.activeOperator.name || 'Sem operador designado'}</strong></span>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-amber-600 italic">Sem operador designado no momento</p>
                )}
              </div>
            </div>
          ) : !isFromMachine && currentTeam ? (
            <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/70 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white border border-neutral-200 text-neutral-700">
                <User className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-neutral-900">{currentTeam.memberName}</span>
                  <span className="text-xs text-neutral-500">• {currentTeam.roleOnProject || currentTeam.memberRole}</span>
                </div>
                {currentTeam.assignedMachine ? (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                    <Truck className="w-3.5 h-3.5" />
                    <span>Máquina operada: <strong>{currentTeam.assignedMachine.code} — {currentTeam.assignedMachine.name}</strong></span>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-amber-600 italic">Sem máquina vinculada no momento</p>
                )}
              </div>
            </div>
          ) : null}

          <form onSubmit={handleAssign} className="space-y-4">
            {isFromMachine ? (
              // Seleção de Colaborador na mesma obra
              <div>
                <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                  Operador Designado (Equipe da Obra)
                </label>
                {projectTeam.length === 0 ? (
                  <p className="text-xs text-neutral-500 italic p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    Nenhum colaborador alocado nesta obra. Adicione colaboradores à obra primeiro.
                  </p>
                ) : (
                  <select
                    value={selectedTeamAllocId}
                    onChange={(e) => setSelectedTeamAllocId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                  >
                    <option value="">Selecione um colaborador...</option>
                    {projectTeam.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.memberName} — {member.roleOnProject || member.memberRole}
                        {member.assignedMachine ? ` (opera ${member.assignedMachine.code})` : ''}
                      </option>
                    ))}
                  </select>
                )}
                <p className="text-[11px] text-neutral-500 mt-1">
                  Somente colaboradores já mobilizados nesta obra podem ser vinculados.
                </p>
              </div>
            ) : (
              // Seleção de Máquina na mesma obra
              <div>
                <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                  Máquina para Operar (Obra)
                </label>
                {projectMachines.length === 0 ? (
                  <p className="text-xs text-neutral-500 italic p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                    Nenhuma máquina alocada nesta obra. Mobilize uma máquina primeiro.
                  </p>
                ) : (
                  <select
                    value={selectedMachineAllocId}
                    onChange={(e) => setSelectedMachineAllocId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors"
                  >
                    <option value="">Selecione uma máquina...</option>
                    {projectMachines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.machineCode} — {m.machineName} ({m.machineType})
                        {m.activeOperator ? ` [Op: ${m.activeOperator.memberName || m.activeOperator.name}]` : ' [Sem operador]'}
                      </option>
                    ))}
                  </select>
                )}
                <p className="text-[11px] text-neutral-500 mt-1">
                  Somente máquinas já mobilizadas nesta obra estão disponíveis.
                </p>
              </div>
            )}

            {/* Observações */}
            <div>
              <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                Observações Operacionais (Opcional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Turno diurno, operador titular ou substituição..."
                rows={2}
                className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm text-neutral-800 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors resize-none"
              />
            </div>

            {/* Footer Buttons */}
            <div className="pt-2 flex items-center justify-between border-t border-neutral-100 gap-2">
              {activeAssignmentId ? (
                <button
                  type="button"
                  onClick={handleUnassign}
                  disabled={isSubmitting}
                  className="px-3.5 py-2 text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserX className="w-3.5 h-3.5" />}
                  Desvincular Atual
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || (isFromMachine ? !selectedTeamAllocId : !selectedMachineAllocId)}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-medium shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Salvar Vínculo</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
