import React, { useState } from 'react';
import { Truck, X, Loader2, AlertCircle, CheckCircle2, MapPin } from 'lucide-react';
import { LocationType, MachineStatus } from '@/shared/types';
import { allocationsApi, MachineAllocationDetail } from '@/shared/services/api/allocationsApi';

interface DesmobilizarMaquinaModalProps {
  allocation: MachineAllocationDetail;
  onClose: () => void;
  onSuccess: () => void;
}

export const DesmobilizarMaquinaModal: React.FC<DesmobilizarMaquinaModalProps> = ({
  allocation,
  onClose,
  onSuccess,
}) => {
  const [hasSpecificLocation, setHasSpecificLocation] = useState(false);
  const [locationType, setLocationType] = useState<LocationType>('galpao');
  const [locationName, setLocationName] = useState('');
  const [targetStatus, setTargetStatus] = useState<MachineStatus>('disponivel');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLocationTypeChange = (newType: LocationType) => {
    setLocationType(newType);
    if (newType === 'oficina') {
      setTargetStatus('manutencao');
    } else if (targetStatus === 'manutencao') {
      setTargetStatus('disponivel');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await allocationsApi.demobilizeMachine(allocation.id, {
        locationType: hasSpecificLocation ? locationType : undefined,
        locationName: hasSpecificLocation && locationName.trim() ? locationName.trim() : undefined,
        targetStatus,
        notes: notes.trim(),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao desmobilizar máquina da obra.');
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
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900">Desmobilizar Equipamento</h2>
              <p className="text-xs text-neutral-500">
                {allocation.machineCode} — {allocation.machineName}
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

          {/* Resumo da Alocação Atual */}
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200/60 space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-neutral-500">Obra Atual:</span>
              <strong className="text-neutral-900">{allocation.projectCode} — {allocation.projectName}</strong>
            </div>
            {allocation.activeOperator && (
              <div className="flex items-center justify-between pt-1 border-t border-neutral-200/40">
                <span className="text-neutral-500">Operador Vinculado:</span>
                <span className="font-semibold text-neutral-800">
                  {allocation.activeOperator.memberName || allocation.activeOperator.name || 'Sem operador designado'}
                </span>
              </div>
            )}
            <p className="text-[11px] text-amber-700 bg-amber-50/60 p-2 rounded-lg mt-2 border border-amber-200/50">
              Ao desmobilizar, a vinculação de operador será automaticamente encerrada e o histórico preservado.
            </p>
          </div>

          {/* Opção de Localização de Destino */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-neutral-800">
                Destino Físico do Equipamento
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-600">
                <input
                  type="checkbox"
                  checked={hasSpecificLocation}
                  onChange={(e) => setHasSpecificLocation(e.target.checked)}
                  className="rounded text-orange-600 focus:ring-orange-500 w-3.5 h-3.5"
                />
                <span>Informar localização específica</span>
              </label>
            </div>

            {hasSpecificLocation ? (
              <div className="space-y-3 p-3.5 bg-neutral-50/70 rounded-xl border border-neutral-200/70 animate-in fade-in">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-neutral-600 block">Tipo de Local</label>
                    <select
                      value={locationType}
                      onChange={(e) => handleLocationTypeChange(e.target.value as LocationType)}
                      className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 font-medium"
                    >
                      <option value="galpao">Galpão / Pátio</option>
                      <option value="oficina">Oficina Mecânica</option>
                      <option value="terceiros">Terceiros</option>
                      <option value="outro">Outro Local</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-neutral-600 block">Nome / Identificação</label>
                    <input
                      type="text"
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      placeholder="Ex: Pátio Central, Oficina GB..."
                      className="w-full px-2.5 py-2 text-xs bg-white border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 placeholder:text-neutral-400"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-neutral-50 rounded-xl text-neutral-500 text-xs flex items-center gap-2 border border-neutral-200/50">
                <MapPin className="w-4 h-4 text-neutral-400 shrink-0" />
                <span>Localização será registrada como <strong>Não informada</strong>.</span>
              </div>
            )}
          </div>

          {/* Status Operacional pós-desmobilização */}
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-bold text-neutral-800 block">
              Condição Operacional da Máquina
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label 
                className={`p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer transition-all ${
                  targetStatus === 'disponivel'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                    : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                }`}
              >
                <input
                  type="radio"
                  name="targetStatus"
                  value="disponivel"
                  checked={targetStatus === 'disponivel'}
                  onChange={() => setTargetStatus('disponivel')}
                  className="text-emerald-600 focus:ring-emerald-500"
                />
                <span>Apta / Disponível</span>
              </label>

              <label 
                className={`p-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 cursor-pointer transition-all ${
                  targetStatus === 'manutencao'
                    ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                    : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                }`}
              >
                <input
                  type="radio"
                  name="targetStatus"
                  value="manutencao"
                  checked={targetStatus === 'manutencao'}
                  onChange={() => setTargetStatus('manutencao')}
                  className="text-amber-600 focus:ring-amber-500"
                />
                <span>Em Manutenção</span>
              </label>
            </div>
          </div>

          {/* Observações */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-neutral-800 block">
              Observações de Desmobilização
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Fim das atividades no canteiro, encaminhada para revisão periódica..."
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
                  <span>Confirmar Desmobilização</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
