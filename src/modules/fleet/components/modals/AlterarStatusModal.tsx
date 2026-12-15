import React, { useState } from 'react';
import { RefreshCw, X, Loader2, AlertCircle } from 'lucide-react';
import { Machine, MachineStatus, LocationType } from '@/shared/types';
import { getMachineStatusBadge } from '@/shared/utils/formatters';

interface AlterarStatusModalProps {
  machine: Machine;
  onClose: () => void;
  onSubmit: (id: string, updates: any) => Promise<{ success: boolean; message?: string }> | void;
}

export const AlterarStatusModal: React.FC<AlterarStatusModalProps> = ({ machine, onClose, onSubmit }) => {
  const [status, setStatus] = useState<MachineStatus>(machine.status);
  const [locationType, setLocationType] = useState<LocationType>(machine.locationType || 'galpao');
  const [locationName, setLocationName] = useState(machine.locationName || 'Galpão GB Locações (Matriz)');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!locationName.trim()) {
      setErrorMessage('O nome da localização atual deve ser informado.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        status,
        locationType,
        locationName: locationName.trim()
      };

      const result = await onSubmit(machine.id, payload);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao atualizar status no servidor.');
          setIsSubmitting(false);
          return;
        }
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro inesperado ao conectar com a API.');
      setIsSubmitting(false);
    }
  };

  const currentBadge = getMachineStatusBadge(machine.status);
  const targetBadge = getMachineStatusBadge(status);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Alterar Status Operacional</h3>
            <p className="text-xs text-neutral-500 font-mono">
              {machine.code} • {machine.name}
            </p>
          </div>
        </div>
        <button 
          type="button" 
          onClick={onClose} 
          disabled={isSubmitting}
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-neutral-700">
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <strong>Não foi possível alterar o status:</strong> {errorMessage}
            </div>
          </div>
        )}

        {/* Status Atual vs Novo Status */}
        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] text-neutral-400 block font-medium">Status Atual</span>
            <div className="mt-1">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${currentBadge.bg}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${currentBadge.dot}`} />
                {currentBadge.label}
              </span>
            </div>
          </div>

          <span className="text-neutral-400 font-bold text-sm">→</span>

          <div>
            <span className="text-[11px] text-neutral-400 block font-medium">Novo Status Selecionado</span>
            <div className="mt-1">
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${targetBadge.bg}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${targetBadge.dot}`} />
                {targetBadge.label}
              </span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-neutral-600 font-medium mb-1">Selecionar Novo Status Operacional *</label>
          <select 
            value={status} 
            onChange={e => {
              const newStatus = e.target.value as MachineStatus;
              setStatus(newStatus);
              if (newStatus === 'manutencao') {
                setLocationType('oficina');
                setLocationName('Oficina Mecânica Central');
              } else if (newStatus === 'disponivel') {
              } else if (newStatus === 'nao_informado') {
                setLocationType('outro');
                setLocationName('Não informada');
              }
            }}
            className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium text-neutral-900"
          >
            <option value="nao_informado">Não Informado (Aguardando Vistoria Inicial)</option>
            <option value="disponivel">Disponível (Liberado para locação no pátio)</option>
            <option value="operando">Operando (Em atividade na obra)</option>
            <option value="manutencao">Em Manutenção (Oficina / Reparos)</option>
            <option value="reservada">Reservada (Aguardando mobilização)</option>
            <option value="inativa">Inativa (Fora de operação temporária)</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Tipo de Localização Atual *</label>
            <select 
              value={locationType} 
              onChange={e => {
                const lt = e.target.value as LocationType;
                setLocationType(lt);
                if (lt === 'galpao') setLocationName('Galpão GB Locações (Matriz)');
                if (lt === 'oficina') setLocationName('Oficina Mecânica Central');
              }}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium text-neutral-900"
            >
              <option value="galpao">Galpão / Matriz</option>
              <option value="projeto">Obra / Canteiro</option>
              <option value="oficina">Oficina Mecânica</option>
              <option value="terceiros">Terceiros / Parceria</option>
              <option value="outro">Outro Local</option>
            </select>
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Nome do Local Atual *</label>
            <input 
              type="text" 
              required
              value={locationName} 
              onChange={e => setLocationName(e.target.value)}
              placeholder="Ex: Galpão GB Locações (Matriz)"
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 hover:bg-neutral-200/60 rounded-lg transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Atualizando Status...</span>
            </>
          ) : (
            <span>Confirmar Alteração</span>
          )}
        </button>
      </div>
    </form>
  );
};

export default AlterarStatusModal;
