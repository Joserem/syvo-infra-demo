import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Plus, 
  Search, 
  Truck, 
  MapPin, 
  ArrowLeft, 
  ArrowUpRight, 
  FileText,
  MoreVertical,
  Edit2,
  RefreshCw,
  Trash2,
  Building2,
  Calendar,
  DollarSign,
  User,
  Users,
  Briefcase,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2,
  RotateCcw,
  ArrowRightLeft,
  UserCheck,
  UserX,
  ExternalLink,
  HardHat,
  Phone,
  Eye,
  Download,
  X
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { projectsApi, ProjectDTO } from '@/shared/services/api/projectsApi';
import { formatBRL, formatDateBR, getProjectStatusBadge } from '@/shared/utils/formatters';
import { 
  canEditProjects, 
  canDeleteProjects, 
  canAllocate, 
  canCompleteProject, 
  canReopenProject 
} from '@/shared/security/permissions';
import { 
  allocationsApi, 
  MachineAllocationDetail, 
  TeamAllocationDetail 
} from '@/shared/services/api/allocationsApi';
import {
  AlocarMaquinaModal,
  DesmobilizarMaquinaModal,
  TransferirMaquinaModal,
  AlocarColaboradorModal,
  DesmobilizarColaboradorModal,
  TransferirColaboradorModal,
  DesignarOperadorModal,
  FinalizarObraModal,
  ReabrirObraModal,
} from './components/modals';
import { NovoDocumentoModal } from '../documents/components/modals';
import { documentsApi } from '@/shared/services/api/documentsApi';
import { Project, ProjectStatus, AppDocument } from '@/shared/types';
import { motion, AnimatePresence } from 'motion/react';
import { PREMIUM_EASING, tabIndicatorTransition } from '@/shared/animations/motionVariants';

type ProjectTab = 'visao_geral' | 'maquinas' | 'equipe' | 'financeiro' | 'documentos';

export const ProjectsModule: React.FC = () => {
  const { 
    projects, 
    projectSummary,
    isLoadingProjects,
    refreshProjects,
    machines,
    refreshMachines,
    team,
    refreshTeam,
    currentUser,
    selectedProjectId, 
    setSelectedProjectId,
    openModal,
    setActiveTab,
    setSelectedMachineId,
    setSelectedOperatorId,
    documents,
    addDocument,
    refreshDocuments,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [cityFilter, setCityFilter] = useState<string>('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeProjectTab, setActiveProjectTab] = useState<ProjectTab>('visao_geral');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Single project live detail state
  const [liveProject, setLiveProject] = useState<Project | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Allocations state for selected project
  const [projectMachines, setProjectMachines] = useState<MachineAllocationDetail[]>([]);
  const [projectTeam, setProjectTeam] = useState<TeamAllocationDetail[]>([]);
  const [isLoadingAllocations, setIsLoadingAllocations] = useState(false);
  const [allocationsError, setAllocationsError] = useState<string | null>(null);

  // Modals state
  const [isAlocarMaquinaOpen, setIsAlocarMaquinaOpen] = useState(false);
  const [demobilizeMachineTarget, setDemobilizeMachineTarget] = useState<MachineAllocationDetail | null>(null);
  const [transferMachineTarget, setTransferMachineTarget] = useState<MachineAllocationDetail | null>(null);
  const [designateMachineTarget, setDesignateMachineTarget] = useState<MachineAllocationDetail | null>(null);

  const [isAlocarColaboradorOpen, setIsAlocarColaboradorOpen] = useState(false);
  const [demobilizeTeamTarget, setDemobilizeTeamTarget] = useState<TeamAllocationDetail | null>(null);
  const [transferTeamTarget, setTransferTeamTarget] = useState<TeamAllocationDetail | null>(null);
  const [designateTeamTarget, setDesignateTeamTarget] = useState<TeamAllocationDetail | null>(null);

  const [isFinalizarObraOpen, setIsFinalizarObraOpen] = useState(false);
  const [isReabrirObraOpen, setIsReabrirObraOpen] = useState(false);

  // Document Management inside Project Detail
  const [isAttachingDoc, setIsAttachingDoc] = useState(false);
  const [previewingDoc, setPreviewingDoc] = useState<AppDocument | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [isLoadingDocPreview, setIsLoadingDocPreview] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  const handleOpenDocPreview = async (doc: AppDocument) => {
    setPreviewingDoc(doc);
    setIsLoadingDocPreview(true);
    setPreviewBlobUrl(null);
    try {
      const res = await documentsApi.previewDocument(doc.id);
      setPreviewBlobUrl(res.blobUrl);
    } catch (err) {
      console.warn('Erro ao visualizar documento da obra:', err);
    } finally {
      setIsLoadingDocPreview(false);
    }
  };

  const handleCloseDocPreview = () => {
    if (previewBlobUrl) {
      URL.revokeObjectURL(previewBlobUrl);
    }
    setPreviewBlobUrl(null);
    setPreviewingDoc(null);
    setIsLoadingDocPreview(false);
  };

  const handleDownloadDoc = async (doc: AppDocument) => {
    try {
      setDownloadingDocId(doc.id);
      const ext = (doc.fileType || 'pdf').toLowerCase();
      const filename = `${doc.title.replace(/[/\\?%*:|"<>]/g, '_')}.${ext}`;
      await documentsApi.downloadDocument(doc.id, filename);
    } catch (err: any) {
      window.alert(err?.message || 'Falha ao baixar documento.');
    } finally {
      setDownloadingDocId(null);
    }
  };

  const menuRef = useRef<HTMLDivElement | null>(null);

  const userRole = currentUser?.role;
  const canEdit = canEditProjects(userRole);
  const canDelete = canDeleteProjects(userRole);
  const canPerformAllocation = canAllocate(userRole);
  const canComplete = canCompleteProject(userRole);
  const canReopen = canReopenProject(userRole);

  const loadProjectAllocations = async (projId: string) => {
    if (!projId) return;
    setIsLoadingAllocations(true);
    setAllocationsError(null);
    try {
      const [machinesRes, teamRes] = await Promise.all([
        allocationsApi.getProjectMachines(projId, true),
        allocationsApi.getProjectTeam(projId, true),
      ]);
      setProjectMachines(machinesRes.data || []);
      setProjectTeam(teamRes.data || []);
    } catch (err: any) {
      setAllocationsError(err?.message || 'Falha ao carregar alocações da obra.');
    } finally {
      setIsLoadingAllocations(false);
    }
  };

  useEffect(() => {
    if (selectedProjectId) {
      loadProjectAllocations(selectedProjectId);
    } else {
      setProjectMachines([]);
      setProjectTeam([]);
    }
  }, [selectedProjectId]);

  const handleAllocationMutationSuccess = async () => {
    if (selectedProjectId) {
      await Promise.all([
        loadProjectAllocations(selectedProjectId),
        refreshProjects(),
        refreshMachines(),
        refreshTeam(),
      ]);
    }
  };

  // Close card 3-dots menu on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch full live project details via GET /api/v1/projects/{id} when selectedProjectId changes
  useEffect(() => {
    if (!selectedProjectId || selectedProjectId === 'undefined' || selectedProjectId === 'null') {
      setLiveProject(null);
      setDetailError(null);
      return;
    }

    let isMounted = true;
    const fetchProject = async () => {
      try {
        setIsLoadingDetail(true);
        setDetailError(null);
        const res = await projectsApi.getProjectById(selectedProjectId);
        if (isMounted && res?.data) {
          const p = res.data;
          const mapped: Project = {
            id: p.id,
            code: p.code,
            name: p.name,
            client: p.clientName || p.client || '',
            clientName: p.clientName,
            clientContact: p.clientContact || '',
            manager: p.managerName || p.manager || '',
            managerName: p.managerName,
            description: p.description || '',
            address: p.address || '',
            city: p.city || '',
            state: p.state || '',
            startDate: p.startDate ? p.startDate.split('T')[0] : '',
            expectedEndDate: p.expectedEndDate ? p.expectedEndDate.split('T')[0] : null,
            estimatedEndDate: p.expectedEndDate ? p.expectedEndDate.split('T')[0] : (p.estimatedEndDate || ''),
            actualEndDate: p.actualEndDate ? p.actualEndDate.split('T')[0] : undefined,
            status: p.status,
            contractValue: p.contractValue || 0,
            budget: p.budgetLimit || p.budget || 0,
            budgetLimit: p.budgetLimit,
            costCenter: p.costCenter || '',
            machinesAllocatedIds: [],
            operatorsAllocatedIds: [],
            totalRevenue: 0,
            totalCost: 0,
            targetMarginPct: 0,
            notes: p.notes || '',
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
          };
          setLiveProject(mapped);
        }
      } catch (err: any) {
        if (isMounted) {
          if (err?.status === 404 || err?.status === 400) {
            setSelectedProjectId(null);
          }
          setDetailError(err?.message || 'Erro ao carregar detalhes da obra.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingDetail(false);
        }
      }
    };

    fetchProject();

    return () => {
      isMounted = false;
    };
  }, [selectedProjectId]);

  // Keep liveProject in sync with projects list updates
  useEffect(() => {
    if (selectedProjectId && projects.length > 0) {
      const found = projects.find(p => p.id === selectedProjectId);
      if (found) {
        setLiveProject(prev => prev ? { ...prev, ...found } : found);
      }
    }
  }, [projects, selectedProjectId]);

  // Unique cities list for city filter
  const uniqueCities = useMemo(() => {
    const set = new Set<string>();
    projects.forEach(p => {
      if (p.city && p.city.trim()) {
        set.add(p.city.trim());
      }
    });
    return Array.from(set).sort();
  }, [projects]);

  // Filtered projects
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      // Status filter
      if (statusFilter !== 'todos') {
        const st = String(p.status);
        const canonical = st === 'ativo' ? 'em_andamento' :
                          st === 'planejado' ? 'planejamento' :
                          st === 'pausado' ? 'pausada' :
                          st === 'concluido' ? 'concluida' :
                          st === 'cancelado' ? 'cancelada' : st;
        if (canonical !== statusFilter) return false;
      }

      // City filter
      if (cityFilter !== 'todas' && p.city?.trim() !== cityFilter) {
        return false;
      }

      // Search term
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const clientStr = (p.clientName || p.client || '').toLowerCase();
        const nameStr = (p.name || '').toLowerCase();
        const codeStr = (p.code || '').toLowerCase();
        const cityStr = (p.city || '').toLowerCase();
        const managerStr = (p.managerName || p.manager || '').toLowerCase();
        return (
          nameStr.includes(q) ||
          clientStr.includes(q) ||
          codeStr.includes(q) ||
          cityStr.includes(q) ||
          managerStr.includes(q)
        );
      }
      return true;
    });
  }, [projects, statusFilter, cityFilter, searchTerm]);

  // Reset to page 1 on filter/search change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, cityFilter]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage) || 1;
  const paginatedProjects = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredProjects.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredProjects, currentPage, itemsPerPage]);

  // If a project is selected, render Individual Work Sheet (Ficha da Obra)
  if (selectedProjectId) {
    if (isLoadingDetail && !liveProject) {
      return (
        <div className="flex flex-col items-center justify-center py-24 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
          <p className="text-xs font-semibold text-neutral-600">Consultando ficha detalhada da obra...</p>
        </div>
      );
    }

    if (detailError && !liveProject) {
      return (
        <div className="bg-white p-8 rounded-xl border border-red-200 text-center space-y-4 max-w-lg mx-auto my-12">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <div>
            <h3 className="text-base font-bold text-neutral-900">Não foi possível carregar a obra</h3>
            <p className="text-xs text-neutral-600 mt-1">{detailError}</p>
          </div>
          <button
            onClick={() => setSelectedProjectId(null)}
            className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold"
          >
            Voltar para Listagem
          </button>
        </div>
      );
    }

    const currentProject = liveProject || projects.find(p => p.id === selectedProjectId);

    if (!currentProject) {
      return (
        <div className="bg-white p-8 rounded-xl border border-neutral-200 text-center space-y-4 max-w-lg mx-auto my-12">
          <Building2 className="w-10 h-10 text-neutral-400 mx-auto" />
          <div>
            <h3 className="text-base font-bold text-neutral-900">Obra não encontrada</h3>
            <p className="text-xs text-neutral-500 mt-1">Este registro pode ter sido excluído ou não está mais disponível.</p>
          </div>
          <button
            onClick={() => setSelectedProjectId(null)}
            className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold"
          >
            Voltar para Listagem
          </button>
        </div>
      );
    }

    const statusBadge = getProjectStatusBadge(currentProject.status);
    const clientDisplay = currentProject.clientName || currentProject.client || 'Não informado';
    const managerDisplay = currentProject.managerName || currentProject.manager || 'Não informado';
    const locationDisplay = [currentProject.address, currentProject.city, currentProject.state]
      .filter(Boolean)
      .join(', ') || 'Não informado';
    
    const datesDisplay = currentProject.startDate || currentProject.expectedEndDate || currentProject.estimatedEndDate
      ? `${formatDateBR(currentProject.startDate) || 'Início não inf.'} a ${formatDateBR(currentProject.expectedEndDate || currentProject.estimatedEndDate) || 'Término não inf.'}`
      : 'Não informado';

    const contractValueDisplay = currentProject.contractValue && currentProject.contractValue > 0 
      ? formatBRL(currentProject.contractValue) 
      : 'Não informado';

    const budgetLimitDisplay = (currentProject.budgetLimit && currentProject.budgetLimit > 0)
      ? formatBRL(currentProject.budgetLimit)
      : (currentProject.budget && currentProject.budget > 0 ? formatBRL(currentProject.budget) : 'Não informado');

    return (
      <div id="project-detail-view" className="space-y-6 pb-12">
        {/* Project Header */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <button
              onClick={() => setSelectedProjectId(null)}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para Lista de Obras</span>
            </button>

            {/* Quick Actions in Header */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Botão Finalizar Obra (Admin e Gestor, se não estiver concluída ou cancelada) */}
              {canComplete && currentProject.status !== 'concluida' && currentProject.status !== 'cancelada' && (
                <button
                  onClick={() => setIsFinalizarObraOpen(true)}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  title="Finalizar Obra e liberar recursos operacionais"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Finalizar Obra</span>
                </button>
              )}

              {/* Botão Reabrir Obra (Exclusivo Administrador, quando obra estiver Concluída) */}
              {canReopen && currentProject.status === 'concluida' && (
                <button
                  onClick={() => setIsReabrirObraOpen(true)}
                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  title="Reabrir obra concluída com justificativa técnica"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                  <span>Reabrir Obra</span>
                </button>
              )}

              {canEdit && currentProject.status !== 'concluida' && (
                <button
                  onClick={() => openModal('editar_projeto', currentProject)}
                  className="px-3 py-1.5 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Editar Dados</span>
                </button>
              )}
              {canEdit && currentProject.status !== 'concluida' && (
                <button
                  onClick={() => openModal('alterar_status_projeto', currentProject)}
                  className="px-3 py-1.5 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Alterar Status</span>
                </button>
              )}
              {canDelete && (
                <button
                  onClick={() => openModal('excluir_projeto', currentProject)}
                  className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  <span>Excluir Obra</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pt-3 border-t border-neutral-100">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded">
                  {currentProject.code}
                </span>
                <h2 className="text-xl font-bold text-neutral-900 tracking-tight">
                  {currentProject.name}
                </h2>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBadge.bg}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                  {statusBadge.label}
                </span>
              </div>
              <p className="text-xs text-neutral-600 mt-1.5 flex flex-wrap items-center gap-2">
                <span>Cliente: <strong className="text-neutral-900">{clientDisplay}</strong></span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                  {locationDisplay}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-neutral-600 bg-neutral-50/70 p-3 rounded-xl border border-neutral-200/60">
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Gestor da Obra</span>
                <strong className="text-neutral-900">{managerDisplay}</strong>
              </div>
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Período Contratual</span>
                <strong className="text-neutral-900">{datesDisplay}</strong>
              </div>
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Valor Contratado</span>
                <strong className="text-neutral-900 font-mono text-sm">{contractValueDisplay}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Project Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-neutral-200 overflow-x-auto text-xs font-medium pb-1 relative">
          {[
            { id: 'visao_geral', label: 'Visão Geral da Obra' },
            { id: 'equipe', label: 'Equipe em Campo', count: projectTeam.length },
            { id: 'maquinas', label: 'Máquinas Alocadas', count: projectMachines.length },
            { id: 'financeiro', label: 'Financeiro & Medições' },
            { id: 'documentos', label: 'Documentos & Contratos' },
          ].map((tab) => {
            const isActive = activeProjectTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveProjectTab(tab.id as ProjectTab)}
                className={`px-4 py-2 rounded-t-lg transition-colors flex items-center gap-2 whitespace-nowrap relative cursor-pointer ${
                  isActive 
                    ? 'text-orange-600 font-bold bg-orange-50/40' 
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isActive 
                      ? 'bg-orange-600 text-white' 
                      : tab.count > 0 ? 'bg-neutral-200 text-neutral-800' : 'bg-neutral-100 text-neutral-400'
                  }`}>
                    {tab.count}
                  </span>
                )}
                {isActive && (
                  <motion.div
                    layoutId="project-tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF5100]"
                    transition={tabIndicatorTransition}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeProjectTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: PREMIUM_EASING }}
          >
            {/* 1. VISÃO GERAL */}
            {activeProjectTab === 'visao_geral' && (
              <div className="space-y-6">
                {/* Metric Cards Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                    <span className="text-xs text-neutral-500 font-medium flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-neutral-400" />
                      Valor Contratado
                    </span>
                    <p className="text-xl font-bold text-neutral-900 font-mono mt-1.5">
                      {contractValueDisplay}
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      {currentProject.contractValue && currentProject.contractValue > 0 ? 'Conforme contrato vigente' : 'Não informado'}
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                    <span className="text-xs text-neutral-500 font-medium flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-neutral-400" />
                      Orçamento Limite Previsto
                    </span>
                    <p className="text-xl font-bold text-neutral-900 font-mono mt-1.5">
                      {budgetLimitDisplay}
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      {budgetLimitDisplay !== 'Não informado' ? 'Teto de despesas estipulado' : 'Sem teto cadastrado'}
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                    <span className="text-xs text-neutral-500 font-medium flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                      Prazo Operacional
                    </span>
                    <p className="text-base font-bold text-neutral-900 mt-1.5">
                      {datesDisplay}
                    </p>
                    <p className="text-[11px] text-neutral-400 mt-1">
                      Status: {statusBadge.label}
                    </p>
                  </div>
                </div>

                {/* Scope and Cadastral Details */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
                    <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-orange-600" />
                      <span>Escopo & Descrição Técnica</span>
                    </h3>
                    <p className="text-xs text-neutral-700 leading-relaxed bg-neutral-50/60 p-3.5 rounded-lg border border-neutral-100 min-h-[72px]">
                      {currentProject.description || 'Nenhuma descrição técnica informada para esta obra.'}
                    </p>

                    <div className="pt-3 border-t border-neutral-100 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-500">Contato no Cliente:</span>
                        <span className="font-medium text-neutral-900">
                          {currentProject.clientContact || 'Não informado'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-500">Gestor Responsável:</span>
                        <span className="font-medium text-neutral-900">{managerDisplay}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-500">Localização / Canteiro:</span>
                        <span className="font-medium text-neutral-900">{locationDisplay}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
                    <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-orange-600" />
                      <span>Observações & Dados Administrativos</span>
                    </h3>
                    <p className="text-xs text-neutral-700 leading-relaxed bg-neutral-50/60 p-3.5 rounded-lg border border-neutral-100 min-h-[72px]">
                      {currentProject.notes || 'Nenhuma anotação adicional informada.'}
                    </p>

                    <div className="pt-3 border-t border-neutral-100 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-500">Código da Obra:</span>
                        <span className="font-mono font-bold text-neutral-800">{currentProject.code}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-500">Data de Cadastro:</span>
                        <span className="text-neutral-800 font-medium">
                          {currentProject.createdAt ? formatDateBR(currentProject.createdAt) : 'Não informado'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-neutral-500">Última Atualização:</span>
                        <span className="text-neutral-800 font-medium">
                          {currentProject.updatedAt ? formatDateBR(currentProject.updatedAt) : 'Não informado'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. MÁQUINAS ALOCADAS */}
            {activeProjectTab === 'maquinas' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                      <Truck className="w-4 h-4 text-orange-600" />
                      <span>Máquinas Mobilizadas no Canteiro</span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-700 border border-orange-100">
                        {projectMachines.length}
                      </span>
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Equipamentos operando nesta obra com controle de operadores e movimentações
                    </p>
                  </div>

                  {canPerformAllocation && currentProject.status !== 'concluida' && (
                    <button
                      onClick={() => setIsAlocarMaquinaOpen(true)}
                      className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Alocar Máquina</span>
                    </button>
                  )}
                </div>

                {isLoadingAllocations ? (
                  <div className="bg-white p-12 rounded-xl border border-neutral-200/80 text-center space-y-3">
                    <Loader2 className="w-6 h-6 animate-spin text-orange-600 mx-auto" />
                    <p className="text-xs text-neutral-500">Carregando máquinas mobilizadas nesta obra...</p>
                  </div>
                ) : allocationsError ? (
                  <div className="bg-red-50 p-4 rounded-xl border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{allocationsError}</span>
                  </div>
                ) : projectMachines.length === 0 ? (
                  <div className="bg-white p-8 rounded-xl border border-neutral-200/80 shadow-xs text-center space-y-3">
                    <div className="p-3 bg-neutral-50 text-neutral-400 rounded-2xl w-fit mx-auto border border-neutral-200/60">
                      <Truck className="w-8 h-8" />
                    </div>
                    <h3 className="text-sm font-bold text-neutral-900">Nenhum equipamento alocado nesta obra atualmente</h3>
                    <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
                      As máquinas da frota com status Disponível podem ser mobilizadas para este canteiro com registro imediato de operador.
                    </p>
                    {canPerformAllocation && currentProject.status !== 'concluida' && (
                      <button
                        onClick={() => setIsAlocarMaquinaOpen(true)}
                        className="mt-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Alocar Máquina na Obra</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {projectMachines.map((m) => (
                      <div 
                        key={m.id} 
                        className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-neutral-800 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200/60">
                                  {m.machineCode}
                                </span>
                                <span className="text-[11px] font-medium text-neutral-500">
                                  {m.machineType}
                                </span>
                              </div>
                              <h4 className="text-sm font-bold text-neutral-900 mt-1">
                                {m.machineName}
                              </h4>
                            </div>

                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              Em Operação
                            </span>
                          </div>

                          {/* Operator Badge */}
                          <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-100 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              {m.activeOperator ? (
                                <>
                                  <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <div className="min-w-0">
                                    <span className="text-[11px] text-neutral-500 block">Operador Designado</span>
                                    <strong className="text-neutral-900 text-xs truncate block">
                                      {m.activeOperator.memberName || m.activeOperator.name}
                                    </strong>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <UserX className="w-4 h-4 text-neutral-400 shrink-0" />
                                  <div>
                                    <span className="text-[11px] text-neutral-500 block">Operador</span>
                                    <span className="text-neutral-600 text-xs italic">Sem operador designado</span>
                                  </div>
                                </>
                              )}
                            </div>

                            {canPerformAllocation && currentProject.status !== 'concluida' && (
                              <button
                                type="button"
                                onClick={() => setDesignateMachineTarget(m)}
                                className="px-2.5 py-1 text-[11px] font-semibold text-orange-700 hover:text-orange-800 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                              >
                                {m.activeOperator ? 'Alterar / Desvincular' : 'Designar'}
                              </button>
                            )}
                          </div>

                          {/* Metadata */}
                          <div className="text-[11px] text-neutral-500 space-y-1 pt-1">
                            <div>Mobilizado em: <strong className="text-neutral-800">{formatDateBR(m.allocatedAt)}</strong></div>
                            {m.notes && (
                              <div className="italic text-neutral-600 bg-neutral-50/50 p-2 rounded border border-neutral-100">
                                "{m.notes}"
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Card Actions */}
                        <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('machines');
                              setSelectedMachineId(m.machineId);
                            }}
                            className="text-neutral-600 hover:text-neutral-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
                            <span>Ver Ficha</span>
                          </button>

                          {canPerformAllocation && currentProject.status !== 'concluida' && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setTransferMachineTarget(m)}
                                className="px-2.5 py-1 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ArrowRightLeft className="w-3 h-3 text-neutral-500" />
                                <span>Transferir</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDemobilizeMachineTarget(m)}
                                className="px-2.5 py-1 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>Desmobilizar</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. EQUIPE EM CAMPO */}
            {activeProjectTab === 'equipe' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-orange-600" />
                      <span>Profissionais Alocados no Canteiro</span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-50 text-orange-700 border border-orange-100">
                        {projectTeam.length}
                      </span>
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Operadores, motoristas e equipe de apoio mobilizados na execução desta obra
                    </p>
                  </div>

                  {canPerformAllocation && currentProject.status !== 'concluida' && (
                    <button
                      onClick={() => setIsAlocarColaboradorOpen(true)}
                      className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Adicionar Colaborador</span>
                    </button>
                  )}
                </div>

                {isLoadingAllocations ? (
                  <div className="bg-white p-12 rounded-xl border border-neutral-200/80 text-center space-y-3">
                    <Loader2 className="w-6 h-6 animate-spin text-orange-600 mx-auto" />
                    <p className="text-xs text-neutral-500">Carregando equipe em campo nesta obra...</p>
                  </div>
                ) : allocationsError ? (
                  <div className="bg-red-50 p-4 rounded-xl border border-red-200 text-red-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{allocationsError}</span>
                  </div>
                ) : projectTeam.length === 0 ? (
                  <div className="bg-white p-8 rounded-xl border border-neutral-200/80 shadow-xs text-center space-y-3">
                    <div className="p-3 bg-neutral-50 text-neutral-400 rounded-2xl w-fit mx-auto border border-neutral-200/60">
                      <Users className="w-8 h-8" />
                    </div>
                    <h3 className="text-sm font-bold text-neutral-900">Nenhum profissional da equipe alocado nesta obra atualmente</h3>
                    <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
                      Colaboradores com cadastro Ativo que não estejam alocados em outros canteiros podem ser mobilizados diretamente.
                    </p>
                    {canPerformAllocation && currentProject.status !== 'concluida' && (
                      <button
                        onClick={() => setIsAlocarColaboradorOpen(true)}
                        className="mt-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Adicionar Colaborador na Obra</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {projectTeam.map((t) => (
                      <div 
                        key={t.id} 
                        className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs hover:border-neutral-300 transition-all flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center font-bold text-sm shrink-0">
                                {t.memberName.substring(0, 2).toUpperCase()}
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-neutral-900">
                                  {t.memberName}
                                </h4>
                                <span className="text-[11px] font-medium text-neutral-500">
                                  Função na obra: <strong>{t.roleOnProject || t.memberRole}</strong>
                                </span>
                              </div>
                            </div>

                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                              Mobilizado
                            </span>
                          </div>

                          {/* Machine Badge */}
                          <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-100 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              {t.assignedMachine ? (
                                <>
                                  <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <div className="min-w-0">
                                    <span className="text-[11px] text-neutral-500 block">Máquina Vinculada</span>
                                    <strong className="text-neutral-900 text-xs truncate block">
                                      {t.assignedMachine.code} — {t.assignedMachine.name}
                                    </strong>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <Truck className="w-4 h-4 text-neutral-400 shrink-0" />
                                  <div>
                                    <span className="text-[11px] text-neutral-500 block">Máquina</span>
                                    <span className="text-neutral-600 text-xs italic">Sem máquina vinculada</span>
                                  </div>
                                </>
                              )}
                            </div>

                            {canPerformAllocation && currentProject.status !== 'concluida' && (
                              <button
                                type="button"
                                onClick={() => setDesignateTeamTarget(t)}
                                className="px-2.5 py-1 text-[11px] font-semibold text-orange-700 hover:text-orange-800 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                              >
                                {t.assignedMachine ? 'Alterar' : 'Vincular Máquina'}
                              </button>
                            )}
                          </div>

                          {/* Metadata */}
                          <div className="text-[11px] text-neutral-500 space-y-1 pt-1">
                            <div>Mobilizado em: <strong className="text-neutral-800">{formatDateBR(t.allocatedAt)}</strong></div>
                            {t.memberPhone && (
                              <div className="flex items-center gap-1 text-neutral-600">
                                <Phone className="w-3 h-3 text-neutral-400" />
                                <span>{t.memberPhone}</span>
                              </div>
                            )}
                            {t.notes && (
                              <div className="italic text-neutral-600 bg-neutral-50/50 p-2 rounded border border-neutral-100">
                                "{t.notes}"
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Card Actions */}
                        <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('team');
                              setSelectedOperatorId(t.teamMemberId);
                            }}
                            className="text-neutral-600 hover:text-neutral-900 font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
                            <span>Ver Ficha</span>
                          </button>

                          {canPerformAllocation && currentProject.status !== 'concluida' && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setTransferTeamTarget(t)}
                                className="px-2.5 py-1 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ArrowRightLeft className="w-3 h-3 text-neutral-500" />
                                <span>Transferir</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDemobilizeTeamTarget(t)}
                                className="px-2.5 py-1 bg-neutral-50 hover:bg-neutral-100 text-neutral-700 border border-neutral-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>Retirar da Obra</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 4. FINANCEIRO & MEDIÇÕES (Aba Dependente - Sem mocks) */}
            {activeProjectTab === 'financeiro' && (
              <div className="bg-white p-8 rounded-xl border border-neutral-200/80 shadow-xs text-center space-y-3">
                <div className="p-3 bg-neutral-50 text-neutral-400 rounded-2xl w-fit mx-auto border border-neutral-200/60">
                  <DollarSign className="w-8 h-8" />
                </div>
                <h3 className="text-sm font-bold text-neutral-900">Nenhum lançamento financeiro ou medição vinculada a esta obra</h3>
                <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
                  Os lançamentos de faturamento, medições contratuais e custos diretos serão integrados conforme as medições de campo forem confirmadas.
                </p>
              </div>
            )}

            {/* 5. DOCUMENTOS & CONTRATOS */}
            {activeProjectTab === 'documentos' && (
              <div className="bg-white p-6 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-neutral-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-neutral-900">Documentos & Contratos da Obra</h3>
                      <p className="text-xs text-neutral-500">Contratos de locação, aditivos, ARTs e termos vinculados a {currentProject.name}</p>
                    </div>
                  </div>

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setIsAttachingDoc(true)}
                      className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Anexar Documento</span>
                    </button>
                  )}
                </div>

                {(() => {
                  const projectDocs = documents.filter(d => 
                    ((d.relatedType === 'projeto' || d.relatedType === 'obra') && d.relatedId === currentProject.id) || 
                    (d as any).projectId === currentProject.id
                  );

                  if (projectDocs.length === 0) {
                    return (
                      <div className="p-8 rounded-xl bg-neutral-50 border border-neutral-200/80 text-center space-y-3">
                        <div className="w-10 h-10 rounded-full bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="max-w-md mx-auto space-y-1">
                          <h4 className="text-sm font-bold text-neutral-900">Nenhum documento anexado a esta obra</h4>
                          <p className="text-xs text-neutral-500 leading-relaxed">
                            Contratos de locação, ordens de início e laudos técnicos específicos desta obra podem ser anexados com armazenamento seguro na nuvem.
                          </p>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setIsAttachingDoc(true)}
                              className="mt-3 px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Anexar Primeiro Documento</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-neutral-200 text-neutral-500 font-bold uppercase tracking-wider text-[11px] bg-neutral-50/80">
                            <th className="py-3 px-4">Nome do Documento</th>
                            <th className="py-3 px-3">Versão</th>
                            <th className="py-3 px-3">Formato / Tamanho</th>
                            <th className="py-3 px-3">Data de Upload</th>
                            <th className="py-3 px-3">Validade</th>
                            <th className="py-3 px-4 text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {projectDocs.map(doc => {
                            const isExpired = doc.status === 'vencido';
                            const isExpiring = doc.status === 'vencendo';
                            return (
                              <tr key={doc.id} className="hover:bg-neutral-50/60 transition-colors">
                                <td className="py-3 px-4 font-semibold text-neutral-900">
                                  <div className="flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-neutral-400 shrink-0" />
                                    <span className="truncate max-w-xs">{doc.title}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-3 font-mono font-bold text-neutral-600">
                                  v{doc.version || 1}
                                </td>
                                <td className="py-3 px-3 font-mono text-neutral-500">
                                  {doc.fileType} • {doc.fileSize}
                                </td>
                                <td className="py-3 px-3 font-mono text-neutral-600">
                                  {formatDateBR(doc.uploadDate)}
                                </td>
                                <td className="py-3 px-3">
                                  {doc.expiryDate ? (
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                                      isExpired ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                                      isExpiring ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                                      'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    }`}>
                                      {formatDateBR(doc.expiryDate)}
                                    </span>
                                  ) : (
                                    <span className="text-neutral-400 text-[11px]">Não expira</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenDocPreview(doc)}
                                      className="p-1.5 text-neutral-500 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                                      title="Visualizar documento"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadDoc(doc)}
                                      disabled={downloadingDocId === doc.id}
                                      className="p-1.5 text-neutral-500 hover:text-orange-600 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
                                      title="Baixar arquivo"
                                    >
                                      {downloadingDocId === doc.id ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
                                      ) : (
                                        <Download className="w-4 h-4" />
                                      )}
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        {/* Modais de Alocação e Gestão Operacional */}
        {isAlocarMaquinaOpen && (
          <AlocarMaquinaModal
            projectId={currentProject.id}
            projectName={currentProject.name}
            projectCode={currentProject.code}
            availableMachines={machines.filter(m => m.status === 'disponivel')}
            projectTeam={projectTeam}
            onClose={() => setIsAlocarMaquinaOpen(false)}
            onSuccess={handleAllocationMutationSuccess}
          />
        )}

        {demobilizeMachineTarget && (
          <DesmobilizarMaquinaModal
            allocation={demobilizeMachineTarget}
            onClose={() => setDemobilizeMachineTarget(null)}
            onSuccess={handleAllocationMutationSuccess}
          />
        )}

        {transferMachineTarget && (
          <TransferirMaquinaModal
            allocation={transferMachineTarget}
            availableProjects={projects}
            onClose={() => setTransferMachineTarget(null)}
            onSuccess={handleAllocationMutationSuccess}
          />
        )}

        {isAlocarColaboradorOpen && (
          <AlocarColaboradorModal
            projectId={currentProject.id}
            projectName={currentProject.name}
            projectCode={currentProject.code}
            availableMembers={team.filter(t => t.status === 'ativo' && !t.currentProjectId)}
            projectMachines={projectMachines}
            onClose={() => setIsAlocarColaboradorOpen(false)}
            onSuccess={handleAllocationMutationSuccess}
          />
        )}

        {demobilizeTeamTarget && (
          <DesmobilizarColaboradorModal
            allocation={demobilizeTeamTarget}
            onClose={() => setDemobilizeTeamTarget(null)}
            onSuccess={handleAllocationMutationSuccess}
          />
        )}

        {transferTeamTarget && (
          <TransferirColaboradorModal
            allocation={transferTeamTarget}
            availableProjects={projects}
            onClose={() => setTransferTeamTarget(null)}
            onSuccess={handleAllocationMutationSuccess}
          />
        )}

        {(designateMachineTarget || designateTeamTarget) && (
          <DesignarOperadorModal
            projectId={currentProject.id}
            projectName={currentProject.name}
            projectCode={currentProject.code}
            machineAllocation={designateMachineTarget}
            teamAllocation={designateTeamTarget}
            projectMachines={projectMachines}
            projectTeam={projectTeam}
            onClose={() => {
              setDesignateMachineTarget(null);
              setDesignateTeamTarget(null);
            }}
            onSuccess={handleAllocationMutationSuccess}
          />
        )}

        {isFinalizarObraOpen && (
          <FinalizarObraModal
            projectId={currentProject.id}
            projectName={currentProject.name}
            projectCode={currentProject.code}
            onClose={() => setIsFinalizarObraOpen(false)}
            onSuccess={async () => {
              await handleAllocationMutationSuccess();
              if (selectedProjectId) {
                // Refresh project detail
                const res = await projectsApi.getProjectById(selectedProjectId);
                if (res?.data) {
                  setLiveProject(prev => prev ? { ...prev, status: res.data.status } : null);
                }
              }
            }}
            onRequestDemobilizeMachine={(m) => {
              setDemobilizeMachineTarget(m);
            }}
            onRequestTransferMachine={(m) => {
              setTransferMachineTarget(m);
            }}
            onRequestDemobilizeTeam={(t) => {
              setDemobilizeTeamTarget(t);
            }}
            onRequestTransferTeam={(t) => {
              setTransferTeamTarget(t);
            }}
          />
        )}

        {isReabrirObraOpen && (
          <ReabrirObraModal
            projectId={currentProject.id}
            projectName={currentProject.name}
            projectCode={currentProject.code}
            onClose={() => setIsReabrirObraOpen(false)}
            onSuccess={async () => {
              await handleAllocationMutationSuccess();
              if (selectedProjectId) {
                // Refresh project detail
                const res = await projectsApi.getProjectById(selectedProjectId);
                if (res?.data) {
                  setLiveProject(prev => prev ? { ...prev, status: res.data.status } : null);
                }
              }
            }}
          />
        )}

        {isAttachingDoc && currentProject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
              onClick={() => setIsAttachingDoc(false)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <div className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-xl w-full z-10 overflow-hidden">
              <NovoDocumentoModal
                defaultRelatedType="obra"
                defaultRelatedId={currentProject.id}
                onClose={() => setIsAttachingDoc(false)}
                onSubmit={async (data) => {
                  const res = await addDocument(data);
                  if (res && !res.success) {
                    throw new Error(res.message || 'Falha ao anexar documento à obra');
                  }
                  setIsAttachingDoc(false);
                }}
                machines={machines}
                projects={projects}
                team={team}
              />
            </div>
          </div>
        )}

        {previewingDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
              onClick={handleCloseDocPreview}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <div className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-2xl w-full z-10 overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-50/60">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">{previewingDoc.title}</h3>
                    <p className="text-xs text-neutral-500">{previewingDoc.fileType} • {previewingDoc.fileSize}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseDocPreview}
                  className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 flex-1 overflow-y-auto">
                {isLoadingDocPreview ? (
                  <div className="h-[350px] flex flex-col items-center justify-center gap-2 text-neutral-500">
                    <Loader2 className="w-7 h-7 animate-spin text-orange-600" />
                    <span className="text-xs">Carregando visualização...</span>
                  </div>
                ) : previewBlobUrl ? (
                  previewingDoc.fileType === 'PDF' ? (
                    <iframe src={previewBlobUrl} title={previewingDoc.title} className="w-full h-[450px] rounded-lg border" />
                  ) : (
                    <img src={previewBlobUrl} alt={previewingDoc.title} className="max-h-[450px] mx-auto object-contain rounded-lg border" />
                  )
                ) : (
                  <div className="p-8 text-center text-neutral-500">
                    <FileText className="w-10 h-10 mx-auto text-neutral-400 mb-2" />
                    <p>Visualização não disponível diretamente no navegador.</p>
                  </div>
                )}
              </div>
              <div className="px-6 py-3 bg-neutral-50 border-t border-neutral-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseDocPreview}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded-lg cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadDoc(previewingDoc)}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar Arquivo</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // General Projects Directory View
  return (
    <div id="projects-directory-view" className="space-y-6 pb-12">
      {/* Module Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <span>Gestão de Obras</span>
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Acompanhe o cadastro e a administração dos contratos e canteiros operacionais da GB Locações
          </p>
        </div>

        {canEdit && (
          <button
            onClick={() => openModal('novo_projeto')}
            className="w-full sm:w-auto justify-center px-4 py-2 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Obra</span>
          </button>
        )}
      </div>

      {/* KPI Summary Cards (From real backend endpoint /api/v1/projects/summary) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-neutral-500 block">Total de Obras</span>
          <p className="text-2xl font-bold text-neutral-900 font-mono mt-1">
            {projectSummary ? projectSummary.total : projects.length}
          </p>
          <span className="text-[10px] text-neutral-400 block mt-0.5">Cadastradas no sistema</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-700 block">Em Andamento</span>
          <p className="text-2xl font-bold text-emerald-600 font-mono mt-1">
            {projectSummary ? projectSummary.inProgress : projects.filter(p => p.status === 'em_andamento' || p.status === 'ativo').length}
          </p>
          <span className="text-[10px] text-emerald-600/80 block mt-0.5">Operações ativas</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-blue-700 block">Planejamento</span>
          <p className="text-2xl font-bold text-blue-600 font-mono mt-1">
            {projectSummary ? projectSummary.planning : projects.filter(p => p.status === 'planejamento' || p.status === 'planejado').length}
          </p>
          <span className="text-[10px] text-blue-600/80 block mt-0.5">Em preparação</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-amber-700 block">Pausadas / Concluídas</span>
          <p className="text-2xl font-bold text-neutral-800 font-mono mt-1">
            {projectSummary 
              ? (projectSummary.paused + projectSummary.completed) 
              : projects.filter(p => ['pausada', 'pausado', 'concluida', 'concluido'].includes(p.status)).length}
          </p>
          <span className="text-[10px] text-neutral-400 block mt-0.5">Pausadas ou finalizadas</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[11px] font-semibold text-neutral-500 block">Valor Total Contratado</span>
          <p className="text-lg sm:text-xl font-bold text-neutral-900 font-mono mt-1.5 truncate">
            {formatBRL(
              projectSummary 
                ? projectSummary.totalContractValue 
                : projects.reduce((acc, p) => acc + (p.contractValue || 0), 0)
            )}
          </p>
          <span className="text-[10px] text-neutral-400 block mt-0.5">Soma dos contratos</span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 flex-1">
          {/* Search Input */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Buscar obra, cliente, gestor ou código..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg border border-neutral-200 text-xs text-neutral-800 outline-none w-full focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20"
            />
          </div>

          {/* Canonical Status Filters */}
          <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg text-xs font-medium overflow-x-auto max-w-full scrollbar-none">
            {[
              { id: 'todos', label: 'Todas' },
              { id: 'em_andamento', label: 'Em Andamento' },
              { id: 'planejamento', label: 'Planejamento' },
              { id: 'pausada', label: 'Pausadas' },
              { id: 'concluida', label: 'Concluídas' },
              { id: 'cancelada', label: 'Canceladas' },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1 rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st.id ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* City Filter */}
          {uniqueCities.length > 0 && (
            <div className="relative">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs text-neutral-700 bg-white font-medium outline-none cursor-pointer focus:border-orange-500"
              >
                <option value="todas">Todas as Cidades</option>
                {uniqueCities.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <span className="text-xs font-medium text-neutral-500 self-end sm:self-auto">
          Mostrando <strong>{filteredProjects.length}</strong> de {projects.length} obras
        </span>
      </div>

      {/* Loading State */}
      {isLoadingProjects && (
        <div className="bg-white p-12 rounded-xl border border-neutral-200/80 text-center space-y-3">
          <Loader2 className="w-6 h-6 animate-spin text-orange-600 mx-auto" />
          <p className="text-xs font-semibold text-neutral-600">Sincronizando obras com o banco de dados...</p>
        </div>
      )}

      {/* Empty State: Zero Obras no Sistema */}
      {!isLoadingProjects && projects.length === 0 && (
        <div className="bg-white p-12 rounded-xl border border-neutral-200/80 shadow-xs text-center space-y-4 max-w-md mx-auto my-8">
          <div className="p-3.5 bg-orange-50 text-orange-600 rounded-2xl w-fit mx-auto border border-orange-200">
            <Building2 className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-neutral-900">Nenhuma obra cadastrada</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              O módulo de Gestão de Obras está pronto para receber seu primeiro canteiro ou contrato operacional.
            </p>
          </div>
          {canEdit && (
            <button
              onClick={() => openModal('novo_projeto')}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Primeira Obra</span>
            </button>
          )}
        </div>
      )}

      {/* Empty State: Nenhum resultado encontrado para o filtro */}
      {!isLoadingProjects && projects.length > 0 && filteredProjects.length === 0 && (
        <div className="bg-white p-10 rounded-xl border border-neutral-200/80 shadow-xs text-center space-y-3 max-w-md mx-auto my-6">
          <Search className="w-8 h-8 text-neutral-400 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-neutral-900">Nenhuma obra encontrada</h3>
            <p className="text-xs text-neutral-500">
              Não encontramos nenhuma obra correspondente aos filtros de busca aplicados.
            </p>
          </div>
          <button
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('todos');
              setCityFilter('todas');
            }}
            className="px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
          >
            Limpar Filtros
          </button>
        </div>
      )}

      {/* Projects Cards Grid */}
      {!isLoadingProjects && paginatedProjects.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {paginatedProjects.map((p) => {
            const statusBadge = getProjectStatusBadge(p.status);
            const clientName = p.clientName || p.client || 'Não informado';
            const location = [p.city, p.state].filter(Boolean).join('/') || 'Localização não informada';
            const isMenuOpen = activeMenuId === p.id;

            return (
              <div
                key={p.id}
                onClick={() => setSelectedProjectId(p.id)}
                className="bg-white rounded-xl border border-neutral-200/80 hover:border-orange-300 hover:shadow-md transition-all p-5 flex flex-col justify-between cursor-pointer group relative"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0 pr-2">
                      <span className="font-mono text-[10px] font-bold text-neutral-500 bg-neutral-100 px-1.5 py-0.5 rounded">
                        {p.code}
                      </span>
                      <h3 className="text-base font-bold text-neutral-900 group-hover:text-orange-600 transition-colors mt-1 truncate">
                        {p.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge.bg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                        {statusBadge.label}
                      </span>

                      {/* 3-Dots Action Menu */}
                      <div className="relative" ref={isMenuOpen ? menuRef : undefined}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(isMenuOpen ? null : p.id);
                          }}
                          className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
                          title="Opções da obra"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <div 
                            className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl shadow-xl border border-neutral-200 py-1.5 z-30 text-xs font-medium text-neutral-700"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuId(null);
                                setSelectedProjectId(p.id);
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-neutral-50 flex items-center gap-2 text-neutral-800 cursor-pointer"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5 text-orange-600" />
                              <span>Ver Ficha</span>
                            </button>

                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  openModal('editar_projeto', p);
                                }}
                                className="w-full text-left px-3.5 py-2 hover:bg-neutral-50 flex items-center gap-2 text-neutral-800 cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5 text-neutral-500" />
                                <span>Editar Dados</span>
                              </button>
                            )}

                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  openModal('alterar_status_projeto', p);
                                }}
                                className="w-full text-left px-3.5 py-2 hover:bg-neutral-50 flex items-center gap-2 text-neutral-800 cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5 text-neutral-500" />
                                <span>Alterar Status</span>
                              </button>
                            )}

                            {canDelete && (
                              <div className="pt-1 mt-1 border-t border-neutral-100">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuId(null);
                                    openModal('excluir_projeto', p);
                                  }}
                                  className="w-full text-left px-3.5 py-2 hover:bg-red-50 flex items-center gap-2 text-red-600 cursor-pointer font-semibold"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                                  <span>Excluir Obra</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-neutral-600 font-medium">Cliente: <strong>{clientName}</strong></p>
                  <p className="text-[11px] text-neutral-400 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" />
                    {location}
                  </p>

                  {p.description ? (
                    <p className="text-xs text-neutral-500 mt-2.5 line-clamp-2 leading-relaxed">
                      {p.description}
                    </p>
                  ) : (
                    <p className="text-xs text-neutral-400 italic mt-2.5">
                      Sem descrição informada.
                    </p>
                  )}
                </div>

                <div className="pt-3.5 mt-3.5 border-t border-neutral-100 flex items-center justify-between text-xs">
                  <span className="font-mono text-neutral-700 font-semibold text-[11px]">
                    {p.contractValue && p.contractValue > 0 ? formatBRL(p.contractValue) : 'Sem valor contr.'}
                  </span>
                  <span className="font-semibold text-orange-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                    Ver Ficha <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {!isLoadingProjects && totalPages > 1 && (
        <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-neutral-200/80 shadow-xs text-xs">
          <span className="text-neutral-500">
            Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong> ({filteredProjects.length} obras no total)
          </span>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Página anterior"
            >
              <ChevronLeft className="w-4 h-4 text-neutral-600" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`w-7 h-7 rounded-lg font-semibold transition-colors cursor-pointer ${
                  currentPage === page
                    ? 'bg-orange-600 text-white'
                    : 'text-neutral-700 hover:bg-neutral-100 border border-neutral-200'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Próxima página"
            >
              <ChevronRight className="w-4 h-4 text-neutral-600" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
