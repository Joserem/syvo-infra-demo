import React, { useState } from 'react';
import { CheckCircle2, X, AlertTriangle, DollarSign, Calendar, Wrench } from 'lucide-react';
import { Maintenance } from '@/shared/types';
import { CurrencyInput } from '@/shared/components/inputs/CurrencyInput';
import { formatBRL, formatDateBR } from '@/shared/utils/formatters';
import { CompleteMaintenancePayload } from '@/shared/services/api/maintenancesApi';

interface ConcluirManutencaoModalProps {
  maintenance: Maintenance;
  onClose: () => void;
  onConfirm: (id: string, payload: CompleteMaintenancePayload) => Promise<{ success: boolean; message?: string }>;
}

export const ConcluirManutencaoModal: React.FC<ConcluirManutencaoModalProps> = ({
  maintenance,
  onClose,
  onConfirm,
}) => {
  // Obter data de hoje no fuso horário local do navegador (YYYY-MM-DD)
  const getTodayLocal = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Obter data de início da OS no fuso local (YYYY-MM-DD)
  const getStartDateLocal = () => {
    const raw = maintenance.startedAt;
    if (!raw) return undefined;
    const d = new Date(raw);
    if (isNaN(d.getTime())) return undefined;
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayLocal = getTodayLocal();
  const startDateLocal = getStartDateLocal();

  const [serviceDescription, setServiceDescription] = useState(
    maintenance.serviceDescription || maintenance.description || 'Manutenção preventiva/corretiva finalizada com sucesso e testes operacionais aprovados.'
  );
  const [finalCost, setFinalCost] = useState<number | undefined>(maintenance.totalCost || undefined);
  const [completedAt, setCompletedAt] = useState<string>(todayLocal);
  const [notes, setNotes] = useState<string>(maintenance.notes || '');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanDesc = serviceDescription.trim();
    if (!cleanDesc) {
      setErrorMessage('Por favor, descreva detalhadamente os serviços executados.');
      return;
    }

    if (!completedAt) {
      setErrorMessage('A data efetiva de conclusão é obrigatória.');
      return;
    }

    if (completedAt > todayLocal) {
      setErrorMessage('A data de conclusão não pode ser posterior à data atual.');
      return;
    }

    if (startDateLocal && completedAt < startDateLocal) {
      setErrorMessage(
        `A data de conclusão não pode ser anterior à data de início da manutenção (${formatDateBR(maintenance.startedAt)}).`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CompleteMaintenancePayload = {
        serviceDescription: cleanDesc,
        finalCost: finalCost !== undefined && finalCost !== null && !isNaN(finalCost) ? finalCost : undefined,
        completedAt: completedAt ? completedAt : undefined,
        notes: notes.trim() || undefined,
      };

      const res = await onConfirm(maintenance.id, payload);
      if (res && !res.success) {
        setErrorMessage(res.message || 'Erro ao concluir ordem de serviço.');
        setIsSubmitting(false);
        return;
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao processar conclusão da ordem de serviço.');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-white">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Concluir Ordem de Serviço</h3>
            <p className="text-xs text-neutral-500">
              Finalização da OS <strong className="font-mono text-neutral-800">{maintenance.code || maintenance.maintenanceCode}</strong>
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
              <p className="font-bold text-xs">Erro ao concluir manutenção</p>
              <p className="text-[11px] text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Resumo da OS */}
        <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/70 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-neutral-900 text-xs">
              {maintenance.machineCode ? `[${maintenance.machineCode}] ` : ''}
              {maintenance.machineName || 'Equipamento'}
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              maintenance.type === 'corretiva' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
            }`}>
              {maintenance.type === 'corretiva' ? 'Corretiva' : 'Preventiva'}
            </span>
          </div>
          <p className="text-xs text-neutral-700 font-medium">{maintenance.title}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-neutral-500 pt-1 border-t border-neutral-200/60">
            <span>Agendada: <strong>{formatDateBR(maintenance.scheduledDate || maintenance.dateScheduled)}</strong></span>
            {maintenance.startedAt && (
              <span>Início Efetivo: <strong>{formatDateBR(maintenance.startedAt)}</strong></span>
            )}
            {maintenance.workshopName && (
              <span>Oficina: <strong>{maintenance.workshopName || maintenance.workshopSupplier}</strong></span>
            )}
            <span>Custo inicial: <strong>{formatBRL(maintenance.totalCost)}</strong></span>
          </div>
        </div>

        {/* Descrição do Serviço Executado */}
        <div>
          <label className="block text-neutral-700 font-bold mb-1">
            Descrição dos Serviços Executados *
          </label>
          <textarea
            required
            rows={3}
            disabled={isSubmitting}
            placeholder="Relate todas as peças substituídas, fluidos trocados, calibrações e testes realizados..."
            value={serviceDescription}
            onChange={e => setServiceDescription(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-emerald-600 resize-none"
          />
        </div>

        {/* Data de Conclusão e Custo Final */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-neutral-700 font-bold mb-1">Data Efetiva de Conclusão *</label>
            <input
              required
              type="date"
              disabled={isSubmitting}
              max={todayLocal}
              min={startDateLocal}
              value={completedAt}
              onChange={e => {
                setCompletedAt(e.target.value);
                setErrorMessage(null);
              }}
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-semibold outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-neutral-700 font-bold mb-1">Custo Final Total Consolidado (R$)</label>
            <CurrencyInput
              value={finalCost}
              onChange={setFinalCost}
              disabled={isSubmitting}
              placeholder="R$ 0,00"
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-bold text-neutral-900 bg-white outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Observações de Encerramento */}
        <div>
          <label className="block text-neutral-700 font-medium mb-1">Observações / Recomendações Técnicas (Opcional)</label>
          <textarea
            rows={2}
            disabled={isSubmitting}
            placeholder="Instruções para o operador, próximas revisões programadas ou alertas mecânicos..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-emerald-600 resize-none"
          />
        </div>

        {/* Informação Operacional */}
        <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/60 text-emerald-800 text-[11px] flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p>
            Ao concluir esta OS, se o equipamento estava bloqueado por esta manutenção e não houver outra pendência ativa, a disponibilidade operacional do equipamento será restabelecida automaticamente na Frota.
          </p>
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
          disabled={isSubmitting}
          className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Concluindo OS...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Concluir Ordem de Serviço</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export default ConcluirManutencaoModal;
