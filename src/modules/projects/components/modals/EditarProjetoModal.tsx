import React, { useState } from 'react';
import { Building2, X, MapPin, User, Calendar, DollarSign, FileText, Loader2, AlertCircle } from 'lucide-react';
import { Project } from '@/shared/types';
import { CurrencyInput } from '@/shared/components/inputs';

interface EditarProjetoModalProps {
  project: Project;
  onClose: () => void;
  onSubmit: (id: string, updates: any) => Promise<{ success: boolean; message?: string }> | void;
}

export const EditarProjetoModal: React.FC<EditarProjetoModalProps> = ({ project, onClose, onSubmit }) => {
  const [name, setName] = useState(project.name || '');
  const [client, setClient] = useState(project.clientName || project.client || '');
  const [code, setCode] = useState(project.code || '');
  const [clientContact, setClientContact] = useState(project.clientContact || '');
  const [manager, setManager] = useState(project.managerName || project.manager || '');
  const [address, setAddress] = useState(project.address || '');
  const [city, setCity] = useState(project.city || '');
  const [state, setState] = useState(project.state || '');
  const [startDate, setStartDate] = useState(project.startDate || '');
  const [expectedEndDate, setExpectedEndDate] = useState(project.expectedEndDate || project.estimatedEndDate || '');
  const [contractValue, setContractValue] = useState<number | undefined>(
    project.contractValue !== undefined && project.contractValue !== null && project.contractValue > 0
      ? Number(project.contractValue)
      : undefined
  );
  const [budgetLimit, setBudgetLimit] = useState<number | undefined>(
    project.budgetLimit !== undefined && project.budgetLimit !== null && project.budgetLimit > 0
      ? Number(project.budgetLimit) 
      : (project.budget !== undefined && project.budget !== null && project.budget > 0 ? Number(project.budget) : undefined)
  );
  const [description, setDescription] = useState(project.description || '');
  const [notes, setNotes] = useState(project.notes || '');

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

    if (startDate && expectedEndDate && expectedEndDate < startDate) {
      setErrorMessage('A previsão de término não pode ser anterior à data de início.');
      return;
    }

    const payload = {
      name: cleanName,
      clientName: cleanClient,
      code: code.trim() || undefined,
      clientContact: clientContact.trim() || undefined,
      description: description.trim() || undefined,
      address: address.trim() || undefined,
      city: city.trim() || undefined,
      state: state.trim().toUpperCase() || undefined,
      managerName: manager.trim() || undefined,
      startDate: startDate || undefined,
      expectedEndDate: expectedEndDate || undefined,
      contractValue: contractValue !== undefined && contractValue > 0 ? contractValue : undefined,
      budgetLimit: budgetLimit !== undefined && budgetLimit > 0 ? budgetLimit : undefined,
      notes: notes.trim() || undefined,
    };

    setIsSubmitting(true);
    try {
      const result = await onSubmit(project.id, payload);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Erro ao atualizar dados da obra.');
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
            <h3 className="text-base font-bold text-neutral-900">Editar Dados da Obra</h3>
            <p className="text-xs text-neutral-500 font-mono">
              Código: {project.code} • {project.name}
            </p>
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
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Informações Principais */}
        <div className="space-y-3.5">
          <div>
            <label className="block text-neutral-800 font-bold mb-1.5">
              Nome da Obra *
            </label>
            <input 
              required
              type="text" 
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
                value={client} 
                onChange={e => setClient(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all placeholder:text-neutral-400"
              />
            </div>

            <div>
              <label className="block text-neutral-800 font-bold mb-1.5">
                Código Interno da Obra
              </label>
              <input 
                type="text" 
                value={code} 
                onChange={e => setCode(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-mono text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all placeholder:text-neutral-400"
              />
            </div>
          </div>
        </div>

        {/* Localização */}
        <div className="pt-2 border-t border-neutral-100">
          <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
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

        {/* Responsáveis e Contato */}
        <div className="pt-2 border-t border-neutral-100">
          <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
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

        {/* Cronograma e Prazos */}
        <div className="pt-2 border-t border-neutral-100">
          <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-neutral-400" />
            <span>Cronograma e Prazos</span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Data de Início</label>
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
                value={expectedEndDate} 
                onChange={e => setExpectedEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
              />
            </div>
          </div>
        </div>

        {/* Informações Comerciais */}
        <div className="pt-2 border-t border-neutral-100">
          <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-neutral-400" />
            <span>Valores e Orçamento</span>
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

        {/* Escopo & Observações */}
        <div className="pt-2 border-t border-neutral-100">
          <h4 className="text-[11px] font-bold text-neutral-600 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-neutral-400" />
            <span>Escopo & Observações</span>
          </h4>
          <div className="space-y-2.5">
            <div>
              <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Descrição do Escopo Operacional</label>
              <textarea 
                rows={2}
                placeholder="Descrição dos serviços a executar..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs resize-none"
              />
            </div>
            <div>
              <label className="block text-neutral-600 font-medium mb-1 text-[11px]">Observações Adicionais</label>
              <textarea 
                rows={2}
                placeholder="Anotações internas..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs resize-none"
              />
            </div>
          </div>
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
