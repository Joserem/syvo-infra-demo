import React, { useState } from 'react';
import { 
  Users, 
  X, 
  ChevronDown, 
  ChevronUp, 
  CreditCard, 
  FileText, 
  UserCheck, 
  AlertCircle,
  Loader2 
} from 'lucide-react';
import { TeamRole, TeamStatus, PixKeyType } from '@/shared/types';
import { motion, AnimatePresence } from 'motion/react';

interface NovoOperadorModalProps {
  onClose: () => void;
  onSubmit: (data: any) => Promise<{ success: boolean; message?: string } | void> | void;
  projects?: any[];
  machines?: any[];
}

export const NovoOperadorModal: React.FC<NovoOperadorModalProps> = ({
  onClose,
  onSubmit,
}) => {
  // SEÇÃO 1: Campos principais (apenas nome e cargo obrigatórios)
  const [name, setName] = useState('');
  const [role, setRole] = useState<TeamRole>('operador');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // SEÇÃO 2: Accordion de informações complementares (inicialmente fechado)
  const [showComplementary, setShowComplementary] = useState(false);

  // Grupo 1: Dados pessoais e contratuais
  const [cpf, setCpf] = useState('');
  const [admissionDate, setAdmissionDate] = useState(''); // Sem preenchimento automático da data atual
  const [notes, setNotes] = useState('');

  // Grupo 2: Dados de pagamento (Chave Pix)
  const [pixKeyType, setPixKeyType] = useState<PixKeyType | ''>('');
  const [pixKey, setPixKey] = useState('');
  const [pixHolderName, setPixHolderName] = useState('');

  // Grupo 3: Habilitações e documentos
  const [cnhNumber, setCnhNumber] = useState('');
  const [cnhCategory, setCnhCategory] = useState('');
  const [cnhExpiry, setCnhExpiry] = useState('');
  const [certificationsInput, setCertificationsInput] = useState('');

  // Estado de submissão e feedback de erros
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Máscara suave de CPF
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

    // Se chave Pix for CPF e estiver vazia ou sincronizada, preenche
    if (pixKeyType === 'cpf' && (!pixKey || pixKey === cpf)) {
      setPixKey(masked);
    }
  };

  // Ajuste do tipo de chave Pix
  const handlePixTypeChange = (newType: string) => {
    const typed = newType as PixKeyType | '';
    setPixKeyType(typed);
    if (typed === 'cpf' && cpf && !pixKey) {
      setPixKey(cpf);
    } else if (typed === 'email' && email && !pixKey) {
      setPixKey(email);
    } else if (typed === 'telefone' && phone && !pixKey) {
      setPixKey(phone);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanName = name.trim();
    if (!cleanName || cleanName.length < 3) {
      setErrorMessage('O nome completo do colaborador é obrigatório (mínimo 3 caracteres).');
      return;
    }

    if (!role) {
      setErrorMessage('A função/cargo do colaborador é obrigatória.');
      return;
    }

    // Validação condicional de CPF se preenchido
    if (cpf.trim()) {
      const digits = cpf.replace(/\D/g, '');
      if (digits.length !== 11) {
        setErrorMessage('O CPF informado deve conter exatamente 11 dígitos.');
        return;
      }
    }

    // Validação condicional de Chave Pix se tipo e chave forem preenchidos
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
      // Processa certificações opcionais separadas por vírgula
      const certifications = certificationsInput
        ? certificationsInput.split(',').map(c => c.trim()).filter(Boolean)
        : [];

      // Monta payload sem inventar dados fictícios e sem registrar "Não informado"
      const payload: any = {
        name: cleanName,
        role,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        status: 'ativo' as TeamStatus, // Status cadastral ativo por padrão
        cpf: cpf.trim() || undefined,
        admissionDate: admissionDate || undefined,
        notes: notes.trim() || undefined,
        pixKeyType: pixKeyType || undefined,
        pixKey: pixKey.trim() || undefined,
        pixHolderName: pixHolderName.trim() || undefined,
        cnhNumber: cnhNumber.trim() || undefined,
        cnhCategory: cnhCategory.trim() || undefined,
        cnhExpiry: cnhExpiry || undefined,
        certifications: certifications.length > 0 ? certifications : undefined,
      };

      const result = await onSubmit(payload);
      if (result && typeof result === 'object' && 'success' in result) {
        if (!result.success) {
          setErrorMessage(result.message || 'Falha ao cadastrar colaborador no servidor.');
          setIsSubmitting(false);
          return;
        }
      }
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Erro inesperado ao cadastrar colaborador.');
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
            <h3 className="text-base font-bold text-neutral-900">Cadastrar Colaborador</h3>
            <p className="text-xs text-neutral-500">Adicione um profissional à equipe da GB Locações.</p>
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

      {/* Conteúdo com rolagem suave */}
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
              * Apenas Nome e Cargo são obrigatórios
            </span>
          </div>

          {/* Primeira linha: Nome Completo * (largura completa) */}
          <div>
            <label className="block text-neutral-700 font-semibold mb-1">
              Nome Completo *
            </label>
            <input 
              required
              type="text" 
              placeholder="Ex.: Carlos Eduardo da Silva"
              value={name} 
              onChange={e => setName(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-900 focus:border-orange-500 outline-none"
            />
          </div>

          {/* Segunda linha: Duas colunas (Função / Cargo * | Telefone / WhatsApp) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-700 font-semibold mb-1">
                Função / Cargo *
              </label>
              <select 
                value={role} 
                onChange={e => setRole(e.target.value as TeamRole)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-900 bg-white focus:border-orange-500 outline-none cursor-pointer"
              >
                <option value="operador">Operador de Máquinas</option>
                <option value="mecanico">Mecânico</option>
                <option value="encarregado">Encarregado de Obras</option>
                <option value="Motorista">Motorista de Prancha</option>
                <option value="gerente">Engenheiro / Gestor</option>
                <option value="administrativo">Administrativo</option>
              </select>
            </div>

            <div>
              <label className="block text-neutral-600 font-medium mb-1">
                Telefone / WhatsApp <span className="text-[11px] text-neutral-400 font-normal">(Opcional)</span>
              </label>
              <input 
                type="text" 
                placeholder="Ex.: (11) 98765-4321"
                value={phone} 
                onChange={e => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 focus:border-orange-500 outline-none"
              />
            </div>
          </div>

          {/* Terceira linha: E-mail (opcional) */}
          <div>
            <label className="block text-neutral-600 font-medium mb-1">
              E-mail <span className="text-[11px] text-neutral-400 font-normal">(Opcional)</span>
            </label>
            <input 
              type="email" 
              placeholder="Ex.: carlos.silva@gblocacoes.com.br"
              value={email} 
              onChange={e => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 focus:border-orange-500 outline-none"
            />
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
              <span className="text-[10px] font-normal uppercase tracking-wider bg-white px-2 py-0.5 rounded border border-neutral-200">
                {showComplementary ? 'Recolher' : 'Expandir'}
              </span>
              {showComplementary ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          <AnimatePresence>
            {showComplementary && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeInOut' }}
                className="overflow-hidden"
              >
                <div className="pt-3.5 space-y-4">
                  {/* Grupo 1: Dados Pessoais e Contratuais */}
                  <div className="p-3.5 rounded-xl bg-neutral-50/70 border border-neutral-200/70 space-y-3">
                    <div className="flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-orange-600" />
                      <h5 className="font-semibold text-neutral-800 uppercase tracking-wider text-[11px]">
                        Dados Pessoais e Contratuais
                      </h5>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">CPF</label>
                        <input 
                          type="text" 
                          placeholder="000.000.000-00"
                          value={cpf} 
                          onChange={e => handleCpfChange(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Data de Admissão</label>
                        <input 
                          type="date" 
                          value={admissionDate} 
                          onChange={e => setAdmissionDate(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-neutral-600 font-medium mb-1">Observações Contratuais / Internas</label>
                        <input 
                          type="text" 
                          placeholder="Ex.: Turno operacional, experiência em escavadeiras CAT, etc."
                          value={notes} 
                          onChange={e => setNotes(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Grupo 2: Dados de Pagamento (Chave Pix) */}
                  <div className="p-3.5 rounded-xl bg-neutral-50/70 border border-neutral-200/70 space-y-3">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-emerald-600" />
                      <h5 className="font-semibold text-neutral-800 uppercase tracking-wider text-[11px]">
                        Dados de Pagamento (Chave Pix)
                      </h5>
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Informações protegidas para controle financeiro de repasses operacionais.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Tipo de Chave Pix</label>
                        <select 
                          value={pixKeyType} 
                          onChange={e => handlePixTypeChange(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white font-medium cursor-pointer"
                        >
                          <option value="">Selecione...</option>
                          <option value="cpf">CPF</option>
                          <option value="telefone">Telefone / Celular</option>
                          <option value="email">E-mail</option>
                          <option value="aleatoria">Chave Aleatória (EVP)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Chave Pix</label>
                        <input 
                          type="text" 
                          placeholder={
                            pixKeyType === 'cpf' 
                              ? '000.000.000-00' 
                              : pixKeyType === 'telefone' 
                              ? '(11) 98765-4321' 
                              : pixKeyType === 'email' 
                              ? 'pix@email.com' 
                              : 'Chave Pix informada'
                          }
                          value={pixKey} 
                          onChange={e => setPixKey(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white font-mono"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-neutral-600 font-medium mb-1">Nome do Titular da Conta (se diferente)</label>
                        <input 
                          type="text" 
                          placeholder="Nome completo do titular da conta bancária/Pix"
                          value={pixHolderName} 
                          onChange={e => setPixHolderName(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Grupo 3: Habilitações e Documentos (CNH) */}
                  <div className="p-3.5 rounded-xl bg-neutral-50/70 border border-neutral-200/70 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-orange-600" />
                      <h5 className="font-semibold text-neutral-800 uppercase tracking-wider text-[11px]">
                        Habilitações e Documentos (CNH)
                      </h5>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Número do Registro CNH</label>
                        <input 
                          type="text" 
                          placeholder="Registro CNH"
                          value={cnhNumber} 
                          onChange={e => setCnhNumber(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Categoria CNH</label>
                        <select
                          value={cnhCategory}
                          onChange={e => setCnhCategory(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white cursor-pointer"
                        >
                          <option value="">Não informada</option>
                          <option value="A">A (Moto)</option>
                          <option value="B">B (Carro)</option>
                          <option value="C">C (Caminhão)</option>
                          <option value="D">D (Ônibus / Transporte)</option>
                          <option value="E">E (Veículo Articulado)</option>
                          <option value="AB">AB</option>
                          <option value="AC">AC</option>
                          <option value="AD">AD</option>
                          <option value="AE">AE</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-neutral-600 font-medium mb-1">Validade da CNH</label>
                        <input 
                          type="date" 
                          value={cnhExpiry} 
                          onChange={e => setCnhExpiry(e.target.value)}
                          className="w-full px-3 py-1.5 border border-neutral-300 rounded-lg text-xs bg-white"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-neutral-600 font-medium mb-1">
                          Certificações e Habilitações Profissionais (separadas por vírgula)
                        </label>
                        <input 
                          type="text" 
                          placeholder="Ex.: NR-11 (Transporte de Cargas), NR-12 (Máquinas), Direção Defensiva"
                          value={certificationsInput} 
                          onChange={e => setCertificationsInput(e.target.value)}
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

      {/* Footer com Cancelar e Cadastrar Colaborador */}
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
            <span>Cadastrar Colaborador</span>
          )}
        </button>
      </div>
    </form>
  );
};

export default NovoOperadorModal;
