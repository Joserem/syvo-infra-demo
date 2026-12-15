import React, { useState } from 'react';
import { Repeat, X, AlertCircle, Loader2 } from 'lucide-react';
import { FinancialCategory, PaymentMethod, RecurrenceType, FinancialRecurrence, RecurrenceStatus } from '@/shared/types';
import { formatBRL } from '@/shared/utils/formatters';

interface NovaRecorrenciaModalProps {
  onClose: () => void;
  onSubmit: (data: any, applyToFuture?: boolean) => Promise<any> | void;
  initialType?: RecurrenceType;
  initialData?: FinancialRecurrence;
  projects: any[];
  machines: any[];
}

export const NovaRecorrenciaModal: React.FC<NovaRecorrenciaModalProps> = ({
  onClose,
  onSubmit,
  initialType = 'despesa',
  initialData,
  projects,
  machines
}) => {
  const isEditing = Boolean(initialData);
  const [type, setType] = useState<RecurrenceType>(initialData?.type || initialType);
  const isRec = type === 'receita';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    entityName: initialData?.entityName || '',
    description: initialData?.description || '',
    category: (initialData?.category || (isRec ? 'locacao' : 'administrativo')) as FinancialCategory,
    amount: initialData?.amount || 0,
    dueDay: initialData?.dueDay || 10,
    startDate: initialData?.startDate || new Date().toISOString().split('T')[0],
    endDate: initialData?.endDate || '',
    paymentMethod: (initialData?.paymentMethod || 'boleto') as PaymentMethod,
    projectId: initialData?.projectId || '',
    machineId: initialData?.machineId || '',
    status: (initialData?.status || 'ativa') as RecurrenceStatus,
    notes: initialData?.notes || ''
  });

  const [applyToFuture, setApplyToFuture] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!form.entityName.trim()) {
      setErrorMessage(isRec ? 'Informe o cliente ou contratante.' : 'Informe o fornecedor favorecido.');
      return;
    }
    if (!form.description.trim()) {
      setErrorMessage('Informe a descrição da recorrência.');
      return;
    }
    if (form.amount <= 0) {
      setErrorMessage('O valor mensal deve ser maior que zero.');
      return;
    }
    if (form.dueDay < 1 || form.dueDay > 31) {
      setErrorMessage('O dia de vencimento deve estar entre 1 e 31.');
      return;
    }

    const payload = {
      ...form,
      type,
      amount: Number(form.amount),
      dueDay: Number(form.dueDay)
    };

    try {
      setIsSubmitting(true);
      const res = await onSubmit(payload, isEditing ? applyToFuture : false);
      if (res && res.success === false) {
        setErrorMessage(res.message || 'Erro ao processar regra recorrente.');
        return;
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Falha ao salvar recorrência no servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-lg ${isRec ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
            <Repeat className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              {isEditing 
                ? `Editar Regra de ${isRec ? 'Receita' : 'Despesa'} Recorrente`
                : `Nova ${isRec ? 'Receita' : 'Despesa'} Recorrente Mensal`}
            </h3>
            <p className="text-xs text-neutral-500">
              Automação e geração programada de competências mensais
            </p>
          </div>
        </div>
        <button 
          type="button" 
          onClick={onClose} 
          disabled={isSubmitting}
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {errorMessage && (
        <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        {/* Type Selector (Pills) if not editing */}
        {!isEditing && (
          <div className="flex items-center gap-2 p-1 bg-neutral-100 rounded-lg max-w-sm">
            <button
              type="button"
              onClick={() => {
                setType('despesa');
                setForm(prev => ({ ...prev, category: 'administrativo' }));
              }}
              className={`flex-1 py-1.5 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer ${
                type === 'despesa'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Despesa Recorrente
            </button>
            <button
              type="button"
              onClick={() => {
                setType('receita');
                setForm(prev => ({ ...prev, category: 'locacao' }));
              }}
              className={`flex-1 py-1.5 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer ${
                type === 'receita'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Receita Recorrente
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Entity Name */}
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">
              {isRec ? 'Cliente / Contratante *' : 'Fornecedor / Favorecido *'}
            </label>
            <input 
              required
              type="text" 
              placeholder={isRec ? 'Ex: Engenharia & Incorporadora Cyrela' : 'Ex: Condomínio Galpão Logístico Matriz'}
              value={form.entityName} 
              onChange={e => setForm({ ...form, entityName: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold text-neutral-900 outline-none"
            />
          </div>

          {/* Description */}
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">Descrição da Recorrência *</label>
            <input 
              required
              type="text" 
              placeholder={isRec ? 'Ex: Contrato Mensal Locação CAT 320' : 'Ex: Aluguel do Galpão de Manutenção e Pátio'}
              value={form.description} 
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium"
            />
          </div>

          {/* Amount */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Valor Mensal (R$) *</label>
            <input 
              required
              type="number" 
              step="0.01"
              min="0.01"
              placeholder="0,00"
              value={form.amount || ''} 
              onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono font-bold text-neutral-900"
            />
            {form.amount > 0 && (
              <span className="text-[10px] text-neutral-500 mt-0.5 block">{formatBRL(form.amount)} por mês</span>
            )}
          </div>

          {/* Due Day */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Dia de Vencimento (1 a 31) *</label>
            <input 
              required
              type="number" 
              min="1"
              max="31"
              value={form.dueDay} 
              onChange={e => setForm({ ...form, dueDay: Math.min(31, Math.max(1, parseInt(e.target.value, 10) || 1)) })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono font-bold text-neutral-900"
            />
            <span className="text-[10px] text-neutral-500 mt-0.5 block">Todo dia {form.dueDay} de cada mês</span>
          </div>

          {/* Category */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Categoria Financeira *</label>
            <select 
              value={form.category} 
              onChange={e => setForm({ ...form, category: e.target.value as any })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium"
            >
              {isRec ? (
                <>
                  <option value="locacao">Locação de Equipamentos</option>
                  <option value="servico_operacao">Serviço com Operador</option>
                  <option value="outros">Outras Receitas</option>
                </>
              ) : (
                <>
                  <option value="administrativo">Administrativo & Galpão</option>
                  <option value="seguros">Seguros & Proteção Patrimonial</option>
                  <option value="folha">Folha & Encargos Fixos</option>
                  <option value="combustivel">Combustível / Fornecimento Fixo</option>
                  <option value="manutencao">Contrato de Manutenção Preventiva</option>
                  <option value="impostos">Impostos & Tributos Recorrentes</option>
                  <option value="outros">Outros Custos Recorrentes</option>
                </>
              )}
            </select>
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Forma de Pagamento Prevista</label>
            <select 
              value={form.paymentMethod} 
              onChange={e => setForm({ ...form, paymentMethod: e.target.value as any })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium"
            >
              <option value="boleto">Boleto Bancário</option>
              <option value="transferencia">Transferência TED / DOC</option>
              <option value="pix">PIX Instantâneo</option>
              <option value="cartao">Débito Automático / Cartão</option>
              <option value="dinheiro">Dinheiro em Espécie</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Data de Início da Recorrência *</label>
            <input 
              required
              type="date" 
              value={form.startDate} 
              onChange={e => setForm({ ...form, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium"
            />
          </div>

          {/* End Date (Optional) */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">
              Data de Término <span className="text-neutral-400 font-normal">(Opcional)</span>
            </label>
            <input 
              type="date" 
              value={form.endDate} 
              onChange={e => setForm({ ...form, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium"
            />
            <span className="text-[10px] text-neutral-400 mt-0.5 block">Deixe em branco se indeterminado</span>
          </div>

          {/* Project Link */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Vincular a Obra (Opcional)</label>
            <select 
              value={form.projectId} 
              onChange={e => setForm({ ...form, projectId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white"
            >
              <option value="">Nenhuma obra vinculada (Geral)</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Machine Link */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Vincular a Máquina (Opcional)</label>
            <select 
              value={form.machineId} 
              onChange={e => setForm({ ...form, machineId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white"
            >
              <option value="">Nenhuma máquina vinculada</option>
              {machines.map(m => (
                <option key={m.id} value={m.id}>{m.code} - {m.name}</option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">Status da Regra Recorrente</label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  name="recStatus" 
                  checked={form.status === 'ativa'} 
                  onChange={() => setForm({ ...form, status: 'ativa' })}
                  className="text-orange-600"
                />
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Ativa (Gera lançamentos automáticos)
                </span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  name="recStatus" 
                  checked={form.status === 'inativa'} 
                  onChange={() => setForm({ ...form, status: 'inativa' })}
                  className="text-orange-600"
                />
                <span className="text-xs font-semibold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200">
                  Inativa (Pausada temporariamente)
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Edit notice for future entries */}
        {isEditing && (
          <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl space-y-2 text-xs">
            <div className="flex items-center gap-2 text-amber-900 font-semibold">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Propagação de Alterações</span>
            </div>
            <label className="flex items-start gap-2 cursor-pointer text-amber-900">
              <input 
                type="checkbox" 
                checked={applyToFuture}
                onChange={e => setApplyToFuture(e.target.checked)}
                className="mt-0.5 rounded text-amber-600"
              />
              <span className="leading-snug">
                Aplicar alterações de valor e vencimento apenas aos <strong>lançamentos futuros ainda pendentes</strong>. Os pagamentos e recebimentos já liquidados no histórico serão mantidos intactos.
              </span>
            </label>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`px-5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 active:scale-95 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
            isSubmitting ? 'opacity-70 cursor-not-allowed' : ''
          }`}
        >
          {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {isSubmitting ? 'Salvando...' : (isEditing ? 'Salvar Alterações' : 'Salvar Recorrência')}
        </button>
      </div>
    </form>
  );
};
