import React, { useState } from 'react';
import { DollarSign, X, AlertCircle, Loader2 } from 'lucide-react';
import { FinancialCategory, PaymentMethod } from '@/shared/types';

interface NovaContaModalProps {
  type: 'receita' | 'despesa';
  onClose: () => void;
  onSubmit: (data: any) => Promise<any> | void;
  projects: any[];
  machines: any[];
  initialData?: any;
}

export const NovaContaModal: React.FC<NovaContaModalProps> = ({
  type,
  onClose,
  onSubmit,
  projects,
  machines,
  initialData,
}) => {
  const isRec = type === 'receita';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    type,
    category: (initialData?.category || (isRec ? 'locacao' : 'combustivel')) as FinancialCategory,
    entityName: initialData?.entityName || '',
    projectId: initialData?.projectId || '',
    machineId: initialData?.machineId || '',
    description: initialData?.description || '',
    competencyDate: initialData?.competencyDate || new Date().toISOString().split('T')[0],
    dueDate: initialData?.dueDate || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    amount: initialData?.amount !== undefined ? initialData.amount : 5000,
    status: (initialData?.status || 'pendente') as any,
    paymentMethod: (initialData?.paymentMethod || 'boleto') as PaymentMethod,
    invoiceNumber: initialData?.invoiceNumber || '',
    isRecurring: false,
    notes: initialData?.notes || ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!form.entityName.trim()) {
      setErrorMessage(isRec ? 'Informe o cliente pagador.' : 'Informe o fornecedor favorecido.');
      return;
    }
    if (!form.description.trim()) {
      setErrorMessage('Informe a descrição do lançamento.');
      return;
    }
    if (form.amount <= 0) {
      setErrorMessage('O valor deve ser maior que zero.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await onSubmit(form);
      if (res && res.success === false) {
        setErrorMessage(res.message || 'Erro ao registrar lançamento.');
        return;
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Falha na comunicação com o servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-lg ${isRec ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              {isRec ? 'Nova Conta a Receber (Receita)' : 'Nova Conta a Pagar (Despesa)'}
            </h3>
            <p className="text-xs text-neutral-500">Lançamento financeiro no fluxo de caixa da GB Locações</p>
          </div>
        </div>
        <button type="button" onClick={onClose} disabled={isSubmitting} className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg">
          <X className="w-5 h-5" />
        </button>
      </div>

      {errorMessage && (
        <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">
              {isRec ? 'Cliente / Pagador *' : 'Fornecedor / Favorecido *'}
            </label>
            <input 
              required
              type="text" 
              placeholder={isRec ? 'Ex: Construtora Cyrela SP' : 'Ex: Distribuidora Petróleo Ipiranga / TRR'}
              value={form.entityName} 
              onChange={e => setForm({ ...form, entityName: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold text-neutral-900 outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">Descrição do Lançamento *</label>
            <input 
              required
              type="text" 
              placeholder="Ex: Medição Quinzenal Locação CAT 320 ou Combustível 5.000L"
              value={form.description} 
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium"
            />
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Categoria Financeira *</label>
            <select 
              value={form.category} 
              onChange={e => setForm({ ...form, category: e.target.value as any })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium"
            >
              {isRec ? (
                <>
                  <option value="locacao">Locação de Máquinas</option>
                  <option value="servico_operacao">Serviço de Operação</option>
                  <option value="transporte">Mobilização / Frete</option>
                  <option value="outros">Outras Receitas</option>
                </>
              ) : (
                <>
                  <option value="combustivel">Combustível & Diesel</option>
                  <option value="manutencao">Manutenção & Oficinas</option>
                  <option value="pecas">Peças & Ferramentas</option>
                  <option value="folha">Folha de Pagamento</option>
                  <option value="transporte">Transporte & Pranchas</option>
                  <option value="administrativo">Administrativo / Aluguel</option>
                  <option value="impostos">Impostos & Tributos</option>
                  <option value="seguros">Seguros de Frota</option>
                  <option value="outros">Outras Despesas</option>
                </>
              )}
            </select>
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Valor (R$) *</label>
            <input 
              required
              type="number" 
              value={form.amount} 
              onChange={e => setForm({ ...form, amount: Number(e.target.value) })}
              className={`w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-bold ${
                isRec ? 'text-emerald-700' : 'text-neutral-900'
              }`}
            />
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Data de Vencimento *</label>
            <input 
              required
              type="date" 
              value={form.dueDate} 
              onChange={e => setForm({ ...form, dueDate: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Forma de Pagamento</label>
            <select 
              value={form.paymentMethod} 
              onChange={e => setForm({ ...form, paymentMethod: e.target.value as any })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white"
            >
              <option value="boleto">Boleto Bancário</option>
              <option value="pix">PIX Instantâneo</option>
              <option value="transferencia">Transferência TED/DOC</option>
              <option value="cartao">Cartão Corporativo</option>
              <option value="dinheiro">Dinheiro / Espécie</option>
            </select>
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Vincular a Obra (Opcional)</label>
            <select 
              value={form.projectId} 
              onChange={e => setForm({ ...form, projectId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white"
            >
              <option value="">Nenhum projeto específico</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Vincular a Máquina (Opcional)</label>
            <select 
              value={form.machineId} 
              onChange={e => setForm({ ...form, machineId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white"
            >
              <option value="">Nenhuma máquina específica</option>
              {machines.map(m => (
                <option key={m.id} value={m.id}>{m.code} - {m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Número NF-e / Documento</label>
            <input 
              type="text" 
              placeholder="NF-e 001928"
              value={form.invoiceNumber} 
              onChange={e => setForm({ ...form, invoiceNumber: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs"
            />
          </div>
          <div className="sm:col-span-2 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                id="isRecur"
                checked={form.isRecurring} 
                onChange={e => setForm({ ...form, isRecurring: e.target.checked })}
                className="rounded text-orange-600 cursor-pointer"
              />
              <span className="text-neutral-700 font-semibold select-none text-xs">
                {isRec ? 'Tornar esta Receita Recorrente (Mensal)' : 'Tornar esta Despesa Recorrente (Mensal)'}
              </span>
            </label>
            {form.isRecurring && (
              <p className="text-[11px] text-orange-700 bg-orange-50/80 p-2.5 rounded-lg border border-orange-200 mt-2 leading-relaxed">
                O sistema criará uma regra mensal ativa e gerará automaticamente as parcelas das competências futuras como <strong>Pendente</strong> para confirmação manual de recebimento/pagamento.
              </p>
            )}
          </div>
        </div>
      </div>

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
          className={`px-5 py-2 text-xs font-semibold text-white rounded-lg transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer ${
            isRec ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
          } ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
        >
          {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {isSubmitting ? 'Salvando...' : (isRec ? 'Salvar Receita' : 'Salvar Despesa')}
        </button>
      </div>
    </form>
  );
};
