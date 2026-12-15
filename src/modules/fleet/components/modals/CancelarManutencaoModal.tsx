import React, { useState } from 'react';
import { Ban, X, AlertTriangle, ShieldAlert } from 'lucide-react';
import { Maintenance } from '@/shared/types';
import { formatDateBR } from '@/shared/utils/formatters';
import { CancelMaintenancePayload } from '@/shared/services/api/maintenancesApi';

interface CancelarManutencaoModalProps {
  maintenance: Maintenance;
  onClose: () => void;
  onConfirm: (id: string, payload: CancelMaintenancePayload) => Promise<{ success: boolean; message?: string }>;
}

export const CancelarManutencaoModal: React.FC<CancelarManutencaoModalProps> = ({
  maintenance,
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanReason = reason.trim();
    if (!cleanReason || cleanReason.length < 5) {
      setErrorMessage('A justificativa de cancelamento é obrigatória e deve ter no mínimo 5 caracteres.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await onConfirm(maintenance.id, { reason: cleanReason });
      if (res && !res.success) {
        setErrorMessage(res.message || 'Erro ao cancelar ordem de serviço.');
        setIsSubmitting(false);
        return;
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao comunicar com o servidor.');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-white">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
            <Ban className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Cancelar Ordem de Serviço</h3>
            <p className="text-xs text-neutral-500">
              OS <strong className="font-mono text-neutral-800">{maintenance.code || maintenance.maintenanceCode}</strong>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700 bg-white">
        {/* Banner de Erro */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-xs">Erro ao cancelar</p>
              <p className="text-[11px] text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Alerta de Ação Definitiva */}
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/80 text-amber-900 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-xs text-amber-900">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Atenção: Ação Irreversível</span>
          </div>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            O cancelamento invalida a ordem de serviço e encerra o processo de reparo. Se o equipamento estava retido por esta manutenção, o sistema liberará a máquina na frota caso não existam outras manutenções impeditivas em aberto.
          </p>
        </div>

        {/* Resumo da OS */}
        <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/70 space-y-1.5">
          <p className="font-bold text-neutral-900 text-xs">
            {maintenance.machineCode ? `[${maintenance.machineCode}] ` : ''}
            {maintenance.machineName || 'Equipamento'}
          </p>
          <p className="text-neutral-700">{maintenance.title}</p>
          <p className="text-[11px] text-neutral-500">
            Data agendada: {formatDateBR(maintenance.scheduledDate || maintenance.dateScheduled)}
          </p>
        </div>

        {/* Justificativa Obrigatória */}
        <div>
          <label className="block text-neutral-700 font-bold mb-1">
            Justificativa do Cancelamento *
          </label>
          <textarea
            required
            rows={4}
            disabled={isSubmitting}
            placeholder="Informe o motivo detalhado pelo qual a ordem de serviço está sendo cancelada (ex: cancelada a pedido do cliente, erro de lançamento, serviço adiado)..."
            value={reason}
            onChange={e => setReason(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-rose-600 resize-none"
          />
          <p className="text-[10px] text-neutral-400 mt-1">Mínimo de 5 caracteres.</p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-200/60 rounded-xl transition-colors cursor-pointer"
        >
          Voltar
        </button>
        <button
          type="submit"
          disabled={isSubmitting || reason.trim().length < 5}
          className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Cancelando...</span>
            </>
          ) : (
            <>
              <Ban className="w-4 h-4" />
              <span>Confirmar Cancelamento</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export default CancelarManutencaoModal;
