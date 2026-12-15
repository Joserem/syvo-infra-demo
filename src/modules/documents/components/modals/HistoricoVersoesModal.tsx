import React, { useEffect, useState } from 'react';
import { 
  History, 
  X, 
  Download, 
  Eye, 
  FileText, 
  CheckCircle2, 
  Loader2, 
  AlertCircle,
  Clock,
  User,
  ShieldCheck
} from 'lucide-react';
import { documentsApi, DocumentDTO } from '@/shared/services/api/documentsApi';
import { AppDocument } from '@/shared/types';
import { formatDateBR } from '@/shared/utils/formatters';

interface HistoricoVersoesModalProps {
  document: AppDocument;
  onClose: () => void;
  onPreview: (docId: string, title: string, fileType: string) => void;
  onDownload: (docId: string, fileName: string) => void;
}

export const HistoricoVersoesModal: React.FC<HistoricoVersoesModalProps> = ({
  document: doc,
  onClose,
  onPreview,
  onDownload
}) => {
  const [versions, setVersions] = useState<DocumentDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchHistory = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const res = await documentsApi.getVersions(doc.id);
        if (mounted) {
          setVersions(res?.data || []);
        }
      } catch (err: any) {
        console.error('Falha ao obter histórico de versões:', err);
        if (mounted) {
          setError(err?.message || 'Falha ao carregar versões históricas deste documento.');
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    fetchHistory();
    return () => {
      mounted = false;
    };
  }, [doc.id]);

  const formatBytes = (bytes: number) => {
    if (!bytes) return '—';
    const mb = bytes / (1024 * 1024);
    if (mb >= 1) return `${mb.toFixed(1)} MB`;
    return `${Math.round(bytes / 1024)} KB`;
  };

  return (
    <div className="flex flex-col h-full max-h-[90vh] overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">
              Histórico de Versões
            </h3>
            <p className="text-xs text-neutral-500">
              {doc.title} • Linhagem e rastreabilidade documental
            </p>
          </div>
        </div>
        <button 
          type="button" 
          onClick={onClose} 
          className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-neutral-700">
        {isLoading && (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-neutral-500">
            <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
            <span className="text-xs">Carregando histórico de versões...</span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {!isLoading && !error && versions.length === 0 && (
          <div className="py-8 text-center text-neutral-500">
            <p>Nenhuma versão anterior registrada para este documento.</p>
          </div>
        )}

        {!isLoading && !error && versions.length > 0 && (
          <div className="relative border-l-2 border-neutral-200 ml-4 pl-6 space-y-6">
            {versions.map((ver, idx) => {
              const isCurrent = ver.isCurrentVersion || ver.id === doc.id;
              return (
                <div key={ver.id} className="relative group">
                  {/* Timeline bullet */}
                  <div className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 bg-white flex items-center justify-center ${
                    isCurrent 
                      ? 'border-emerald-500 ring-4 ring-emerald-100' 
                      : 'border-neutral-300'
                  }`}>
                    {isCurrent && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                  </div>

                  {/* Card da Versão */}
                  <div className={`p-4 rounded-xl border transition-all ${
                    isCurrent 
                      ? 'bg-emerald-50/30 border-emerald-200 shadow-xs' 
                      : 'bg-white border-neutral-200 hover:border-neutral-300'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${
                          isCurrent 
                            ? 'bg-emerald-600 text-white' 
                            : 'bg-neutral-200 text-neutral-700'
                        }`}>
                          v{ver.version || 1}
                        </span>

                        {isCurrent && (
                          <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                            Versão Vigente
                          </span>
                        )}

                        <span className="text-xs font-semibold text-neutral-900 truncate max-w-xs">
                          {ver.fileName || ver.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPreview(ver.id, ver.title, ver.fileExtension || 'PDF')}
                          className="px-2.5 py-1 text-[11px] font-semibold text-neutral-700 bg-white hover:bg-neutral-100 border border-neutral-200 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-neutral-500" />
                          <span>Visualizar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownload(ver.id, ver.fileName || `${ver.title}.${ver.fileExtension || 'pdf'}`)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-orange-600" />
                          <span>Baixar</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-neutral-500 pt-2 border-t border-neutral-100">
                      <div>
                        <span className="block text-neutral-400 font-medium">Tamanho</span>
                        <span className="font-semibold text-neutral-700">
                          {formatBytes(ver.fileSizeBytes)}
                        </span>
                      </div>

                      <div>
                        <span className="block text-neutral-400 font-medium">Data do Envio</span>
                        <span className="font-semibold text-neutral-700">
                          {formatDateBR(ver.createdAt)}
                        </span>
                      </div>

                      <div>
                        <span className="block text-neutral-400 font-medium">Validade</span>
                        <span className="font-semibold text-neutral-700">
                          {ver.expiryDate ? formatDateBR(ver.expiryDate) : 'Não expira'}
                        </span>
                      </div>

                      <div>
                        <span className="block text-neutral-400 font-medium">Enviado por</span>
                        <span className="font-semibold text-neutral-700 truncate block">
                          {ver.uploadedByName || ver.responsible || 'Sistema'}
                        </span>
                      </div>
                    </div>

                    {ver.notes && (
                      <div className="mt-2 text-[11px] bg-neutral-100/60 p-2 rounded-lg text-neutral-600">
                        <span className="font-semibold text-neutral-700">Motivo/Nota: </span>
                        {ver.notes}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end px-6 py-3.5 bg-neutral-50 border-t border-neutral-200">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
        >
          Fechar
        </button>
      </div>
    </div>
  );
};
