import React, { useState, useRef } from 'react';
import { 
  FolderCheck, 
  X, 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  AlertCircle,
  Building2,
  Truck,
  UsersRound,
  Wrench,
  Folder,
  FileSpreadsheet,
  FileImage,
  Loader2
} from 'lucide-react';
import { DocumentCategory, AppDocument } from '@/shared/types';

interface NovoDocumentoModalProps {
  onClose: () => void;
  onSubmit: (data: any) => void | Promise<any>;
  machines: any[];
  projects: any[];
  team: any[];
  maintenances?: any[];
  defaultRelatedType?: any;
  defaultRelatedId?: string;
  initialData?: AppDocument;
}

export const NovoDocumentoModal: React.FC<NovoDocumentoModalProps> = ({
  onClose,
  onSubmit,
  machines,
  projects,
  team,
  maintenances = [],
  defaultRelatedType,
  defaultRelatedId,
  initialData
}) => {
  const isEditing = !!initialData;
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mapeamento inicial de categoria unificada
  const getInitialCategoryUnified = (): 'obras' | 'maquinas' | 'colaboradores' | 'manutencoes' | 'gerais' => {
    if (initialData) {
      const cat = String(initialData.category || '');
      const rel = String(initialData.relatedType || '');
      if (rel === 'projeto' || rel === 'obra' || cat === 'projetos' || cat === 'obras' || cat === 'contratos') return 'obras';
      if (rel === 'maquina' || cat === 'maquinas') return 'maquinas';
      if (rel === 'operador' || rel === 'colaborador' || cat === 'funcionarios' || cat === 'colaboradores') return 'colaboradores';
      if (rel === 'manutencao' || cat === 'manutencoes') return 'manutencoes';
      return 'gerais';
    }
    if (defaultRelatedType === 'projeto' || defaultRelatedType === 'obra') return 'obras';
    if (defaultRelatedType === 'maquina') return 'maquinas';
    if (defaultRelatedType === 'operador' || defaultRelatedType === 'colaborador') return 'colaboradores';
    if (defaultRelatedType === 'manutencao') return 'manutencoes';
    if (defaultRelatedType === 'geral') return 'gerais';
    return 'obras';
  };

  const initialCatUnified = getInitialCategoryUnified();

  const getInitialRelatedId = (): string => {
    if (initialData?.relatedId) return initialData.relatedId;
    if (defaultRelatedId) return defaultRelatedId;
    if (initialCatUnified === 'obras') return projects[0]?.id || '';
    if (initialCatUnified === 'maquinas') return machines[0]?.id || '';
    if (initialCatUnified === 'colaboradores') return team[0]?.id || '';
    if (initialCatUnified === 'manutencoes') return maintenances[0]?.id || '';
    return '';
  };

  const getInitialRelatedType = (): string => {
    if (initialData?.relatedType) {
      if (initialData.relatedType === 'projeto') return 'obra';
      if (initialData.relatedType === 'operador') return 'colaborador';
      return initialData.relatedType;
    }
    if (defaultRelatedType) {
      if (defaultRelatedType === 'projeto') return 'obra';
      if (defaultRelatedType === 'operador') return 'colaborador';
      return defaultRelatedType;
    }
    if (initialCatUnified === 'obras') return 'obra';
    if (initialCatUnified === 'maquinas') return 'maquina';
    if (initialCatUnified === 'colaboradores') return 'colaborador';
    if (initialCatUnified === 'manutencoes') return 'manutencao';
    return 'geral';
  };

  const [categoryUnified, setCategoryUnified] = useState<'obras' | 'maquinas' | 'colaboradores' | 'manutencoes' | 'gerais'>(initialCatUnified);

  const [form, setForm] = useState({
    title: initialData?.title || '',
    description: initialData?.notes || '',
    category: (initialData?.category || initialCatUnified) as DocumentCategory,
    subCategory: initialData?.subCategory || 'outros',
    relatedType: getInitialRelatedType() as any,
    relatedId: getInitialRelatedId(),
    fileType: initialData?.fileType || ('PDF' as any),
    fileSize: initialData?.fileSize || '',
    fileName: initialData?.title ? `${initialData.title}.${(initialData.fileType || 'pdf').toLowerCase()}` : '',
    issueDate: initialData?.uploadDate || new Date().toISOString().split('T')[0],
    expiryDate: initialData?.expiryDate || '',
    responsible: initialData?.responsible || 'Administração GB Locações',
    notes: initialData?.notes || ''
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Sincroniza categoria e relatedType quando o usuário muda a Categoria Unificada
  const handleCategoryChange = (cat: 'obras' | 'maquinas' | 'colaboradores' | 'manutencoes' | 'gerais') => {
    setCategoryUnified(cat);
    setSubmitError(null);
    if (cat === 'obras') {
      setForm(prev => ({ ...prev, relatedType: 'obra', category: 'obras' as any, relatedId: projects[0]?.id || '' }));
    } else if (cat === 'maquinas') {
      setForm(prev => ({ ...prev, relatedType: 'maquina', category: 'maquinas' as any, relatedId: machines[0]?.id || '' }));
    } else if (cat === 'colaboradores') {
      setForm(prev => ({ ...prev, relatedType: 'colaborador', category: 'colaboradores' as any, relatedId: team[0]?.id || '' }));
    } else if (cat === 'manutencoes') {
      setForm(prev => ({ ...prev, relatedType: 'manutencao', category: 'manutencoes' as any, relatedId: maintenances[0]?.id || '' }));
    } else {
      setForm(prev => ({ ...prev, relatedType: 'geral', category: 'gerais' as any, relatedId: '' }));
    }
  };

  // Manipulação e validação de arquivo real (PDF, JPG, JPEG, PNG, WEBP, XLSX - máx 25 MB)
  const handleFileSelected = (file: File) => {
    setFileError(null);
    setSubmitError(null);
    const ext = file.name.split('.').pop()?.toUpperCase() || '';
    const validExts = ['PDF', 'JPG', 'JPEG', 'PNG', 'WEBP', 'XLSX'];
    if (!validExts.includes(ext)) {
      setFileError('Formato de arquivo não suportado. Permitidos: PDF, JPG, JPEG, PNG, WEBP ou XLSX.');
      return;
    }

    const MAX_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
    if (file.size > MAX_SIZE_BYTES) {
      setFileError('Arquivo muito grande. O limite máximo permitido pelo sistema é de 25 MB.');
      return;
    }

    const resolvedType = ext === 'JPEG' ? 'JPG' : ext;
    const sizeInMB = file.size / (1024 * 1024);
    const sizeStr = sizeInMB >= 1 ? `${sizeInMB.toFixed(1)} MB` : `${Math.round(file.size / 1024)} KB`;

    setSelectedFile(file);
    setForm(prev => ({
      ...prev,
      fileName: file.name,
      fileType: resolvedType as any,
      fileSize: sizeStr,
      title: prev.title ? prev.title : file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ")
    }));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    if (!isEditing && !selectedFile) {
      setFileError('Selecione um arquivo válido (PDF, Imagem ou Planilha) para realizar o upload.');
      return;
    }

    if (categoryUnified !== 'gerais' && !form.relatedId) {
      const entityLabel = categoryUnified === 'obras' ? 'uma obra'
        : categoryUnified === 'maquinas' ? 'uma máquina'
        : categoryUnified === 'colaboradores' ? 'um colaborador'
        : 'uma manutenção';
      setSubmitError(`Por favor, selecione ${entityLabel} para vincular o documento.`);
      return;
    }

    let relName = 'Geral (GB Locações)';
    if (categoryUnified === 'maquinas') {
      const m = machines.find(item => item.id === form.relatedId);
      if (m) relName = `${m.name} (${m.code})`;
    } else if (categoryUnified === 'obras') {
      const p = projects.find(item => item.id === form.relatedId);
      if (p) relName = p.name;
    } else if (categoryUnified === 'colaboradores') {
      const t = team.find(item => item.id === form.relatedId);
      if (t) relName = t.name;
    } else if (categoryUnified === 'manutencoes') {
      const mt = maintenances.find(item => item.id === form.relatedId);
      if (mt) relName = `${mt.code} - ${mt.title}`;
    }

    // Calcula status de validade
    let status: 'valido' | 'vencendo' | 'vencido' | 'sem_validade' = 'sem_validade';
    if (form.expiryDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const exp = new Date(form.expiryDate);
      exp.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays < 0) status = 'vencido';
      else if (diffDays <= 30) status = 'vencendo';
      else status = 'valido';
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        ...form,
        category: categoryUnified === 'gerais' ? 'gerais' : (categoryUnified || form.category),
        relatedType: categoryUnified === 'gerais' ? 'geral' 
          : categoryUnified === 'obras' ? 'obra' 
          : categoryUnified === 'maquinas' ? 'maquina' 
          : categoryUnified === 'colaboradores' ? 'colaborador' 
          : 'manutencao',
        relatedId: categoryUnified === 'gerais' ? '' : form.relatedId,
        projectId: categoryUnified === 'obras' ? form.relatedId : undefined,
        machineId: categoryUnified === 'maquinas' ? form.relatedId : undefined,
        teamMemberId: categoryUnified === 'colaboradores' ? form.relatedId : undefined,
        maintenanceId: categoryUnified === 'manutencoes' ? form.relatedId : undefined,
        file: selectedFile,
        relatedName: relName,
        status
      };
      await onSubmit(payload);
      onClose();
    } catch (err: any) {
      console.error('Erro ao submeter documento:', err);
      setSubmitError(err?.message || 'Falha ao salvar o documento. Verifique os dados e tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full max-h-[90vh] overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
            <FolderCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              {isEditing ? 'Editar Documento' : 'Upload de Documento'}
            </h3>
            <p className="text-xs text-neutral-500">
              {isEditing 
                ? 'Atualize as informações, vínculo e validade do arquivo'
                : 'Centralize contratos, laudos, ARTs, notas fiscais e documentação'}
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
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        {submitError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Título do Documento */}
        <div>
          <label className="block text-neutral-700 font-semibold mb-1">
            Nome do Documento <span className="text-rose-500">*</span>
          </label>
          <input 
            required
            type="text" 
            placeholder="Ex: Contrato de Locação Cyrela ou Laudo NR-12 CAT 320"
            value={form.title} 
            onChange={e => setForm({ ...form, title: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-semibold text-neutral-900 placeholder:text-neutral-400 focus:border-orange-500 outline-none transition-all"
          />
        </div>

        {/* Descrição */}
        <div>
          <label className="block text-neutral-700 font-semibold mb-1">
            Descrição / Objeto do Documento
          </label>
          <input 
            type="text" 
            placeholder="Ex: Contrato assinado com aditivo de seguro ou Laudo de conformidade mecânica"
            value={form.description} 
            onChange={e => setForm({ ...form, description: e.target.value })}
            className="w-full px-3.5 py-2 border border-neutral-300 rounded-xl text-xs text-neutral-800 placeholder:text-neutral-400 focus:border-orange-500 outline-none transition-all"
          />
        </div>

        {/* Categoria Unificada */}
        <div>
          <label className="block text-neutral-700 font-semibold mb-1.5">
            Categoria Unificada <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { id: 'obras', label: 'Obras', icon: Building2 },
              { id: 'maquinas', label: 'Máquinas', icon: Truck },
              { id: 'colaboradores', label: 'Colaboradores', icon: UsersRound },
              { id: 'manutencoes', label: 'Manutenções', icon: Wrench },
              { id: 'gerais', label: 'Gerais', icon: Folder },
            ].map(cat => {
              const Icon = cat.icon;
              const isSelected = categoryUnified === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id as any)}
                  className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    isSelected 
                      ? 'border-orange-500 bg-orange-50 text-orange-700 font-bold shadow-xs' 
                      : 'border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700 font-medium'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-orange-600' : 'text-neutral-400'}`} />
                  <span className="text-[11px] truncate w-full">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cadastro Vinculado Dinâmico */}
        <div className="bg-neutral-50 p-4 rounded-xl border border-neutral-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-neutral-700 font-semibold block text-xs">
              Cadastro Vinculado {categoryUnified !== 'gerais' && <span className="text-rose-500">*</span>}
            </label>
            <span className="text-[10px] text-neutral-500 font-medium">
              Aparecerá automaticamente na ficha do item
            </span>
          </div>

          {categoryUnified === 'obras' && (
            <select
              value={form.relatedId}
              onChange={e => setForm({ ...form, relatedId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium text-neutral-800 outline-none cursor-pointer"
            >
              <option value="">Selecione a Obra...</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
              ))}
            </select>
          )}

          {categoryUnified === 'maquinas' && (
            <select
              value={form.relatedId}
              onChange={e => setForm({ ...form, relatedId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium text-neutral-800 outline-none cursor-pointer"
            >
              <option value="">Selecione a Máquina da Frota...</option>
              {machines.map(m => (
                <option key={m.id} value={m.id}>{m.code} - {m.name} ({m.category || m.type})</option>
              ))}
            </select>
          )}

          {categoryUnified === 'colaboradores' && (
            <select
              value={form.relatedId}
              onChange={e => setForm({ ...form, relatedId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium text-neutral-800 outline-none cursor-pointer"
            >
              <option value="">Selecione o Colaborador...</option>
              {team.map(t => (
                <option key={t.id} value={t.id}>{t.name} ({t.role})</option>
              ))}
            </select>
          )}

          {categoryUnified === 'manutencoes' && (
            <select
              value={form.relatedId}
              onChange={e => setForm({ ...form, relatedId: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs bg-white font-medium text-neutral-800 outline-none cursor-pointer"
            >
              <option value="">Selecione a Ordem de Manutenção...</option>
              {maintenances.map(mt => (
                <option key={mt.id} value={mt.id}>{mt.code} - {mt.title} ({mt.machineName || 'Máquina'})</option>
              ))}
            </select>
          )}

          {categoryUnified === 'gerais' && (
            <div className="p-2.5 bg-white rounded-lg border border-neutral-200 text-xs text-neutral-600 flex items-center gap-2">
              <Folder className="w-4 h-4 text-neutral-400 shrink-0" />
              <span>Documento institucional ou administrativo geral da GB Locações (sem vínculo com ativo específico).</span>
            </div>
          )}
        </div>

        {/* Upload de Arquivo Real (PDF, JPG, PNG, WebP, XLSX) */}
        {!isEditing && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-neutral-700 font-semibold block text-xs">
                Arquivo Digitalizado (PDF, JPG, PNG, WebP, XLSX) <span className="text-rose-500">*</span>
              </label>
              <span className="text-[10px] text-neutral-500 font-mono">Máx. 25 MB</span>
            </div>
            
            <input 
              type="file" 
              ref={fileInputRef}
              accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx"
              className="hidden" 
              onChange={e => {
                if (e.target.files && e.target.files[0]) {
                  handleFileSelected(e.target.files[0]);
                }
              }}
            />

            <div 
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-4 text-center transition-all cursor-pointer ${
                isDragging 
                  ? 'border-orange-500 bg-orange-50/50' 
                  : selectedFile
                    ? 'border-emerald-400 bg-emerald-50/40'
                    : 'border-neutral-300 hover:border-orange-400 hover:bg-neutral-50/50'
              }`}
            >
              {selectedFile ? (
                <div className="space-y-1">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                  <p className="text-xs font-bold text-neutral-900 truncate max-w-sm mx-auto">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    {form.fileType} • {form.fileSize} • Arquivo pronto para envio seguro
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <UploadCloud className="w-7 h-7 text-neutral-400 mx-auto" />
                  <p className="text-xs font-semibold text-neutral-800">
                    Arraste ou clique para selecionar o arquivo
                  </p>
                  <p className="text-[11px] text-neutral-400">
                    Formatos suportados: PDF, JPG, PNG, WEBP, XLSX • Limite: 25 MB
                  </p>
                </div>
              )}
            </div>

            {fileError && (
              <p className="text-[11px] text-rose-600 font-medium mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{fileError}</span>
              </p>
            )}
          </div>
        )}

        {/* Datas e Metadados */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-neutral-600 font-medium mb-1">Data de Emissão</label>
            <input 
              type="date" 
              value={form.issueDate} 
              onChange={e => setForm({ ...form, issueDate: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 outline-none"
            />
          </div>

          <div>
            <label className="block text-neutral-600 font-medium mb-1">Data de Validade (opcional)</label>
            <input 
              type="date" 
              value={form.expiryDate} 
              onChange={e => setForm({ ...form, expiryDate: e.target.value })}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 outline-none"
            />
          </div>

          <div>
            <label className="block text-neutral-600 font-medium mb-1">Responsável / Emissor</label>
            <input 
              type="text" 
              value={form.responsible} 
              onChange={e => setForm({ ...form, responsible: e.target.value })}
              placeholder="Ex: Engenharia / Diretoria / RH"
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 outline-none"
            />
          </div>

          <div>
            <label className="block text-neutral-600 font-medium mb-1">Observações Internas (opcional)</label>
            <input 
              type="text"
              value={form.notes} 
              onChange={e => setForm({ ...form, notes: e.target.value })}
              placeholder="Ex: Contrato assinado digitalmente..."
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 active:scale-95 rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{isEditing ? 'Salvando...' : 'Enviando...'}</span>
            </>
          ) : (
            <span>{isEditing ? 'Salvar Alterações' : 'Salvar Documento'}</span>
          )}
        </button>
      </div>
    </form>
  );
};
