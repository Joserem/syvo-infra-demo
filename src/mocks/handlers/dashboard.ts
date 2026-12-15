import { http, HttpResponse } from 'msw';
import { getDemoDb } from '../db';
import type {
  DailyEvolutionPointDTO,
  ProjectProfitabilityItemDTO,
  RecentActivityItemDTO,
} from '@/shared/services/api/dashboardApi';

function getPeriodBounds(period: string): { start: string; end: string; prevStart: string; prevEnd: string } {
  const now = new Date();
  const end = now.toISOString().substring(0, 10);

  if (period === 'hoje') {
    const prev = new Date(now);
    prev.setDate(prev.getDate() - 1);
    const prevStr = prev.toISOString().substring(0, 10);
    return { start: end, end, prevStart: prevStr, prevEnd: prevStr };
  }

  const daysMap: Record<string, number> = {
    '7dias': 7,
    '14dias': 14,
    '30dias': 30,
  };

  if (period in daysMap) {
    const days = daysMap[period];
    const startD = new Date(now);
    startD.setDate(startD.getDate() - days);
    const prevEndD = new Date(startD);
    prevEndD.setDate(prevEndD.getDate() - 1);
    const prevStartD = new Date(prevEndD);
    prevStartD.setDate(prevStartD.getDate() - days);
    return {
      start: startD.toISOString().substring(0, 10),
      end,
      prevStart: prevStartD.toISOString().substring(0, 10),
      prevEnd: prevEndD.toISOString().substring(0, 10),
    };
  }

  // Padrão: este_mes
  const startD = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevStartD = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevEndD = new Date(now.getFullYear(), now.getMonth(), 0);
  return {
    start: startD.toISOString().substring(0, 10),
    end,
    prevStart: prevStartD.toISOString().substring(0, 10),
    prevEnd: prevEndD.toISOString().substring(0, 10),
  };
}

export const dashboardHandlers = [
  http.get('*/api/v1/dashboard/overview', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const period = url.searchParams.get('period') || 'este_mes';
    const { start, end, prevStart, prevEnd } = getPeriodBounds(period);

    const activeEntries = db.financialEntries.filter((e) => e.status !== 'cancelado');

    const inPeriod = activeEntries.filter((e) => {
      const ref = e.paymentDate || e.competencyDate;
      return ref >= start && ref <= end;
    });
    const inPrevPeriod = activeEntries.filter((e) => {
      const ref = e.paymentDate || e.competencyDate;
      return ref >= prevStart && ref <= prevEnd;
    });

    const receitasRealizadas = inPeriod
      .filter((e) => e.type === 'receita')
      .reduce((acc, e) => acc + (Number(e.paidAmount) || 0), 0);
    const despesasPagas = inPeriod
      .filter((e) => e.type === 'despesa')
      .reduce((acc, e) => acc + (Number(e.paidAmount) || 0), 0);

    const prevReceitasRealizadas = inPrevPeriod
      .filter((e) => e.type === 'receita')
      .reduce((acc, e) => acc + (Number(e.paidAmount) || 0), 0);
    const prevDespesasPagas = inPrevPeriod
      .filter((e) => e.type === 'despesa')
      .reduce((acc, e) => acc + (Number(e.paidAmount) || 0), 0);

    const receitasGrowth =
      prevReceitasRealizadas > 0
        ? Number((((receitasRealizadas - prevReceitasRealizadas) / prevReceitasRealizadas) * 100).toFixed(1))
        : 0;
    const despesasGrowth =
      prevDespesasPagas > 0
        ? Number((((despesasPagas - prevDespesasPagas) / prevDespesasPagas) * 100).toFixed(1))
        : 0;

    // Operações e Frota
    const totalProjects = db.projects.length;
    const activeProjects = db.projects.filter(
      (p) => p.status === 'em_andamento' || p.status === 'ativo'
    ).length;
    const totalMachines = db.machines.length;
    const operating = db.machines.filter((m) => m.status === 'operando').length;
    const available = db.machines.filter((m) => m.status === 'disponivel').length;
    const maintenance = db.machines.filter((m) => m.status === 'manutencao').length;
    const reserved = db.machines.filter((m) => m.status === 'reservada').length;
    const inactive = db.machines.filter((m) => m.status === 'inativa').length;

    // Evolução diária do período
    const dailyMap = new Map<string, { receitas: number; despesas: number }>();
    inPeriod.forEach((e) => {
      const ref = (e.paymentDate || e.competencyDate).substring(0, 10);
      const cur = dailyMap.get(ref) || { receitas: 0, despesas: 0 };
      const val = Number(e.paidAmount) || Number(e.amount) || 0;
      if (e.type === 'receita') cur.receitas += val;
      else cur.despesas += val;
      dailyMap.set(ref, cur);
    });

    const dailyEvolution: DailyEvolutionPointDTO[] = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateStr, vals]) => {
        const [, mm, dd] = dateStr.split('-');
        return {
          periodo: `${dd}/${mm}`,
          receitas: vals.receitas,
          despesas: vals.despesas,
          resultado: vals.receitas - vals.despesas,
        };
      });

    const recentMaintenances = db.maintenances.slice(0, 5).map((m) => ({
      id: m.id,
      code: m.maintenanceCode,
      date: m.scheduledDate,
      machineName: m.machineName,
      type: m.maintenanceType,
      status: m.status,
    }));

    const recentActivities: RecentActivityItemDTO[] = [
      ...inPeriod.slice(0, 4).map((e) => ({
        id: `act-${e.id}`,
        type: e.type,
        title: e.description,
        subtitle: e.entityName,
        timestamp: e.updatedAt || e.createdAt,
        value: e.amount,
        valueColor: e.type === 'receita' ? 'emerald' : 'rose',
      })),
      ...db.machineAllocations.slice(0, 2).map((a) => ({
        id: `act-${a.id}`,
        type: 'alocacao',
        title: `${a.machineCode} alocada em ${a.projectName}`,
        subtitle: a.activeOperator?.memberName || 'Sem operador designado',
        timestamp: a.allocatedAt,
      })),
    ]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 6);

    const now = new Date();
    const referenceMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    return HttpResponse.json({
      success: true,
      data: {
        period,
        referenceMonth,
        financial: {
          receitasRealizadas,
          despesasPagas,
          resultadoLiquido: receitasRealizadas - despesasPagas,
          prevReceitasRealizadas,
          prevDespesasPagas,
          receitasGrowth,
          despesasGrowth,
          hasPreviousData: inPrevPeriod.length > 0,
          hasReceitasPrevBase: prevReceitasRealizadas > 0,
          hasDespesasPrevBase: prevDespesasPagas > 0,
        },
        operations: {
          totalProjects,
          activeProjects,
          projectPct: totalProjects > 0 ? Math.round((activeProjects / totalProjects) * 100) : 0,
          totalMachines,
          operatingMachines: operating,
          machinePct: totalMachines > 0 ? Math.round((operating / totalMachines) * 100) : 0,
        },
        fleetAvailability: {
          total: totalMachines,
          operating,
          available,
          maintenance,
          reserved,
          inactive,
          operatingPct: totalMachines > 0 ? Math.round((operating / totalMachines) * 100) : 0,
          data: [
            { name: 'Operando', value: operating, color: '#000819' },
            { name: 'Disponível', value: available, color: '#354b60' },
            { name: 'Manutenção', value: maintenance, color: '#F59E0B' },
            { name: 'Reservada', value: reserved, color: '#7e878f' },
            { name: 'Inativa', value: inactive, color: '#b8c4cc' },
          ],
        },
        dailyEvolution,
        recentMaintenances,
        recentActivities,
      },
    });
  }),

  http.get('*/api/v1/dashboard/projects-profitability', ({ request }) => {
    const db = getDemoDb();
    const url = new URL(request.url);
    const year = url.searchParams.get('year') ? Number(url.searchParams.get('year')) : undefined;
    const month = url.searchParams.get('month') ? Number(url.searchParams.get('month')) : undefined;

    const entries = db.financialEntries.filter((e) => {
      if (e.status === 'cancelado') return false;
      if (year || month) {
        const [yStr, mStr] = (e.competencyDate || '').split('-');
        if (year && Number(yStr) !== year) return false;
        if (month && Number(mStr) !== month) return false;
      }
      return true;
    });

    const list: ProjectProfitabilityItemDTO[] = db.projects.map((p) => {
      const projEntries = entries.filter((e) => e.projectId === p.id);
      const recognizedRevenue = projEntries
        .filter((e) => e.type === 'receita')
        .reduce((acc, e) => acc + (Number(e.paidAmount) || Number(e.amount) || 0), 0);
      const linkedCosts = projEntries
        .filter((e) => e.type === 'despesa')
        .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
      const netResult = recognizedRevenue - linkedCosts;
      const marginPct = recognizedRevenue > 0 ? Number(((netResult / recognizedRevenue) * 100).toFixed(1)) : 0;

      return {
        id: p.id,
        code: p.code,
        name: p.name,
        client: p.clientName,
        status: p.status,
        contractValue: Number(p.contractValue) || 0,
        recognizedRevenue,
        linkedCosts,
        netResult,
        marginPct,
        shortName: p.name.length > 22 ? `${p.name.slice(0, 20)}…` : p.name,
      };
    });

    const totalContract = list.reduce((acc, i) => acc + i.contractValue, 0);
    const totalRevenue = list.reduce((acc, i) => acc + i.recognizedRevenue, 0);
    const totalCost = list.reduce((acc, i) => acc + i.linkedCosts, 0);
    const totalResult = totalRevenue - totalCost;
    const averageMarginPct = totalRevenue > 0 ? Number(((totalResult / totalRevenue) * 100).toFixed(1)) : 0;

    return HttpResponse.json({
      success: true,
      data: {
        list,
        totalContract,
        totalRevenue,
        totalCost,
        totalResult,
        averageMarginPct,
        count: list.length,
      },
    });
  }),
];
