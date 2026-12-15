import React, { useState, useRef } from 'react';
import { 
  RefreshCw, 
  X, 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  FileText 
} from 'lucide-react';
import { documentsApi } from '@/shared/services/api/documentsApi';
import { AppDocument } from '@/shared/types';

interface SubstituirDocumentoModalProps {
  document: AppDocument;
  onClose: () => void;
  onSuccess: () => void;
}

export const SubstituirDocumentoModal: React.FC<SubstituirDocumentoModalProps> = ({
  document: doc,
  onClose,
  onSuccess
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [reason, setReason] = useState('Atualização de versão / renovação periódica');
  const [expiryDate, setExpiryDate] = useState(doc.expiryDate || '');
  const [notes, setNotes] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileSelected = (file: File) => {
    setFileError(null);
    setSubmitError(null);
    const ext = file.name.split('.').pop()?.toUpperCase() || '';
    const validExts = ['PDF', 'JPG', 'JPEG', 'PNG', 'WEBP', 'XLSX'];
    if (!validExts.includes(ext)) {
      setFileError('Formato inválido. Tipos permitidos: PDF, JPG, JPEG, PNG, WEBP, XLSX.');
      return;
    }

    const MAX_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
    if (file.size > MAX_SIZE_BYTES) {
      setFileError('Arquivo excede o limite máximo permitido de 25 MB.');
      return;
    }

    setSelectedFile(file);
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
    if (!selectedFile) {
      setFileError('Selecione o novo arquivo substituto.');
      return;
    }
    if (!reason.trim()) {
      setSubmitError('Informe a justificativa ou motivo da substituição.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('reason', reason.trim());
      if (expiryDate) {
        formData.append('expiryDate', expiryDate);
      }
      if (notes.trim()) {
        formData.append('notes', notes.trim());
      }

      await documentsApi.replaceDocument(doc.id, formData);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Falha ao substituir versão do documento:', err);
      setSubmitError(err?.message || 'Falha ao processar substituição. Tente novamente.');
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
            <RefreshCw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              Substituir Arquivo (Nova Versão)
            </h3>
            <p className="text-xs text-neutral-500">
              Cria uma nova versão preservando o histórico e a linhagem do documento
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

        {/* Resumo do Documento Atual */}
        <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-500">Documento Atual</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-200 text-neutral-700 font-bold">
              v{doc.version || 1}
            </span>
          </div>
          <p className="text-xs font-bold text-neutral-900 truncate">{doc.title}</p>
          <p className="text-[11px] text-neutral-500">
            Vínculo: <strong>{doc.relatedName || 'Geral'}</strong> • Formato: <strong>{doc.fileType}</strong>
          </p>
        </div>

        {/* Seleção do Novo Arquivo */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-neutral-700 font-semibold block text-xs">
              Novo Arquivo Substituto <span className="text-rose-500">*</span>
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
                  {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB • Pronto para substituição versionada
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <UploadCloud className="w-7 h-7 text-neutral-400 mx-auto" />
                <p className="text-xs font-semibold text-neutral-800">
                  Clique ou arraste a nova versão do arquivo
                </p>
                <p className="text-[11px] text-neutral-400">
                  Formatos: PDF, JPG, PNG, WEBP, XLSX • Máximo 25 MB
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

        {/* Motivo da Substituição */}
        <div>
          <label className="block text-neutral-700 font-semibold mb-1">
            Motivo / Justificativa da Substituição <span className="text-rose-500">*</span>
          </label>
          <input 
            required
            type="text" 
            placeholder="Ex: Renovação anual de apólice de seguro / Correção de ART"
            value={reason} 
            onChange={e => setReason(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-neutral-300 rounded-xl text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-orange-500 outline-none transition-all"
          />
        </div>

        {/* Nova Validade e Observações */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-neutral-600 font-medium mb-1">
              Nova Data de Validade (opcional)
            </label>
            <input 
              type="date" 
              value={expiryDate} 
              onChange={e => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-xs font-medium text-neutral-800 outline-none"
            />
          </div>

          <div>
            <label className="block text-neutral-600 font-medium mb-1">
              Notas Adicionais da Versão
            </label>
            <input 
              type="text" 
              placeholder="Ex: Assinado digitalmente via DocuSign"
              value={notes} 
              onChange={e => setNotes(e.target.value)}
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
              <span>Processando Nova Versão...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Confirmar Substituição</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
