import React, { useState } from 'react';
import { Users, X, Loader2, AlertCircle, CheckCircle2, Truck } from 'lucide-react';
import { TeamMember } from '@/shared/types';
import { allocationsApi, MachineAllocationDetail } from '@/shared/services/api/allocationsApi';

interface AlocarColaboradorModalProps {
  projectId: string;
  projectName: string;
  projectCode: string;
  availableMembers: TeamMember[];
  projectMachines?: MachineAllocationDetail[];
  onClose: () => void;
  onSuccess: () => void;
}

export const AlocarColaboradorModal: React.FC<AlocarColaboradorModalProps> = ({
  projectId,
  projectName,
  projectCode,
  availableMembers,
  projectMachines = [],
  onClose,
  onSuccess,
}) => {
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    availableMembers.length > 0 ? availableMembers[0].id : ''
  );
  const selectedMember = availableMembers.find(m => m.id === selectedMemberId);

  const [roleOnProject, setRoleOnProject] = useState(selectedMember?.role || '');
  const [assignToMachineAllocationId, setAssignToMachineAllocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleMemberChange = (id: string) => {
    setSelectedMemberId(id);
    const m = availableMembers.find(mem => mem.id === id);
    if (m && !roleOnProject) {
      setRoleOnProject(m.role);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!selectedMemberId) {
      setErrorMessage('Selecione um colaborador ativo para alocar.');
      return;
    }

    setIsSubmitting(true);
    try {
      await allocationsApi.mobilizeTeamMember({
        teamMemberId: selectedMemberId,
        projectId,
        roleOnProject: roleOnProject.trim() || undefined,
        assignToMachineAllocationId: assignToMachineAllocationId || undefined,
        notes: notes.trim(),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao alocar colaborador na obra.');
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
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">Alocar Colaborador na Obra</h2>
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

          {availableMembers.length === 0 ? (
            <div className="p-6 bg-neutral-50 rounded-xl text-center space-y-2 border border-neutral-200/60">
              <AlertCircle className="w-8 h-8 text-neutral-400 mx-auto" />
              <h4 className="text-sm font-bold text-neutral-900">Nenhum colaborador disponível</h4>
              <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                Todos os colaboradores cadastrados e ativos já estão alocados em obras ou não há profissionais disponíveis no momento.
              </p>
            </div>
          ) : (
            <>
              {/* Seleção de Colaborador */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-700 block">
                  Colaborador Disponível *
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => handleMemberChange(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-medium text-neutral-800"
                  required
                >
                  {availableMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.role}
                    </option>
                  ))}
                </select>
              </div>

              {/* Função na Obra */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-700 block">
                  Função / Atividade na Obra
                </label>
                <input
                  type="text"
                  value={roleOnProject}
                  onChange={(e) => setRoleOnProject(e.target.value)}
                  placeholder="Ex: Operador Titular de Retroescavadeira, Encarregado de Campo..."
                  className="w-full px-3 py-2.5 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium placeholder:text-neutral-400"
                />
              </div>

              {/* Vinculação Opcional com Máquina já Alocada */}
              {projectMachines.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-bold text-neutral-700 flex items-center justify-between">
                    <span>Vincular a Máquina da Obra (Opcional)</span>
                    <span className="text-[10px] font-normal text-neutral-400">Designação direta</span>
                  </label>
                  <select
                    value={assignToMachineAllocationId}
                    onChange={(e) => setAssignToMachineAllocationId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium text-neutral-800"
                  >
                    <option value="">Nenhuma máquina vinculada de imediato</option>
                    {projectMachines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.machineCode} — {m.machineName} ({m.activeOperator && (m.activeOperator.memberName || m.activeOperator.name) ? `Atual: ${m.activeOperator.memberName || m.activeOperator.name}` : 'Sem operador'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Observações */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-700 block">
                  Observações Operacionais
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Alocação para atendimento de frente prioritária no canteiro..."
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
            {availableMembers.length > 0 && (
              <button
                type="submit"
                disabled={isSubmitting || !selectedMemberId}
                className="px-5 py-2 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 active:scale-95 disabled:opacity-50 disabled:pointer-events-none rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Alocando...</span>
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
