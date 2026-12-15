import React, { useState, useMemo, useEffect } from 'react';
import { 
  Truck, 
  Plus, 
  Search, 
  Wrench, 
  MapPin, 
  ArrowLeft, 
  FileText, 
  ArrowUpRight,
  Building2,
  Calendar,
  Fuel,
  HardHat,
  RefreshCw,
  Edit2,
  Trash2,
  Info,
  Clock,
  Layers,
  CheckCircle2,
  AlertTriangle,
  MoreVertical,
  UserCheck,
  UserX,
  Loader2,
  AlertCircle,
  Eye,
  Download,
  X
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { 
  formatDateBR, 
  formatBRL,
  getMachineStatusBadge 
} from '@/shared/utils/formatters';
import { motion, AnimatePresence } from 'motion/react';
import { PREMIUM_EASING, tabIndicatorTransition } from '@/shared/animations/motionVariants';
import { machinesApi } from '@/shared/services/api/machinesApi';
import { allocationsApi, MachineAllocationDetail } from '@/shared/services/api/allocationsApi';
import { maintenancesApi, MachineMaintenanceDetailDTO } from '@/shared/services/api/maintenancesApi';
import { Machine, AppDocument } from '@/shared/types';
import { NovoDocumentoModal } from '../documents/components/modals';
import { documentsApi } from '@/shared/services/api/documentsApi';

type MachineTab = 'visao_geral' | 'alocacoes' | 'manutencoes' | 'documentos';

export const MachinesModule: React.FC = () => {
  const { 
    machines, 
    machineSummary,
    isLoadingMachines,
    refreshMachines,
    selectedMachineId, 
    setSelectedMachineId,
    openModal,
    currentUser,
    documents,
    addDocument,
    projects,
    team
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [categoryFilter, setCategoryFilter] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeMachineTab, setActiveMachineTab] = useState<MachineTab>('visao_geral');
  const [detailedMachine, setDetailedMachine] = useState<Machine | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Machine Document Management State
  const [isAttachingMachineDoc, setIsAttachingMachineDoc] = useState(false);
  const [previewingMachineDoc, setPreviewingMachineDoc] = useState<AppDocument | null>(null);
  const [machineDocBlobUrl, setMachineDocBlobUrl] = useState<string | null>(null);
  const [isLoadingMachineDocPreview, setIsLoadingMachineDocPreview] = useState(false);
  const [downloadingMachineDocId, setDownloadingMachineDocId] = useState<string | null>(null);

  const handleOpenMachineDocPreview = async (doc: AppDocument) => {
    setPreviewingMachineDoc(doc);
    setIsLoadingMachineDocPreview(true);
    setMachineDocBlobUrl(null);
    try {
      const res = await documentsApi.previewDocument(doc.id);
      setMachineDocBlobUrl(res.blobUrl);
    } catch (err) {
      console.warn('Erro ao visualizar documento da máquina:', err);
    } finally {
      setIsLoadingMachineDocPreview(false);
    }
  };

  const handleCloseMachineDocPreview = () => {
    if (machineDocBlobUrl) {
      URL.revokeObjectURL(machineDocBlobUrl);
    }
    setMachineDocBlobUrl(null);
    setPreviewingMachineDoc(null);
    setIsLoadingMachineDocPreview(false);
  };

  const handleDownloadMachineDoc = async (doc: AppDocument) => {
    try {
      setDownloadingMachineDocId(doc.id);
      const ext = (doc.fileType || 'pdf').toLowerCase();
      const filename = `${doc.title.replace(/[/\\?%*:|"<>]/g, '_')}.${ext}`;
      await documentsApi.downloadDocument(doc.id, filename);
    } catch (err: any) {
      window.alert(err?.message || 'Falha ao baixar arquivo do equipamento.');
    } finally {
      setDownloadingMachineDocId(null);
    }
  };

  // Real allocation history state
  const [allocationHistory, setAllocationHistory] = useState<MachineAllocationDetail[]>([]);
  const [isLoadingAllocHistory, setIsLoadingAllocHistory] = useState(false);
  const [allocHistoryError, setAllocHistoryError] = useState<string | null>(null);

  // Fetch real allocation history when selectedMachineId changes
  useEffect(() => {
    if (!selectedMachineId) {
      setAllocationHistory([]);
      return;
    }
    let isMounted = true;
    const fetchHistory = async () => {
      setIsLoadingAllocHistory(true);
      setAllocHistoryError(null);
      try {
        const res = await allocationsApi.getMachineHistory(selectedMachineId);
        if (isMounted && res?.data) {
          setAllocationHistory(res.data);
        }
      } catch (err: any) {
        if (isMounted) {
          setAllocHistoryError(err?.message || 'Falha ao buscar histórico de alocações da máquina.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingAllocHistory(false);
        }
      }
    };
    fetchHistory();
    return () => {
      isMounted = false;
    };
  }, [selectedMachineId]);

  // Real maintenance history state
  const [machineMaintenances, setMachineMaintenances] = useState<MachineMaintenanceDetailDTO[]>([]);
  const [isLoadingMaintHistory, setIsLoadingMaintHistory] = useState(false);
  const [maintHistoryError, setMaintHistoryError] = useState<string | null>(null);

  // Fetch real machine maintenance history when selectedMachineId or maintenances change
  const { maintenances } = useApp();
  useEffect(() => {
    if (!selectedMachineId) {
      setMachineMaintenances([]);
      return;
    }
    let isMounted = true;
    const fetchMaint = async () => {
      setIsLoadingMaintHistory(true);
      setMaintHistoryError(null);
      try {
        const res = await maintenancesApi.getMachineMaintenances(selectedMachineId);
        if (isMounted && res?.data) {
          setMachineMaintenances(res.data);
        }
      } catch (err: any) {
        if (isMounted) {
          setMaintHistoryError(err?.message || 'Falha ao buscar histórico de manutenções da máquina.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingMaintHistory(false);
        }
      }
    };
    fetchMaint();
    return () => {
      isMounted = false;
    };
  }, [selectedMachineId, maintenances]);

  // RBAC permissions
  const userRole = (currentUser?.role || '').toLowerCase();
  const canCreate = userRole === 'administrador' || userRole === 'gestor';
  const canEdit = userRole === 'administrador' || userRole === 'gestor';
  const canDelete = userRole === 'administrador';

  // Menu de ações (3 pontos) nos cards
  const [openMenuMachineId, setOpenMenuMachineId] = useState<string | null>(null);

  useEffect(() => {
    const handleDocumentClick = () => setOpenMenuMachineId(null);
    document.addEventListener('click', handleDocumentClick);
    return () => document.removeEventListener('click', handleDocumentClick);
  }, []);

  // Retorna à listagem se o equipamento selecionado for excluído
  useEffect(() => {
    if (selectedMachineId && !isLoadingMachines && !machines.some(m => m.id === selectedMachineId)) {
      setSelectedMachineId(null);
    }
  }, [selectedMachineId, machines, isLoadingMachines, setSelectedMachineId]);

  // Fetch detailed machine from API when selectedMachineId changes
  useEffect(() => {
    if (!selectedMachineId) {
      setDetailedMachine(null);
      return;
    }

    let isMounted = true;
    setIsLoadingDetail(true);

    machinesApi.getMachineById(selectedMachineId)
      .then(res => {
        if (isMounted && res?.data) {
          const m = res.data;
          setDetailedMachine({
            id: m.id,
            code: m.code,
            name: m.name,
            type: m.type,
            category: m.type,
            brand: m.brand,
            model: m.model,
            year: m.year,
            serialNumber: m.serialNumber,
            chassi: m.chassi,
            licensePlate: m.licensePlate,
            status: m.status,
            locationType: m.locationType,
            locationName: m.locationName,
            hourlyRateBrl: m.hourlyRateBrl ?? m.hourlyRate ?? 0,
            hourlyRate: m.hourlyRateBrl ?? m.hourlyRate ?? 0,
            fuelType: m.fuelType,
            powerHp: m.powerHp,
            operatingWeightTon: m.operatingWeightTon,
            bucketCapacityM3: m.bucketCapacityM3,
            photoUrl: m.photoUrl,
            acquisitionDate: m.acquisitionDate,
            notes: m.notes,
            currentHours: 0,
            initialHours: 0,
            lastServiceHours: 0,
            serviceIntervalHours: 0,
            lastServiceDate: '',
            nextServiceEstimatedHours: 0,
            totalMaintenanceCost: 0
          });
        }
      })
      .catch(err => {
        console.error('Falha ao consultar detalhes do equipamento:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingDetail(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedMachineId]);

  // Current Machine Object (combines detailed fetch with list fallback)
  const currentMachine = useMemo(() => {
    if (!selectedMachineId) return null;
    if (detailedMachine && detailedMachine.id === selectedMachineId) return detailedMachine;
    return machines.find(m => m.id === selectedMachineId) || null;
  }, [selectedMachineId, detailedMachine, machines]);

  // Filtered Machines
  const filteredMachines = useMemo(() => {
    return machines.filter(m => {
      if (statusFilter !== 'todos' && m.status !== statusFilter) return false;
      if (categoryFilter !== 'todos' && (m.category || m.type) !== categoryFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          m.code.toLowerCase().includes(q) ||
          (m.brand && m.brand.toLowerCase().includes(q)) ||
          (m.model && m.model.toLowerCase().includes(q)) ||
          (m.serialNumber && m.serialNumber.toLowerCase().includes(q)) ||
          (m.locationName && m.locationName.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [machines, statusFilter, categoryFilter, searchTerm]);

  // If a Machine is selected, show its full Dashboard
  if (currentMachine) {
    const statusBadge = getMachineStatusBadge(currentMachine.status);

    return (
      <div id="machine-detail-view" className="space-y-6 pb-12">
        {/* Top Header Card */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <button
              onClick={() => setSelectedMachineId(null)}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para Frota de Máquinas</span>
            </button>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2">
              {canEdit && (
                <button
                  onClick={() => openModal('alterar_status_maquina', currentMachine)}
                  className="px-3 py-1.5 border border-neutral-300 hover:border-neutral-400 text-neutral-700 bg-white hover:bg-neutral-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Alterar Status</span>
                </button>
              )}

              {canEdit && (
                <button
                  onClick={() => openModal('editar_maquina', currentMachine)}
                  className="px-3 py-1.5 border border-neutral-300 hover:border-neutral-400 text-neutral-700 bg-white hover:bg-neutral-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Editar Dados</span>
                </button>
              )}

              {canDelete && (
                <button
                  onClick={() => openModal('excluir_maquina', currentMachine)}
                  className="px-3 py-1.5 border border-red-200 hover:border-red-300 text-red-600 bg-red-50/50 hover:bg-red-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  <span>Excluir Máquina</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-3 border-t border-neutral-100">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                <Truck className="w-6 h-6 sm:w-7 sm:h-7" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded">
                    {currentMachine.code}
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-neutral-900 tracking-tight truncate">
                    {currentMachine.name}
                  </h2>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge.bg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                    {statusBadge.label}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 mt-1 flex flex-wrap items-center gap-2">
                  <span>Marca: <strong>{currentMachine.brand || 'Não informada'}</strong></span>
                  <span>•</span>
                  <span>Modelo: <strong>{currentMachine.model || 'Não informado'}</strong></span>
                  {currentMachine.year && (
                    <>
                      <span>•</span>
                      <span>Ano: <strong>{currentMachine.year}</strong></span>
                    </>
                  )}
                  {currentMachine.category && (
                    <>
                      <span>•</span>
                      <span>Categoria: <strong>{currentMachine.category}</strong></span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-neutral-600">
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Localização Atual</span>
                <strong className="text-neutral-900 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-neutral-400" />
                  {currentMachine.locationName || 'Não informada'}
                </strong>
              </div>
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Tipo de Local</span>
                <strong className="text-neutral-900 flex items-center gap-1 mt-0.5 capitalize">
                  <Building2 className="w-3.5 h-3.5 text-neutral-400" />
                  {currentMachine.locationType || 'Não informado'}
                </strong>
              </div>
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Tarifa de Referência</span>
                <strong className="text-emerald-700 font-mono flex items-center gap-1 mt-0.5">
                  {currentMachine.hourlyRateBrl ? formatBRL(currentMachine.hourlyRateBrl) : 'Sob Consulta'}
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Machine Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-neutral-200 overflow-x-auto text-xs font-medium pb-1 scrollbar-none relative">
          {[
            { id: 'visao_geral', label: 'Visão Geral & Cadastro' },
            { id: 'alocacoes', label: 'Histórico de Alocações', count: allocationHistory.length },
            { id: 'manutencoes', label: 'Histórico de Manutenções' },
            { id: 'documentos', label: 'Documentos e Laudos' },
          ].map((tab) => {
            const isActive = activeMachineTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveMachineTab(tab.id as MachineTab)}
                className={`px-4 py-2 rounded-t-lg transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer relative ${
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
                    layoutId="machine-tab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF5100]"
                    transition={tabIndicatorTransition}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Animated Tab Content Wrapper */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeMachineTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: PREMIUM_EASING }}
          >

          {/* ABA 1: VISÃO GERAL */}
          {activeMachineTab === 'visao_geral' && (
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                  <h3 className="text-sm font-bold text-neutral-900">
                    Ficha Cadastral & Especificações Técnicas
                  </h3>
                  {isLoadingDetail && (
                    <span className="text-[11px] text-neutral-400 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" /> Atualizando dados...
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Código & Identificação</span>
                    <p className="font-bold text-neutral-900 font-mono text-sm mt-0.5">{currentMachine.code}</p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">{currentMachine.name}</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Fabricante & Modelo</span>
                    <p className="font-bold text-neutral-900 text-sm mt-0.5">
                      {currentMachine.brand || currentMachine.model 
                        ? `${currentMachine.brand || ''} ${currentMachine.model || ''}`.trim()
                        : 'Não informado'}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">Ano de Fabricação: <strong>{currentMachine.year || 'Não informado'}</strong></p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Número de Série & Chassi</span>
                    <p className="font-mono font-bold text-neutral-900 text-sm mt-0.5 truncate">
                      {currentMachine.serialNumber || 'Não informado'}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5 font-mono">
                      Chassi: {currentMachine.chassi || 'N/A'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Placa do Equipamento</span>
                    <p className="font-mono font-bold text-neutral-900 text-sm mt-0.5">
                      {currentMachine.licensePlate || 'Não aplicável'}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">Registro rodoviário</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Status Operacional</span>
                    <div className="mt-1">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBadge.bg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                        {statusBadge.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-1">Disponibilidade atualizada em tempo real</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Localização Cadastrada</span>
                    <p className="font-bold text-neutral-900 text-sm mt-0.5 truncate">{currentMachine.locationName || 'Não informada'}</p>
                    <p className="text-[11px] text-neutral-500 mt-0.5 capitalize">
                      Tipo: {currentMachine.locationType || 'Não informado'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Tarifa de Locação de Referência</span>
                    <p className="font-bold text-emerald-700 text-sm font-mono mt-0.5">
                      {currentMachine.hourlyRateBrl ? formatBRL(currentMachine.hourlyRateBrl) : 'Sob Consulta'}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">Base contratual de referência</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Combustível & Potência</span>
                    <p className="font-bold text-neutral-900 text-sm mt-0.5 flex items-center gap-1.5">
                      <Fuel className="w-4 h-4 text-orange-600" />
                      <span>{currentMachine.fuelType || 'Não informado'}</span>
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">
                      {currentMachine.powerHp ? `Potência: ${currentMachine.powerHp} cv` : 'Não informada'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Peso & Caçamba</span>
                    <p className="font-bold text-neutral-900 text-sm mt-0.5">
                      {currentMachine.operatingWeightTon ? `${currentMachine.operatingWeightTon} t` : 'N/I'} • {currentMachine.bucketCapacityM3 ? `${currentMachine.bucketCapacityM3} m³` : 'N/I'}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">Capacidade e porte operacional</p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-neutral-50/80 border border-neutral-100">
                    <span className="text-neutral-500 font-medium block">Data de Aquisição</span>
                    <p className="font-bold text-neutral-900 text-sm mt-0.5 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-neutral-500" />
                      <span>{currentMachine.acquisitionDate ? formatDateBR(currentMachine.acquisitionDate) : 'Não informada'}</span>
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">Ativo patrimonial GB Locações</p>
                  </div>
                </div>

                {currentMachine.notes && (
                  <div className="p-3.5 rounded-lg bg-neutral-50 border border-neutral-100 text-xs">
                    <span className="font-bold text-neutral-700 block mb-1">Observações Técnicas & Cadastrais:</span>
                    <p className="text-neutral-600 leading-relaxed">{currentMachine.notes}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ABA 2: HISTÓRICO DE ALOCAÇÕES */}
          {activeMachineTab === 'alocacoes' && (
            <div className="bg-white p-6 rounded-xl border border-neutral-200/80 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                    <HardHat className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">Histórico de Alocações em Obras</h3>
                    <p className="text-xs text-neutral-500">Rastreamento de movimentações, canteiros de obra e operadores</p>
                  </div>
                </div>

                <span className="text-xs font-semibold text-neutral-500 bg-neutral-100 px-2.5 py-1 rounded-full">
                  Total de registros: {allocationHistory.length}
                </span>
              </div>

              {isLoadingAllocHistory ? (
                <div className="p-12 text-center space-y-3">
                  <Loader2 className="w-6 h-6 animate-spin text-orange-600 mx-auto" />
                  <p className="text-xs text-neutral-500">Carregando histórico de alocações da máquina...</p>
                </div>
              ) : allocHistoryError ? (
                <div className="p-4 bg-red-50 text-red-700 rounded-xl text-xs flex items-center gap-2 border border-red-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{allocHistoryError}</span>
                </div>
              ) : allocationHistory.length === 0 ? (
                <div className="p-8 rounded-xl bg-neutral-50 border border-neutral-200/80 text-center space-y-3">
                  <div className="w-10 h-10 rounded-full bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1">
                    <h4 className="text-sm font-bold text-neutral-900">Nenhuma alocação registrada</h4>
                    <p className="text-xs text-neutral-500 leading-relaxed">
                      Este equipamento não possui histórico recente de alocação em canteiros de obra.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Se houver alocação ativa */}
                  {allocationHistory.filter(a => !a.releasedAt).map(activeAlloc => (
                    <div 
                      key={activeAlloc.id} 
                      className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          Obra Atual / Canteiro em Operação
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          Mobilizada
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-white p-3 rounded-lg border border-emerald-100">
                        <div>
                          <span className="text-neutral-500 block text-[11px]">Obra / Contrato</span>
                          <strong className="text-neutral-900 font-semibold">
                            {activeAlloc.projectCode} — {activeAlloc.projectName}
                          </strong>
                        </div>
                        <div>
                          <span className="text-neutral-500 block text-[11px]">Data de Mobilização</span>
                          <strong className="text-neutral-800 font-medium">
                            {formatDateBR(activeAlloc.allocatedAt)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-neutral-500 block text-[11px]">Operador Designado</span>
                          {activeAlloc.activeOperator && (activeAlloc.activeOperator.memberName || activeAlloc.activeOperator.name) ? (
                            <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                              <UserCheck className="w-3.5 h-3.5" />
                              {activeAlloc.activeOperator.memberName || activeAlloc.activeOperator.name}
                            </span>
                          ) : (
                            <span className="text-neutral-500 italic">Sem operador designado</span>
                          )}
                        </div>
                      </div>

                      {activeAlloc.notes && (
                        <p className="text-xs text-neutral-600 italic bg-white/70 p-2 rounded border border-emerald-100/60">
                          Obs: {activeAlloc.notes}
                        </p>
                      )}
                    </div>
                  ))}

                  {/* Histórico completo cronológico */}
                  <div className="space-y-2 pt-2">
                    <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                      Histórico Cronológico de Canteiros
                    </h4>
                    <div className="divide-y divide-neutral-100 border border-neutral-200/80 rounded-xl overflow-hidden bg-white">
                      {allocationHistory.map((item) => {
                        const isCurrentlyActive = !item.releasedAt;
                        return (
                          <div key={item.id} className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:bg-neutral-50/50 transition-colors">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-neutral-800 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200/60">
                                  {item.projectCode}
                                </span>
                                <h5 className="text-xs font-bold text-neutral-900">
                                  {item.projectName}
                                </h5>
                                {isCurrentlyActive ? (
                                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.2 rounded-full">
                                    Ativa
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-semibold text-neutral-600 bg-neutral-100 border border-neutral-200 px-2 py-0.2 rounded-full">
                                    Encerrada
                                  </span>
                                )}
                              </div>

                              <div className="text-[11px] text-neutral-500 flex flex-wrap items-center gap-3">
                                <span>Entrada: <strong>{formatDateBR(item.allocatedAt)}</strong></span>
                                <span>•</span>
                                <span>Saída: <strong>{item.releasedAt ? formatDateBR(item.releasedAt) : 'Em operação'}</strong></span>
                                <span>•</span>
                                <span className="text-neutral-700 font-medium">
                                  Operador: {item.activeOperator && (item.activeOperator.memberName || item.activeOperator.name) ? (item.activeOperator.memberName || item.activeOperator.name) : 'Sem operador designado'}
                                </span>
                              </div>

                              {item.notes && (
                                <p className="text-[11px] text-neutral-500 italic mt-0.5">
                                  "{item.notes}"
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ABA 3: HISTÓRICO DE MANUTENÇÕES */}
          {activeMachineTab === 'manutencoes' && (
            <div className="bg-white p-6 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">Histórico de Manutenções & Ordens de Serviço</h3>
                    <p className="text-xs text-neutral-500">Preventivas, corretivas, peças substituídas e oficinas</p>
                  </div>
                </div>

                {canCreate && (
                  <button
                    onClick={() => openModal('nova_manutencao', { machineId: currentMachine.id })}
                    className="px-3 py-1.5 bg-[#FF5100] hover:bg-[#E84900] active:scale-95 text-white font-bold rounded-lg text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Nova OS</span>
                  </button>
                )}
              </div>

              {isLoadingMaintHistory ? (
                <div className="py-12 text-center text-neutral-400">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#FF5100]" />
                  <p className="text-xs font-semibold">Carregando ordens de serviço do equipamento...</p>
                </div>
              ) : maintHistoryError ? (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  {maintHistoryError}
                </div>
              ) : machineMaintenances.length === 0 ? (
                <div className="p-8 rounded-xl bg-neutral-50 border border-neutral-200/80 text-center space-y-3">
                  <div className="w-10 h-10 rounded-full bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div className="max-w-md mx-auto space-y-1">
                    <h4 className="text-sm font-bold text-neutral-900">Nenhuma manutenção registrada</h4>
                    <p className="text-xs text-neutral-500 leading-relaxed">
                      Não há ordens de serviço ou registros de manutenção para este equipamento.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {machineMaintenances.map(maint => (
                    <div 
                      key={maint.id}
                      className="p-4 rounded-xl border border-neutral-200 bg-neutral-50/50 hover:bg-neutral-50 transition-colors space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-[#FF5100] bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                            {maint.maintenanceCode}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            maint.maintenanceType === 'corretiva' ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                          }`}>
                            {maint.maintenanceType === 'corretiva' ? 'Corretiva' : 'Preventiva'}
                          </span>
                          {maint.requiresMachineStop && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Exigiu Parada
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {maint.status === 'concluida' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Concluída
                            </span>
                          ) : maint.status === 'em_andamento' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Em Andamento
                            </span>
                          ) : maint.status === 'cancelada' ? (
                            <span 
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 cursor-help"
                              title={maint.cancellationReason}
                            >
                              Cancelada
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-700 border border-neutral-200">
                              Pendente
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-bold text-neutral-900 text-xs">{maint.title}</h4>
                        {maint.description && maint.description !== maint.title && (
                          <p className="text-[11px] text-neutral-600 mt-0.5 leading-relaxed">{maint.description}</p>
                        )}
                        {maint.serviceDescription && (
                          <p className="text-[11px] text-neutral-600 mt-1.5 italic bg-white p-2.5 rounded-lg border border-neutral-200/60">
                            <strong className="not-italic text-neutral-800">Serviço executado:</strong> {maint.serviceDescription}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-neutral-200/60 text-[11px] text-neutral-600">
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Data Agendada</span>
                          <span className="font-mono font-medium">{formatDateBR(maint.scheduledDate)}</span>
                        </div>
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Oficina / Responsável</span>
                          <span className="font-medium truncate block">{maint.workshopName || maint.responsibleName || 'Oficina Própria'}</span>
                        </div>
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Peças / Mão de Obra</span>
                          <span className="font-mono">{formatBRL(maint.partsCost)} / {formatBRL(maint.laborCost)}</span>
                        </div>
                        <div>
                          <span className="text-neutral-400 block text-[10px]">Custo Total</span>
                          <span className="font-mono font-bold text-neutral-900">{formatBRL(maint.totalCost)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ABA 4: DOCUMENTOS E LAUDOS */}
          {activeMachineTab === 'documentos' && (
            <div className="bg-white p-6 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-orange-50 text-orange-600">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">Documentos e Laudos Técnicos</h3>
                    <p className="text-xs text-neutral-500">ARTs, laudos de estabilidade NR-12, CRLV e manuais de {currentMachine.name}</p>
                  </div>
                </div>

                {currentUser?.role !== 'operacional' && (
                  <button
                    type="button"
                    onClick={() => setIsAttachingMachineDoc(true)}
                    className="px-3.5 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer self-start sm:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Anexar Documento / Laudo</span>
                  </button>
                )}
              </div>

              {(() => {
                const machineDocs = documents.filter(d => 
                  (d.relatedType === 'maquina' && d.relatedId === currentMachine.id) || 
                  (d as any).machineId === currentMachine.id
                );

                if (machineDocs.length === 0) {
                  return (
                    <div className="p-8 rounded-xl bg-neutral-50 border border-neutral-200/80 text-center space-y-3">
                      <div className="w-10 h-10 rounded-full bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="max-w-md mx-auto space-y-1">
                        <h4 className="text-sm font-bold text-neutral-900">Nenhum laudo ou documento anexado</h4>
                        <p className="text-xs text-neutral-500 leading-relaxed">
                          Laudos NR-12, termos de inspeção, ARTs mecânicas e manuais deste equipamento podem ser anexados na plataforma.
                        </p>
                        {currentUser?.role !== 'operacional' && (
                          <button
                            type="button"
                            onClick={() => setIsAttachingMachineDoc(true)}
                            className="mt-3 px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Anexar Primeiro Laudo</span>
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
                        {machineDocs.map(doc => {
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
                                    onClick={() => handleOpenMachineDocPreview(doc)}
                                    className="p-1.5 text-neutral-500 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                                    title="Visualizar documento"
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadMachineDoc(doc)}
                                    disabled={downloadingMachineDocId === doc.id}
                                    className="p-1.5 text-neutral-500 hover:text-orange-600 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer disabled:opacity-50"
                                    title="Baixar arquivo"
                                  >
                                    {downloadingMachineDocId === doc.id ? (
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

        {/* Modal de Anexar Documento da Máquina */}
        {isAttachingMachineDoc && currentMachine && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
              onClick={() => setIsAttachingMachineDoc(false)}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <div className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-xl w-full z-10 overflow-hidden">
              <NovoDocumentoModal
                defaultRelatedType="maquina"
                defaultRelatedId={currentMachine.id}
                onClose={() => setIsAttachingMachineDoc(false)}
                onSubmit={async (data) => {
                  const res = await addDocument(data);
                  if (res && !res.success) {
                    throw new Error(res.message || 'Falha ao anexar documento da máquina');
                  }
                  setIsAttachingMachineDoc(false);
                }}
                machines={machines}
                projects={projects}
                team={team}
                maintenances={maintenances}
              />
            </div>
          </div>
        )}

        {/* Modal de Preview de Documento da Máquina */}
        {previewingMachineDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
              onClick={handleCloseMachineDocPreview}
              className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
            />
            <div className="bg-white rounded-2xl shadow-xl border border-neutral-200 max-w-2xl w-full z-10 overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-neutral-50/60">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-orange-600" />
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">{previewingMachineDoc.title}</h3>
                    <p className="text-xs text-neutral-500">{previewingMachineDoc.fileType} • {previewingMachineDoc.fileSize}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseMachineDocPreview}
                  className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 flex-1 overflow-y-auto">
                {isLoadingMachineDocPreview ? (
                  <div className="h-[350px] flex flex-col items-center justify-center gap-2 text-neutral-500">
                    <Loader2 className="w-7 h-7 animate-spin text-orange-600" />
                    <span className="text-xs">Carregando visualização...</span>
                  </div>
                ) : machineDocBlobUrl ? (
                  previewingMachineDoc.fileType === 'PDF' ? (
                    <iframe src={machineDocBlobUrl} title={previewingMachineDoc.title} className="w-full h-[450px] rounded-lg border" />
                  ) : (
                    <img src={machineDocBlobUrl} alt={previewingMachineDoc.title} className="max-h-[450px] mx-auto object-contain rounded-lg border" />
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
                  onClick={handleCloseMachineDocPreview}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-100 rounded-lg cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadMachineDoc(previewingMachineDoc)}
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

  // General Machines Fleet List View (Listagem Conectada ao PostgreSQL)
  return (
    <div id="machines-fleet-view" className="space-y-6 pb-12">
      {/* Module Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <span>Máquinas e Frota</span>
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Gestão operacional de equipamentos, disponibilidade da frota e inventário cadastral
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => refreshMachines()}
            disabled={isLoadingMachines}
            className="p-2 text-neutral-600 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200/70 rounded-lg transition-colors cursor-pointer"
            title="Atualizar lista da API"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingMachines ? 'animate-spin text-orange-600' : ''}`} />
          </button>

          {canCreate && (
            <button
              onClick={() => openModal('nova_maquina')}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Nova Máquina</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards (Summary da Frota) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider block">Total na Frota</span>
          <p className="text-2xl font-bold text-neutral-900 mt-1">
            {machineSummary?.total ?? machines.length}
          </p>
          <span className="text-[10px] text-neutral-400 mt-0.5 block">Equipamentos ativos</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">Em Operação</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {machineSummary?.operating ?? machines.filter(m => m.status === 'operando').length}
          </p>
          <span className="text-[10px] text-neutral-400 mt-0.5 block">Mobilizadas em obras</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-blue-700 uppercase tracking-wider block">Disponíveis</span>
          <p className="text-2xl font-bold text-blue-700 mt-1">
            {machineSummary?.available ?? machines.filter(m => m.status === 'disponivel').length}
          </p>
          <span className="text-[10px] text-neutral-400 mt-0.5 block">Prontas no pátio</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block">Em Manutenção</span>
          <p className="text-2xl font-bold text-amber-700 mt-1">
            {machineSummary?.maintenance ?? machines.filter(m => m.status === 'manutencao').length}
          </p>
          <span className="text-[10px] text-neutral-400 mt-0.5 block">Oficina mecânica</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[11px] font-semibold text-purple-700 uppercase tracking-wider block">Aguardando / Outros</span>
          <p className="text-2xl font-bold text-purple-700 mt-1">
            {(machineSummary?.notInformed ?? machines.filter(m => m.status === 'nao_informado').length) + (machineSummary?.reserved ?? 0) + (machineSummary?.inactive ?? 0)}
          </p>
          <span className="text-[10px] text-neutral-400 mt-0.5 block">Sem alocação confirmada</span>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Buscar por código, marca, modelo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg border border-neutral-200 text-xs text-neutral-800 outline-none w-64 focus:border-orange-500"
            />
          </div>

          <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg text-xs font-medium overflow-x-auto max-w-full scrollbar-none">
            {(['todos', 'operando', 'disponivel', 'manutencao', 'nao_informado', 'reservada', 'inativa'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-md capitalize transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st ? 'bg-white text-neutral-900 shadow-xs font-semibold' : 'text-neutral-600'
                }`}
              >
                {st === 'todos' ? 'Todas' : st === 'operando' ? 'Em Operação' : st === 'disponivel' ? 'Disponíveis' : st === 'manutencao' ? 'Em Manutenção' : st === 'nao_informado' ? 'Não Informado' : st === 'reservada' ? 'Reservadas' : 'Inativas'}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium cursor-pointer"
          >
            <option value="todos">Todas as Categorias</option>
            <option value="Escavadeira Hidráulica">Escavadeira Hidráulica</option>
            <option value="Retroescavadeira">Retroescavadeira</option>
            <option value="Pá Carregadeira">Pá Carregadeira</option>
            <option value="Motoniveladora">Motoniveladora</option>
            <option value="Mini Escavadeira">Mini Escavadeira</option>
            <option value="Rolo Compactador">Rolo Compactador</option>
            <option value="Trator de Esteira">Trator de Esteira</option>
            <option value="Caminhão Basculante">Caminhão Basculante</option>
            <option value="Caminhão Pipa">Caminhão Pipa</option>
          </select>
        </div>

        <span className="text-xs font-medium text-neutral-500">
          Mostrando <strong>{filteredMachines.length}</strong> de {machines.length} máquinas
        </span>
      </div>

      {/* Loading State Discreto */}
      {isLoadingMachines && machines.length === 0 && (
        <div className="bg-white p-12 rounded-xl border border-neutral-200/80 shadow-xs text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-orange-600 animate-spin mx-auto" />
          <p className="text-sm font-semibold text-neutral-800">Carregando inventário de máquinas...</p>
          <p className="text-xs text-neutral-500">Carregando o inventário de máquinas em tempo real.</p>
        </div>
      )}

      {/* Professional Empty State quando o banco tem zero máquinas cadastradas */}
      {!isLoadingMachines && machines.length === 0 && (
        <div className="bg-white p-12 rounded-xl border border-neutral-200/80 shadow-xs text-center space-y-4 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 mx-auto">
            <Truck className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold text-neutral-900">
              Nenhum equipamento cadastrado na frota
            </h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Cadastre o primeiro equipamento para iniciar o acompanhamento da frota e controle operacional.
            </p>
          </div>

          {canCreate ? (
            <div className="pt-2">
              <button
                onClick={() => openModal('nova_maquina')}
                className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-lg text-xs font-bold inline-flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Cadastrar Primeiro Equipamento</span>
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-neutral-400 italic">
              Usuários operacionais possuem acesso apenas para consulta. Solicite a um Administrador ou Gestor o cadastro.
            </p>
          )}
        </div>
      )}

      {/* Empty Search / Filter State */}
      {!isLoadingMachines && machines.length > 0 && filteredMachines.length === 0 && (
        <div className="bg-white p-8 rounded-xl border border-neutral-200/80 shadow-xs text-center space-y-3">
          <p className="text-sm font-bold text-neutral-800">Nenhum equipamento encontrado para os filtros selecionados.</p>
          <p className="text-xs text-neutral-500">Tente buscar por outro termo ou limpe os filtros de status e categoria.</p>
          <button
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('todos');
              setCategoryFilter('todos');
            }}
            className="px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold cursor-pointer"
          >
            Limpar Filtros
          </button>
        </div>
      )}

      {/* Machines Grid (Cards Limpos e Reais) */}
      {!isLoadingMachines && filteredMachines.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filteredMachines.map((m) => {
            const statusBadge = getMachineStatusBadge(m.status);

            return (
              <div
                key={m.id}
                className="bg-white rounded-xl border border-neutral-200/80 hover:border-orange-300 hover:shadow-md transition-all p-5 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="font-mono text-[10px] font-bold text-neutral-500 bg-neutral-100 px-1.5 py-0.5 rounded">
                        {m.code}
                      </span>
                      <h3 
                        onClick={() => setSelectedMachineId(m.id)}
                        className="text-base font-bold text-neutral-900 group-hover:text-orange-600 transition-colors mt-1 cursor-pointer"
                      >
                        {m.name}
                      </h3>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge.bg}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                      {statusBadge.label}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-600 font-medium">
                    {m.brand || m.model 
                      ? `${m.brand || ''} ${m.model ? `• ${m.model}` : ''} ${m.year ? `(${m.year})` : ''}`.trim()
                      : 'Marca/modelo não informados'}
                  </p>

                  <div className="mt-4 space-y-2 text-xs text-neutral-600 pt-3 border-t border-neutral-100">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Localização Atual:</span>
                      <strong className="text-neutral-900 truncate max-w-[170px]">{m.locationName || 'Não informada'}</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-400">Tipo de Local:</span>
                      <span className="font-medium text-neutral-800 capitalize">
                        {m.locationType || 'Não informado'}
                      </span>
                    </div>
                    {m.hourlyRateBrl ? (
                      <div className="flex items-center justify-between">
                        <span className="text-neutral-400">Tarifa Referência:</span>
                        <span className="font-bold text-emerald-700 font-mono">
                          {formatBRL(m.hourlyRateBrl)}/h
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="pt-3 mt-4 border-t border-neutral-100 flex items-center justify-between text-xs">
                  <span className="text-neutral-500 font-medium truncate max-w-[120px]">{m.category || m.type}</span>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedMachineId(m.id)}
                      className="font-semibold text-orange-600 hover:text-orange-700 transition-colors flex items-center gap-0.5 cursor-pointer"
                    >
                      Ver Ficha <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    {/* Menu de Ações Discreto (3 Pontos) */}
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuMachineId(openMenuMachineId === m.id ? null : m.id);
                        }}
                        title="Opções do Equipamento"
                        className="p-1.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-md transition-colors cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {openMenuMachineId === m.id && (
                        <div 
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 bottom-full mb-1.5 w-44 bg-white rounded-lg shadow-lg border border-neutral-200 py-1 z-20 text-xs animate-in fade-in zoom-in-95 duration-150"
                        >
                          <button
                            onClick={() => {
                              setOpenMenuMachineId(null);
                              setSelectedMachineId(m.id);
                            }}
                            className="w-full px-3 py-2 text-left hover:bg-neutral-50 flex items-center gap-2 text-neutral-700 font-medium transition-colors cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-neutral-400" />
                            <span>Ver Ficha</span>
                          </button>

                          {canEdit && (
                            <button
                              onClick={() => {
                                setOpenMenuMachineId(null);
                                openModal('editar_maquina', m);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-neutral-50 flex items-center gap-2 text-neutral-700 font-medium transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-neutral-400" />
                              <span>Editar Dados</span>
                            </button>
                          )}

                          {canEdit && (
                            <button
                              onClick={() => {
                                setOpenMenuMachineId(null);
                                openModal('alterar_status_maquina', m);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-neutral-50 flex items-center gap-2 text-neutral-700 font-medium transition-colors cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5 text-neutral-400" />
                              <span>Alterar Status</span>
                            </button>
                          )}

                          {canDelete && (
                            <div className="pt-1 mt-1 border-t border-neutral-100">
                              <button
                                onClick={() => {
                                  setOpenMenuMachineId(null);
                                  openModal('excluir_maquina', m);
                                }}
                                className="w-full px-3 py-2 text-left hover:bg-red-50 flex items-center gap-2 text-red-600 font-medium transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                <span>Excluir Máquina</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MachinesModule;
