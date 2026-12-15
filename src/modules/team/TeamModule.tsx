import React, { useState, useMemo, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  UserCheck, 
  Building2, 
  Phone, 
  Mail, 
  Wrench,
  ArrowLeft,
  Edit,
  Truck,
  Calendar,
  CreditCard,
  FileText,
  Copy,
  Check,
  Eye,
  EyeOff,
  Download,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Lock,
  ChevronRight,
  HardHat,
  MapPin,
  ExternalLink,
  Image as ImageIcon,
  FolderCheck,
  MoreVertical,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { 
  formatDateBR, 
  getTeamStatusBadge 
} from '@/shared/utils/formatters';
import { canViewSensitiveTeamData, canEditTeam, canDeleteTeam } from '@/shared/security/permissions';
import { TeamMember, AppDocument, CollaboratorDocSubcategory } from '@/shared/types';
import { allocationsApi, TeamAllocationDetail } from '@/shared/services/api/allocationsApi';
import { 
  AnexarDocumentoColaboradorModal, 
  VisualizarDocumentoModal 
} from './components/modals';
import { motion, AnimatePresence } from 'motion/react';
import { PREMIUM_EASING, tabIndicatorTransition } from '@/shared/animations/motionVariants';
import { documentsApi } from '@/shared/services/api/documentsApi';

type CollaboratorTab = 'dados_pessoais' | 'documentos' | 'alocacoes';

export const TeamModule: React.FC = () => {
  const { 
    currentUser,
    team, 
    teamSummary,
    isLoadingTeam,
    refreshTeam,
    machines, 
    projects, 
    documents,
    movements,
    selectedOperatorId,
    setSelectedOperatorId,
    openModal,
    deleteDocument,
    addDocument
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<CollaboratorTab>('dados_pessoais');
  const [roleFilter, setRoleFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  
  // 3-dots discrete menu open state
  const [openMenuMemberId, setOpenMenuMemberId] = useState<string | null>(null);

  // Close 3-dots menu on outside click
  useEffect(() => {
    const handleClickOutside = () => setOpenMenuMemberId(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  // Sensitive data visibility state
  const [showSensitiveCpf, setShowSensitiveCpf] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Document Management state inside Collaborator Sheet
  const [docSubcategoryFilter, setDocSubcategoryFilter] = useState<'todos' | CollaboratorDocSubcategory>('todos');
  const [docStatusFilter, setDocStatusFilter] = useState<string>('todos');
  const [docSearchTerm, setDocSearchTerm] = useState<string>('');
  const [viewingDoc, setViewingDoc] = useState<AppDocument | null>(null);
  const [isAnexarModalOpen, setIsAnexarModalOpen] = useState(false);

  // Selected collaborator
  const currentMember = useMemo(() => {
    if (!selectedOperatorId) return null;
    return team.find(m => m.id === selectedOperatorId) || null;
  }, [team, selectedOperatorId]);

  const canViewSensitive = canViewSensitiveTeamData(currentUser?.role);
  const canEdit = canEditTeam(currentUser?.role);
  const canDelete = canDeleteTeam(currentUser?.role);

  // Filtered team list for directory view
  const filteredTeam = useMemo(() => {
    return team.filter(member => {
      if (roleFilter !== 'todos') {
        const cleanRole = member.role.toLowerCase();
        if (cleanRole !== roleFilter.toLowerCase()) return false;
      }
      if (statusFilter !== 'todos' && member.status !== statusFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const matchesPublic = 
          member.name.toLowerCase().includes(q) ||
          member.role.toLowerCase().includes(q) ||
          (member.phone && member.phone.includes(q)) ||
          (member.email && member.email.toLowerCase().includes(q));
        const matchesCpf = canViewSensitive && member.cpf && member.cpf.includes(q);
        return matchesPublic || matchesCpf;
      }
      return true;
    });
  }, [team, roleFilter, statusFilter, searchTerm, canViewSensitive]);

  // Documents for the selected collaborator
  const memberDocuments = useMemo(() => {
    if (!currentMember) return [];
    return documents.filter(d => 
      ((d.relatedType === 'operador' || d.relatedType === 'colaborador') && d.relatedId === currentMember.id) ||
      d.teamMemberId === currentMember.id ||
      (d.relatedName && d.relatedName.toLowerCase().includes(currentMember.name.toLowerCase()))
    );
  }, [documents, currentMember]);

  // Real allocation history from backend API
  const [memberAllocations, setMemberAllocations] = useState<TeamAllocationDetail[]>([]);
  const [isLoadingMemberAlloc, setIsLoadingMemberAlloc] = useState(false);
  const [memberAllocError, setMemberAllocError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentMember) {
      setMemberAllocations([]);
      return;
    }
    let isMounted = true;
    const fetchHistory = async () => {
      setIsLoadingMemberAlloc(true);
      setMemberAllocError(null);
      try {
        const res = await allocationsApi.getTeamMemberHistory(currentMember.id);
        if (isMounted && res?.data) {
          setMemberAllocations(res.data);
        }
      } catch (err: any) {
        if (isMounted) {
          setMemberAllocError(err?.message || 'Falha ao buscar histórico de alocações do colaborador.');
        }
      } finally {
        if (isMounted) {
          setIsLoadingMemberAlloc(false);
        }
      }
    };
    fetchHistory();
    return () => {
      isMounted = false;
    };
  }, [currentMember?.id]);

  const activeMemberAlloc = useMemo(() => {
    return memberAllocations.find(a => !a.releasedAt) || null;
  }, [memberAllocations]);

  // Helper to categorize collaborator documents into the 6 specific categories
  const getDocSubCategory = (doc: AppDocument): CollaboratorDocSubcategory => {
    if (doc.subCategory && ['identificacao', 'certificados', 'endereco', 'bancario_pix', 'trabalhistas', 'outros'].includes(doc.subCategory)) {
      return doc.subCategory as CollaboratorDocSubcategory;
    }
    const title = (doc.title || '').toLowerCase();
    if (title.includes('cnh') || title.includes('cpf') || title.includes('rg') || title.includes('identidade') || title.includes('habilita')) {
      return 'identificacao';
    }
    if (title.includes('certificado') || title.includes('nr-') || title.includes('curso') || title.includes('capacita') || title.includes('treinamento')) {
      return 'certificados';
    }
    if (title.includes('endereço') || title.includes('endereco') || title.includes('residencia') || title.includes('residência') || title.includes('luz') || title.includes('água')) {
      return 'endereco';
    }
    if (title.includes('pix') || title.includes('bancár') || title.includes('bancar') || title.includes('banco') || title.includes('conta') || title.includes('extrato')) {
      return 'bancario_pix';
    }
    if (title.includes('aso') || title.includes('admiss') || title.includes('contrato') || title.includes('trabalho') || title.includes('trabalh') || title.includes('ctps') || title.includes('saúde') || title.includes('saude') || title.includes('exame')) {
      return 'trabalhistas';
    }
    return 'outros';
  };

  // Filtered documents for selected collaborator
  const filteredMemberDocuments = useMemo(() => {
    return memberDocuments.filter(doc => {
      const cat = getDocSubCategory(doc);
      if (docSubcategoryFilter !== 'todos' && cat !== docSubcategoryFilter) {
        return false;
      }
      if (docStatusFilter !== 'todos' && doc.status !== docStatusFilter) {
        return false;
      }
      if (docSearchTerm.trim()) {
        const q = docSearchTerm.toLowerCase();
        const matchesTitle = doc.title.toLowerCase().includes(q);
        const matchesNotes = doc.notes ? doc.notes.toLowerCase().includes(q) : false;
        const matchesType = doc.fileType.toLowerCase().includes(q);
        return matchesTitle || matchesNotes || matchesType;
      }
      return true;
    });
  }, [memberDocuments, docSubcategoryFilter, docStatusFilter, docSearchTerm]);

  // Counts per category for badges and tabs
  const docCounts = useMemo(() => {
    const counts: Record<string, number> = {
      todos: memberDocuments.length,
      identificacao: 0,
      certificados: 0,
      endereco: 0,
      bancario_pix: 0,
      trabalhistas: 0,
      outros: 0
    };
    memberDocuments.forEach(doc => {
      const cat = getDocSubCategory(doc);
      if (counts[cat] !== undefined) {
        counts[cat] += 1;
      }
    });
    return counts;
  }, [memberDocuments]);

  const handleCopy = (text: string, fieldKey: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(fieldKey);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleDownloadDoc = async (doc: AppDocument) => {
    try {
      const ext = (doc.fileType || 'pdf').toLowerCase();
      const filename = `${doc.title.replace(/[/\\?%*:|"<>]/g, '_')}.${ext}`;
      await documentsApi.downloadDocument(doc.id, filename);
    } catch (err: any) {
      window.alert(err?.message || `Não foi possível realizar o download de ${doc.title}.`);
    }
  };

  const handleDeleteDoc = (docId: string, title: string) => {
    if (!canEdit) {
      window.alert('Você não possui permissão para excluir documentos.');
      return;
    }
    if (window.confirm(`Tem certeza que deseja excluir o documento "${title}"?`)) {
      deleteDocument(docId);
      if (viewingDoc?.id === docId) {
        setViewingDoc(null);
      }
    }
  };

  // ==========================================
  // VIEW: FICHA INDIVIDUAL DO COLABORADOR
  // ==========================================
  if (currentMember) {
    const statusBadge = getTeamStatusBadge(currentMember.status);

    return (
      <div id="collaborator-detail-view" className="space-y-6 pb-12 animate-in fade-in duration-200">
        {/* Top Header Card */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <button
              onClick={() => setSelectedOperatorId(null)}
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 font-semibold transition-colors cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4 text-neutral-400 group-hover:text-orange-600 transition-colors" />
              <span>Voltar para Equipe e Operadores</span>
            </button>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              {canEdit && (
                <button
                  onClick={() => openModal('alterar_status_colaborador', currentMember)}
                  className="px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-neutral-600" />
                  <span>Alterar Status</span>
                </button>
              )}

              {canEdit && (
                <button
                  onClick={() => openModal('editar_colaborador', currentMember)}
                  className="px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Edit className="w-3.5 h-3.5 text-orange-600" />
                  <span>Editar Colaborador</span>
                </button>
              )}

              {canDelete && (
                <button
                  onClick={() => {
                    openModal('excluir_colaborador', currentMember);
                    setSelectedOperatorId(null);
                  }}
                  className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  <span>Excluir Colaborador</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-3 border-t border-neutral-100">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-orange-500/10 border border-orange-200 flex items-center justify-center text-orange-600 font-bold text-lg sm:text-xl shrink-0 shadow-xs">
                {currentMember.name.substring(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-neutral-900 tracking-tight truncate">
                    {currentMember.name}
                  </h2>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge.bg}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                    {statusBadge.label}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded text-[11px]">
                    {currentMember.role}
                  </span>
                  <span>•</span>
                  <span>Admissão: <strong>{currentMember.admissionDate ? formatDateBR(currentMember.admissionDate) : 'Não informada'}</strong></span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-neutral-600">
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Obra / Canteiro</span>
                <strong className="text-neutral-800 flex items-center gap-1.5 mt-0.5">
                  <Building2 className={`w-3.5 h-3.5 ${activeMemberAlloc ? 'text-orange-600' : 'text-neutral-400'}`} />
                  <span>
                    {activeMemberAlloc 
                      ? `${activeMemberAlloc.projectCode} — ${activeMemberAlloc.projectName}` 
                      : 'Não mobilizado'}
                  </span>
                </strong>
              </div>
              <div>
                <span className="text-[11px] text-neutral-400 block font-medium">Máquina Vinculada</span>
                <strong className="text-neutral-800 flex items-center gap-1.5 mt-0.5">
                  <Truck className={`w-3.5 h-3.5 ${activeMemberAlloc?.assignedMachine ? 'text-emerald-600' : 'text-neutral-400'}`} />
                  <span>
                    {activeMemberAlloc?.assignedMachine 
                      ? `${activeMemberAlloc.assignedMachine.code} — ${activeMemberAlloc.assignedMachine.name}` 
                      : 'Não vinculado'}
                  </span>
                </strong>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-neutral-200 overflow-x-auto text-xs font-medium pb-1 scrollbar-none relative">
          {[
            { id: 'dados_pessoais', label: '1. Dados Pessoais', count: undefined },
            { id: 'documentos', label: '2. Central de Documentos', count: memberDocuments.length },
            { id: 'alocacoes', label: '3. Histórico de Alocações', count: memberAllocations.length },
          ].map((tab) => {
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id as CollaboratorTab)}
                className={`px-4 py-2.5 rounded-t-lg transition-colors whitespace-nowrap cursor-pointer flex items-center gap-2 relative ${
                  isActive 
                    ? 'text-orange-600 font-bold bg-orange-50/40' 
                    : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors ${
                    isActive ? 'bg-orange-600 text-white' : 'bg-neutral-100 text-neutral-600'
                  }`}>
                    {tab.count}
                  </span>
                )}
                {isActive && (
                  <motion.div
                    layoutId="team-subtab-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF5100]"
                    transition={tabIndicatorTransition}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Animated SubTab Content Wrapper */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSubTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: PREMIUM_EASING }}
          >

        {/* ===================================== */}
        {/* ABA 1: DADOS PESSOAIS                */}
        {/* ===================================== */}
        {activeSubTab === 'dados_pessoais' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
              {/* Card 1: Identificação e Contato */}
              <div className="bg-white p-5 sm:p-6 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3.5 border-b border-neutral-100">
                    <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-orange-600" />
                      <span>Identificação e Contato</span>
                    </h3>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                      <span className="text-neutral-500 font-medium">Nome Completo</span>
                      <strong className="text-neutral-900 font-semibold">{currentMember.name}</strong>
                    </div>

                    <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                      <span className="text-neutral-500 font-medium">Cargo / Função</span>
                      <span className="font-semibold text-orange-700 bg-orange-50 px-2.5 py-0.5 rounded text-[11px] border border-orange-200/60">
                        {currentMember.role}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                      <span className="text-neutral-500 font-medium">Data de Admissão</span>
                      <span className="font-mono text-neutral-800 font-medium">
                        {currentMember.admissionDate ? formatDateBR(currentMember.admissionDate) : 'Não informada'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                      <span className="text-neutral-500 font-medium">Situação Cadastral</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge.bg}`}>
                        {statusBadge.label}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                      <span className="text-neutral-500 font-medium">Telefone / WhatsApp</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-neutral-800">{currentMember.phone || 'Não informado'}</span>
                        {currentMember.phone && (
                          <button
                            onClick={() => handleCopy(currentMember.phone, 'phone')}
                            className="p-1 text-neutral-400 hover:text-neutral-700 rounded transition-colors cursor-pointer"
                            title="Copiar telefone"
                          >
                            {copiedKey === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-1.5">
                      <span className="text-neutral-500 font-medium">E-mail Corporativo</span>
                      <div className="flex items-center gap-2">
                        <span className="text-neutral-800 truncate max-w-[220px]">{currentMember.email || 'Não informado'}</span>
                        {currentMember.email && (
                          <button
                            onClick={() => handleCopy(currentMember.email, 'email')}
                            className="p-1 text-neutral-400 hover:text-neutral-700 rounded transition-colors cursor-pointer"
                            title="Copiar e-mail"
                          >
                            {copiedKey === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {canEdit && (
                  <div className="pt-3 border-t border-neutral-100 flex justify-end gap-2">
                    <button
                      onClick={() => openModal('alterar_status_colaborador', currentMember)}
                      className="px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-neutral-600" />
                      <span>Alterar Status</span>
                    </button>
                    <button
                      onClick={() => openModal('editar_colaborador', currentMember)}
                      className="px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5 text-orange-600" />
                      <span>Editar Identificação</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Card 2: Informações Complementares & Pagamento */}
              <div className="bg-white p-5 sm:p-6 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3.5 border-b border-neutral-100">
                    <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-orange-600" />
                      <span>Informações Complementares & Pagamento</span>
                    </h3>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                      <span className="text-neutral-500 font-medium">CPF</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-neutral-800">
                          {currentMember.cpf || 'Não informado'}
                        </span>
                        {currentMember.cpf && canViewSensitive && (
                          <button
                            onClick={() => handleCopy(currentMember.cpf, 'cpf')}
                            className="p-1 text-neutral-400 hover:text-neutral-700 rounded transition-colors cursor-pointer"
                            title="Copiar CPF"
                          >
                            {copiedKey === 'cpf' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                      <span className="text-neutral-500 font-medium">Chave Pix</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-neutral-800">
                          {currentMember.pixKey || 'Não informada'}
                        </span>
                        {currentMember.pixKey && canViewSensitive && (
                          <button
                            onClick={() => handleCopy(currentMember.pixKey || '', 'pixKey')}
                            className="p-1 text-neutral-400 hover:text-neutral-700 rounded transition-colors cursor-pointer"
                            title="Copiar Chave Pix"
                          >
                            {copiedKey === 'pixKey' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {currentMember.pixHolderName && (
                      <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                        <span className="text-neutral-500 font-medium">Titular Conta Pix</span>
                        <span className="text-neutral-800 font-medium">{currentMember.pixHolderName}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                      <span className="text-neutral-500 font-medium">Registro CNH</span>
                      <span className="font-mono text-neutral-800">
                        {currentMember.cnhNumber ? `${currentMember.cnhNumber} ${currentMember.cnhCategory ? `(Cat. ${currentMember.cnhCategory})` : ''}` : 'Não informada'}
                      </span>
                    </div>

                    {currentMember.cnhExpiry && (
                      <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                        <span className="text-neutral-500 font-medium">Validade da CNH</span>
                        <span className="font-mono text-neutral-800">{formatDateBR(currentMember.cnhExpiry)}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center py-1.5">
                      <span className="text-neutral-500 font-medium">Certificações / NRs</span>
                      <span className="text-neutral-800 text-right max-w-[240px]">
                        {currentMember.certifications && currentMember.certifications.length > 0
                          ? currentMember.certifications.join(', ')
                          : 'Nenhuma registrada'}
                      </span>
                    </div>
                  </div>
                </div>

                {canEdit && (
                  <div className="pt-3 border-t border-neutral-100 flex justify-end">
                    <button
                      onClick={() => openModal('editar_colaborador', currentMember)}
                      className="px-3.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5 text-orange-600" />
                      <span>Editar Complementares</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Card 3: Observações Internas */}
            <div className="bg-white p-5 sm:p-6 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3.5 border-b border-neutral-100">
                <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-orange-600" />
                  <span>Observações Internas</span>
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-neutral-100 text-neutral-600">
                  Controle Operacional
                </span>
              </div>

              <div className="text-xs text-neutral-700 bg-neutral-50/80 p-4 rounded-xl border border-neutral-200/70 min-h-[70px] leading-relaxed">
                {currentMember.notes ? (
                  <p className="whitespace-pre-line">{currentMember.notes}</p>
                ) : (
                  <p className="text-neutral-400 italic">
                    Nenhuma observação interna cadastrada para este colaborador.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===================================== */}
        {/* ABA 2: CENTRAL DE DOCUMENTOS         */}
        {/* ===================================== */}
        {activeSubTab === 'documentos' && (
          <div className="space-y-6">
            {/* Top Action Bar */}
            <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">
                  Central de Documentos do Colaborador
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Repositório centralizado de CPF, RG, CNH, certificados NR, comprovantes residenciais, bancários/Pix e trabalhistas
                </p>
              </div>

              {canEdit && (
                <button
                  onClick={() => setIsAnexarModalOpen(true)}
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Anexar Documento</span>
                </button>
              )}
            </div>


            {/* Subcategories Filter Pills */}
            <div className="bg-white p-3.5 rounded-xl border border-neutral-200/80 shadow-xs space-y-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
                {[
                  { id: 'todos', label: 'Todos os Documentos', count: docCounts.todos },
                  { id: 'identificacao', label: 'CPF, RG e CNH', count: docCounts.identificacao },
                  { id: 'certificados', label: 'Certificados & NR', count: docCounts.certificados },
                  { id: 'endereco', label: 'Comprovante de Endereço', count: docCounts.endereco },
                  { id: 'bancario_pix', label: 'Bancário & Chave Pix', count: docCounts.bancario_pix },
                  { id: 'trabalhistas', label: 'Trabalhistas & ASO', count: docCounts.trabalhistas },
                  { id: 'outros', label: 'Outros Documentos', count: docCounts.outros }
                ].map((catTab) => {
                  const isSelected = docSubcategoryFilter === catTab.id;
                  return (
                    <button
                      key={catTab.id}
                      onClick={() => setDocSubcategoryFilter(catTab.id as any)}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 text-xs ${
                        isSelected 
                          ? 'bg-orange-600 text-white shadow-xs' 
                          : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      <span>{catTab.label}</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        isSelected ? 'bg-white/25 text-white' : 'bg-white text-neutral-600'
                      }`}>
                        {catTab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search and Status Filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2.5 border-t border-neutral-100">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Buscar por título, formato ou notas..."
                    value={docSearchTerm}
                    onChange={(e) => setDocSearchTerm(e.target.value)}
                    className="w-full pl-8.5 pr-3 py-1.5 border border-neutral-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-orange-500 placeholder:text-neutral-400"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={docStatusFilter}
                    onChange={(e) => setDocStatusFilter(e.target.value)}
                    className="px-3 py-1.5 border border-neutral-200 rounded-lg text-xs font-medium bg-white text-neutral-700 focus:outline-none focus:ring-1 focus:ring-orange-500"
                  >
                    <option value="todos">Todos os status</option>
                    <option value="valido">Válidos</option>
                    <option value="vencendo">Vencendo em breve</option>
                    <option value="vencido">Vencidos</option>
                    <option value="sem_validade">Sem validade</option>
                  </select>

                  {(docSubcategoryFilter !== 'todos' || docStatusFilter !== 'todos' || docSearchTerm) && (
                    <button
                      onClick={() => {
                        setDocSubcategoryFilter('todos');
                        setDocStatusFilter('todos');
                        setDocSearchTerm('');
                      }}
                      className="px-2.5 py-1.5 text-xs text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
                    >
                      Limpar Filtros
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Document Cards Grid */}
            {filteredMemberDocuments.length === 0 ? (
              <div className="bg-white p-12 rounded-xl border border-neutral-200/80 text-center space-y-3">
                <FolderCheck className="w-10 h-10 text-neutral-300 mx-auto" />
                <h4 className="text-sm font-bold text-neutral-700">Nenhum documento encontrado</h4>
                <p className="text-xs text-neutral-400 max-w-sm mx-auto">
                  {docSearchTerm || docSubcategoryFilter !== 'todos' || docStatusFilter !== 'todos'
                    ? 'Nenhum documento corresponde aos filtros selecionados. Tente ajustar os parâmetros.'
                    : 'Anexe a CNH, CPF/RG, comprovante de residência, dados bancários ou certificados NR deste colaborador.'}
                </p>
                {canEdit && (
                  <button
                    onClick={() => setIsAnexarModalOpen(true)}
                    className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Anexar Primeiro Documento</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                {filteredMemberDocuments.map((doc) => {
                  const isExpiring = doc.status === 'vencendo';
                  const isExpired = doc.status === 'vencido';
                  const isImage = doc.fileType === 'JPG' || doc.fileType === 'PNG' || doc.fileType === 'WEBP';
                  const cat = getDocSubCategory(doc);

                  const catLabels: Record<CollaboratorDocSubcategory, string> = {
                    identificacao: 'CPF, RG e CNH',
                    certificados: 'Certificados & NR',
                    endereco: 'Endereço',
                    bancario_pix: 'Bancário & Pix',
                    trabalhistas: 'Trabalhistas & ASO',
                    outros: 'Outros'
                  };

                  return (
                    <div
                      key={doc.id}
                      className="bg-white rounded-xl border border-neutral-200/80 hover:border-orange-200 hover:shadow-xs transition-all p-4.5 flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                              {isImage ? <ImageIcon className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-neutral-900 truncate" title={doc.title}>
                                {doc.title}
                              </h4>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="text-[10px] font-semibold text-orange-700 bg-orange-50 px-1.5 py-0.2 rounded border border-orange-200/50">
                                  {catLabels[cat] || cat}
                                </span>
                                <span className="text-[10px] font-mono uppercase text-neutral-400">
                                  {doc.fileType} • {doc.fileSize}
                                </span>
                              </div>
                            </div>
                          </div>

                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                            isExpired ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                            isExpiring ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                            doc.status === 'valido' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            'bg-neutral-100 text-neutral-600'
                          }`}>
                            {isExpired ? 'Vencido' : isExpiring ? 'Vencendo' : doc.status === 'valido' ? 'Válido' : 'Sem Validade'}
                          </span>
                        </div>

                        {doc.notes && (
                          <p className="text-[11px] text-neutral-600 mt-2.5 line-clamp-2 bg-neutral-50/70 p-2 rounded">
                            {doc.notes}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-neutral-100 space-y-2">
                        <div className="flex justify-between items-center text-[11px] text-neutral-500">
                          <span>Envio: {formatDateBR(doc.uploadDate)}</span>
                          {doc.expiryDate && (
                            <span className="font-semibold text-neutral-800">
                              Validade: {formatDateBR(doc.expiryDate)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-1.5 pt-1">
                          <button
                            onClick={() => setViewingDoc(doc)}
                            className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Visualizar documento completo"
                          >
                            <Eye className="w-3.5 h-3.5 text-neutral-500" />
                            <span>Visualizar</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDownloadDoc(doc)}
                              className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                              title="Baixar arquivo seguro"
                            >
                              <Download className="w-3.5 h-3.5 text-neutral-500" />
                              <span>Baixar</span>
                            </button>

                            {canEdit && (
                              <button
                                onClick={() => handleDeleteDoc(doc.id, doc.title)}
                                className="p-1 text-neutral-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                                title="Excluir documento"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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
        )}

        {/* ===================================== */}
        {/* ABA 3: HISTÓRICO DE ALOCAÇÕES */}
        {activeSubTab === 'alocacoes' && (
          <div className="space-y-5">
            <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">Histórico de Alocações em Obras & Frota</h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Registro cronológico de canteiros, máquinas operadas e períodos de mobilização
                </p>
              </div>

              <span className="text-xs font-semibold text-neutral-500 bg-neutral-100 px-2.5 py-1 rounded-full">
                Total de alocações: {memberAllocations.length}
              </span>
            </div>

            {isLoadingMemberAlloc ? (
              <div className="bg-white p-12 rounded-xl border border-neutral-200/80 text-center space-y-3">
                <Loader2 className="w-6 h-6 animate-spin text-orange-600 mx-auto" />
                <p className="text-xs text-neutral-500">Carregando histórico de alocações do colaborador...</p>
              </div>
            ) : memberAllocError ? (
              <div className="p-4 bg-red-50 text-red-700 rounded-xl text-xs border border-red-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{memberAllocError}</span>
              </div>
            ) : memberAllocations.length === 0 ? (
              <div className="bg-white rounded-xl border border-neutral-200/80 shadow-xs p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-500 mx-auto shadow-xs">
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-neutral-900">
                    Nenhuma alocação registrada
                  </h4>
                  <p className="text-xs text-neutral-500 max-w-md mx-auto">
                    Este colaborador não possui vínculos ativos com obras ou equipamentos no momento.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Alocação Ativa em Destaque */}
                {activeMemberAlloc && (
                  <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-blue-600" />
                        Alocação Ativa no Canteiro
                      </span>
                      <span className="text-[11px] font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                        Em Campo
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-white p-3 rounded-lg border border-blue-100">
                      <div>
                        <span className="text-neutral-500 block text-[11px]">Obra / Contrato</span>
                        <strong className="text-neutral-900 font-semibold">
                          {activeMemberAlloc.projectCode} — {activeMemberAlloc.projectName}
                        </strong>
                      </div>
                      <div>
                        <span className="text-neutral-500 block text-[11px]">Função no Canteiro</span>
                        <strong className="text-neutral-800 font-medium">
                          {activeMemberAlloc.roleOnProject || activeMemberAlloc.memberRole}
                        </strong>
                      </div>
                      <div>
                        <span className="text-neutral-500 block text-[11px]">Máquina Vinculada</span>
                        {activeMemberAlloc.assignedMachine ? (
                          <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5" />
                            {activeMemberAlloc.assignedMachine.code} — {activeMemberAlloc.assignedMachine.name}
                          </span>
                        ) : (
                          <span className="text-neutral-500 italic">Sem máquina vinculada</span>
                        )}
                      </div>
                    </div>

                    {activeMemberAlloc.notes && (
                      <p className="text-xs text-neutral-600 italic bg-white/70 p-2 rounded border border-blue-100/60">
                        Obs: {activeMemberAlloc.notes}
                      </p>
                    )}
                  </div>
                )}

                {/* Histórico Cronológico */}
                <div className="space-y-2 pt-1">
                  <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                    Histórico Cronológico de Alocações
                  </h4>
                  <div className="divide-y divide-neutral-100 border border-neutral-200/80 rounded-xl overflow-hidden bg-white shadow-xs">
                    {memberAllocations.map((item) => {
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
                                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.2 rounded-full">
                                  Ativa
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold text-neutral-600 bg-neutral-100 border border-neutral-200 px-2 py-0.2 rounded-full">
                                  Liberado
                                </span>
                              )}
                            </div>

                            <div className="text-[11px] text-neutral-500 flex flex-wrap items-center gap-3">
                              <span>Função: <strong>{item.roleOnProject || item.memberRole}</strong></span>
                              <span>•</span>
                              <span>Entrada: <strong>{formatDateBR(item.allocatedAt)}</strong></span>
                              <span>•</span>
                              <span>Saída: <strong>{item.releasedAt ? formatDateBR(item.releasedAt) : 'Atualmente em campo'}</strong></span>
                              {item.assignedMachine && (
                                <>
                                  <span>•</span>
                                  <span className="text-neutral-700 font-medium flex items-center gap-1">
                                    <Truck className="w-3 h-3 text-neutral-400" />
                                    {item.assignedMachine.code} — {item.assignedMachine.name}
                                  </span>
                                </>
                              )}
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
          </motion.div>
        </AnimatePresence>

        {/* Modal: Anexar Documento do Colaborador */}
        {isAnexarModalOpen && (
          <AnexarDocumentoColaboradorModal
            member={currentMember}
            onClose={() => setIsAnexarModalOpen(false)}
            onSubmit={async (newDocData) => {
              const res = await addDocument(newDocData);
              if (res && !res.success) {
                throw new Error(res.message || 'Falha ao anexar documento do colaborador');
              }
            }}
          />
        )}

        {/* Modal: Visualizar Documento do Colaborador */}
        {viewingDoc && (
          <VisualizarDocumentoModal
            document={viewingDoc}
            collaboratorName={currentMember.name}
            canEdit={canEdit}
            onClose={() => setViewingDoc(null)}
            onDownload={handleDownloadDoc}
            onDelete={handleDeleteDoc}
          />
        )}
      </div>
    );
  }


  // ==========================================
  // VIEW: LISTAGEM GERAL DE COLABORADORES
  // ==========================================
  return (
    <div id="team-module-view" className="space-y-6 pb-12 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <span>Equipe e Operadores</span>
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Gestão operacional de operadores de máquinas, equipe técnica de campo e alocações em obras
          </p>
        </div>

        {canEdit && (
          <button
            onClick={() => openModal('novo_operador')}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Operador / Técnico</span>
          </button>
        )}
      </div>

      {/* Metric Cards - Indicadores Reais do PostgreSQL */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 font-medium">Total de Colaboradores</span>
            <Users className="w-4 h-4 text-neutral-400" />
          </div>
          <p className="text-2xl font-bold text-neutral-900 font-mono mt-1">
            {teamSummary ? teamSummary.total : team.length}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1">Quadro de equipe ativo</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 font-medium">Colaboradores Ativos</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 font-mono mt-1">
            {teamSummary ? teamSummary.active : team.filter(t => t.status === 'ativo').length}
          </p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">Em atividade cadastral</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 font-medium">Colaboradores Inativos</span>
            <Users className="w-4 h-4 text-neutral-400" />
          </div>
          <p className="text-2xl font-bold text-neutral-600 font-mono mt-1">
            {teamSummary ? teamSummary.inactive : team.filter(t => t.status === 'inativo').length}
          </p>
          <p className="text-[11px] text-neutral-400 mt-1">Desativados da equipe</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 font-medium">Alocações em Campo</span>
            <Building2 className="w-4 h-4 text-neutral-400" />
          </div>
          <p className="text-2xl font-bold text-neutral-700 font-mono mt-1">
            0
          </p>
          <p className="text-[11px] text-neutral-400 mt-1">Nenhum colaborador alocado</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Buscar colaborador, telefone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg border border-neutral-200 text-xs text-neutral-800 outline-none w-64 focus:border-orange-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium outline-none cursor-pointer"
          >
            <option value="todos">Todos os Cargos</option>
            <option value="operador">Operador de Máquinas</option>
            <option value="mecanico">Mecânico</option>
            <option value="encarregado">Encarregado de Obras</option>
            <option value="motorista">Motorista de Prancha</option>
            <option value="gerente">Engenheiro / Gestor</option>
            <option value="administrativo">Administrativo</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs bg-white font-medium outline-none cursor-pointer"
          >
            <option value="todos">Todos os Status</option>
            <option value="ativo">Ativos</option>
            <option value="inativo">Inativos</option>
          </select>
        </div>

        <span className="text-xs font-medium text-neutral-500">
          Mostrando <strong>{filteredTeam.length}</strong> colaboradores
        </span>
      </div>

      {/* Loading, Empty State ou Grid de Colaboradores */}
      {isLoadingTeam && team.length === 0 ? (
        <div className="bg-white rounded-xl border border-neutral-200/80 p-12 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-orange-600 animate-spin mx-auto" />
          <p className="text-sm font-semibold text-neutral-700">Carregando colaboradores da GB Locações...</p>
        </div>
      ) : filteredTeam.length === 0 ? (
        <div className="bg-white rounded-xl border border-neutral-200/80 p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 mx-auto shadow-xs">
            <Users className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-neutral-900">
              {team.length === 0 ? 'Nenhum colaborador cadastrado ainda' : 'Nenhum colaborador encontrado'}
            </h3>
            <p className="text-xs text-neutral-500 max-w-md mx-auto">
              {team.length === 0
                ? 'O banco de dados está pronto para receber sua equipe. Cadastre o primeiro operador ou profissional técnico.'
                : 'Nenhum profissional corresponde aos filtros de busca aplicados.'}
            </p>
          </div>
          {canEdit && team.length === 0 && (
            <button
              onClick={() => openModal('novo_operador')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-semibold transition-all shadow-xs cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Cadastrar Primeiro Colaborador</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filteredTeam.map((member) => {
            const statusBadge = getTeamStatusBadge(member.status);

            return (
              <div
                key={member.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedOperatorId(member.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedOperatorId(member.id);
                  }
                }}
                className="bg-white rounded-xl border border-neutral-200/80 hover:border-orange-300 hover:shadow-md hover:-translate-y-0.5 transition-all p-5 flex flex-col justify-between cursor-pointer group outline-none focus:ring-2 focus:ring-orange-500/20 relative"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-700 font-bold flex items-center justify-center text-sm shrink-0 group-hover:scale-105 transition-transform">
                        {member.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-neutral-900 group-hover:text-orange-600 transition-colors truncate">
                          {member.name}
                        </h3>
                        <span className="text-[11px] font-semibold text-orange-700 bg-orange-50 px-2 py-0.5 rounded inline-block mt-0.5">
                          {member.role}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${statusBadge.bg}`}>
                        {statusBadge.label}
                      </span>

                      {/* Menu de Ações Discreto (3 Pontos) */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuMemberId(openMenuMemberId === member.id ? null : member.id);
                          }}
                          title="Opções do Colaborador"
                          className="p-1 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-md transition-colors cursor-pointer"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {openMenuMemberId === member.id && (
                          <div 
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-full mt-1.5 w-44 bg-white rounded-lg shadow-lg border border-neutral-200 py-1 z-30 text-xs animate-in fade-in zoom-in-95 duration-150"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuMemberId(null);
                                setSelectedOperatorId(member.id);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-neutral-50 flex items-center gap-2 text-neutral-700 font-medium transition-colors cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5 text-neutral-400" />
                              <span>Ver Ficha</span>
                            </button>

                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuMemberId(null);
                                  openModal('editar_colaborador', member);
                                }}
                                className="w-full px-3 py-2 text-left hover:bg-neutral-50 flex items-center gap-2 text-neutral-700 font-medium transition-colors cursor-pointer"
                              >
                                <Edit className="w-3.5 h-3.5 text-neutral-400" />
                                <span>Editar Dados</span>
                              </button>
                            )}

                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuMemberId(null);
                                  openModal('alterar_status_colaborador', member);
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
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuMemberId(null);
                                    openModal('excluir_colaborador', member);
                                  }}
                                  className="w-full px-3 py-2 text-left hover:bg-red-50 flex items-center gap-2 text-red-600 font-medium transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                  <span>Excluir Colaborador</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-neutral-600">
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span>{member.phone || 'Telefone não informado'}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span className="truncate max-w-[220px]">{member.email || 'E-mail não informado'}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span>Admissão: {member.admissionDate ? formatDateBR(member.admissionDate) : 'Não informada'}</span>
                    </p>
                    
                    {member.notes && (
                      <p className="text-[11px] text-neutral-500 italic pt-1.5 border-t border-neutral-100 line-clamp-1">
                        {member.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Discreet visual indicator: Ver Ficha Completa */}
                <div className="pt-3 mt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500 group-hover:text-orange-600 transition-colors">
                  <span className="font-medium">Ver ficha completa</span>
                  <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:text-orange-600 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
