import React, { useState } from 'react';
import { Truck, X, Loader2, AlertCircle, ChevronDown } from 'lucide-react';
import { LocationType, MachineStatus, Machine } from '@/shared/types';
import { motion, AnimatePresence } from 'motion/react';

interface NovaMaquinaModalProps {
  onClose: () => void;
  onSubmit: (data: any) => Promise<{ success: boolean; machine?: Machine; message?: string }> | void;
  projects?: any[];
  team?: any[];
}

export const NovaMaquinaModal: React.FC<NovaMaquinaModalProps> = ({ onClose, onSubmit }) => {
  // Seção 1 — Informações Principais
  const [form, setForm] = useState({
    code: '',
    type: 'Retroescavadeira',
    name: '',
    brand: '',
    model: '',

    // Seção 2 — Informações Complementares (Opcionais)
    year: '',
    serialNumber: '',
    chassi: '',
    licensePlate: '',
    locationType: 'outro' as LocationType,
    locationName: '',
    status: 'disponivel' as MachineStatus,
    hourlyRateBrl: '',
    fuelType: '',
    powerHp: '',
    operatingWeightTon: '',
    bucketCapacityM3: '',
    acquisitionDate: '', // Inicia vazio, nunca com data atual
    notes: ''
  });

  const [showComplementary, setShowComplementary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validações obrigatórias: apenas os 3 campos essenciais
    if (!form.code.trim()) {
      setErrorMessage('O código interno é obrigatório (ex: RET-01).');
      return;
    }
    if (!form.type.trim()) {
      setErrorMessage('O tipo de máquina é obrigatório.');
      return;
    }
    if (!form.name.trim()) {
      setErrorMessage('O nome da máquina é obrigatório (ex: Retroescavadeira Caterpillar 01).');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        type: form.type.trim(),
        name: form.name.trim(),
        brand: form.brand.trim() || undefined,
        model: form.model.trim() || undefined,
        year: form.year ? Number(form.year) : undefined,
        serialNumber: form.serialNumber.trim() || undefined,
        chassi: form.chassi.trim() || undefined,
        licensePlate: form.licensePlate.trim().toUpperCase() || undefined,
        status: form.status || 'disponivel',
        locationType: form.locationType,
        locationName: form.locationName.trim() || (form.locationType === 'galpao' ? 'Galpão Matriz' : 'Não informada'),
        hourlyRateBrl: form.hourlyRateBrl !== '' ? Number(form.hourlyRateBrl) : undefined,
        fuelType: form.fuelType.trim() || undefined,
        powerHp: form.powerHp !== '' ? Number(form.powerHp) : undefined,
        operatingWeightTon: form.operatingWeightTon !== '' ? Number(form.operatingWeightTon) : undefined,
        bucketCapacityM3: form.bucketCapacityM3 !== '' ? Number(form.bucketCapacityM3) : undefined,
        acquisitionDate: form.acquisitionDate || undefined,
        notes: form.notes.trim() || undefined
      };

      const result = await onSubmit(payload);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao cadastrar equipamento no servidor.');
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
      {/* Header do Modal */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Cadastrar Nova Máquina</h3>
            <p className="text-xs text-neutral-500">Adicione um equipamento ao inventário da GB Locações.</p>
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

      {/* Conteúdo com rolagem suave quando expandido */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <strong>Não foi possível salvar:</strong> {errorMessage}
            </div>
          </div>
        )}

        {/* SEÇÃO 1 — INFORMAÇÕES PRINCIPAIS (Sempre Visíveis) */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between pb-1.5 border-b border-neutral-100">
            <h4 className="text-xs font-semibold text-neutral-900 uppercase tracking-wider">
              1. Informações Principais
            </h4>
            <span className="text-[11px] text-neutral-400 font-medium">
              * Campos obrigatórios
            </span>
          </div>

          {/* Primeira linha — duas colunas: Código Interno * | Tipo de Máquina * */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-700 font-semibold mb-1">
                Código Interno *
              </label>
              <input 
                required
                type="text" 
                placeholder="Ex.: RET-01"
                value={form.code} 
                onChange={e => setForm({ ...form, code: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono font-bold text-neutral-900 focus:border-orange-500 outline-none uppercase"
              />
            </div>
            <div>
              <label className="block text-neutral-700 font-semibold mb-1">
                Tipo de Máquina *
              </label>
              <select 
                value={form.type} 
                onChange={e => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-900 bg-white focus:border-orange-500 outline-none"
              >
                <option value="Retroescavadeira">Retroescavadeira</option>
                <option value="Escavadeira Hidráulica">Escavadeira Hidráulica</option>
                <option value="Mini Escavadeira">Mini Escavadeira</option>
                <option value="Minicarregadeira">Minicarregadeira</option>
                <option value="Pá Carregadeira">Pá Carregadeira</option>
                <option value="Motoniveladora">Motoniveladora</option>
                <option value="Rolo Compactador">Rolo Compactador</option>
                <option value="Trator de Esteira">Trator de Esteira</option>
                <option value="Caminhão Basculante">Caminhão Basculante</option>
                <option value="Caminhão Pipa">Caminhão Pipa</option>
                <option value="Outro Equipamento">Outro Equipamento</option>
              </select>
            </div>
          </div>

          {/* Segunda linha — largura completa: Nome da Máquina * */}
          <div>
            <label className="block text-neutral-700 font-semibold mb-1">
              Nome da Máquina *
            </label>
            <input 
              required
              type="text" 
              placeholder="Ex.: Retroescavadeira Caterpillar 01"
              value={form.name} 
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-900 focus:border-orange-500 outline-none"
            />
          </div>

          {/* Terceira linha — duas colunas: Marca (opcional) | Modelo (opcional) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1">
                Marca <span className="text-[11px] text-neutral-400 font-normal">(Opcional)</span>
              </label>
              <input 
                type="text" 
                placeholder="Ex.: Caterpillar, JCB..."
                value={form.brand} 
                onChange={e => setForm({ ...form, brand: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 focus:border-orange-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1">
                Modelo <span className="text-[11px] text-neutral-400 font-normal">(Opcional)</span>
              </label>
              <input 
                type="text" 
                placeholder="Não informado"
                value={form.model} 
                onChange={e => setForm({ ...form, model: e.target.value })}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 focus:border-orange-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* SEÇÃO 2 — INFORMAÇÕES COMPLEMENTARES (Accordion expansível, inicialmente fechado) */}
        <div className="pt-2 border-t border-neutral-200/80">
          <button
            type="button"
            onClick={() => setShowComplementary(prev => !prev)}
            className="w-full py-2.5 px-3 rounded-lg bg-neutral-50 hover:bg-neutral-100/80 border border-neutral-200/80 flex items-center justify-between text-xs font-semibold text-neutral-800 transition-colors cursor-pointer group"
          >
            <span className="flex items-center gap-2">
              <span className="text-orange-600 font-bold">•</span>
              <span>Informações Complementares (Opcional)</span>
            </span>
            <div className="flex items-center gap-1.5 text-neutral-400 group-hover:text-neutral-700">
              <span className="text-[11px] font-normal">
                {showComplementary ? 'Recolher' : 'Expandir campos'}
              </span>
              <ChevronDown 
                className={`w-4 h-4 transition-transform duration-200 ${showComplementary ? 'rotate-180' : ''}`} 
              />
            </div>
          </button>

          <AnimatePresence initial={false}>
            {showComplementary && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeInOut' }}
                className="overflow-hidden"
              >
                <div className="pt-4 space-y-4 text-xs">
                  {/* Grupo 1: Identificação adicional */}
                  <div className="p-3.5 rounded-xl bg-neutral-50/70 border border-neutral-200/70 space-y-3">
                    <h5 className="font-semibold text-neutral-800 uppercase tracking-wider text-[11px]">
                      Identificação Adicional
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Ano de Fabricação</label>
                        <input 
                          type="number" 
                          min={1970}
                          max={2100}
                          placeholder="Ex: 2024"
                          value={form.year} 
                          onChange={e => setForm({ ...form, year: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Número de Série</label>
                        <input 
                          type="text" 
                          placeholder="Nº de Série"
                          value={form.serialNumber} 
                          onChange={e => setForm({ ...form, serialNumber: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Chassi</label>
                        <input 
                          type="text" 
                          placeholder="Chassi"
                          value={form.chassi} 
                          onChange={e => setForm({ ...form, chassi: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs font-mono uppercase bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Placa</label>
                        <input 
                          type="text" 
                          placeholder="ABC-1234"
                          value={form.licensePlate} 
                          onChange={e => setForm({ ...form, licensePlate: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs font-mono uppercase bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Grupo 2: Operação e localização */}
                  <div className="p-3.5 rounded-xl bg-neutral-50/70 border border-neutral-200/70 space-y-3">
                    <h5 className="font-semibold text-neutral-800 uppercase tracking-wider text-[11px]">
                      Operação & Localização
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Localização Atual</label>
                        <select 
                          value={form.locationType} 
                          onChange={e => setForm({ ...form, locationType: e.target.value as LocationType })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white font-medium"
                        >
                          <option value="outro">Outro Local / A Definir</option>
                          <option value="galpao">Galpão Matriz GB</option>
                          <option value="projeto">Obra / Projeto</option>
                          <option value="oficina">Oficina Mecânica</option>
                          <option value="terceiros">Em Terceiros</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Nome do Local / Pátio</label>
                        <input 
                          type="text" 
                          placeholder="Não informado"
                          value={form.locationName} 
                          onChange={e => setForm({ ...form, locationName: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Status Operacional Inicial</label>
                        <select 
                          value={form.status} 
                          onChange={e => setForm({ ...form, status: e.target.value as MachineStatus })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white font-medium"
                        >
                          <option value="disponivel">Disponível no Pátio (Padrão)</option>
                          <option value="operando">Operando em Obra</option>
                          <option value="manutencao">Em Manutenção</option>
                          <option value="reservada">Reservada</option>
                          <option value="inativa">Inativa</option>
                          <option value="nao_informado">Não Informado (Aguardando Vistoria)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Grupo 3: Informações comerciais */}
                  <div className="p-3.5 rounded-xl bg-neutral-50/70 border border-neutral-200/70 space-y-3">
                    <h5 className="font-semibold text-neutral-800 uppercase tracking-wider text-[11px]">
                      Informações Comerciais
                    </h5>
                    <div className="max-w-xs">
                      <label className="block text-neutral-600 font-medium mb-1">
                        Tarifa de Locação de Referência (R$/hora)
                      </label>
                      <input 
                        type="number" 
                        placeholder="Sob consulta (ex: 200)"
                        value={form.hourlyRateBrl} 
                        onChange={e => setForm({ ...form, hourlyRateBrl: e.target.value })}
                        className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs font-semibold bg-white"
                      />
                    </div>
                  </div>

                  {/* Grupo 4: Especificações técnicas */}
                  <div className="p-3.5 rounded-xl bg-neutral-50/70 border border-neutral-200/70 space-y-3">
                    <h5 className="font-semibold text-neutral-800 uppercase tracking-wider text-[11px]">
                      Especificações Técnicas
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Tipo de Combustível</label>
                        <input 
                          type="text" 
                          placeholder="Ex: Diesel S10"
                          value={form.fuelType} 
                          onChange={e => setForm({ ...form, fuelType: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Potência (cv / HP)</label>
                        <input 
                          type="number" 
                          placeholder="Ex: 150"
                          value={form.powerHp} 
                          onChange={e => setForm({ ...form, powerHp: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Peso Operacional (t)</label>
                        <input 
                          type="number" 
                          step="0.1"
                          placeholder="Ex: 21.5"
                          value={form.operatingWeightTon} 
                          onChange={e => setForm({ ...form, operatingWeightTon: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Capacidade Caçamba (m³)</label>
                        <input 
                          type="number" 
                          step="0.05"
                          placeholder="Ex: 1.2"
                          value={form.bucketCapacityM3} 
                          onChange={e => setForm({ ...form, bucketCapacityM3: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Grupo 5: Outras informações */}
                  <div className="p-3.5 rounded-xl bg-neutral-50/70 border border-neutral-200/70 space-y-3">
                    <h5 className="font-semibold text-neutral-800 uppercase tracking-wider text-[11px]">
                      Outras Informações
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Data de Aquisição</label>
                        <input 
                          type="date" 
                          value={form.acquisitionDate} 
                          onChange={e => setForm({ ...form, acquisitionDate: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Observações Técnicas / Cadastro</label>
                        <input 
                          type="text" 
                          placeholder="Observações complementares"
                          value={form.notes} 
                          onChange={e => setForm({ ...form, notes: e.target.value })}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer com Cancelar e Cadastrar Máquina */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200 shrink-0">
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
              <span>Cadastrando...</span>
            </>
          ) : (
            <span>Cadastrar Máquina</span>
          )}
        </button>
      </div>
    </form>
  );
};

export default NovaMaquinaModal;
