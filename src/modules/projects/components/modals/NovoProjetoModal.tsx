import React, { useState } from 'react';
import { Building2, X, ChevronDown, ChevronUp, MapPin, User, Calendar, DollarSign, FileText, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CurrencyInput } from '@/shared/components/inputs';

interface NovoProjetoModalProps {
  onClose: () => void;
  onSubmit: (data: any) => Promise<{ success: boolean; project?: any; message?: string }> | void;
  machines?: any[];
  team?: any[];
}

export const NovoProjetoModal: React.FC<NovoProjetoModalProps> = ({ onClose, onSubmit }) => {
  // Seção 1 — Informações Principais (obrigatórias para cadastro rápido)
  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [code, setCode] = useState('');

  // Seção 2 — Informações Complementares (Accordion Opcional)
  const [isComplementaryOpen, setIsComplementaryOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [manager, setManager] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [notes, setNotes] = useState('');
  const [startDate, setStartDate] = useState('');
  const [estimatedEndDate, setEstimatedEndDate] = useState('');
  const [contractValue, setContractValue] = useState<number | undefined>(undefined);
  const [budgetLimit, setBudgetLimit] = useState<number | undefined>(undefined);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanName = name.trim();
    const cleanClient = client.trim();

    if (!cleanName) {
      setErrorMessage('Por favor, informe o nome da obra.');
      return;
    }

    if (!cleanClient) {
      setErrorMessage('Por favor, informe o cliente ou contratante.');
      return;
    }

    if (startDate && estimatedEndDate && estimatedEndDate < startDate) {
      setErrorMessage('A previsão de término não pode ser anterior à data de início.');
      return;
    }

    const payload = {
      name: cleanName,
      clientName: cleanClient,
      code: code.trim() || undefined, // Backend gera automaticamente com segurança se vazio
      clientContact: clientContact.trim() || undefined,
      description: description.trim() || undefined,
      address: address.trim() || undefined,
      city: city.trim() || undefined,
      state: state.trim().toUpperCase() || undefined,
      managerName: manager.trim() || undefined,
      startDate: startDate || undefined,
      expectedEndDate: estimatedEndDate || undefined,
      contractValue: contractValue !== undefined && contractValue > 0 ? contractValue : undefined,
      budgetLimit: budgetLimit !== undefined && budgetLimit > 0 ? budgetLimit : undefined,
      notes: notes.trim() || undefined,
    };

    setIsSubmitting(true);
    try {
      const result = await onSubmit(payload);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Erro ao cadastrar obra.');
          setIsSubmitting(false);
          return;
        }
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro inesperado ao conectar com o servidor.');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-50/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-orange-50 text-orange-600 border border-orange-200">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Cadastrar Obra</h3>
            <p className="text-xs text-neutral-500">Adicione uma nova obra ao sistema da GB Locações</p>
          </div>
        </div>
        <button 
          type="button" 
          onClick={onClose} 
          disabled={isSubmitting}
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4.5 text-xs text-neutral-700">
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {errorMessage}
          </div>
        )}

        {/* SEÇÃO 1 — INFORMAÇÕES PRINCIPAIS (Sempre Visível) */}
        <div className="space-y-3.5">
          <div>
            <label className="block text-neutral-800 font-bold mb-1.5">
              Nome da Obra *
            </label>
            <input 
              required
              type="text" 
              placeholder="Ex: Condomínio Residencial Alphaville, Duplicação Rodovia BR-101"
              value={name} 
              onChange={e => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all placeholder:text-neutral-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-neutral-800 font-bold mb-1.5">
                Cliente / Contratante *
              </label>
              <input 
                required
                type="text" 
                placeholder="Ex: Construtora Cyrela, Consórcio Paulista"
                value={client} 
                onChange={e => setClient(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all placeholder:text-neutral-400"
              />
            </div>

            <div>
              <label className="block text-neutral-800 font-bold mb-1.5 flex items-center justify-between">
                <span>Código Interno da Obra</span>
                <span className="text-[10px] text-neutral-400 font-normal">Opcional</span>
              </label>
              <input 
                type="text" 
                placeholder="Gerado automaticamente (ex: OBR-01)"
                value={code} 
                onChange={e => setCode(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-mono text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all placeholder:text-neutral-400"
              />
            </div>
          </div>
        </div>

        {/* SEÇÃO 2 — INFORMAÇÕES COMPLEMENTARES (Accordion Opcional) */}
        <div className="border border-neutral-200 rounded-xl overflow-hidden bg-neutral-50/40">
          <button
            type="button"
            onClick={() => setIsComplementaryOpen(!isComplementaryOpen)}
            className="w-full flex items-center justify-between px-4 py-3 text-left font-bold text-neutral-800 hover:bg-neutral-100/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <span className="text-xs">Informações Complementares (Opcional)</span>
              <span className="text-[11px] font-normal text-neutral-400">
                Localização, contatos, prazos e orçamento
              </span>
            </div>
            {isComplementaryOpen ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </button>

          <AnimatePresence initial={false}>
            {isComplementaryOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="px-4 pb-5 pt-2 space-y-4 border-t border-neutral-100 bg-white"
              >
                {/* Grupo 1: Localização */}
                <div>
                  <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Localização da Obra</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Endereço / Canteiro</label>
                      <input 
                        type="text" 
                        placeholder="Rua, KM de Rodovia ou Bairro"
                        value={address} 
                        onChange={e => setAddress(e.target.value)}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Cidade / UF</label>
                      <div className="flex gap-1.5">
                        <input 
                          type="text" 
                          placeholder="Cidade"
                          value={city} 
                          onChange={e => setCity(e.target.value)}
                          className="flex-1 px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                        />
                        <input 
                          type="text" 
                          placeholder="UF"
                          maxLength={2}
                          value={state} 
                          onChange={e => setState(e.target.value.toUpperCase())}
                          className="w-12 px-2 py-2 border border-neutral-300 rounded-lg text-xs font-mono text-center uppercase"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grupo 2: Responsáveis e Contato */}
                <div>
                  <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Responsáveis e Contato</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Gestor Interno da Obra</label>
                      <input 
                        type="text" 
                        placeholder="Engenheiro ou supervisor responsável"
                        value={manager} 
                        onChange={e => setManager(e.target.value)}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Contato do Cliente</label>
                      <input 
                        type="text" 
                        placeholder="Nome, telefone ou e-mail de contato"
                        value={clientContact} 
                        onChange={e => setClientContact(e.target.value)}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Grupo 3: Prazos */}
                <div>
                  <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Cronograma e Prazos</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Data de Início Previsto</label>
                      <input 
                        type="date" 
                        value={startDate} 
                        onChange={e => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Previsão de Término</label>
                      <input 
                        type="date" 
                        value={estimatedEndDate} 
                        onChange={e => setEstimatedEndDate(e.target.value)}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Grupo 4: Informações Comerciais */}
                <div>
                  <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Informações Comerciais</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Valor Contratado (R$)</label>
                      <CurrencyInput 
                        placeholder="R$ 0,00"
                        value={contractValue} 
                        onChange={setContractValue}
                        disabled={isSubmitting}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold text-neutral-900 focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-neutral-400 disabled:opacity-50"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Orçamento Limite Previsto (R$)</label>
                      <CurrencyInput 
                        placeholder="R$ 0,00"
                        value={budgetLimit} 
                        onChange={setBudgetLimit}
                        disabled={isSubmitting}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-neutral-400 disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>

                {/* Grupo 5: Descrição & Observações */}
                <div>
                  <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-neutral-400" />
                    <span>Escopo & Observações</span>
                  </h4>
                  <div className="space-y-2">
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Descrição do Escopo Operacional</label>
                      <textarea 
                        rows={2}
                        placeholder="Ex: Terraplanagem, abertura de vias e drenagem pluvial..."
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Observações Adicionais</label>
                      <textarea 
                        rows={2}
                        placeholder="Anotações internas, restrições de acesso ou condições contratuais."
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs resize-none"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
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
              <span>Cadastrando Obra...</span>
            </>
          ) : (
            <span>Cadastrar Obra</span>
          )}
        </button>
      </div>
    </form>
  );
};
