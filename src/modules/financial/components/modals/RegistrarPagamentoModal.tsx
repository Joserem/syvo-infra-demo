import React, { useState } from 'react';
import { CheckCircle2, X, AlertCircle, Loader2 } from 'lucide-react';
import { formatBRL } from '@/shared/utils/formatters';

interface RegistrarPagamentoModalProps {
  onClose: () => void;
  onSubmit: (id: string, paidAmount: number, paymentDate: string, paymentMethod: any, notes?: string) => Promise<any> | void;
  entry: any;
}

export const RegistrarPagamentoModal: React.FC<RegistrarPagamentoModalProps> = ({
  onClose,
  onSubmit,
  entry,
}) => {
  if (!entry) return null;
  const isRec = entry.type === 'receita';
  const remainingDue = Math.max(0, (entry.amount || 0) - (entry.paidAmount || 0));
  const [paidAmount, setPaidAmount] = useState<number>(remainingDue > 0 ? remainingDue : entry.amount);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState(entry.paymentMethod || (isRec ? 'transferencia' : 'boleto'));
  const [notes, setNotes] = useState(isRec ? 'Recebimento confirmado via extrato bancário' : 'Liquidado integralmente via internet banking');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (paidAmount <= 0) {
      setErrorMessage('O valor amortizado deve ser maior que zero.');
      return;
    }
    if (!paymentDate) {
      setErrorMessage('Informe a data efetiva da liquidação.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await onSubmit(entry.id, paidAmount, paymentDate, paymentMethod, notes);
      if (res && res.success === false) {
        setErrorMessage(res.message || 'Erro ao registrar baixa.');
        return;
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Falha ao registrar pagamento no servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-lg ${isRec ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              {isRec ? 'Confirmar Recebimento / Baixa' : 'Registrar Pagamento / Baixa'}
            </h3>
            <p className="text-xs text-neutral-500">{entry.description}</p>
          </div>
        </div>
        <button type="button" onClick={onClose} disabled={isSubmitting} className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>

      {errorMessage && (
        <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="p-6 space-y-4 text-xs text-neutral-700">
        <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg flex items-center justify-between">
          <div>
            <span className="text-neutral-500">Valor Original</span>
            <p className="text-base font-bold text-neutral-900">{formatBRL(entry.amount)}</p>
          </div>
          <div>
            <span className="text-neutral-500">Vencimento</span>
            <p className="text-xs font-semibold text-neutral-800">{entry.dueDate}</p>
          </div>
          <div>
            <span className="text-neutral-500">{isRec ? 'Cliente' : 'Favorecido'}</span>
            <p className="text-xs font-semibold text-neutral-800">{entry.entityName}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-neutral-600 font-medium mb-1">
              {isRec ? 'Valor Recebido (R$) *' : 'Valor Pago (R$) *'}
            </label>
            <input 
              required
              type="number" 
              step="0.01"
              value={paidAmount} 
              onChange={e => setPaidAmount(Number(e.target.value))}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-bold text-emerald-700 font-mono"
            />
          </div>
          <div>
            <label className="block text-neutral-600 font-medium mb-1">
              {isRec ? 'Data Efetiva do Recebimento (Liquidação) *' : 'Data Efetiva do Pagamento (Liquidação) *'}
            </label>
            <input 
              required
              type="date" 
              value={paymentDate} 
              onChange={e => setPaymentDate(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">
              {isRec ? 'Forma de Recebimento' : 'Forma de Pagamento'}
            </label>
            <select 
              value={paymentMethod} 
              onChange={e => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium"
            >
              <option value="pix">PIX Instantâneo</option>
              <option value="transferencia">Transferência TED/DOC</option>
              <option value="boleto">Boleto Bancário</option>
              <option value="cartao">Cartão de Crédito/Débito</option>
              <option value="dinheiro">Dinheiro</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-neutral-600 font-medium mb-1">Comprovante / Observações da Baixa</label>
            <input 
              type="text" 
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Ex: Autenticação bancária Itaú nº 489201"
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
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`px-5 py-2 text-xs font-semibold text-white rounded-lg transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer ${
            isRec ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-emerald-600 hover:bg-emerald-700'
          } ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}`}
        >
          {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          {isSubmitting ? 'Processando...' : (isRec ? 'Confirmar Recebimento' : 'Confirmar Pagamento')}
        </button>
      </div>
    </form>
  );
};
