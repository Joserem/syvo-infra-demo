import React, { useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import { LocationType } from '@/shared/types';

interface MovimentarMaquinaModalProps {
  onClose: () => void;
  onSubmit: (machineId: string, destType: LocationType, destName: string, projectId?: string, operatorId?: string, notes?: string) => void;
  machines: any[];
  projects: any[];
  team: any[];
  defaultMachineId?: string;
}

export const MovimentarMaquinaModal: React.FC<MovimentarMaquinaModalProps> = ({
  onClose,
  onSubmit,
  machines,
  projects,
  team,
  defaultMachineId,
}) => {
  const [machineId, setMachineId] = useState(defaultMachineId || (machines[0]?.id || ''));
  const selectedMachine = machines.find(m => m.id === machineId);

  const [destType, setDestType] = useState<LocationType>('projeto');
  const [projectId, setProjectId] = useState(projects[0]?.id || '');
  const [customDestName, setCustomDestName] = useState('Galpão SYVO Infra (Matriz)');
  const [operatorId, setOperatorId] = useState(selectedMachine?.currentOperatorId || '');
  const [notes, setNotes] = useState('Transferência com prancha transportadora');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!machineId) return;

    let finalDestName = customDestName;
    if (destType === 'projeto') {
      const p = projects.find(item => item.id === projectId);
      finalDestName = p ? p.name : 'Projeto';
    } else if (destType === 'galpao') {
      finalDestName = 'Galpão SYVO Infra (Matriz)';
    } else if (destType === 'oficina') {
      finalDestName = 'Oficina Central SYVO';
    }

    onSubmit(machineId, destType, finalDestName, destType === 'projeto' ? projectId : undefined, operatorId, notes);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-neutral-100 text-neutral-800">
            <ArrowLeftRight className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Movimentar / Transferir Equipamento</h3>
            <p className="text-xs text-neutral-500">Transfira máquinas entre galpão, frentes de obra ou oficinas</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        <div>
          <label className="block text-neutral-600 font-medium mb-1">Máquina a Movimentar *</label>
          <select 
            required
            value={machineId} 
            onChange={e => setMachineId(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold bg-white text-neutral-900"
          >
            {machines.map(m => (
              <option key={m.id} value={m.id}>
                {m.code} - {m.name} (Atual: {m.locationName})
              </option>
            ))}
          </select>
        </div>

        {selectedMachine && (
          <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg flex items-center justify-between text-xs">
            <div>
              <span className="text-neutral-500">Origem Atual:</span>
              <p className="font-semibold text-neutral-900">{selectedMachine.locationName}</p>
            </div>
            <div>
              <span className="text-neutral-500">Status Operacional:</span>
              <p className="font-semibold text-neutral-900 capitalize">{selectedMachine.status}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Tipo de Destino *</label>
            <select 
              value={destType} 
              onChange={e => setDestType(e.target.value as LocationType)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium"
            >
              <option value="projeto">Obra / Projeto Ativo</option>
              <option value="galpao">Galpão Central / Pátio SYVO</option>
              <option value="oficina">Oficina Mecânica Interna / Externa</option>
              <option value="terceiros">Terceiros / Outros</option>
            </select>
          </div>

          {destType === 'projeto' ? (
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Projeto Destino *</label>
              <select 
                value={projectId} 
                onChange={e => setProjectId(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-semibold text-neutral-900"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.client})</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Nome do Destino</label>
              <input 
                type="text" 
                value={customDestName}
                onChange={e => setCustomDestName(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-neutral-600 font-medium mb-1">Operador Designado</label>
            <select 
              value={operatorId} 
              onChange={e => setOperatorId(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white"
            >
              <option value="">Manter atual ou nenhum</option>
              {team.map(t => (
                <option key={t.id} value={t.id}>{t.name} ({t.role})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-neutral-600 font-medium mb-1">Transporte / Prancha</label>
            <input 
              type="text" 
              placeholder="Prancha TransMáquinas / Rodando"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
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
          className="px-5 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 rounded-lg transition-colors shadow-xs"
        >
          Salvar Movimentação
        </button>
      </div>
    </form>
  );
};
