import React, { useState } from 'react';
import { Edit3, X, AlertTriangle, ShieldAlert, CheckCircle2, DollarSign } from 'lucide-react';
import { Maintenance } from '@/shared/types';
import { CurrencyInput } from '@/shared/components/inputs/CurrencyInput';
import { formatBRL } from '@/shared/utils/currencyMask';
import { UpdateMaintenancePayload } from '@/shared/services/api/maintenancesApi';

interface EditarManutencaoModalProps {
  maintenance: Maintenance;
  onClose: () => void;
  onConfirm: (id: string, payload: UpdateMaintenancePayload) => Promise<{ success: boolean; message?: string }>;
}

export const EditarManutencaoModal: React.FC<EditarManutencaoModalProps> = ({
  maintenance,
  onClose,
  onConfirm,
}) => {
  const [title, setTitle] = useState(maintenance.title || '');
  const [description, setDescription] = useState(maintenance.description || '');
  const [scheduledDate, setScheduledDate] = useState(
    maintenance.scheduledDate || maintenance.dateScheduled || new Date().toISOString().split('T')[0]
  );
  const [workshopName, setWorkshopName] = useState(
    maintenance.workshopName || maintenance.workshopSupplier || ''
  );
  const [responsibleName, setResponsibleName] = useState(
    maintenance.responsibleName || maintenance.responsibleTechnician || ''
  );
  const [requiresMachineStop, setRequiresMachineStop] = useState(
    maintenance.requiresMachineStop !== undefined ? maintenance.requiresMachineStop : true
  );
  const [partsCost, setPartsCost] = useState<number | undefined>(maintenance.partsCost || undefined);
  const [laborCost, setLaborCost] = useState<number | undefined>(maintenance.laborCost || undefined);
  const [notes, setNotes] = useState(maintenance.notes || '');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const totalCalculatedCost = (partsCost || 0) + (laborCost || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMessage('O título ou descrição rápida do serviço é obrigatório.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: UpdateMaintenancePayload = {
        title: cleanTitle,
        description: description.trim() || cleanTitle,
        scheduledDate: scheduledDate ? scheduledDate.split('T')[0] : undefined,
        workshopName: workshopName.trim() || undefined,
        responsibleName: responsibleName.trim() || undefined,
        requiresMachineStop,
        partsCost: partsCost || 0,
        laborCost: laborCost || 0,
        totalCost: totalCalculatedCost,
        notes: notes.trim() || undefined,
      };

      const res = await onConfirm(maintenance.id, payload);
      if (res && !res.success) {
        setErrorMessage(res.message || 'Erro ao salvar alterações da ordem de serviço.');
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
          <div className="p-2 rounded-xl bg-orange-50 text-[#FF5100]">
            <Edit3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Editar Ordem de Serviço</h3>
            <p className="text-xs text-neutral-500">
              OS <strong className="font-mono text-neutral-800">{maintenance.code || maintenance.maintenanceCode}</strong> • {maintenance.machineName || 'Equipamento'}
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
              <p className="font-bold text-xs">Erro ao atualizar manutenção</p>
              <p className="text-[11px] text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Título do Serviço */}
        <div>
          <label className="block text-neutral-700 font-bold mb-1">Título do Serviço / Motivo *</label>
          <input
            required
            type="text"
            disabled={isSubmitting}
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-900 outline-none focus:border-[#FF5100]"
          />
        </div>

        {/* Descrição Detalhada */}
        <div>
          <label className="block text-neutral-700 font-medium mb-1">Descrição / Sintomas Detalhados</label>
          <textarea
            rows={2}
            disabled={isSubmitting}
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-[#FF5100] resize-none"
          />
        </div>

        {/* Parada Operacional */}
        <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-2">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={requiresMachineStop}
              onChange={e => setRequiresMachineStop(e.target.checked)}
              disabled={isSubmitting}
              className="w-4 h-4 text-[#FF5100] rounded border-neutral-300 focus:ring-[#FF5100]"
            />
            <span className="font-bold text-neutral-900 text-xs">Exige Parada Operacional do Equipamento</span>
          </label>
          {requiresMachineStop ? (
            <p className="text-[11px] text-amber-700 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>A máquina permanece com status "Em Manutenção" e indisponível para alocações na frota.</span>
            </p>
          ) : (
            <p className="text-[11px] text-neutral-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span>Manutenção sem interrupção de operação.</span>
            </p>
          )}
        </div>

        {/* Data Agendada, Oficina e Responsável */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-neutral-700 font-medium mb-1">Data Agendada *</label>
            <input
              required
              type="date"
              disabled={isSubmitting}
              value={scheduledDate}
              onChange={e => setScheduledDate(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-semibold outline-none focus:border-[#FF5100]"
            />
          </div>

          <div>
            <label className="block text-neutral-700 font-medium mb-1">Oficina / Fornecedor</label>
            <input
              type="text"
              disabled={isSubmitting}
              value={workshopName}
              onChange={e => setWorkshopName(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-[#FF5100]"
            />
          </div>

          <div>
            <label className="block text-neutral-700 font-medium mb-1">Mecânico / Responsável</label>
            <input
              type="text"
              disabled={isSubmitting}
              value={responsibleName}
              onChange={e => setResponsibleName(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-[#FF5100]"
            />
          </div>
        </div>

        {/* Custos com Máscara Monetária */}
        <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3">
          <p className="text-[11px] font-bold text-neutral-700 uppercase tracking-wider">Custos</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Peças / Materiais (R$)</label>
              <CurrencyInput
                value={partsCost}
                onChange={setPartsCost}
                disabled={isSubmitting}
                placeholder="R$ 0,00"
                className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-bold text-neutral-900 bg-white outline-none focus:border-[#FF5100]"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Mão de Obra (R$)</label>
              <CurrencyInput
                value={laborCost}
                onChange={setLaborCost}
                disabled={isSubmitting}
                placeholder="R$ 0,00"
                className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-bold text-neutral-900 bg-white outline-none focus:border-[#FF5100]"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Custo Total (R$)</label>
              <div className="w-full px-3 py-2 border border-neutral-200 rounded-xl text-xs font-mono font-bold text-neutral-900 bg-neutral-100 flex items-center">
                {formatBRL(totalCalculatedCost)}
              </div>
            </div>
          </div>
        </div>

        {/* Observações Operacionais */}
        <div>
          <label className="block text-neutral-700 font-medium mb-1">Observações Operacionais</label>
          <textarea
            rows={2}
            disabled={isSubmitting}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-[#FF5100] resize-none"
          />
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
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2 text-xs font-bold text-white bg-[#FF5100] hover:bg-[#E84900] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Salvando...</span>
            </>
          ) : (
            <span>Salvar Alterações</span>
          )}
        </button>
      </div>
    </form>
  );
};

export default EditarManutencaoModal;
