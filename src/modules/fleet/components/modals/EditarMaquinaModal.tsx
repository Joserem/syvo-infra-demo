import React, { useState } from 'react';
import { Truck, X, Loader2, AlertCircle } from 'lucide-react';
import { Machine } from '@/shared/types';

interface EditarMaquinaModalProps {
  machine: Machine;
  onClose: () => void;
  onSubmit: (id: string, updates: any) => Promise<{ success: boolean; message?: string }> | void;
}

interface FormState {
  name: string;
  type: string;
  brand: string;
  model: string;
  year: number | string;
  serialNumber: string;
  chassi: string;
  licensePlate: string;
  hourlyRateBrl: number | string;
  fuelType: string;
  powerHp: number | string;
  operatingWeightTon: number | string;
  bucketCapacityM3: number | string;
  acquisitionDate: string;
  notes: string;
}

export const EditarMaquinaModal: React.FC<EditarMaquinaModalProps> = ({ machine, onClose, onSubmit }) => {
  const [form, setForm] = useState<FormState>({
    name: machine.name || '',
    type: machine.type || machine.category || 'Escavadeira Hidráulica',
    brand: machine.brand || '',
    model: machine.model || '',
    year: machine.year ?? '',
    serialNumber: machine.serialNumber || '',
    chassi: machine.chassi || '',
    licensePlate: machine.licensePlate || '',
    hourlyRateBrl: machine.hourlyRateBrl ?? machine.hourlyRate ?? '',
    fuelType: machine.fuelType || '',
    powerHp: machine.powerHp ?? '',
    operatingWeightTon: machine.operatingWeightTon ?? '',
    bucketCapacityM3: machine.bucketCapacityM3 ?? '',
    acquisitionDate: machine.acquisitionDate ? machine.acquisitionDate.split('T')[0] : '',
    notes: machine.notes || ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!form.name.trim()) {
      setErrorMessage('O nome comercial do equipamento é obrigatório.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        brand: form.brand.trim() || undefined,
        model: form.model.trim() || undefined,
        year: form.year !== '' ? Number(form.year) : undefined,
        serialNumber: form.serialNumber.trim() || undefined,
        chassi: form.chassi.trim() || undefined,
        licensePlate: form.licensePlate.trim().toUpperCase() || undefined,
        hourlyRateBrl: form.hourlyRateBrl !== '' ? Number(form.hourlyRateBrl) : undefined,
        fuelType: form.fuelType.trim() || undefined,
        powerHp: form.powerHp !== '' ? Number(form.powerHp) : undefined,
        operatingWeightTon: form.operatingWeightTon !== '' ? Number(form.operatingWeightTon) : undefined,
        bucketCapacityM3: form.bucketCapacityM3 !== '' ? Number(form.bucketCapacityM3) : undefined,
        acquisitionDate: form.acquisitionDate || undefined,
        notes: form.notes.trim() || undefined
      };

      const result = await onSubmit(machine.id, payload);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao atualizar equipamento no servidor.');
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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Editar Equipamento</h3>
            <p className="text-xs text-neutral-500 font-mono">
              Código: <strong>{machine.code}</strong> • ID: {machine.id.slice(0, 8)}...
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
              <strong>Não foi possível salvar:</strong> {errorMessage}
            </div>
          </div>
        )}

        {/* 1. Dados Básicos */}
        <div>
          <h4 className="text-xs font-semibold text-neutral-900 uppercase tracking-wider mb-3 pb-1 border-b border-neutral-100">
            1. Dados do Equipamento
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-neutral-600 font-medium mb-1">Nome Comercial *</label>
              <input 
                required
                type="text" 
                value={form.name} 
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-900 focus:border-orange-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Tipo de Máquina *</label>
              <select 
                value={form.type} 
                onChange={e => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-900 bg-white"
              >
                <option value="Escavadeira Hidráulica">Escavadeira Hidráulica</option>
                <option value="Retroescavadeira">Retroescavadeira</option>
                <option value="Pá Carregadeira">Pá Carregadeira</option>
                <option value="Motoniveladora">Motoniveladora</option>
                <option value="Rolo Compactador">Rolo Compactador</option>
                <option value="Trator de Esteira">Trator de Esteira</option>
                <option value="Mini Escavadeira">Mini Escavadeira</option>
                <option value="Caminhão Basculante">Caminhão Basculante</option>
                <option value="Caminhão Pipa">Caminhão Pipa</option>
                <option value="Outro">Outro Equipamento</option>
              </select>
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Fabricante / Marca</label>
              <input 
                type="text" 
                placeholder="Ex.: Caterpillar"
                value={form.brand} 
                onChange={e => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Modelo Exato</label>
              <input 
                type="text" 
                placeholder="Não informado"
                value={form.model} 
                onChange={e => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Ano de Fabricação</label>
              <input 
                type="number" 
                min={1970}
                max={2035}
                value={form.year} 
                onChange={e => setForm({ ...form, year: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Número de Série</label>
              <input 
                type="text" 
                value={form.serialNumber} 
                onChange={e => setForm({ ...form, serialNumber: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Chassi</label>
              <input 
                type="text" 
                value={form.chassi} 
                onChange={e => setForm({ ...form, chassi: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Placa (se aplicável)</label>
              <input 
                type="text" 
                value={form.licensePlate} 
                onChange={e => setForm({ ...form, licensePlate: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono uppercase"
              />
            </div>
          </div>
        </div>

        {/* 2. Locação e Tarifas */}
        <div>
          <h4 className="text-xs font-semibold text-neutral-900 uppercase tracking-wider mb-3 pb-1 border-b border-neutral-100">
            2. Locação & Comercial
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Tarifa de Locação de Referência (R$/hora)</label>
              <input 
                type="number" 
                value={form.hourlyRateBrl} 
                onChange={e => setForm({ ...form, hourlyRateBrl: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Data de Aquisição</label>
              <input 
                type="date" 
                value={form.acquisitionDate} 
                onChange={e => setForm({ ...form, acquisitionDate: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
          </div>
        </div>

        {/* 3. Especificações Técnicas */}
        <div>
          <h4 className="text-xs font-semibold text-neutral-900 uppercase tracking-wider mb-3 pb-1 border-b border-neutral-100">
            3. Especificações Técnicas
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Combustível</label>
              <input 
                type="text" 
                value={form.fuelType} 
                onChange={e => setForm({ ...form, fuelType: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Potência (cv / HP)</label>
              <input 
                type="number" 
                value={form.powerHp} 
                onChange={e => setForm({ ...form, powerHp: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Peso Operacional (t)</label>
              <input 
                type="number" 
                step="0.1"
                value={form.operatingWeightTon} 
                onChange={e => setForm({ ...form, operatingWeightTon: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Capacidade Caçamba (m³)</label>
              <input 
                type="number" 
                step="0.05"
                value={form.bucketCapacityM3} 
                onChange={e => setForm({ ...form, bucketCapacityM3: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-neutral-600 font-medium mb-1">Observações Técnicas / Cadastro</label>
              <input 
                type="text" 
                value={form.notes} 
                onChange={e => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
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
              <span>Salvando Alterações...</span>
            </>
          ) : (
            <span>Salvar Alterações</span>
          )}
        </button>
      </div>
    </form>
  );
};

export default EditarMaquinaModal;
