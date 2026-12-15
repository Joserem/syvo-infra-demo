import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  X, 
  Truck, 
  Building2, 
  Users, 
  FolderCheck, 
  DollarSign, 
  ArrowRight
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatBRL, formatDateBR } from '@/shared/utils/formatters';
import { canViewSensitiveTeamData } from '@/shared/security/permissions';
import { motion, AnimatePresence } from 'motion/react';
import { modalBackdropVariants, modalContentVariants } from '@/shared/animations/motionVariants';

export const GlobalSearchModal: React.FC = () => {
  const { 
    currentUser,
    isSearchModalOpen, 
    setIsSearchModalOpen, 
    machines, 
    projects, 
    team, 
    documents, 
    financialEntries,
    setActiveTab,
    setSelectedProjectId,
    setSelectedMachineId,
    setSelectedOperatorId
  } = useApp();

  const [query, setQuery] = useState('');

  // Keyboard shortcut Ctrl+K or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchModalOpen(!isSearchModalOpen);
      }
      if (e.key === 'Escape' && isSearchModalOpen) {
        setIsSearchModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchModalOpen, setIsSearchModalOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const matchedMachines = machines.filter(m => 
      m.name.toLowerCase().includes(q) || 
      m.code.toLowerCase().includes(q) ||
      (m.model && m.model.toLowerCase().includes(q)) ||
      (m.brand && m.brand.toLowerCase().includes(q)) ||
      (m.locationName && m.locationName.toLowerCase().includes(q))
    ).slice(0, 4);

    const matchedProjects = projects.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.client.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q)
    ).slice(0, 4);

    const matchedTeam = team.filter(t => {
      const matchPublic = t.name.toLowerCase().includes(q) || t.role.toLowerCase().includes(q);
      const matchSensitive = canViewSensitiveTeamData(currentUser?.role) && t.cpf && t.cpf.includes(q);
      return matchPublic || matchSensitive;
    }).slice(0, 4);

    const matchedDocs = documents.filter(d => 
      d.title.toLowerCase().includes(q) || 
      d.category.toLowerCase().includes(q) ||
      (d.relatedName && d.relatedName.toLowerCase().includes(q))
    ).slice(0, 4);

    const matchedFinance = financialEntries.filter(f => 
      f.description.toLowerCase().includes(q) || 
      f.entityName.toLowerCase().includes(q) ||
      f.code.toLowerCase().includes(q) ||
      (f.invoiceNumber && f.invoiceNumber.toLowerCase().includes(q))
    ).slice(0, 4);

    const totalCount = 
      matchedMachines.length + 
      matchedProjects.length + 
      matchedTeam.length + 
      matchedDocs.length + 
      matchedFinance.length;

    return {
      totalCount,
      machines: matchedMachines,
      projects: matchedProjects,
      team: matchedTeam,
      documents: matchedDocs,
      finance: matchedFinance
    };
  }, [query, machines, projects, team, documents, financialEntries]);

  if (!isSearchModalOpen) return null;

  const navigateToMachine = (id: string) => {
    setSelectedMachineId(id);
    setActiveTab('machines');
    setIsSearchModalOpen(false);
  };

  const navigateToProject = (id: string) => {
    setSelectedProjectId(id);
    setActiveTab('projects');
    setIsSearchModalOpen(false);
  };

  const navigateToTeam = (id: string) => {
    setSelectedOperatorId(id);
    setActiveTab('team');
    setIsSearchModalOpen(false);
  };

  const navigateToFinance = () => {
    setActiveTab('finance');
    setIsSearchModalOpen(false);
  };

  const navigateToDocuments = () => {
    setActiveTab('documents');
    setIsSearchModalOpen(false);
  };

  return (
    <AnimatePresence>
      {isSearchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
          {/* Backdrop com fade */}
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setIsSearchModalOpen(false)}
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-xs"
          />

          {/* Modal com scale de 0.97 para 1 e pequeno deslocamento vertical */}
          <motion.div 
            id="global-search-modal"
            variants={modalContentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col max-h-[80vh] relative z-10"
          >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-neutral-200 gap-3">
          <Search className="w-5 h-5 text-neutral-400 shrink-0" />
          <input
            id="global-search-input"
            autoFocus
            type="text"
            placeholder="Pesquisar por máquina, obra, operador, nota fiscal, documento..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-neutral-800 placeholder-neutral-400 text-sm md:text-base font-normal"
          />
          {query && (
            <button 
              onClick={() => setQuery('')}
              className="p-1 text-neutral-400 hover:text-neutral-600 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-xs text-neutral-500 bg-neutral-100 border border-neutral-200 rounded-md font-mono">
            ESC
          </kbd>
        </div>

        {/* Search Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {!results ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-neutral-600">
                Busca unificada do ecossistema GB Locações
              </p>
              <p className="text-xs text-neutral-400 mt-1">
                Digite um código (ex: CAT 320, PRJ-01), cliente, fornecedor ou documento
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                {['CAT 320', 'Jardim Imperial', 'Carlos Mendes', 'Diesel', 'BR-135'].map((quick) => (
                  <button
                    key={quick}
                    onClick={() => setQuery(quick)}
                    className="px-2.5 py-1 text-xs bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-md transition-colors"
                  >
                    {quick}
                  </button>
                ))}
              </div>
            </div>
          ) : results.totalCount === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-neutral-700">Nenhum resultado encontrado para "{query}"</p>
              <p className="text-xs text-neutral-400 mt-1">Tente pesquisar por modelo, código de obra ou categoria</p>
            </div>
          ) : (
            <>
              {/* Máquinas */}
              {results.machines.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                    <Truck className="w-3.5 h-3.5 text-orange-600" />
                    <span>Máquinas e Equipamentos ({results.machines.length})</span>
                  </div>
                  <div className="space-y-1">
                    {results.machines.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => navigateToMachine(m.id)}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-orange-50/60 border border-transparent hover:border-orange-200 text-left transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-neutral-100 rounded text-neutral-700">
                            {m.code}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-neutral-900 group-hover:text-orange-950">{m.name}</p>
                            <p className="text-xs text-neutral-500">Local: {m.locationName} • {m.currentHours}h</p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-neutral-300 group-hover:text-orange-600 transition-colors" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Projetos */}
              {results.projects.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Obras ({results.projects.length})</span>
                  </div>
                  <div className="space-y-1">
                    {results.projects.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => navigateToProject(p.id)}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-blue-50/60 border border-transparent hover:border-blue-200 text-left transition-colors group"
                      >
                        <div>
                          <p className="text-sm font-medium text-neutral-900">{p.name}</p>
                          <p className="text-xs text-neutral-500">Cliente: {p.client} • {p.city}/{p.state}</p>
                        </div>
                        <span className="text-xs font-medium text-neutral-600">{formatBRL(p.contractValue)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Equipe */}
              {results.team.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                    <Users className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Equipe e Operadores ({results.team.length})</span>
                  </div>
                  <div className="space-y-1">
                    {results.team.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => navigateToTeam(t.id)}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-neutral-50 border border-transparent hover:border-neutral-200 text-left transition-colors group"
                      >
                        <div>
                          <p className="text-sm font-medium text-neutral-900">{t.name}</p>
                          <p className="text-xs text-neutral-500">Função: {t.role.toUpperCase()} • Tel: {t.phone}</p>
                        </div>
                        <span className="text-[11px] font-semibold text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded-full capitalize">
                          {t.status.replace('_', ' ')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Financeiro */}
              {results.finance.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Financeiro ({results.finance.length})</span>
                  </div>
                  <div className="space-y-1">
                    {results.finance.map((f) => (
                      <button
                        key={f.id}
                        onClick={navigateToFinance}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-neutral-50 border border-transparent hover:border-neutral-200 text-left transition-colors group"
                      >
                        <div>
                          <p className="text-sm font-medium text-neutral-900">{f.description}</p>
                          <p className="text-xs text-neutral-500">{f.entityName} • Vencimento: {formatDateBR(f.dueDate)}</p>
                        </div>
                        <span className={`text-xs font-semibold ${f.type === 'receita' ? 'text-emerald-600' : 'text-neutral-900'}`}>
                          {f.type === 'receita' ? '+' : '-'}{formatBRL(f.amount)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Documentos */}
              {results.documents.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
                    <FolderCheck className="w-3.5 h-3.5 text-neutral-600" />
                    <span>Documentos ({results.documents.length})</span>
                  </div>
                  <div className="space-y-1">
                    {results.documents.map((d) => (
                      <button
                        key={d.id}
                        onClick={navigateToDocuments}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-neutral-50 border border-transparent hover:border-neutral-200 text-left transition-colors group"
                      >
                        <div>
                          <p className="text-sm font-medium text-neutral-900">{d.title}</p>
                          <p className="text-xs text-neutral-500">Ref: {d.relatedName || 'Geral'} • {d.fileSize}</p>
                        </div>
                        <span className="text-xs font-mono text-neutral-400">{d.fileType}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-500">
          <span>Pressione <strong>ESC</strong> para fechar</span>
          <span>GB Locações ERP v2.4</span>
        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
