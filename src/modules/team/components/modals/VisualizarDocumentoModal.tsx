import React, { useState, useEffect } from 'react';
import { 
  X, 
  Download, 
  Trash2, 
  FileText, 
  Calendar, 
  User, 
  AlertCircle,
  FileCheck,
  Image as ImageIcon,
  Loader2
} from 'lucide-react';
import { AppDocument } from '@/shared/types';
import { formatDateBR } from '@/shared/utils/formatters';
import { motion } from 'motion/react';
import { modalBackdropVariants, modalContentVariants } from '@/shared/animations/motionVariants';
import { documentsApi } from '@/shared/services/api/documentsApi';

interface VisualizarDocumentoModalProps {
  document: AppDocument;
  collaboratorName: string;
  canEdit: boolean;
  onClose: () => void;
  onDownload: (doc: AppDocument) => void;
  onDelete: (docId: string, title: string) => void;
}

const CATEGORY_NAMES: Record<string, string> = {
  identificacao: 'CPF, RG e CNH',
  certificados: 'Certificados e Habilitações',
  endereco: 'Comprovantes de Endereço',
  bancario_pix: 'Comprovantes Bancários e Pix',
  trabalhistas: 'Documentos Trabalhistas e ASO',
  outros: 'Outros Documentos',
  funcionarios: 'Documentos do Colaborador'
};

export const VisualizarDocumentoModal: React.FC<VisualizarDocumentoModalProps> = ({
  document,
  collaboratorName,
  canEdit,
  onClose,
  onDownload,
  onDelete
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoadingBlob, setIsLoadingBlob] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    const loadPreview = async () => {
      try {
        setIsLoadingBlob(true);
        const res = await documentsApi.previewDocument(document.id);
        if (active) {
          createdUrl = res.blobUrl;
          setBlobUrl(res.blobUrl);
        } else {
          URL.revokeObjectURL(res.blobUrl);
        }
      } catch (err) {
        console.warn('Falha ao obter visualização do documento:', err);
      } finally {
        if (active) setIsLoadingBlob(false);
      }
    };
    loadPreview();
    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [document.id]);

  const isExpired = document.status === 'vencido';
  const isExpiring = document.status === 'vencendo';
  const isValid = document.status === 'valido';

  const categoryLabel = document.subCategory 
    ? (CATEGORY_NAMES[document.subCategory] || document.subCategory)
    : (CATEGORY_NAMES[document.category] || document.category);

  const isImage = document.fileType === 'JPG' || document.fileType === 'PNG' || document.fileType === 'WEBP';
  const isPDF = document.fileType === 'PDF';
  const previewSource = blobUrl || (document.url && (document.url.startsWith('data:') || document.url.startsWith('blob:') || document.url.startsWith('http')) ? document.url : null);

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
        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full flex flex-col max-h-[92vh] overflow-hidden border border-neutral-200 relative z-10"
      >
        {/* Header - sem UUID */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-100 bg-neutral-50/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
              {isImage ? <ImageIcon className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                  {categoryLabel}
                </span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  isExpired ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                  isExpiring ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                  isValid ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                  'bg-neutral-100 text-neutral-600'
                }`}>
                  {isExpired ? '● Vencido' : isExpiring ? '● Vencendo em breve' : isValid ? '● Válido' : '● Sem Validade'}
                </span>
              </div>
              <h3 className="text-base font-bold text-neutral-900 tracking-tight mt-1 truncate max-w-[500px]" title={document.title}>
                {document.title}
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Colaborador: <strong className="text-neutral-700 font-semibold">{collaboratorName}</strong>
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

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-neutral-700">
          {/* Document Preview Canvas */}
          {isLoadingBlob ? (
            <div className="h-[360px] rounded-xl border border-neutral-200 bg-neutral-50 flex flex-col items-center justify-center gap-2 text-neutral-500">
              <Loader2 className="w-7 h-7 animate-spin text-orange-600" />
              <span className="text-xs font-semibold">Carregando visualização segura...</span>
            </div>
          ) : previewSource ? (
            <div className="rounded-xl border border-neutral-200 bg-neutral-100/50 p-2 overflow-hidden flex flex-col items-center justify-center">
              {isPDF ? (
                <iframe 
                  src={previewSource} 
                  title={document.title} 
                  className="w-full h-[460px] rounded-lg border border-neutral-200 bg-white"
                />
              ) : isImage ? (
                <img 
                  src={previewSource} 
                  alt={document.title} 
                  className="max-h-[460px] w-auto object-contain rounded-lg border border-neutral-200 bg-white shadow-xs"
                />
              ) : (
                <div className="p-8 text-center text-neutral-500">
                  <FileText className="w-12 h-12 text-neutral-400 mx-auto mb-2" />
                  <p className="font-semibold text-neutral-800">{document.title}</p>
                  <p className="text-xs text-neutral-400 font-mono mt-1">{document.fileType} • {document.fileSize}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-6 flex flex-col items-center justify-center text-center space-y-2">
              <div className="w-10 h-10 rounded-xl bg-neutral-200/70 text-neutral-600 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <strong className="text-xs font-bold text-neutral-800">
                {document.title}
              </strong>
              <p className="text-[11px] text-neutral-500 font-mono">
                {document.fileType} • {document.fileSize}
              </p>
              <p className="text-[11px] text-neutral-400 max-w-md pt-1 leading-relaxed">
                Arquivo digital não disponível para pré-visualização direta. Utilize a opção de download para salvar e abrir localmente.
              </p>
            </div>
          )}

          {/* Ficha Técnica do Documento */}
          <div className="bg-neutral-50/60 rounded-xl border border-neutral-200/80 p-4 space-y-3">
            <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider text-[11px]">
              Ficha Técnica do Documento
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-white p-2.5 rounded-lg border border-neutral-200/60">
                <span className="text-[10px] text-neutral-400 block font-medium">Categoria</span>
                <strong className="text-neutral-800 text-xs mt-0.5 block truncate">
                  {categoryLabel}
                </strong>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-neutral-200/60">
                <span className="text-[10px] text-neutral-400 block font-medium">Formato & Tamanho</span>
                <strong className="text-neutral-800 text-xs mt-0.5 block font-mono">
                  {document.fileType} • {document.fileSize}
                </strong>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-neutral-200/60">
                <span className="text-[10px] text-neutral-400 block font-medium">Data de Cadastro</span>
                <strong className="text-neutral-800 text-xs mt-0.5 block font-mono">
                  {formatDateBR(document.uploadDate)}
                </strong>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-neutral-200/60">
                <span className="text-[10px] text-neutral-400 block font-medium">Vencimento / Validade</span>
                <strong className={`text-xs mt-0.5 block font-mono ${
                  isExpired ? 'text-rose-600' : isExpiring ? 'text-amber-600' : 'text-neutral-800'
                }`}>
                  {document.expiryDate ? formatDateBR(document.expiryDate) : 'Sem Validade Cadastrada'}
                </strong>
              </div>

              <div className="bg-white p-2.5 rounded-lg border border-neutral-200/60 sm:col-span-2">
                <span className="text-[10px] text-neutral-400 block font-medium">Responsável / Emissor</span>
                <strong className="text-neutral-800 text-xs mt-0.5 block truncate">
                  {document.responsible || 'RH & Departamento Pessoal GB'}
                </strong>
              </div>
            </div>

            {/* Observações */}
            {document.notes && (
              <div className="bg-white p-3 rounded-lg border border-neutral-200/60 mt-2">
                <span className="text-[10px] text-neutral-400 block font-medium mb-1">
                  Observações
                </span>
                <p className="text-xs text-neutral-700 leading-relaxed">
                  {document.notes}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-neutral-50 border-t border-neutral-100">
          <div>
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(document.id, document.title);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir Documento</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
            >
              Fechar
            </button>
            <button
              type="button"
              onClick={() => onDownload(document)}
              className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar Documento</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
