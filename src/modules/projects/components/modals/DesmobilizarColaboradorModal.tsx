import React, { useState } from 'react';
import { Users, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { allocationsApi, TeamAllocationDetail } from '@/shared/services/api/allocationsApi';

interface DesmobilizarColaboradorModalProps {
  allocation: TeamAllocationDetail;
  onClose: () => void;
  onSuccess: () => void;
}

export const DesmobilizarColaboradorModal: React.FC<DesmobilizarColaboradorModalProps> = ({
  allocation,
  onClose,
  onSuccess,
}) => {
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await allocationsApi.demobilizeTeamMember(allocation.id, {
        notes: notes.trim(),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao desmobilizar colaborador da obra.');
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
            <div className="p-2.5 rounded-xl bg-neutral-100 text-neutral-700 border border-neutral-200">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">Retirar Colaborador da Obra</h2>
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

          {/* Resumo da Alocação */}
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/60 space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-neutral-500">Obra Atual:</span>
              <strong className="text-neutral-900">{allocation.projectCode} — {allocation.projectName}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-500">Função Exercida:</span>
              <strong className="text-neutral-800">{allocation.roleOnProject || allocation.memberRole}</strong>
            </div>
            {allocation.assignedMachine && (
              <div className="flex items-center justify-between pt-1 border-t border-neutral-200/40">
                <span className="text-neutral-500">Máquina Vinculada:</span>
                <span className="font-semibold text-neutral-800">{allocation.assignedMachine.code} — {allocation.assignedMachine.name}</span>
              </div>
            )}
            <p className="text-[11px] text-neutral-500 bg-neutral-100/80 p-2 rounded-lg mt-2">
              O status cadastral do colaborador permanecerá <strong>Ativo</strong> e ele ficará imediatamente disponível para mobilização em novas obras.
            </p>
          </div>

          {/* Observações */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-neutral-800 block">
              Observações de Desmobilização
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Conclusão das atividades de campo, liberação para escala..."
              rows={2}
              className="w-full px-3 py-2 text-xs bg-white border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all placeholder:text-neutral-400 resize-none"
            />
          </div>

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
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-neutral-900 hover:bg-neutral-800 active:scale-95 disabled:opacity-50 disabled:pointer-events-none rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Desmobilizando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirmar Retirada</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
