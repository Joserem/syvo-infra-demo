import React, { useState, useMemo, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  Printer,
  TrendingUp,
  Building2,
  DollarSign,
  Receipt,
  Clock,
  CheckCircle2,
  Calendar,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Info
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';
import { useApp } from '@/context/AppContext';
import { formatBRL, formatNumber } from '@/shared/utils/formatters';
import { motion, AnimatePresence } from 'motion/react';
import { PREMIUM_EASING, tabIndicatorTransition } from '@/shared/animations/motionVariants';
import dashboardApi, { ProjectsProfitabilityResponseDTO } from '@/shared/services/api/dashboardApi';

export const ReportsModule: React.FC = () => {
  const { financialEntries, projects } = useApp();
  const [selectedReport, setSelectedReport] = useState<'dre' | 'rentabilidade'>('dre');

  const [periodFilter, setPeriodFilter] = useState<string>('2026-10');
  const [regimeFilter, setRegimeFilter] = useState<'caixa' | 'competencia'>('caixa');
  const [profitabilityBackend, setProfitabilityBackend] = useState<ProjectsProfitabilityResponseDTO | null>(null);

  // Consulta gerencial da rentabilidade por obra no backend Go
  useEffect(() => {
    let isMounted = true;
    async function loadProfitability() {
      let y: number | undefined;
      let m: number | undefined;
      if (periodFilter !== 'todos' && periodFilter !== '2026') {
        const parts = periodFilter.split('-');
        if (parts.length === 2) {
          y = parseInt(parts[0], 10);
          m = parseInt(parts[1], 10);
        }
      } else if (periodFilter === '2026') {
        y = 2026;
      }

      try {
        const res = await dashboardApi.getProjectsProfitability(y, m);
        if (res.data && isMounted) {
          setProfitabilityBackend(res.data);
        }
      } catch (err) {
        console.error('Falha ao obter rentabilidade de obras do backend:', err);
      }
    }

    loadProfitability();
    return () => { isMounted = false; };
  }, [periodFilter, projects, financialEntries]);

  // 1. CÁLCULO AUTOMÁTICO DOS 4 INDICADORES PRINCIPAIS + SALDO A RECEBER
  const financialIndicators = useMemo(() => {
    // Helper para casar a data do registro com o filtro de período (mês, ano ou todos)
    const matchesPeriod = (dateStr?: string) => {
      if (periodFilter === 'todos') return true;
      if (!dateStr) return false;
      return dateStr.startsWith(periodFilter);
    };

    // 1.1 FATURAMENTO DO PERÍODO:
    // Soma dos valores efetivamente faturados no mês selecionado, utilizando Contas a Receber
    // e medições faturadas, sem duplicidades.
    // Regra: Um título não é considerado faturado sem confirmação ou documento (NF-e, comprovante ou quitação).
    const titulosFaturadosNoPeriodo = financialEntries.filter(f => {
      if (f.type !== 'receita') return false;

      // Confirmação de faturamento: presença de NF-e / fatura, comprovante ou liquidação
      const hasBillingDocument = Boolean(
        (f.invoiceNumber && f.invoiceNumber.trim() !== '') ||
        (f.receiptDocUrl && f.receiptDocUrl.trim() !== '') ||
        f.status === 'pago' ||
        (f.paidAmount && f.paidAmount > 0)
      );
      if (!hasBillingDocument) return false;

      // Data de competência/faturamento
      const billingDate = f.competenceMonth || f.competencyDate || f.dueDate;
      return matchesPeriod(billingDate);
    });

    const faturamentoPeriodo = titulosFaturadosNoPeriodo.reduce((sum, f) => sum + f.amount, 0);

    // 1.2 RECEBIMENTOS DO PERÍODO:
    // Soma dos recebimentos efetivamente liquidados no mês, com base na data de liquidação (paymentDate).
    const recebimentosNoPeriodo = financialEntries.filter(f => {
      if (f.type !== 'receita') return false;
      if (f.status !== 'pago' && (!f.paidAmount || f.paidAmount <= 0)) return false;

      const effectiveDate = f.paymentDate || f.dueDate;
      return matchesPeriod(effectiveDate);
    });

    const recebimentosPeriodo = recebimentosNoPeriodo.reduce(
      (sum, f) => sum + (f.paidAmount || f.amount),
      0
    );

    // 1.3 DESPESAS PAGAS:
    // Soma dos pagamentos efetivamente realizados no mês, com base na data de pagamento (paymentDate).
    const despesasPagasNoPeriodo = financialEntries.filter(f => {
      if (f.type !== 'despesa') return false;
      if (f.status !== 'pago' && (!f.paidAmount || f.paidAmount <= 0)) return false;

      const effectiveDate = f.paymentDate || f.dueDate;
      return matchesPeriod(effectiveDate);
    });

    const despesasPagas = despesasPagasNoPeriodo.reduce(
      (sum, f) => sum + (f.paidAmount || f.amount),
      0
    );

    // 1.4 RESULTADO DE CAIXA:
    // Recebimentos menos despesas pagas
    const resultadoCaixa = recebimentosPeriodo - despesasPagas;

    // 1.5 INFORMAÇÃO COMPLEMENTAR: SALDO A RECEBER ATÉ A DATA DE REFERÊNCIA
    // Considera os títulos pendentes até o final do período selecionado
    let refEndDate = '9999-12-31';
    let referenciaDescricao = 'a data atual';

    if (periodFilter !== 'todos') {
      if (periodFilter === '2026') {
        refEndDate = '2026-12-31';
        referenciaDescricao = '31/12/2026';
      } else {
        const parts = periodFilter.split('-');
        if (parts.length === 2) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10);
          const lastDay = new Date(y, m, 0).getDate();
          refEndDate = `${periodFilter}-${String(lastDay).padStart(2, '0')}`;
          referenciaDescricao = `${String(lastDay).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
        }
      }
    }

    const titulosPendentes = financialEntries.filter(f => {
      if (f.type !== 'receita') return false;
      if (f.status === 'pago') return false;
      return f.dueDate <= refEndDate;
    });

    const saldoAReceber = titulosPendentes.reduce(
      (sum, f) => sum + (f.amount - (f.paidAmount || 0)),
      0
    );
    const titulosPendentesCount = titulosPendentes.length;

    // Subdivisões por categoria para o Demonstrativo Consolidado
    // Caixa:
    const impostosCaixa = despesasPagasNoPeriodo
      .filter(f => f.category === 'impostos')
      .reduce((sum, f) => sum + (f.paidAmount || f.amount), 0);

    const custosDiretosCaixa = despesasPagasNoPeriodo
      .filter(f => ['combustivel', 'manutencao', 'transporte', 'pecas'].includes(f.category))
      .reduce((sum, f) => sum + (f.paidAmount || f.amount), 0);

    const despesasOperacionaisCaixa = despesasPagasNoPeriodo
      .filter(f => ['folha', 'administrativo', 'seguros'].includes(f.category))
      .reduce((sum, f) => sum + (f.paidAmount || f.amount), 0);

    // Competência:
    const despesasCompetencia = financialEntries.filter(f => {
      if (f.type !== 'despesa') return false;
      const d = f.competenceMonth || f.competencyDate || f.dueDate;
      return matchesPeriod(d);
    });

    const impostosComp = despesasCompetencia
      .filter(f => f.category === 'impostos')
      .reduce((sum, f) => sum + f.amount, 0);

    const custosDiretosComp = despesasCompetencia
      .filter(f => ['combustivel', 'manutencao', 'transporte', 'pecas'].includes(f.category))
      .reduce((sum, f) => sum + f.amount, 0);

    const despesasOperacionaisComp = despesasCompetencia
      .filter(f => ['folha', 'administrativo', 'seguros'].includes(f.category))
      .reduce((sum, f) => sum + f.amount, 0);

    const totalDespesasComp = impostosComp + custosDiretosComp + despesasOperacionaisComp;
    const resultadoCompetencia = faturamentoPeriodo - totalDespesasComp;

    return {
      faturamentoPeriodo,
      recebimentosPeriodo,
      despesasPagas,
      resultadoCaixa,
      saldoAReceber,
      titulosPendentesCount,
      referenciaDescricao,
      // Detalhes do demonstrativo
      impostosCaixa,
      custosDiretosCaixa,
      despesasOperacionaisCaixa,
      receitaLiquidaCaixa: recebimentosPeriodo - impostosCaixa,
      margemOperacionalCaixa: (recebimentosPeriodo - impostosCaixa) - custosDiretosCaixa,
      impostosComp,
      custosDiretosComp,
      despesasOperacionaisComp,
      totalDespesasComp,
      receitaLiquidaComp: faturamentoPeriodo - impostosComp,
      margemBrutaComp: (faturamentoPeriodo - impostosComp) - custosDiretosComp,
      resultadoCompetencia,
      margemCaixaPct: recebimentosPeriodo > 0 ? (resultadoCaixa / recebimentosPeriodo) * 100 : 0,
      margemCompPct: faturamentoPeriodo > 0 ? (resultadoCompetencia / faturamentoPeriodo) * 100 : 0
    };
  }, [financialEntries, periodFilter]);

  // 2. Rentabilidade por Obra (Comparativo de Receitas Reconhecidas vs Custos Vinculados)
  const rentabilidadeObras = useMemo(() => {
    // Se a consulta consolidada do backend retornou dados reais
    if (profitabilityBackend?.list) {
      const list = profitabilityBackend.list.map(p => ({
        id: p.id,
        code: p.code,
        name: p.name,
        client: p.client,
        status: p.status,
        contractValue: p.contractValue,
        receita: p.recognizedRevenue,
        custo: p.linkedCosts,
        resultado: p.netResult,
        margem: p.marginPct,
        shortName: p.shortName
      }));
      return {
        list,
        totalReceita: profitabilityBackend.totalRevenue,
        totalCusto: profitabilityBackend.totalCost,
        totalResultado: profitabilityBackend.totalResult,
        margemMedia: profitabilityBackend.averageMarginPct
      };
    }

    // Fallback síncrono mantido do cliente
    const list = projects.map(p => {
      const pFinances = financialEntries.filter(f => f.projectId === p.id);
      
      // Receitas reconhecidas da obra:
      // Soma estritamente os lançamentos de receita vinculados à obra.
      // Se não houver lançamentos específicos no financeiro, utiliza o total faturado acumulado registrado na obra (p.totalRevenue || 0),
      // NUNCA o valor global total contratado (p.contractValue), evitando duplicar medições e contratos.
      const financeReceitas = pFinances.filter(f => f.type === 'receita');
      const receitaReconhecida = financeReceitas.length > 0
        ? financeReceitas.reduce((sum, f) => sum + f.amount, 0)
        : (p.totalRevenue || 0);

      // Custos vinculados à obra:
      const financeCustos = pFinances.filter(f => f.type === 'despesa');
      const custosVinculados = financeCustos.length > 0
        ? financeCustos.reduce((sum, f) => sum + f.amount, 0)
        : (p.totalCost || 0);

      const resultado = receitaReconhecida - custosVinculados;
      const margem = receitaReconhecida > 0 ? (resultado / receitaReconhecida) * 100 : 0;

      return {
        id: p.id,
        code: p.code,
        name: p.name,
        client: p.client,
        status: p.status,
        contractValue: p.contractValue || 0,
        receita: receitaReconhecida,
        custo: custosVinculados,
        resultado,
        margem,
        shortName: p.name.length > 20 ? p.name.substring(0, 18) + '...' : p.name
      };
    }).sort((a, b) => b.resultado - a.resultado);

    const totalReceita = list.reduce((sum, p) => sum + p.receita, 0);
    const totalCusto = list.reduce((sum, p) => sum + p.custo, 0);
    const totalResultado = totalReceita - totalCusto;
    const margemMedia = totalReceita > 0 ? (totalResultado / totalReceita) * 100 : 0;

    return { list, totalReceita, totalCusto, totalResultado, margemMedia };
  }, [profitabilityBackend, projects, financialEntries]);

  // Exportação Excel/CSV com formatação e suporte a acentuação UTF-8 BOM
  const handleExportExcel = () => {
    let csvContent = '\uFEFF'; // UTF-8 BOM
    let fileName = '';

    if (selectedReport === 'dre') {
      const isCaixa = regimeFilter === 'caixa';
      fileName = `Resultado_Financeiro_${isCaixa ? 'Caixa' : 'Competencia'}_${periodFilter}.csv`;
      csvContent += `GB Locações - ${isCaixa ? 'Demonstrativo Gerencial de Resultado de Caixa' : 'Demonstrativo de Resultado do Exercício (DRE Gerencial)'}\n`;
      csvContent += `Período de Apuração;${periodFilter};Regime;${isCaixa ? 'Regime de Caixa (Efetivamente Liquidado)' : 'Regime de Competência'}\n\n`;
      
      csvContent += `INDICADORES PRINCIPAIS DO PERÍODO;Valor (R$)\n`;
      csvContent += `1. Faturamento do Período;"${financialIndicators.faturamentoPeriodo.toFixed(2)}"\n`;
      csvContent += `2. Recebimentos do Período (Caixa);"${financialIndicators.recebimentosPeriodo.toFixed(2)}"\n`;
      csvContent += `3. Despesas Pagas;"${financialIndicators.despesasPagas.toFixed(2)}"\n`;
      csvContent += `4. Resultado de Caixa;"${financialIndicators.resultadoCaixa.toFixed(2)}"\n\n`;
      
      csvContent += `INFORMAÇÃO COMPLEMENTAR;\n`;
      csvContent += `Saldo a Receber até ${financialIndicators.referenciaDescricao};"${financialIndicators.saldoAReceber.toFixed(2)}"\n`;
      csvContent += `Quantidade de Títulos Pendentes;"${financialIndicators.titulosPendentesCount}"\n\n`;
      
      csvContent += `DEMONSTRATIVO CONSOLIDADO;Valor (R$)\n`;
      if (isCaixa) {
        csvContent += `(=) RECEBIMENTOS EFETIVOS DO PERÍODO;"${financialIndicators.recebimentosPeriodo.toFixed(2)}"\n`;
        csvContent += `(-) Impostos e Deduções Pagas;"${financialIndicators.impostosCaixa.toFixed(2)}"\n`;
        csvContent += `(=) RECEITA LÍQUIDA DE CAIXA;"${financialIndicators.receitaLiquidaCaixa.toFixed(2)}"\n`;
        csvContent += `(-) Custos Operacionais Diretos Pagos;"${financialIndicators.custosDiretosCaixa.toFixed(2)}"\n`;
        csvContent += `(=) MARGEM OPERACIONAL DE CAIXA;"${financialIndicators.margemOperacionalCaixa.toFixed(2)}"\n`;
        csvContent += `(-) Despesas Operacionais e Administrativas Pagas;"${financialIndicators.despesasOperacionaisCaixa.toFixed(2)}"\n`;
        csvContent += `(=) RESULTADO DE CAIXA DO PERÍODO;"${financialIndicators.resultadoCaixa.toFixed(2)}"\n`;
      } else {
        csvContent += `(=) FATURAMENTO DO PERÍODO (RECEITA BRUTA);"${financialIndicators.faturamentoPeriodo.toFixed(2)}"\n`;
        csvContent += `(-) Impostos e Deduções Incidentes;"${financialIndicators.impostosComp.toFixed(2)}"\n`;
        csvContent += `(=) RECEITA LÍQUIDA OPERACIONAL;"${financialIndicators.receitaLiquidaComp.toFixed(2)}"\n`;
        csvContent += `(-) Custos Diretos Operacionais Incorridos;"${financialIndicators.custosDiretosComp.toFixed(2)}"\n`;
        csvContent += `(=) MARGEM BRUTA OPERACIONAL;"${financialIndicators.margemBrutaComp.toFixed(2)}"\n`;
        csvContent += `(-) Despesas Operacionais e Administrativas;"${financialIndicators.despesasOperacionaisComp.toFixed(2)}"\n`;
        csvContent += `(=) RESULTADO LÍQUIDO DO EXERCÍCIO;"${financialIndicators.resultadoCompetencia.toFixed(2)}"\n`;
      }
    } else {
      fileName = `Rentabilidade_Obras_GB_Locacoes_${new Date().toISOString().slice(0, 10)}.csv`;
      csvContent += `GB Locações - Comparativo de Rentabilidade por Obra\n`;
      csvContent += `Data de Emissão;${new Date().toLocaleDateString('pt-BR')}\n\n`;
      csvContent += `Código;Obra;Cliente;Status;Contrato Global (R$);Receita Reconhecida (R$);Custos Vinculados (R$);Resultado Líquido (R$);Margem (%)\n`;
      rentabilidadeObras.list.forEach(p => {
        csvContent += `"${p.code}";"${p.name}";"${p.client}";"${p.status}";"${p.contractValue.toFixed(2)}";"${p.receita.toFixed(2)}";"${p.custo.toFixed(2)}";"${p.resultado.toFixed(2)}";"${p.margem.toFixed(1)}%"\n`;
      });
      csvContent += `TOTAL CONSOLIDADO;;;;"${rentabilidadeObras.list.reduce((sum, p) => sum + p.contractValue, 0).toFixed(2)}";"${rentabilidadeObras.totalReceita.toFixed(2)}";"${rentabilidadeObras.totalCusto.toFixed(2)}";"${rentabilidadeObras.totalResultado.toFixed(2)}";"${rentabilidadeObras.margemMedia.toFixed(1)}%"\n`;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div id="reports-module-view" className="space-y-6 pb-12 select-none">
      {/* Header com botões de ação adaptados */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs print:border-none print:shadow-none print:p-0">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <span>Relatórios Gerenciais</span>
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            DRE executivo e comparativo financeiro de rentabilidade por obra
          </p>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Imprimir relatório da aba ativa"
          >
            <Printer className="w-4 h-4 text-neutral-600" />
            <span>Imprimir</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer active:scale-95"
            title="Exportar dados da aba ativa em formato Excel/CSV"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar Excel</span>
          </button>
        </div>
      </div>

      {/* Submenu de Navegação: estritamente 2 abas */}
      <div className="flex items-center gap-2 border-b border-neutral-200 overflow-x-auto text-xs font-medium pb-1 scrollbar-none relative print:hidden">
        {[
          { id: 'dre', label: '1. Resultado Financeiro (DRE Gerencial)', icon: TrendingUp },
          { id: 'rentabilidade', label: '2. Rentabilidade por Obra', icon: Building2 },
        ].map((tab) => {
          const isActive = selectedReport === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedReport(tab.id as any)}
              className={`px-4 py-2.5 rounded-t-lg transition-colors whitespace-nowrap cursor-pointer relative flex items-center gap-2 ${
                isActive 
                  ? 'text-orange-600 font-bold bg-orange-50/40' 
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-orange-600' : 'text-neutral-400'}`} />
              <span>{tab.label}</span>
              {isActive && (
                <motion.div
                  layoutId="reports-tab-indicator"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF5100]"
                  transition={tabIndicatorTransition}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Animated Report Content Wrapper */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedReport}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22, ease: PREMIUM_EASING }}
        >

        {/* 1. RESULTADO FINANCEIRO (DRE GERENCIAL / RESULTADO DE CAIXA) */}
        {selectedReport === 'dre' && (
          <div className="space-y-6">
            {/* Controles de Período e Critério de Reconhecimento */}
            <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-neutral-600 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                  Mês / Período:
                </span>
                <select
                  value={periodFilter}
                  onChange={(e) => setPeriodFilter(e.target.value)}
                  className="px-3 py-1.5 bg-neutral-50 text-xs font-semibold text-neutral-800 rounded-lg border border-neutral-300 focus:border-orange-500 outline-none cursor-pointer"
                >
                  <option value="2026-10">Outubro / 2026 (Mês Atual)</option>
                  <option value="2026-09">Setembro / 2026</option>
                  <option value="2026-08">Agosto / 2026</option>
                  <option value="2026-07">Julho / 2026</option>
                  <option value="2026-06">Junho / 2026</option>
                  <option value="2026-05">Maio / 2026</option>
                  <option value="2026-04">Abril / 2026</option>
                  <option value="2026-03">Março / 2026</option>
                  <option value="2026-02">Fevereiro / 2026</option>
                  <option value="2026-01">Janeiro / 2026</option>
                  <option value="2026">Exercício Anual (2026)</option>
                  <option value="todos">Todo o Histórico Consolidado</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-neutral-500 mr-1">Regime Contábil:</span>
                <div className="inline-flex rounded-lg p-0.5 bg-neutral-100 border border-neutral-200">
                  <button
                    type="button"
                    onClick={() => setRegimeFilter('caixa')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      regimeFilter === 'caixa'
                        ? 'bg-white text-emerald-700 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Regime de Caixa (Liquidado)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegimeFilter('competencia')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      regimeFilter === 'competencia'
                        ? 'bg-white text-orange-600 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Regime de Competência
                  </button>
                </div>
              </div>
            </div>

            {/* APENAS OS QUATRO INDICADORES PRINCIPAIS */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* 1. Faturamento do Período */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] sm:text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                    Faturamento do Período
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Receipt className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-neutral-900 font-mono mt-2">
                  {formatBRL(financialIndicators.faturamentoPeriodo)}
                </p>
                <p className="text-[11px] text-neutral-400 mt-1 truncate">
                  Contas a receber e medições faturadas
                </p>
              </div>

              {/* 2. Recebimentos do Período */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] sm:text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                    Recebimentos do Período
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <ArrowDownLeft className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-emerald-700 font-mono mt-2">
                  {formatBRL(financialIndicators.recebimentosPeriodo)}
                </p>
                <p className="text-[11px] text-emerald-600 font-medium mt-1 truncate">
                  Efetivamente liquidados no caixa
                </p>
              </div>

              {/* 3. Despesas Pagas */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] sm:text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                    Despesas Pagas
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-xl sm:text-2xl font-bold text-rose-700 font-mono mt-2">
                  {formatBRL(financialIndicators.despesasPagas)}
                </p>
                <p className="text-[11px] text-neutral-400 mt-1 truncate">
                  Pagamentos realizados no mês
                </p>
              </div>

              {/* 4. Resultado de Caixa */}
              <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200/80 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] sm:text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                    Resultado de Caixa
                  </span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    financialIndicators.resultadoCaixa >= 0 ? 'bg-orange-50 text-orange-600' : 'bg-rose-50 text-rose-600'
                  }`}>
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <p className={`text-xl sm:text-2xl font-bold font-mono mt-2 ${
                  financialIndicators.resultadoCaixa >= 0 ? 'text-orange-600' : 'text-rose-600'
                }`}>
                  {formatBRL(financialIndicators.resultadoCaixa)}
                </p>
                <p className="text-[11px] text-orange-600 font-medium mt-1 truncate">
                  Recebimentos (-) Despesas pagas
                </p>
              </div>
            </div>

            {/* Saldo a Receber até a Data de Referência */}
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-neutral-100 text-neutral-600 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-neutral-900">
                    Saldo a Receber até a Data de Referência
                  </h4>
                  <p className="text-[11px] sm:text-xs text-neutral-500">
                    Títulos com recebimento pendente com vencimento até <strong>{financialIndicators.referenciaDescricao}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                <div className="text-right">
                  <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">Total em Aberto</span>
                  <p className="text-lg sm:text-xl font-bold text-neutral-900 font-mono">
                    {formatBRL(financialIndicators.saldoAReceber)}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-neutral-100 border border-neutral-200/80 text-neutral-700 font-mono">
                  {financialIndicators.titulosPendentesCount} {financialIndicators.titulosPendentesCount === 1 ? 'título' : 'títulos'}
                </span>
              </div>
            </div>

            {/* Demonstrativo Consolidado Estruturado */}
            <div className="bg-white p-6 rounded-xl border border-neutral-200/80 shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
                <div>
                  <h3 className="text-base font-bold text-neutral-900">
                    {regimeFilter === 'caixa' 
                      ? 'Demonstrativo Gerencial de Resultado de Caixa' 
                      : 'Demonstrativo de Resultado do Exercício (DRE Gerencial)'}
                  </h3>
                  <p className="text-xs text-neutral-500">
                    {regimeFilter === 'caixa' 
                      ? 'Apuração financeira com base em liquidações efetivadas' 
                      : 'Apuração contábil por competência do período'} • GB Locações
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-neutral-400">Eficiência Operacional</span>
                  <p className="text-lg font-bold text-orange-600 font-mono">
                    {regimeFilter === 'caixa' 
                      ? `${financialIndicators.margemCaixaPct.toFixed(1)}%` 
                      : `${financialIndicators.margemCompPct.toFixed(1)}%`}
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                {regimeFilter === 'caixa' ? (
                  <>
                    <div className="flex justify-between py-2.5 border-b border-neutral-100 font-semibold text-neutral-900">
                      <span>(=) RECEBIMENTOS EFETIVOS DO PERÍODO (CAIXA REALIZADO)</span>
                      <span className="font-mono text-sm font-bold text-neutral-900">{formatBRL(financialIndicators.recebimentosPeriodo)}</span>
                    </div>

                    <div className="flex justify-between py-1 text-neutral-600 pl-4">
                      <span>(-) Impostos e Deduções Pagas</span>
                      <span className="font-mono text-rose-600">({formatBRL(financialIndicators.impostosCaixa)})</span>
                    </div>

                    <div className="flex justify-between py-2 bg-neutral-50 px-3 rounded font-bold text-neutral-900">
                      <span>(=) RECEITA LÍQUIDA DE CAIXA</span>
                      <span className="font-mono">{formatBRL(financialIndicators.receitaLiquidaCaixa)}</span>
                    </div>

                    <div className="flex justify-between py-1 text-neutral-600 pl-4">
                      <span>(-) Custos Operacionais Diretos Pagos (Diesel, Manutenção, Peças e Fretes)</span>
                      <span className="font-mono text-rose-600">({formatBRL(financialIndicators.custosDiretosCaixa)})</span>
                    </div>

                    <div className="flex justify-between py-2 bg-emerald-50/50 px-3 rounded font-bold text-emerald-900">
                      <span>(=) MARGEM OPERACIONAL DE CAIXA</span>
                      <span className="font-mono text-emerald-700">{formatBRL(financialIndicators.margemOperacionalCaixa)}</span>
                    </div>

                    <div className="flex justify-between py-1 text-neutral-600 pl-4">
                      <span>(-) Despesas Operacionais e Administrativas Pagas (Folha, Seguros e Administração)</span>
                      <span className="font-mono text-rose-600">({formatBRL(financialIndicators.despesasOperacionaisCaixa)})</span>
                    </div>

                    <div className="flex justify-between py-3.5 bg-orange-50 px-4 rounded-lg font-bold text-neutral-900 text-sm border border-orange-200">
                      <span className="text-orange-950">(=) RESULTADO DE CAIXA DO PERÍODO</span>
                      <span className="font-mono text-orange-700 text-base">{formatBRL(financialIndicators.resultadoCaixa)}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between py-2.5 border-b border-neutral-100 font-semibold text-neutral-900">
                      <span>(=) FATURAMENTO DO PERÍODO (RECEITA BRUTA DE LOCAÇÕES E SERVIÇOS)</span>
                      <span className="font-mono text-sm font-bold text-neutral-900">{formatBRL(financialIndicators.faturamentoPeriodo)}</span>
                    </div>

                    <div className="flex justify-between py-1 text-neutral-600 pl-4">
                      <span>(-) Impostos e Deduções Incidentes</span>
                      <span className="font-mono text-rose-600">({formatBRL(financialIndicators.impostosComp)})</span>
                    </div>

                    <div className="flex justify-between py-2 bg-neutral-50 px-3 rounded font-bold text-neutral-900">
                      <span>(=) RECEITA LÍQUIDA OPERACIONAL</span>
                      <span className="font-mono">{formatBRL(financialIndicators.receitaLiquidaComp)}</span>
                    </div>

                    <div className="flex justify-between py-1 text-neutral-600 pl-4">
                      <span>(-) Custos Diretos dos Equipamentos (Diesel, Fretes, Peças e Manutenção)</span>
                      <span className="font-mono text-rose-600">({formatBRL(financialIndicators.custosDiretosComp)})</span>
                    </div>

                    <div className="flex justify-between py-2 bg-emerald-50/50 px-3 rounded font-bold text-emerald-900">
                      <span>(=) MARGEM BRUTA OPERACIONAL</span>
                      <span className="font-mono text-emerald-700">{formatBRL(financialIndicators.margemBrutaComp)}</span>
                    </div>

                    <div className="flex justify-between py-1 text-neutral-600 pl-4">
                      <span>(-) Despesas Operacionais Administrativas, Seguros e Estrutura</span>
                      <span className="font-mono text-rose-600">({formatBRL(financialIndicators.despesasOperacionaisComp)})</span>
                    </div>

                    <div className="flex justify-between py-3.5 bg-orange-50 px-4 rounded-lg font-bold text-neutral-900 text-sm border border-orange-200">
                      <span className="text-orange-950">(=) RESULTADO LÍQUIDO DO EXERCÍCIO</span>
                      <span className="font-mono text-orange-700 text-base">{formatBRL(financialIndicators.resultadoCompetencia)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. RENTABILIDADE POR OBRA (COMPARATIVO FINANCEIRO CONSOLIDADO) */}
        {selectedReport === 'rentabilidade' && (
          <div className="space-y-6">
            {/* 4 Indicadores Relevantes */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                <span className="text-xs text-neutral-500 font-medium">Receita Reconhecida Total</span>
                <p className="text-xl font-bold text-neutral-900 font-mono mt-1">{formatBRL(rentabilidadeObras.totalReceita)}</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">Faturamento realizado nas obras</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                <span className="text-xs text-neutral-500 font-medium">Custos Vinculados Totais</span>
                <p className="text-xl font-bold text-rose-700 font-mono mt-1">{formatBRL(rentabilidadeObras.totalCusto)}</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">Custos diretos dos canteiros</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                <span className="text-xs text-neutral-500 font-medium">Resultado Operacional</span>
                <p className="text-xl font-bold text-emerald-700 font-mono mt-1">{formatBRL(rentabilidadeObras.totalResultado)}</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Lucro acumulado dos projetos</p>
              </div>

              <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
                <span className="text-xs text-neutral-500 font-medium">Margem Média Ponderada</span>
                <p className="text-xl font-bold text-orange-600 font-mono mt-1">{rentabilidadeObras.margemMedia.toFixed(1)}%</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">Rentabilidade sobre receita reconhecida</p>
              </div>
            </div>

            {/* Gráfico Comparativo: Receitas Reconhecidas x Custos Vinculados */}
            <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-bold text-neutral-900">Comparativo Financeiro: Receita Reconhecida x Custos Vinculados</h3>
                <p className="text-xs text-neutral-500">Avalie a eficiência operacional e margem individual de cada canteiro de obras</p>
              </div>

              <div className="h-64 sm:h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rentabilidadeObras.list} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="shortName" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-10} textAnchor="end" />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: any) => [formatBRL(Number(v)), '']} />
                    <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '10px', fontSize: '11px' }} />
                    <Bar dataKey="receita" name="Receita Reconhecida (R$)" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="custo" name="Custos Vinculados (R$)" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Tabela Comparativa de Rentabilidade por Obra */}
            <div className="bg-white p-5 rounded-xl border border-neutral-200/80 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">Demonstrativo de Rentabilidade Individual por Obra</h3>
                  <p className="text-xs text-neutral-500">
                    Receitas reconhecidas confrontadas com custos diretos vinculados ao centro de custo da obra
                  </p>
                </div>
                <span className="text-[11px] font-medium text-neutral-400">
                  {rentabilidadeObras.list.length} obras analisadas
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 text-neutral-500 font-semibold uppercase tracking-wider text-[11px] bg-neutral-50">
                      <th className="py-2.5 px-3">Cód / Obra</th>
                      <th className="py-2.5 px-3">Cliente</th>
                      <th className="py-2.5 px-3 text-right">Contrato Global</th>
                      <th className="py-2.5 px-3 text-right">Receita Reconhecida</th>
                      <th className="py-2.5 px-3 text-right">Custos Vinculados</th>
                      <th className="py-2.5 px-3 text-right">Resultado Líquido</th>
                      <th className="py-2.5 px-3 text-right">Margem %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {rentabilidadeObras.list.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-xs text-neutral-400">
                          Nenhuma obra com movimentação no período selecionado.
                        </td>
                      </tr>
                    ) : (
                      rentabilidadeObras.list.map((p) => {
                      const isPositive = p.resultado >= 0;
                      return (
                        <tr key={p.id} className="hover:bg-neutral-50 transition-colors">
                          <td className="py-3 px-3">
                            <span className="font-mono font-bold text-neutral-900">{p.code}</span>
                            <p className="font-semibold text-neutral-800">{p.name}</p>
                          </td>
                          <td className="py-3 px-3 text-neutral-600">{p.client}</td>
                          <td className="py-3 px-3 text-right font-mono text-neutral-400">
                            {formatBRL(p.contractValue)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-neutral-900">
                            {formatBRL(p.receita)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-rose-700">
                            {formatBRL(p.custo)}
                          </td>
                          <td className={`py-3 px-3 text-right font-mono font-bold ${isPositive ? 'text-emerald-700' : 'text-rose-600'}`}>
                            {formatBRL(p.resultado)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-semibold">
                            <span className={`px-2 py-0.5 rounded font-bold ${
                              p.margem >= 30 
                                ? 'bg-emerald-100 text-emerald-800' 
                                : p.margem >= 15 
                                  ? 'bg-amber-100 text-amber-800' 
                                  : 'bg-rose-100 text-rose-800'
                            }`}>
                              {p.margem.toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-neutral-200 bg-neutral-50/80 font-bold text-neutral-900">
                      <td className="py-3 px-3" colSpan={2}>Totais Consolidados</td>
                      <td className="py-3 px-3 text-right font-mono text-neutral-500">
                        {formatBRL(rentabilidadeObras.list.reduce((sum, p) => sum + p.contractValue, 0))}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-neutral-900">
                        {formatBRL(rentabilidadeObras.totalReceita)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-rose-700">
                        {formatBRL(rentabilidadeObras.totalCusto)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-700">
                        {formatBRL(rentabilidadeObras.totalResultado)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        <span className="px-2 py-0.5 rounded bg-orange-100 text-orange-800">
                          {rentabilidadeObras.margemMedia.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}

        </motion.div>
      </AnimatePresence>
    </div>
  );
};
