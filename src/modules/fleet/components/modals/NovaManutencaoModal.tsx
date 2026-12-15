import React, { useState } from 'react';
import { Wrench, X, ShieldAlert, CheckCircle2, Clock, AlertTriangle, FileText, Info } from 'lucide-react';
import { MaintenanceType, MaintenanceStatus } from '@/shared/types';
import { CurrencyInput } from '@/shared/components/inputs/CurrencyInput';
import { formatBRL } from '@/shared/utils/currencyMask';

interface NovaManutencaoModalProps {
  onClose: () => void;
  onSubmit: (data: any) => Promise<{ success: boolean; message?: string }> | void;
  machines: any[];
  projects?: any[];
  defaultMachineId?: string;
}

export const NovaManutencaoModal: React.FC<NovaManutencaoModalProps> = ({
  onClose,
  onSubmit,
  machines,
  defaultMachineId,
}) => {
  const [machineId, setMachineId] = useState(defaultMachineId || (machines[0]?.id || ''));
  const selectedMachine = machines.find(m => m.id === machineId);

  const [type, setType] = useState<MaintenanceType>('preventiva');
  const [status, setStatus] = useState<MaintenanceStatus>('em_andamento');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().split('T')[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [workshopSupplier, setWorkshopSupplier] = useState('Oficina Central SYVO');
  const [responsibleTechnician, setResponsibleTechnician] = useState('');
  const [requiresMachineStop, setRequiresMachineStop] = useState(true);
  const [partsCost, setPartsCost] = useState<number | undefined>(undefined);
  const [laborCost, setLaborCost] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const totalCalculatedCost = (partsCost || 0) + (laborCost || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!machineId) {
      setErrorMessage('Por favor, selecione um equipamento.');
      return;
    }

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMessage('Por favor, informe a descrição do serviço / motivo.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        machineId,
        machineName: selectedMachine?.name,
        maintenanceType: type,
        type,
        title: cleanTitle,
        description: description.trim() || cleanTitle,
        scheduledDate,
        dateScheduled: scheduledDate,
        serviceDate: scheduledDate,
        status,
        requiresMachineStop,
        workshopName: workshopSupplier.trim() || undefined,
        workshopSupplier: workshopSupplier.trim() || undefined,
        responsibleName: responsibleTechnician.trim() || undefined,
        responsibleTechnician: responsibleTechnician.trim() || undefined,
        partsCost: partsCost || 0,
        laborCost: laborCost || 0,
        totalCost: totalCalculatedCost,
        notes: notes.trim() || undefined,
        projectIdCharged: selectedMachine?.projectId || undefined
      };

      const result = await onSubmit(payload);
      if (result && typeof result === 'object' && !result.success) {
        setErrorMessage(result.message || 'Erro ao registrar manutenção.');
        setIsSubmitting(false);
        return;
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro ao registrar ordem de serviço.');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-white">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#f0f5f7] text-[#354b60]">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Registrar Manutenção</h3>
            <p className="text-xs text-neutral-500">Abertura oficial de Ordem de Serviço (OS)</p>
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
              <p className="font-bold text-xs">Não foi possível registrar a manutenção</p>
              <p className="text-[11px] text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Info do Código OS */}
        <div className="flex items-center justify-between text-[11px] text-neutral-600 bg-neutral-50 px-3.5 py-2.5 rounded-xl border border-neutral-200/80">
          <div className="flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <span>Código da Ordem de Serviço:</span>
          </div>
          <span className="font-mono font-bold text-[#354b60] bg-white px-2 py-0.5 rounded border border-neutral-200">
            Gerado automaticamente pelo servidor (OS-AAAA-XXX)
          </span>
        </div>

        {/* Máquina e Tipo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-neutral-700 font-bold mb-1">Equipamento / Máquina *</label>
            <select
              required
              value={machineId}
              onChange={e => setMachineId(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs bg-white font-semibold text-neutral-900 outline-none focus:border-[#000819]"
            >
              <option value="">Selecione o equipamento...</option>
              {machines.map(m => (
                <option key={m.id} value={m.id}>
                  {m.code} - {m.name} ({m.status === 'operando' ? 'Em Obra' : m.status === 'disponivel' ? 'Disponível' : m.status === 'manutencao' ? 'Em Manutenção' : m.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-neutral-700 font-bold mb-1">Tipo de Manutenção *</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setType('preventiva')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  type === 'preventiva'
                    ? 'border-blue-600 bg-blue-50 text-blue-700 ring-2 ring-blue-600/20'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                }`}
              >
                Preventiva
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setType('corretiva')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  type === 'corretiva'
                    ? 'border-rose-600 bg-rose-50 text-rose-700 ring-2 ring-rose-600/20'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                }`}
              >
                Corretiva
              </button>
            </div>
          </div>
        </div>

        {/* Título / Descrição Rápida */}
        <div>
          <label className="block text-neutral-700 font-bold mb-1">Título do Serviço / Motivo *</label>
          <input
            required
            type="text"
            disabled={isSubmitting}
            placeholder={type === 'preventiva' ? 'Ex: Troca de óleo motor, filtros de combustível e revisão de 500h' : 'Ex: Reparo no cilindro hidráulico da lâmina / vazamento de óleo'}
            value={title}
            onChange={e => {
              setTitle(e.target.value);
              if (!description) setDescription(e.target.value);
            }}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-900 outline-none focus:border-[#000819]"
          />
        </div>

        {/* Descrição Detalhada */}
        <div>
          <label className="block text-neutral-700 font-medium mb-1">Descrição / Sintomas Detalhados (Opcional)</label>
          <textarea
            rows={2}
            disabled={isSubmitting}
            placeholder="Detalhes adicionais sobre o problema identificado ou roteiro da manutenção preventiva..."
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-[#000819] resize-none"
          />
        </div>

        {/* Status Inicial da OS */}
        <div>
          <label className="block text-neutral-700 font-bold mb-1">Status Inicial da OS *</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setStatus('pendente')}
              className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                status === 'pendente'
                  ? 'border-neutral-800 bg-neutral-100 text-neutral-900 font-bold ring-2 ring-neutral-800/10'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
              }`}
            >
              <Clock className="w-4 h-4 text-neutral-500" />
              <span>Pendente (Programada)</span>
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setStatus('em_andamento')}
              className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                status === 'em_andamento'
                  ? 'border-amber-600 bg-amber-50 text-amber-800 font-bold ring-2 ring-amber-600/20'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
              }`}
            >
              <Wrench className="w-4 h-4 text-amber-600" />
              <span>Em Andamento (Início Imediato)</span>
            </button>
          </div>
        </div>

        {/* Parada Operacional */}
        <div className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/60 space-y-2">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={requiresMachineStop}
              onChange={e => setRequiresMachineStop(e.target.checked)}
              disabled={isSubmitting}
              className="w-4 h-4 text-[#354b60] rounded border-neutral-300 focus:ring-[#354b60]"
            />
            <span className="font-bold text-neutral-900 text-xs">Exige Parada Operacional do Equipamento</span>
          </label>
          {requiresMachineStop ? (
            <p className="text-[11px] text-amber-700 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>A máquina será marcada como "Em Manutenção" na frota enquanto a OS estiver aberta, impedindo novas mobilizações indevidas.</span>
            </p>
          ) : (
            <p className="text-[11px] text-neutral-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span>Manutenção rápida ou inspeção in loco sem necessidade de interrupção operacional.</span>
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
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-semibold outline-none focus:border-[#000819]"
            />
          </div>

          <div>
            <label className="block text-neutral-700 font-medium mb-1">Oficina / Fornecedor</label>
            <input
              type="text"
              disabled={isSubmitting}
              placeholder="Ex: Oficina Central SYVO"
              value={workshopSupplier}
              onChange={e => setWorkshopSupplier(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-[#000819]"
            />
          </div>

          <div>
            <label className="block text-neutral-700 font-medium mb-1">Mecânico / Responsável</label>
            <input
              type="text"
              disabled={isSubmitting}
              placeholder="Ex: Márcio Nogueira"
              value={responsibleTechnician}
              onChange={e => setResponsibleTechnician(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-[#000819]"
            />
          </div>
        </div>

        {/* Custos com Máscara Monetária BRL */}
        <div className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50 space-y-3">
          <p className="text-[11px] font-bold text-neutral-700 uppercase tracking-wider">Custos Estimados / Registrados</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Peças / Materiais (R$)</label>
              <CurrencyInput
                value={partsCost}
                onChange={setPartsCost}
                disabled={isSubmitting}
                placeholder="R$ 0,00"
                className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-bold text-neutral-900 bg-white outline-none focus:border-[#000819]"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Mão de Obra (R$)</label>
              <CurrencyInput
                value={laborCost}
                onChange={setLaborCost}
                disabled={isSubmitting}
                placeholder="R$ 0,00"
                className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-bold text-neutral-900 bg-white outline-none focus:border-[#000819]"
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
          <label className="block text-neutral-700 font-medium mb-1">Observações Operacionais (Opcional)</label>
          <textarea
            rows={2}
            disabled={isSubmitting}
            placeholder="Detalhes adicionais sobre garantias, peças sobressalentes ou recomendações de uso..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium outline-none focus:border-[#000819] resize-none"
          />
        </div>

        {/* Comprovantes Digitais - Desabilitado nesta fase sem simular envio */}
        <div className="p-3.5 rounded-xl border border-dashed border-neutral-300 bg-neutral-50/80 text-neutral-500 text-xs flex items-center gap-3">
          <FileText className="w-5 h-5 text-neutral-400 shrink-0" />
          <div className="flex-1">
            <span className="font-semibold text-neutral-700 block text-[11px]">Comprovantes e Notas Fiscais:</span>
            <span className="text-[11px] text-neutral-500">
              A gestão e upload de notas fiscais, faturas e laudos técnicos serão integrados no módulo de <strong>Documentos & Laudos</strong>.
            </span>
          </div>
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
          className="px-5 py-2 text-xs font-bold text-white bg-[#000819] hover:bg-[#354b60] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Salvando OS...</span>
            </>
          ) : (
            <span>Salvar Manutenção</span>
          )}
        </button>
      </div>
    </form>
  );
};

export default NovaManutencaoModal;
