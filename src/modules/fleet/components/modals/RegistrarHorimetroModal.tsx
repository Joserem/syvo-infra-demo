import React, { useState } from 'react';
import { Clock, X } from 'lucide-react';

interface RegistrarHorimetroModalProps {
  onClose: () => void;
  onSubmit: (machineId: string, reading: number, date: string, operatorId?: string, notes?: string) => void;
  machines: any[];
  team: any[];
  defaultMachineId?: string;
}

export const RegistrarHorimetroModal: React.FC<RegistrarHorimetroModalProps> = ({
  onClose,
  onSubmit,
  machines,
  team,
  defaultMachineId,
}) => {
  const [machineId, setMachineId] = useState(defaultMachineId || (machines[0]?.id || ''));
  const selectedMachine = machines.find(m => m.id === machineId);
  const [reading, setReading] = useState(selectedMachine ? selectedMachine.currentHours + 8 : 100);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [operatorId, setOperatorId] = useState(selectedMachine?.currentOperatorId || '');
  const [notes, setNotes] = useState('Apontamento de final de expediente');

  const handleMachineChange = (id: string) => {
    setMachineId(id);
    const m = machines.find(item => item.id === id);
    if (m) {
      setReading(m.currentHours + 8);
      setOperatorId(m.currentOperatorId || '');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!machineId || reading < (selectedMachine?.currentHours || 0)) return;
    onSubmit(machineId, reading, date, operatorId, notes);
    onClose();
  };

  const delta = selectedMachine ? Math.max(0, reading - selectedMachine.currentHours) : 0;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Registrar Leitura de Horímetro</h3>
            <p className="text-xs text-neutral-500">Atualize as horas de operação e acompanhe o plano de manutenção</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        <div>
          <label className="block text-neutral-600 font-medium mb-1">Selecione o Equipamento *</label>
          <select 
            required
            value={machineId} 
            onChange={e => handleMachineChange(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold bg-white text-neutral-900"
          >
            {machines.map(m => (
              <option key={m.id} value={m.id}>
                {m.code} - {m.name} ({m.locationName} | Atual: {m.currentHours}h)
              </option>
            ))}
          </select>
        </div>

        {selectedMachine && (
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg flex items-center justify-between">
            <div>
              <p className="text-[11px] text-neutral-500">Leitura Anterior</p>
              <p className="text-base font-bold text-neutral-900 font-mono">{selectedMachine.currentHours}h</p>
            </div>
            <div>
              <p className="text-[11px] text-neutral-500">Próxima Revisão</p>
              <p className="text-base font-bold text-orange-600 font-mono">{selectedMachine.nextServiceEstimatedHours}h</p>
            </div>
            <div>
              <p className="text-[11px] text-neutral-500">Horas a Lançar</p>
              <p className="text-base font-bold text-emerald-600 font-mono">+{delta}h</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Nova Leitura do Horímetro (h) *</label>
            <input 
              required
              type="number" 
              min={selectedMachine?.currentHours || 0}
              value={reading} 
              onChange={e => setReading(Number(e.target.value))}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-bold text-neutral-900 focus:border-orange-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Data da Leitura *</label>
            <input 
              required
              type="date" 
              value={date} 
              onChange={e => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">Operador Responsável</label>
            <select 
              value={operatorId} 
              onChange={e => setOperatorId(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium"
            >
              <option value="">Selecione o operador...</option>
              {team.map(t => (
                <option key={t.id} value={t.id}>{t.name} ({t.role})</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">Observações da Frente de Serviço</label>
            <textarea 
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="px-5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors shadow-xs"
        >
          Confirmar Leitura
        </button>
      </div>
    </form>
  );
};
