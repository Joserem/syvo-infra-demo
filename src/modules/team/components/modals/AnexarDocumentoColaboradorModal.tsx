import React, { useState, useRef } from 'react';
import { 
  FolderCheck, 
  X, 
  Upload, 
  FileText, 
  Calendar, 
  ChevronDown,
  ChevronUp,
  FileCheck2,
  Trash2,
  AlertCircle,
  Image as ImageIcon
} from 'lucide-react';
import { TeamMember, CollaboratorDocSubcategory, AppDocument } from '@/shared/types';
import { motion, AnimatePresence } from 'motion/react';
import { modalBackdropVariants, modalContentVariants } from '@/shared/animations/motionVariants';

interface AnexarDocumentoColaboradorModalProps {
  member: TeamMember;
  onClose: () => void;
  onSubmit: (doc: Omit<AppDocument, 'id'>) => void | Promise<any>;
}

export const CATEGORIAS_COLABORADOR: Array<{
  id: CollaboratorDocSubcategory;
  label: string;
}> = [
  { id: 'identificacao', label: 'CPF, RG e CNH' },
  { id: 'certificados', label: 'Certificados e Habilitações' },
  { id: 'endereco', label: 'Comprovantes de Endereço' },
  { id: 'bancario_pix', label: 'Comprovantes Bancários e Pix' },
  { id: 'trabalhistas', label: 'Documentos Trabalhistas e ASO' },
  { id: 'outros', label: 'Outros Documentos' }
];

export const AnexarDocumentoColaboradorModal: React.FC<AnexarDocumentoColaboradorModalProps> = ({
  member,
  onClose,
  onSubmit,
}) => {
  const [subCategory, setSubCategory] = useState<CollaboratorDocSubcategory>('identificacao');
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileDataUrl, setFileDataUrl] = useState<string | null>(null);
  const [selectedFileType, setSelectedFileType] = useState<'PDF' | 'JPG' | 'PNG' | 'WEBP'>('PDF');
  const [selectedFileSize, setSelectedFileSize] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Accordion state for optional additional fields
  const [isAdditionalOpen, setIsAdditionalOpen] = useState(false);
  const [expiryDate, setExpiryDate] = useState('');
  const [responsible, setResponsible] = useState('RH & Departamento Pessoal GB');
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const processFile = (file: File) => {
    setErrorMessage(null);
    const name = file.name;
    const ext = name.split('.').pop()?.toUpperCase() || 'PDF';
    let detectedType: 'PDF' | 'JPG' | 'PNG' | 'WEBP' = 'PDF';
    
    if (ext === 'JPG' || ext === 'JPEG') detectedType = 'JPG';
    else if (ext === 'PNG') detectedType = 'PNG';
    else if (ext === 'WEBP') detectedType = 'WEBP';
    else if (ext === 'PDF') detectedType = 'PDF';
    else {
      setErrorMessage('Formato não aceito. Selecione um arquivo PDF, JPG, PNG ou WebP.');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setErrorMessage('O arquivo selecionado excede o limite de 25 MB.');
      return;
    }

    setSelectedFile(file);
    setSelectedFileType(detectedType);

    const bytes = file.size;
    let sizeStr = '1.2 MB';
    if (bytes < 1024 * 1024) {
      sizeStr = `${Math.round(bytes / 1024)} KB`;
    } else {
      sizeStr = `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }
    setSelectedFileSize(sizeStr);

    if (!title.trim()) {
      const cleanName = name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setTitle(cleanName.charAt(0).toUpperCase() + cleanName.slice(1));
    }

    // Read file bytes into data URL for genuine preview and download
    const reader = new FileReader();
    reader.onload = (e) => {
      setFileDataUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleClearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    setFileDataUrl(null);
    setSelectedFileSize('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const calculateStatus = (expDate: string): 'valido' | 'vencendo' | 'vencido' | 'sem_validade' => {
    if (!expDate) return 'sem_validade';
    const today = new Date();
    const expiry = new Date(expDate);
    const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'vencido';
    if (diffDays <= 30) return 'vencendo';
    return 'valido';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!title.trim()) {
      setErrorMessage('Por favor, informe o nome do documento.');
      return;
    }

    if (!selectedFile) {
      setErrorMessage('Por favor, selecione ou arraste um arquivo digitalizado.');
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const status = calculateStatus(expiryDate);

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        category: 'colaboradores' as any,
        subCategory,
        relatedType: 'colaborador',
        relatedId: member.id,
        teamMemberId: member.id,
        relatedName: member.name,
        fileType: selectedFileType,
        fileSize: selectedFileSize || '1.0 MB',
        uploadDate: todayStr,
        expiryDate: expiryDate ? expiryDate : undefined,
        status,
        responsible: responsible.trim() || 'RH & Departamento Pessoal GB',
        notes: notes.trim() ? notes.trim() : undefined,
        url: fileDataUrl || undefined,
        file: selectedFile,
      } as any);

      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Falha ao anexar documento do colaborador.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        variants={modalBackdropVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        onClick={onClose}
        className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
      />
      <motion.div 
        variants={modalContentVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full flex flex-col max-h-[90vh] overflow-hidden border border-neutral-200 relative z-10"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 bg-neutral-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-200 flex items-center justify-center text-orange-600">
              <FolderCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-900">Anexar Documento</h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                {member.name}
              </p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Campo 1: Categoria do Documento (Select obrigatório) */}
          <div>
            <label className="block text-neutral-700 font-bold mb-1.5">
              Categoria do Documento *
            </label>
            <select
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value as CollaboratorDocSubcategory)}
              className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all cursor-pointer"
            >
              {CATEGORIAS_COLABORADOR.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Campo 2: Nome do Documento (Input obrigatório) */}
          <div>
            <label className="block text-neutral-700 font-bold mb-1.5">
              Nome do Documento *
            </label>
            <input 
              required
              type="text" 
              placeholder="Ex: CNH Categoria D, Comprovante de Residência"
              value={title} 
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all placeholder:text-neutral-400"
            />
          </div>

          {/* Campo 3: Arquivo Digitalizado (Compact drag and drop) */}
          <div>
            <label className="block text-neutral-700 font-bold mb-1.5">
              Arquivo Digitalizado *
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-4 text-center transition-all cursor-pointer ${
                isDragging 
                  ? 'border-orange-500 bg-orange-50/50' 
                  : selectedFile
                    ? 'border-emerald-300 bg-emerald-50/20'
                    : 'border-neutral-300 hover:border-orange-400 hover:bg-neutral-50/80 bg-neutral-50/30'
              }`}
            >
              {!selectedFile ? (
                <div className="flex flex-col items-center justify-center gap-1.5 py-1">
                  <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-semibold text-neutral-800">
                    Clique para selecionar ou arraste o arquivo aqui
                  </p>
                  <p className="text-[11px] text-neutral-400">
                    Formatos aceitos: PDF, JPG, PNG e WebP (até 25 MB)
                  </p>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-neutral-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                      {selectedFileType === 'PDF' ? (
                        <FileText className="w-4 h-4" />
                      ) : (
                        <ImageIcon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="text-left min-w-0">
                      <p className="font-semibold text-neutral-900 truncate text-xs">
                        {selectedFile.name}
                      </p>
                      <p className="text-[10px] text-neutral-400 font-mono mt-0.5">
                        {selectedFileType} • {selectedFileSize}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearFile}
                    className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer shrink-0"
                    title="Remover arquivo selecionado"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Seção Expansível: Informações Adicionais (Opcional) */}
          <div className="border border-neutral-200 rounded-xl overflow-hidden bg-neutral-50/40">
            <button
              type="button"
              onClick={() => setIsAdditionalOpen(!isAdditionalOpen)}
              className="w-full flex items-center justify-between px-4 py-3 text-left font-bold text-neutral-800 hover:bg-neutral-100/60 transition-colors cursor-pointer"
            >
              <span className="text-xs">Informações Adicionais (Opcional)</span>
              {isAdditionalOpen ? (
                <ChevronUp className="w-4 h-4 text-neutral-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-500" />
              )}
            </button>

            <AnimatePresence initial={false}>
              {isAdditionalOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="px-4 pb-4 pt-1 space-y-3.5 border-t border-neutral-100"
                >
                  {/* Data de Validade */}
                  <div>
                    <label className="block text-neutral-700 font-semibold mb-1 text-[11px]">
                      Data de Validade
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input 
                        type="date" 
                        value={expiryDate} 
                        onChange={e => setExpiryDate(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all bg-white"
                      />
                    </div>
                  </div>

                  {/* Emissor / Responsável */}
                  <div>
                    <label className="block text-neutral-700 font-semibold mb-1 text-[11px]">
                      Emissor / Responsável
                    </label>
                    <input 
                      type="text" 
                      placeholder="Ex: RH & Departamento Pessoal GB"
                      value={responsible} 
                      onChange={e => setResponsible(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all bg-white"
                    />
                  </div>

                  {/* Observações */}
                  <div>
                    <label className="block text-neutral-700 font-semibold mb-1 text-[11px]">
                      Observações
                    </label>
                    <textarea 
                      rows={2}
                      placeholder="Observações ou anotações internas complementares."
                      value={notes} 
                      onChange={e => setNotes(e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-all bg-white resize-none placeholder:text-neutral-400"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-3.5 bg-neutral-50/80 border-t border-neutral-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-xl hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-5 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-all shadow-xs active:scale-95 cursor-pointer flex items-center gap-1.5 disabled:opacity-50 disabled:pointer-events-none"
          >
            {isSubmitting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Enviando...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>Salvar Documento</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
