import React, { useState } from 'react';
import { Users, X, User, FileText, CreditCard, ShieldCheck, Loader2, AlertCircle } from 'lucide-react';
import { TeamMember, TeamRole, PixKeyType } from '@/shared/types';

interface EditarColaboradorModalProps {
  member: TeamMember;
  onClose: () => void;
  onSubmit: (id: string, updates: any) => Promise<{ success: boolean; message?: string }> | void;
  projects?: any[];
  machines?: any[];
}

export const EditarColaboradorModal: React.FC<EditarColaboradorModalProps> = ({
  member,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState(member.name || '');
  const [role, setRole] = useState<TeamRole | string>(member.role || 'operador');
  const [status, setStatus] = useState<'ativo' | 'inativo'>(member.status === 'inativo' ? 'inativo' : 'ativo');
  const [phone, setPhone] = useState(member.phone || '');
  const [email, setEmail] = useState(member.email || '');
  const [cpf, setCpf] = useState(member.cpf || '');
  const [admissionDate, setAdmissionDate] = useState(member.admissionDate || '');
  const [notes, setNotes] = useState(member.notes || '');

  // Pix
  const [pixKeyType, setPixKeyType] = useState<PixKeyType | ''>(member.pixKeyType || '');
  const [pixKey, setPixKey] = useState(member.pixKey || '');
  const [pixHolderName, setPixHolderName] = useState(member.pixHolderName || '');

  // CNH & Certificações
  const [cnhNumber, setCnhNumber] = useState(member.cnhNumber || '');
  const [cnhCategory, setCnhCategory] = useState(member.cnhCategory || '');
  const [cnhExpiry, setCnhExpiry] = useState(member.cnhExpiry || '');
  const [certificationsInput, setCertificationsInput] = useState(
    Array.isArray(member.certifications) ? member.certifications.join(', ') : ''
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCpfChange = (val: string) => {
    const numbers = val.replace(/\D/g, '').slice(0, 11);
    let masked = numbers;
    if (numbers.length > 9) {
      masked = `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9)}`;
    } else if (numbers.length > 6) {
      masked = `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
    } else if (numbers.length > 3) {
      masked = `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
    }
    setCpf(masked);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanName = name.trim();
    if (!cleanName || cleanName.length < 3) {
      setErrorMessage('O nome completo deve conter no mínimo 3 caracteres.');
      return;
    }

    if (!role) {
      setErrorMessage('A função/cargo do colaborador é obrigatória.');
      return;
    }

    if (cpf.trim()) {
      const digits = cpf.replace(/\D/g, '');
      if (digits.length !== 11) {
        setErrorMessage('O CPF informado deve conter exatamente 11 dígitos.');
        return;
      }
    }

    if (pixKeyType && pixKey.trim()) {
      const cleanKey = pixKey.trim();
      if (pixKeyType === 'cpf') {
        const digits = cleanKey.replace(/\D/g, '');
        if (digits.length !== 11) {
          setErrorMessage('Chave Pix do tipo CPF deve conter 11 dígitos.');
          return;
        }
      } else if (pixKeyType === 'telefone') {
        const digits = cleanKey.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 11) {
          setErrorMessage('Chave Pix do tipo Telefone deve conter DDD + 8 ou 9 dígitos.');
          return;
        }
      } else if (pixKeyType === 'email') {
        if (!cleanKey.includes('@') || !cleanKey.includes('.')) {
          setErrorMessage('Chave Pix do tipo E-mail com formato inválido.');
          return;
        }
      }
    }

    setIsSubmitting(true);

    try {
      const certs = certificationsInput
        ? certificationsInput.split(',').map(c => c.trim()).filter(Boolean)
        : [];

      const payload = {
        name: cleanName,
        role: role.trim(),
        status,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        cpf: cpf.trim() || undefined,
        admissionDate: admissionDate || undefined,
        notes: notes.trim() || undefined,
        pixKeyType: pixKeyType || undefined,
        pixKey: pixKey.trim() || undefined,
        pixHolderName: pixHolderName.trim() || undefined,
        cnhNumber: cnhNumber.trim() || undefined,
        cnhCategory: cnhCategory.trim()?.toUpperCase() || undefined,
        cnhExpiry: cnhExpiry || undefined,
        certifications: certs,
      };

      const result = await onSubmit(member.id, payload);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao salvar alterações no servidor.');
          setIsSubmitting(false);
          return;
        }
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro inesperado ao salvar alterações.');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Editar Colaborador</h3>
            <p className="text-xs text-neutral-500 font-medium">
              {member.name}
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

      <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-neutral-700">
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs">
              <strong>Não foi possível salvar:</strong> {errorMessage}
            </div>
          </div>
        )}

        {/* Seção 1: Dados Principais */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 border-b border-neutral-100 pb-1.5">
            <User className="w-4 h-4 text-orange-600" />
            <span>1. Informações Principais</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-neutral-600 font-medium mb-1">Nome Completo *</label>
              <input 
                required
                type="text" 
                value={name} 
                onChange={e => setName(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-semibold text-neutral-900 outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Função / Cargo *</label>
              <select 
                value={role} 
                onChange={e => setRole(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium outline-none cursor-pointer"
              >
                <option value="Operador de Máquinas">Operador de Máquinas</option>
                <option value="Mecânico">Mecânico</option>
                <option value="Encarregado de Obras">Encarregado de Obras</option>
                <option value="Motorista de Prancha">Motorista de Prancha</option>
                <option value="Engenheiro / Gestor">Engenheiro / Gestor</option>
                <option value="Administrativo">Administrativo</option>
                <option value="operador">Operador (Geral)</option>
                <option value="mecanico">Mecânico (Geral)</option>
              </select>
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Status Cadastral</label>
              <select 
                value={status} 
                onChange={e => setStatus(e.target.value as 'ativo' | 'inativo')}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium outline-none cursor-pointer"
              >
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </select>
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Telefone / WhatsApp</label>
              <input 
                type="text" 
                placeholder="(00) 00000-0000"
                value={phone} 
                onChange={e => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">E-mail</label>
              <input 
                type="email" 
                placeholder="nome@gblocacoes.com.br"
                value={email} 
                onChange={e => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Seção 2: Dados Pessoais & Contratuais */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 border-b border-neutral-100 pb-1.5">
            <FileText className="w-4 h-4 text-orange-600" />
            <span>2. Dados Pessoais e Contratuais</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1">CPF (Apenas números ou formatado)</label>
              <input 
                type="text" 
                placeholder="000.000.000-00"
                value={cpf} 
                onChange={e => handleCpfChange(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none focus:border-orange-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Data de Admissão</label>
              <input 
                type="date" 
                value={admissionDate} 
                onChange={e => setAdmissionDate(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Seção 3: Dados de Pagamento (Chave Pix) */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 border-b border-neutral-100 pb-1.5">
            <CreditCard className="w-4 h-4 text-orange-600" />
            <span>3. Dados de Pagamento / Chave Pix</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Tipo de Chave Pix</label>
              <select
                value={pixKeyType}
                onChange={e => setPixKeyType(e.target.value as any)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium outline-none cursor-pointer"
              >
                <option value="">Não informado</option>
                <option value="cpf">CPF</option>
                <option value="telefone">Telefone</option>
                <option value="email">E-mail</option>
                <option value="aleatoria">Chave Aleatória (EVP)</option>
              </select>
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Chave Pix</label>
              <input
                type="text"
                placeholder="Informe a chave Pix"
                value={pixKey}
                onChange={e => setPixKey(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Nome do Titular da Conta</label>
              <input
                type="text"
                placeholder="Nome do titular"
                value={pixHolderName}
                onChange={e => setPixHolderName(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Seção 4: Habilitações e CNH */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-900 border-b border-neutral-100 pb-1.5">
            <ShieldCheck className="w-4 h-4 text-orange-600" />
            <span>4. Habilitações e Documentos Técnicos</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-neutral-600 font-medium mb-1">Número do Registro CNH</label>
              <input
                type="text"
                placeholder="Ex.: 12345678900"
                value={cnhNumber}
                onChange={e => setCnhNumber(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Categoria da CNH</label>
              <input
                type="text"
                placeholder="Ex.: B, C, D ou E"
                value={cnhCategory}
                onChange={e => setCnhCategory(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-mono uppercase outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">Data de Validade CNH</label>
              <input
                type="date"
                value={cnhExpiry}
                onChange={e => setCnhExpiry(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none focus:border-orange-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-neutral-600 font-medium mb-1">
                Certificações / Normas Regulamentadoras (separadas por vírgula)
              </label>
              <input
                type="text"
                placeholder="Ex.: NR-11, NR-12, NR-18, Operador de Retroescavadeira"
                value={certificationsInput}
                onChange={e => setCertificationsInput(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {/* Seção 5: Observações Gerais */}
        <div className="space-y-3">
          <label className="block text-neutral-600 font-medium mb-1">Observações Internas</label>
          <textarea 
            rows={2}
            placeholder="Anotações internas sobre o colaborador..."
            value={notes} 
            onChange={e => setNotes(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs outline-none focus:border-orange-500 resize-none"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200 shrink-0">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors shadow-xs cursor-pointer active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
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

export default EditarColaboradorModal;
