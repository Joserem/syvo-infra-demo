import React, { useState, useMemo, useEffect } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Download, 
  Eye, 
  Pencil, 
  Trash2, 
  ExternalLink, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Building2, 
  Truck, 
  UsersRound, 
  Wrench, 
  Folder, 
  ShieldAlert, 
  Filter, 
  X, 
  UploadCloud, 
  FileSpreadsheet, 
  FileImage, 
  Info,
  History,
  Loader2
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatDateBR } from '@/shared/utils/formatters';
import { canViewSensitiveTeamData, canEditTeam } from '@/shared/security/permissions';
import { AppDocument, DocumentCategory } from '@/shared/types';
import { motion, AnimatePresence } from 'motion/react';
import { PREMIUM_EASING } from '@/shared/animations/motionVariants';
import { 
  NovoDocumentoModal, 
  SubstituirDocumentoModal, 
  HistoricoVersoesModal 
} from './components/modals';
import { documentsApi } from '@/shared/services/api/documentsApi';

type CategoryFilterType = 'todas' | 'obras' | 'maquinas' | 'colaboradores' | 'manutencoes' | 'gerais';
type StatusFilterType = 'todos' | 'validos' | 'vencendo' | 'vencidos';

export const DocumentsModule: React.FC = () => {
  const { 
    documents,
    documentSummary,
    isLoadingDocuments,
    refreshDocuments,
    addDocument, 
    updateDocument, 
    deleteDocument, 
    machines, 
    projects, 
    team, 
    maintenances, 
    currentUser, 
    setActiveTab, 
    setSelectedMachineId, 
    setSelectedProjectId, 
    setSelectedOperatorId 
  } = useApp();

  // Permissões de acesso
  const canViewSensitive = canViewSensitiveTeamData(currentUser?.role);
  const canManage = canEditTeam(currentUser?.role);

  // Estados de Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilterType>('todas');
  const [relatedEntityFilter, setRelatedEntityFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('todos');

  // Estados de Modais
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<AppDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<AppDocument | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [replacingDoc, setReplacingDoc] = useState<AppDocument | null>(null);
  const [historyDoc, setHistoryDoc] = useState<AppDocument | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<AppDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Helper para mapear qualquer documento para a categoria unificada
  const getUnifiedCategory = (doc: AppDocument): 'obras' | 'maquinas' | 'colaboradores' | 'manutencoes' | 'gerais' => {
    if (doc.relatedType === 'projeto' || doc.category === 'projetos' || doc.category === 'contratos') {
      return 'obras';
    }
    if (doc.relatedType === 'maquina' || doc.category === 'maquinas') {
      return 'maquinas';
    }
    if (doc.relatedType === 'operador' || doc.category === 'funcionarios') {
      return 'colaboradores';
    }
    if (doc.relatedType === 'manutencao' || doc.category === 'manutencoes') {
      return 'manutencoes';
    }
    return 'gerais';
  };

  // Helper para calcular status e badge de vencimento em tempo real
  const getDocExpiryInfo = (doc: AppDocument) => {
    if (!doc.expiryDate) {
      return { 
        status: 'sem_validade', 
        label: 'Não expira', 
        daysLeft: null, 
        badgeClass: 'text-neutral-500 bg-neutral-100 border-neutral-200' 
      };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(doc.expiryDate);
    expDate.setHours(0, 0, 0, 0);
    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { 
        status: 'vencido', 
        label: `Vencido (${formatDateBR(doc.expiryDate)})`, 
        daysLeft: diffDays, 
        badgeClass: 'text-rose-700 bg-rose-50 border-rose-200 font-bold' 
      };
    }
    if (diffDays <= 30) {
      return { 
        status: 'vencendo', 
        label: diffDays === 0 ? 'Vence hoje!' : `Vence em ${diffDays}d (${formatDateBR(doc.expiryDate)})`, 
        daysLeft: diffDays, 
        badgeClass: 'text-amber-800 bg-amber-50 border-amber-200 font-bold' 
      };
    }
    return { 
      status: 'valido', 
      label: `Válido até ${formatDateBR(doc.expiryDate)}`, 
      daysLeft: diffDays, 
      badgeClass: 'text-emerald-700 bg-emerald-50 border-emerald-200' 
    };
  };

  // Filtragem de documentos com controle de acesso para dados sensíveis
  const filteredDocs = useMemo(() => {
    return documents.filter(doc => {
      // 1. Controle de segurança: documentos sensíveis de colaboradores restritos
      const isSensitiveDoc = doc.subCategory === 'bancario_pix' || doc.subCategory === 'identificacao';
      if (isSensitiveDoc && !canViewSensitive) {
        return false;
      }

      // 2. Filtro de Categoria Unificada
      const docCat = getUnifiedCategory(doc);
      if (categoryFilter !== 'todas' && docCat !== categoryFilter) {
        return false;
      }

      // 3. Filtro de Cadastro Vinculado
      if (relatedEntityFilter !== 'todos' && doc.relatedId !== relatedEntityFilter) {
        return false;
      }

      // 4. Filtro de Situação / Vencimento
      const expiry = getDocExpiryInfo(doc);
      if (statusFilter === 'validos' && expiry.status !== 'valido' && expiry.status !== 'sem_validade') {
        return false;
      }
      if (statusFilter === 'vencendo' && expiry.status !== 'vencendo') {
        return false;
      }
      if (statusFilter === 'vencidos' && expiry.status !== 'vencido') {
        return false;
      }

      // 5. Busca por texto
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesTitle = doc.title.toLowerCase().includes(q);
        const matchesRelated = doc.relatedName ? doc.relatedName.toLowerCase().includes(q) : false;
        const matchesNotes = doc.notes ? doc.notes.toLowerCase().includes(q) : false;
        const matchesType = (doc.fileType || '').toLowerCase().includes(q);
        return matchesTitle || matchesRelated || matchesNotes || matchesType;
      }

      return true;
    });
  }, [documents, categoryFilter, relatedEntityFilter, statusFilter, searchTerm, canViewSensitive]);

  // Contadores para os Cards de Resumo (derivados do backend quando disponíveis)
  const metrics = useMemo(() => {
    if (documentSummary) {
      return {
        total: documentSummary.total,
        obras: documentSummary.obras,
        maquinas: documentSummary.maquinas,
        colaboradores: documentSummary.colaboradores,
        vencidosOuVencendo: documentSummary.vencidosOuVencendo
      };
    }

    const total = documents.length;
    let obras = 0;
    let maquinas = 0;
    let colaboradores = 0;
    let vencidosOuVencendo = 0;

    documents.forEach(doc => {
      const cat = getUnifiedCategory(doc);
      if (cat === 'obras') obras++;
      if (cat === 'maquinas' || cat === 'manutencoes') maquinas++;
      if (cat === 'colaboradores') colaboradores++;

      const expiry = getDocExpiryInfo(doc);
      if (expiry.status === 'vencido' || expiry.status === 'vencendo') {
        vencidosOuVencendo++;
      }
    });

    return { total, obras, maquinas, colaboradores, vencidosOuVencendo };
  }, [documents, documentSummary]);

  // Abertura de Preview com carregamento autenticado de Blob
  const handleOpenPreview = async (doc: AppDocument) => {
    setPreviewDoc(doc);
    setIsLoadingPreview(true);
    setPreviewBlobUrl(null);

    try {
      const { blobUrl } = await documentsApi.previewDocument(doc.id);
      setPreviewBlobUrl(blobUrl);
    } catch (err) {
      console.error('Falha ao obter visualização do documento:', err);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  // Preview de versões específicas do histórico
  const handleOpenVersionPreview = async (docId: string, title: string, fileType: string) => {
    const virtualDoc: AppDocument = {
      id: docId,
      title,
      fileType: fileType as any,
      fileSize: 'Versão Histórica',
      uploadDate: new Date().toISOString().split('T')[0],
      category: 'outros',
      relatedType: 'geral',
      relatedName: 'Histórico de Versão',
      status: 'valido',
      responsible: 'Sistema'
    };
    handleOpenPreview(virtualDoc);
  };

  // Fechamento e liberação de memória do Blob de Preview
  const handleClosePreview = () => {
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
    }
    setPreviewBlobUrl(null);
    setPreviewDoc(null);
    setIsLoadingPreview(false);
  };

  // Download seguro de arquivo via stream autenticado (sem JWT em URL)
  const handleDownload = async (doc: AppDocument) => {
    try {
      setDownloadingId(doc.id);
      const ext = (doc.fileType || 'pdf').toLowerCase();
      const filename = `${doc.title.replace(/[/\\?%*:|"<>]/g, '_')}.${ext}`;
      await documentsApi.downloadDocument(doc.id, filename);
    } catch (err: any) {
      console.error('Falha ao baixar arquivo:', err);
      window.alert(err?.message || 'Falha ao realizar download do arquivo.');
    } finally {
      setDownloadingId(null);
    }
  };

  // Download de versões específicas
  const handleDownloadVersion = async (docId: string, fileName: string) => {
    try {
      setDownloadingId(docId);
      await documentsApi.downloadDocument(docId, fileName);
    } catch (err: any) {
      console.error('Falha ao baixar versão histórica:', err);
      window.alert(err?.message || 'Falha ao realizar download do arquivo.');
    } finally {
      setDownloadingId(null);
    }
  };

  // Confirmação de exclusão lógica
  const handleConfirmDelete = async () => {
    if (!deletingDoc) return;
    setIsDeleting(true);
    try {
      await deleteDocument(deletingDoc.id);
      setDeletingDoc(null);
    } catch (err: any) {
      console.error('Erro ao excluir documento:', err);
      window.alert(err?.message || 'Falha ao excluir documento.');
    } finally {
      setIsDeleting(false);
    }
  };

  // Navegar diretamente para a ficha do cadastro vinculado
  const handleNavigateToEntity = (doc: AppDocument) => {
    if (!doc.relatedId) return;
    if (doc.relatedType === 'maquina') {
      setSelectedMachineId(doc.relatedId);
      setActiveTab('machines');
    } else if (doc.relatedType === 'projeto') {
      setSelectedProjectId(doc.relatedId);
      setActiveTab('projects');
    } else if (doc.relatedType === 'operador') {
      setSelectedOperatorId(doc.relatedId);
      setActiveTab('team');
    } else if (doc.relatedType === 'manutencao') {
      setActiveTab('maintenance');
    }
  };

  // Resetar todos os filtros
  const handleClearFilters = () => {
    setSearchTerm('');
    setCategoryFilter('todas');
    setRelatedEntityFilter('todos');
    setStatusFilter('todos');
  };

  const hasActiveFilters = searchTerm !== '' || categoryFilter !== 'todas' || relatedEntityFilter !== 'todos' || statusFilter !== 'todos';

  // Ícone representativo por formato de arquivo
  const getFileFormatIcon = (fileType: string) => {
    const t = (fileType || '').toUpperCase();
    if (t === 'PDF') return <FileText className="w-4 h-4 text-rose-600" />;
    if (t === 'JPG' || t === 'JPEG' || t === 'PNG' || t === 'WEBP') return <FileImage className="w-4 h-4 text-blue-600" />;
    if (t === 'XLSX') return <FileSpreadsheet className="w-4 h-4 text-emerald-600" />;
    return <FileText className="w-4 h-4 text-orange-600" />;
  };

  return (
    <div id="unified-documents-module-view" className="space-y-6 pb-12 select-none">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: PREMIUM_EASING }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-neutral-200/80 shadow-xs"
      >
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <span>Central de Documentos</span>
          </h1>
          <p className="text-xs text-neutral-500 mt-1">
            Consulte e gerencie todos os documentos da operação em um só lugar com armazenamento seguro.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshDocuments()}
            disabled={isLoadingDocuments}
            className="p-2.5 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-neutral-600 transition-colors cursor-pointer disabled:opacity-50"
            title="Atualizar listagem"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingDocuments ? 'animate-spin text-orange-600' : ''}`} />
          </button>

          {canManage && (
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="w-full sm:w-auto justify-center px-5 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Upload de Documento</span>
            </button>
          )}
        </div>
      </motion.div>

      {/* 4 Cards de Resumo Rápido */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <Folder className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Total de Documentos</p>
            <p className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono mt-0.5">{metrics.total}</p>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Contratos de Obras</p>
            <p className="text-xl sm:text-2xl font-bold text-amber-600 font-mono mt-0.5">{metrics.obras}</p>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Frota & Manutenções</p>
            <p className="text-xl sm:text-2xl font-bold text-blue-600 font-mono mt-0.5">{metrics.maquinas}</p>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs flex items-center gap-3.5">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
            metrics.vencidosOuVencendo > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
          }`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">Alertas de Vencimento</p>
            <p className={`text-xl sm:text-2xl font-bold font-mono mt-0.5 ${
              metrics.vencidosOuVencendo > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}>
              {metrics.vencidosOuVencendo}
            </p>
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Busca Completa */}
      <div className="bg-white p-4 rounded-2xl border border-neutral-200/80 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Busca por texto */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por nome, descrição, cadastro vinculado, formato..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-neutral-200 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-orange-500 outline-none transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filtro Categoria */}
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
              <span className="font-semibold text-neutral-500">Categoria:</span>
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value as any);
                  setRelatedEntityFilter('todos');
                }}
                className="bg-transparent font-bold text-neutral-800 outline-none cursor-pointer"
              >
                <option value="todas">Todas as Categorias</option>
                <option value="obras">Obras</option>
                <option value="maquinas">Máquinas</option>
                <option value="colaboradores">Colaboradores</option>
                <option value="manutencoes">Manutenções</option>
                <option value="gerais">Gerais</option>
              </select>
            </div>

            {/* Filtro Cadastro Vinculado Dinâmico */}
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
              <span className="font-semibold text-neutral-500">Cadastro:</span>
              <select
                value={relatedEntityFilter}
                onChange={(e) => setRelatedEntityFilter(e.target.value)}
                className="bg-transparent font-bold text-neutral-800 outline-none cursor-pointer max-w-[150px] truncate"
              >
                <option value="todos">Todos os Cadastros</option>
                
                {/* Obras */}
                {(categoryFilter === 'todas' || categoryFilter === 'obras') && (
                  <optgroup label="Obras">
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                    ))}
                  </optgroup>
                )}

                {/* Máquinas */}
                {(categoryFilter === 'todas' || categoryFilter === 'maquinas') && (
                  <optgroup label="Máquinas">
                    {machines.map(m => (
                      <option key={m.id} value={m.id}>{m.code} - {m.name}</option>
                    ))}
                  </optgroup>
                )}

                {/* Colaboradores */}
                {(categoryFilter === 'todas' || categoryFilter === 'colaboradores') && (
                  <optgroup label="Colaboradores">
                    {team.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </optgroup>
                )}

                {/* Manutenções */}
                {(categoryFilter === 'todas' || categoryFilter === 'manutencoes') && (
                  <optgroup label="Manutenções">
                    {maintenances.map(mt => (
                      <option key={mt.id} value={mt.id}>{mt.code} - {mt.title}</option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            {/* Filtro Situação / Validade */}
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 bg-neutral-50/50 text-xs text-neutral-700">
              <span className="font-semibold text-neutral-500">Situação:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-transparent font-bold text-neutral-800 outline-none cursor-pointer"
              >
                <option value="todos">Todas as Situações</option>
                <option value="validos">Válidos</option>
                <option value="vencendo">Próximos do Vencimento</option>
                <option value="vencidos">Vencidos</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="px-2.5 py-2 text-xs font-semibold text-neutral-500 hover:text-orange-600 transition-colors flex items-center gap-1 cursor-pointer"
                title="Limpar todos os filtros"
              >
                <X className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-1 border-t border-neutral-100">
          <span>Mostrando <strong>{filteredDocs.length}</strong> de <strong>{documents.length}</strong> documentos cadastrados</span>
          {!canViewSensitive && (
            <span className="text-amber-700 inline-flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" /> Arquivos pessoais/confidenciais restritos a gestores
            </span>
          )}
        </div>
      </div>

      {/* Tabela Moderna de Documentos */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 font-bold uppercase tracking-wider text-[11px] bg-neutral-50/80">
                <th className="py-3.5 px-4 sm:px-6">Nome do Documento</th>
                <th className="py-3.5 px-4">Categoria</th>
                <th className="py-3.5 px-4">Cadastro Vinculado</th>
                <th className="py-3.5 px-4">Versão</th>
                <th className="py-3.5 px-4">Formato / Tamanho</th>
                <th className="py-3.5 px-4">Data de Upload</th>
                <th className="py-3.5 px-4">Vencimento</th>
                <th className="py-3.5 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {isLoadingDocuments ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-neutral-500">
                    <Loader2 className="w-8 h-8 animate-spin text-orange-500 mx-auto mb-2" />
                    <p className="text-xs font-semibold">Carregando documentos da central...</p>
                  </td>
                </tr>
              ) : filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-neutral-400">
                    <Folder className="w-10 h-10 mx-auto mb-2 opacity-40 text-neutral-400" />
                    {documents.length === 0 ? (
                      <>
                        <p className="font-bold text-sm text-neutral-700">Nenhum documento cadastrado</p>
                        <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                          A central documental está vazia. Novos contratos, ordens de serviço, laudos e ARTs adicionados na plataforma ficarão registrados aqui.
                        </p>
                        {canManage && (
                          <button
                            onClick={() => setIsUploadModalOpen(true)}
                            className="mt-4 px-4 py-2 text-xs font-bold bg-orange-600 hover:bg-orange-700 text-white rounded-xl transition-all shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Fazer Primeiro Upload</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        <p className="font-bold text-sm text-neutral-700">Nenhum documento encontrado</p>
                        <p className="text-xs text-neutral-500 mt-1 max-w-sm mx-auto">
                          Não há arquivos correspondentes aos filtros selecionados. Tente ajustar a busca.
                        </p>
                        {hasActiveFilters && (
                          <button
                            onClick={handleClearFilters}
                            className="mt-3 px-3 py-1.5 text-xs font-semibold bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors cursor-pointer"
                          >
                            Limpar Filtros
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => {
                  const cat = getUnifiedCategory(doc);
                  const expiry = getDocExpiryInfo(doc);

                  // Badges de categoria
                  const categoryBadgeMap: Record<string, { label: string; class: string; icon: any }> = {
                    obras: { label: 'Obras', class: 'bg-amber-50 text-amber-800 border-amber-200', icon: Building2 },
                    maquinas: { label: 'Máquinas', class: 'bg-blue-50 text-blue-800 border-blue-200', icon: Truck },
                    colaboradores: { label: 'Colaboradores', class: 'bg-purple-50 text-purple-800 border-purple-200', icon: UsersRound },
                    manutencoes: { label: 'Manutenções', class: 'bg-rose-50 text-rose-800 border-rose-200', icon: Wrench },
                    gerais: { label: 'Gerais', class: 'bg-neutral-100 text-neutral-700 border-neutral-200', icon: Folder },
                  };

                  const catBadge = categoryBadgeMap[cat] || categoryBadgeMap.gerais;
                  const CatIcon = catBadge.icon;

                  return (
                    <tr key={doc.id} className="hover:bg-neutral-50/80 transition-colors group">
                      {/* Nome do Documento */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-neutral-100 shrink-0 mt-0.5">
                            {getFileFormatIcon(doc.fileType)}
                          </div>
                          <div className="max-w-xs sm:max-w-md">
                            <p className="font-bold text-neutral-900 group-hover:text-orange-600 transition-colors">
                              {doc.title}
                            </p>
                            {doc.notes && (
                              <p className="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
                                {doc.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Categoria */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${catBadge.class}`}>
                          <CatIcon className="w-3 h-3" />
                          <span>{catBadge.label}</span>
                        </span>
                      </td>

                      {/* Cadastro Vinculado com atalho para a ficha */}
                      <td className="py-3.5 px-4">
                        {doc.relatedId ? (
                          <button
                            onClick={() => handleNavigateToEntity(doc)}
                            className="text-left font-semibold text-neutral-800 hover:text-orange-600 transition-colors cursor-pointer inline-flex items-center gap-1.5 group/link"
                            title="Acessar a ficha do cadastro vinculado"
                          >
                            <span className="truncate max-w-[170px]">{doc.relatedName || 'Ver Cadastro'}</span>
                            <ExternalLink className="w-3 h-3 text-neutral-400 group-hover/link:text-orange-600 shrink-0" />
                          </button>
                        ) : (
                          <span className="text-neutral-500">{doc.relatedName || 'Geral (GB Locações)'}</span>
                        )}
                      </td>

                      {/* Versão */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200">
                          v{doc.version || 1}
                        </span>
                      </td>

                      {/* Formato / Tamanho */}
                      <td className="py-3.5 px-4 font-mono text-neutral-600 whitespace-nowrap">
                        <span className="font-bold text-neutral-800">{doc.fileType}</span> • {doc.fileSize}
                      </td>

                      {/* Data de Upload */}
                      <td className="py-3.5 px-4 font-mono text-neutral-700 whitespace-nowrap">
                        {formatDateBR(doc.uploadDate)}
                      </td>

                      {/* Vencimento */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] border ${expiry.badgeClass}`}>
                          {expiry.status === 'vencido' && <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />}
                          {expiry.status === 'vencendo' && <Clock className="w-3 h-3 text-amber-600 shrink-0" />}
                          <span>{expiry.label}</span>
                        </span>
                      </td>

                      {/* Ações */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {/* Visualizar */}
                          <button
                            onClick={() => handleOpenPreview(doc)}
                            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                            title="Visualizar documento e detalhes"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Baixar */}
                          <button
                            onClick={() => handleDownload(doc)}
                            disabled={downloadingId === doc.id}
                            className="p-1.5 rounded-lg text-neutral-500 hover:text-orange-600 hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
                            title="Baixar arquivo"
                          >
                            {downloadingId === doc.id ? (
                              <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                            ) : (
                              <Download className="w-4 h-4" />
                            )}
                          </button>

                          {/* Histórico de Versões */}
                          <button
                            onClick={() => setHistoryDoc(doc)}
                            className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                            title="Histórico de versões deste documento"
                          >
                            <History className="w-4 h-4" />
                          </button>

                          {/* Acessar ficha se houver vínculo */}
                          {doc.relatedId && (
                            <button
                              onClick={() => handleNavigateToEntity(doc)}
                              className="p-1.5 rounded-lg text-neutral-500 hover:text-blue-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                              title="Acessar ficha técnica do cadastro vinculado"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          )}

                          {/* Editar (se tiver permissão) */}
                          {canManage && (
                            <button
                              onClick={() => setEditingDoc(doc)}
                              className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors cursor-pointer"
                              title="Editar informações do documento"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}

                          {/* Substituir Arquivo / Nova Versão */}
                          {canManage && (
                            <button
                              onClick={() => setReplacingDoc(doc)}
                              className="p-1.5 rounded-lg text-neutral-500 hover:text-amber-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                              title="Substituir arquivo (criar nova versão)"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}

                          {/* Excluir (se tiver permissão) */}
                          {canManage && (
                            <button
                              onClick={() => setDeletingDoc(doc)}
                              className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Excluir documento"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé da Tabela */}
        <div className="px-6 py-3.5 bg-neutral-50/50 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-500 gap-2">
          <span>Armazenamento unificado • Qualquer anexo nos módulos de Obras, Máquinas ou Equipe reflete aqui em tempo real.</span>
          <span>GB Locações • Central de Documentos</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: PREVIEW / VISUALIZAÇÃO DE DOCUMENTO */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {previewDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClosePreview}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: PREMIUM_EASING }}
              className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-3xl w-full z-10 overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header do Preview */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-50/60">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-orange-100 text-orange-600">
                    {getFileFormatIcon(previewDoc.fileType)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-neutral-900">{previewDoc.title}</h3>
                    <p className="text-xs text-neutral-500">
                      {previewDoc.fileType} • {previewDoc.fileSize} • Upload em {formatDateBR(previewDoc.uploadDate)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleClosePreview}
                  className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Corpo da Visualização */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-neutral-700">
                {/* Visualizador do Arquivo */}
                {isLoadingPreview ? (
                  <div className="h-[380px] rounded-xl border border-neutral-200 bg-neutral-50 flex flex-col items-center justify-center gap-2 text-neutral-500">
                    <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
                    <span className="text-xs font-semibold">Carregando arquivo criptografado da VPS...</span>
                  </div>
                ) : previewBlobUrl ? (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-100/60 p-2 overflow-hidden flex flex-col items-center justify-center">
                    {previewDoc.fileType === 'PDF' ? (
                      <iframe 
                        src={previewBlobUrl} 
                        title={previewDoc.title} 
                        className="w-full h-[450px] rounded-lg border border-neutral-200 bg-white"
                      />
                    ) : previewDoc.fileType === 'XLSX' ? (
                      <div className="p-8 text-center bg-white rounded-lg border border-neutral-200 space-y-2 w-full">
                        <FileSpreadsheet className="w-12 h-12 text-emerald-600 mx-auto" />
                        <h4 className="text-sm font-bold text-neutral-800">Planilha Excel (.xlsx)</h4>
                        <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                          Planilhas eletrônicas devem ser abertas no aplicativo local. Clique no botão abaixo para baixar o arquivo completo.
                        </p>
                        <button
                          type="button"
                          onClick={() => handleDownload(previewDoc)}
                          className="mt-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>Baixar Planilha</span>
                        </button>
                      </div>
                    ) : (
                      <img 
                        src={previewBlobUrl} 
                        alt={previewDoc.title} 
                        className="max-h-[450px] w-auto object-contain rounded-lg border border-neutral-200 bg-white shadow-xs"
                      />
                    )}
                  </div>
                ) : (
                  <div className="bg-neutral-50 rounded-xl p-6 border border-neutral-200 text-center space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-neutral-200 text-neutral-600 mx-auto flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                    <h4 className="text-sm font-bold text-neutral-800">{previewDoc.title}</h4>
                    <p className="text-xs text-neutral-500 font-mono">
                      {previewDoc.fileType} • {previewDoc.fileSize}
                    </p>
                    <p className="text-xs text-neutral-400 max-w-sm mx-auto pt-1 leading-relaxed">
                      Pré-visualização não suportada diretamente no navegador. Utilize a opção de download para abrir o arquivo no visualizador do sistema.
                    </p>
                  </div>
                )}

                {/* Grid de Metadados */}
                <div className="grid grid-cols-2 gap-3.5 bg-neutral-50 p-4 rounded-xl border border-neutral-200">
                  <div>
                    <span className="text-[11px] text-neutral-500 font-semibold block">Categoria Unificada</span>
                    <span className="text-xs font-bold text-neutral-900 capitalize mt-0.5 block">
                      {getUnifiedCategory(previewDoc)}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-neutral-500 font-semibold block">Situação de Validade</span>
                    <span className="text-xs font-bold text-neutral-900 mt-0.5 block">
                      {previewDoc.expiryDate ? formatDateBR(previewDoc.expiryDate) : 'Sem prazo de validade'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-neutral-500 font-semibold block">Cadastro Vinculado</span>
                    <span className="text-xs font-bold text-neutral-900 mt-0.5 block">
                      {previewDoc.relatedName || 'Geral'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-neutral-500 font-semibold block">Data do Upload</span>
                    <span className="text-xs font-mono font-bold text-neutral-900 mt-0.5 block">
                      {formatDateBR(previewDoc.uploadDate)}
                    </span>
                  </div>

                  {previewDoc.notes && (
                    <div className="col-span-2 pt-2 border-t border-neutral-200">
                      <span className="text-[11px] text-neutral-500 font-semibold block">Observações</span>
                      <p className="text-xs text-neutral-700 mt-0.5">{previewDoc.notes}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Rodapé do Preview com ações */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-6 py-4 bg-neutral-50 border-t border-neutral-200">
                <div className="flex items-center gap-2">
                  {previewDoc.relatedId && (
                    <button
                      onClick={() => {
                        const target = previewDoc;
                        handleClosePreview();
                        handleNavigateToEntity(target);
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Ir para a Ficha</span>
                    </button>
                  )}
                  {canManage && (
                    <button
                      onClick={() => {
                        const target = previewDoc;
                        handleClosePreview();
                        setEditingDoc(target);
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleClosePreview}
                    className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-800 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                  >
                    Fechar
                  </button>
                  <button
                    onClick={() => handleDownload(previewDoc)}
                    className="px-4 py-2 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar Arquivo</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 2: UPLOAD DE NOVO DOCUMENTO */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsUploadModalOpen(false)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: PREMIUM_EASING }}
              className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-xl w-full z-10 overflow-hidden"
            >
              <NovoDocumentoModal
                onClose={() => setIsUploadModalOpen(false)}
                onSubmit={async (data) => {
                  const res = await addDocument(data);
                  if (res && !res.success) {
                    throw new Error(res.message || 'Falha ao salvar o documento');
                  }
                  setIsUploadModalOpen(false);
                }}
                machines={machines}
                projects={projects}
                team={team}
                maintenances={maintenances}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 3: EDIÇÃO DE DOCUMENTO EXISTENTE */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {editingDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingDoc(null)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: PREMIUM_EASING }}
              className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-xl w-full z-10 overflow-hidden"
            >
              <NovoDocumentoModal
                initialData={editingDoc}
                onClose={() => setEditingDoc(null)}
                onSubmit={async (updates) => {
                  const res = await updateDocument(editingDoc.id, updates);
                  if (res && !res.success) {
                    throw new Error(res.message || 'Falha ao atualizar o documento');
                  }
                  setEditingDoc(null);
                }}
                machines={machines}
                projects={projects}
                team={team}
                maintenances={maintenances}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 4: SUBSTITUIÇÃO DE ARQUIVO (VERSIONAMENTO VIA /REPLACE) */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {replacingDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReplacingDoc(null)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: PREMIUM_EASING }}
              className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-xl w-full z-10 overflow-hidden"
            >
              <SubstituirDocumentoModal
                document={replacingDoc}
                onClose={() => setReplacingDoc(null)}
                onSuccess={() => {
                  refreshDocuments();
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 5: HISTÓRICO DE VERSÕES */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {historyDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHistoryDoc(null)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: PREMIUM_EASING }}
              className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-2xl w-full z-10 overflow-hidden"
            >
              <HistoricoVersoesModal
                document={historyDoc}
                onClose={() => setHistoryDoc(null)}
                onPreview={(id, title, type) => handleOpenVersionPreview(id, title, type)}
                onDownload={(id, name) => handleDownloadVersion(id, name)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 6: CONFIRMAÇÃO DE EXCLUSÃO */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {deletingDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isDeleting && setDeletingDoc(null)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: PREMIUM_EASING }}
              className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-md w-full z-10 p-6 space-y-4 text-center select-none"
            >
              <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>

              <div>
                <h3 className="text-base font-bold text-neutral-900">Excluir Documento?</h3>
                <p className="text-xs text-neutral-500 mt-1">
                  Tem certeza que deseja excluir <strong>"{deletingDoc.title}"</strong>? Esta ação removerá o arquivo da Central e de todas as telas vinculadas.
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeletingDoc(null)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Excluindo...</span>
                    </>
                  ) : (
                    <span>Confirmar Exclusão</span>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DocumentsModule;
