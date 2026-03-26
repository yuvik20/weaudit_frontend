import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import { AnalyticsService } from '../../services/api/AnalyticsService';
import type { AnalysisType, CallDetail, CallStats, QualityTrendData, WeeklyData } from '../../types/dashboard.types';

type DateRangeParams = {
  startDate?: string;
  endDate?: string;
  search?: string;
};

type ChannelType = 'call' | 'chat' | 'email';

type AnalyticsGraphData = {
  totalCalls: number;
  highQualityCalls: number;
  mediumQualityCalls: number;
  lowQualityCalls: number;
  timeSeriesData?: {
    totalCalls: Array<{ date: string; value: number }>;
    highQualityCalls: Array<{ date: string; value: number }>;
    mediumQualityCalls: Array<{ date: string; value: number }>;
    lowQualityCalls: Array<{ date: string; value: number }>;
  };
};

export type CallDashboardData = {
  callStats: CallStats;
  analyticsGraphData: AnalyticsGraphData | null;
  weeklyData: WeeklyData[];
  qualityTrends: QualityTrendData[];
  sentimentTrend: Array<{ date: string; positive: number; negative: number; neutral: number }>;
};

export type ChannelDashboardData = {
  stats: CallStats;
  weeklyData: WeeklyData[];
};

export type ChannelAnalyticsData = {
  weeklyData: WeeklyData[];
  sentimentTrend: Array<{ date: string; positive: number; negative: number; neutral: number }>;
};

export type PaginatedCallDetailsData = {
  callDetails: (CallDetail & { audioBlobUrl?: string })[];
  pagination: {
    currentPage: number;
    totalPages: number;
    total: number;
    perPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  } | null;
  callStats: CallStats;
};

export type ComplianceReportData = PaginatedCallDetailsData & {
  complianceStats: {
    total: number;
    compliant: number;
    nonCompliant: number;
    complianceRate: number;
  };
};

export type AgentPerformanceRecord = {
  agent_name: string;
  total_calls: number;
  avg_sentiment: number;
  avg_silence_time: number;
  avg_talk_over: number;
};

export type AgentCallDetail = {
  transcriptionId: number;
  audioFileName: string;
  quality: string;
  callDuration: number;
  createdAt: string;
  sentiment_score?: number;
  sentiment_label?: string;
  total_silence_time?: number;
  talk_over_percentage?: number;
  audioUrl?: string;
};

export type AgentPerformanceReportData = {
  agents: AgentPerformanceRecord[];
  agentCalls: Record<string, AgentCallDetail[]>;
};

export type AnomalyReportData = {
  allCallDetails: (CallDetail & { audioBlobUrl?: string })[];
  anomalies: (CallDetail & { audioBlobUrl?: string })[];
  urgentAlerts: (CallDetail & { audioBlobUrl?: string })[];
};

const cacheKeyPart = (value?: string) => value ?? 'all';
const normalizeQuality = (quality?: string) => quality?.toLowerCase() ?? '';
const average = (values: number[]) =>
  values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

function useAnalyticsQueryGuard() {
  const { token, tenant, isReady } = useAuth();
  const location = useLocation();

  return {
    enabled: isReady && Boolean(token && tenant?.id && tenant?.slug),
    tenantId: tenant?.id ?? 0,
    routePath: location.pathname,
  };
}

async function fetchCallDashboardData({ startDate, endDate }: DateRangeParams): Promise<CallDashboardData> {
  const [statsResponse, analyticsGraphResponse, weeklyResponse, trendsResponse, sentimentResponse] = await Promise.all([
    AnalyticsService.getCallStats(startDate, endDate),
    AnalyticsService.getAnalyticsGraph(startDate, endDate),
    AnalyticsService.getWeeklyData(startDate, endDate),
    AnalyticsService.getQualityTrends(startDate, endDate),
    AnalyticsService.getSentimentTrend(startDate, endDate),
  ]);

  if (!statsResponse.success || !statsResponse.data) {
    throw new Error(statsResponse.message || 'Failed to fetch call stats');
  }

  if (!trendsResponse.success || !trendsResponse.data) {
    throw new Error(trendsResponse.message || 'Failed to fetch quality trends');
  }

  return {
    callStats: statsResponse.data.callStats,
    analyticsGraphData: analyticsGraphResponse.success && analyticsGraphResponse.data ? analyticsGraphResponse.data : null,
    weeklyData: weeklyResponse,
    qualityTrends: trendsResponse.data.qualityTrends,
    sentimentTrend: sentimentResponse.success && sentimentResponse.data ? sentimentResponse.data : [],
  };
}

async function fetchChannelDashboardData(
  analysisType: ChannelType,
  { startDate, endDate }: DateRangeParams
): Promise<ChannelDashboardData> {
  const [statsResponse, weeklyResponse] = await Promise.all([
    AnalyticsService.getCallStats(startDate, endDate, analysisType),
    AnalyticsService.getWeeklyData(startDate, endDate, analysisType),
  ]);

  if (!statsResponse.success || !statsResponse.data) {
    throw new Error(statsResponse.message || `Failed to fetch ${analysisType} stats`);
  }

  return {
    stats: statsResponse.data.callStats,
    weeklyData: weeklyResponse,
  };
}

async function fetchChannelAnalyticsData(
  analysisType: ChannelType,
  { startDate, endDate }: DateRangeParams
): Promise<ChannelAnalyticsData> {
  const [weeklyResponse, sentimentResponse] = await Promise.all([
    AnalyticsService.getWeeklyData(startDate, endDate, analysisType),
    AnalyticsService.getSentimentTrend(startDate, endDate, analysisType),
  ]);

  return {
    weeklyData: weeklyResponse,
    sentimentTrend: sentimentResponse.success && sentimentResponse.data ? sentimentResponse.data : [],
  };
}

async function fetchPaginatedCallDetailsData(
  analysisType: AnalysisType,
  { startDate, endDate, search, page }: DateRangeParams & { page: number }
): Promise<PaginatedCallDetailsData> {
  const [detailsResponse, statsResponse] = await Promise.all([
    AnalyticsService.getCallDetails(page, startDate, endDate, search, analysisType),
    AnalyticsService.getCallStats(startDate, endDate, analysisType),
  ]);

  if (!detailsResponse.success || !detailsResponse.data) {
    throw new Error(detailsResponse.message || `Failed to fetch ${analysisType} details`);
  }

  if (!statsResponse.success || !statsResponse.data) {
    throw new Error(statsResponse.message || `Failed to fetch ${analysisType} stats`);
  }

  return {
    callDetails: detailsResponse.data.callDetails,
    pagination: detailsResponse.data.pagination ?? null,
    callStats: statsResponse.data.callStats,
  };
}

async function fetchComplianceReportData(
  analysisType: AnalysisType,
  { startDate, endDate, page }: DateRangeParams & { page: number }
): Promise<ComplianceReportData> {
  const result = await fetchPaginatedCallDetailsData(analysisType, { startDate, endDate, page });
  const compliant = result.callStats.highQualityCalls + result.callStats.mediumQualityCalls;
  const nonCompliant = result.callStats.lowQualityCalls;
  const total = result.callStats.totalCalls;

  return {
    ...result,
    complianceStats: {
      total,
      compliant,
      nonCompliant,
      complianceRate: total > 0 ? (compliant / total) * 100 : 0,
    },
  };
}

async function fetchAgentPerformanceReportData(
  analysisType: AnalysisType,
  { startDate, endDate }: DateRangeParams
): Promise<AgentPerformanceReportData> {
  const allCallDetails = await AnalyticsService.getAllCallDetails(startDate, endDate, undefined, analysisType);
  const agentMap: Record<string, (CallDetail & { audioBlobUrl?: string })[]> = {};

  allCallDetails.forEach((call) => {
    const agentName = call.agentName || 'Unknown';
    if (!agentMap[agentName]) {
      agentMap[agentName] = [];
    }
    agentMap[agentName].push(call);
  });

  const agentCalls: Record<string, AgentCallDetail[]> = {};
  const agents = Object.entries(agentMap)
    .map(([agentName, calls]) => {
      agentCalls[agentName] = calls.map((call) => ({
        transcriptionId: call.transcriptionId,
        audioFileName: call.itemName || call.audioFileName,
        quality: String(call.quality || 'N/A'),
        callDuration: call.callDuration ?? 0,
        createdAt: call.createdAt ?? '',
        sentiment_score: typeof call.sentimentScore === 'number' ? call.sentimentScore : undefined,
        sentiment_label: call.sentimentLabel ?? undefined,
        total_silence_time: typeof call.silenceTime === 'number' ? call.silenceTime : undefined,
        talk_over_percentage: typeof call.talkOverPercentage === 'number' ? call.talkOverPercentage : undefined,
        audioUrl: call.audioUrl,
      }));

      const sentimentValues = calls
        .map((call) => call.sentimentScore)
        .filter((value): value is number => typeof value === 'number');
      const silenceValues = calls
        .map((call) => call.silenceTime)
        .filter((value): value is number => typeof value === 'number');
      const talkOverValues = calls
        .map((call) => call.talkOverPercentage)
        .filter((value): value is number => typeof value === 'number');

      return {
        agent_name: agentName,
        total_calls: calls.length,
        avg_sentiment: average(sentimentValues),
        avg_silence_time: average(silenceValues),
        avg_talk_over: average(talkOverValues),
      };
    })
    .sort((left, right) => right.total_calls - left.total_calls || left.agent_name.localeCompare(right.agent_name));

  return {
    agents,
    agentCalls,
  };
}

async function fetchAnomalyReportData(
  analysisType: AnalysisType,
  { startDate, endDate }: DateRangeParams
): Promise<AnomalyReportData> {
  const allCallDetails = await AnalyticsService.getAllCallDetails(startDate, endDate, undefined, analysisType);
  const anomalies = allCallDetails.filter((call) => normalizeQuality(call.quality) === 'low');

  return {
    allCallDetails,
    anomalies,
    urgentAlerts: anomalies.slice(0, 5),
  };
}

export function useCallDashboardQuery(params: DateRangeParams) {
  const { enabled, tenantId, routePath } = useAnalyticsQueryGuard();

  const query = useQuery({
    queryKey: ['dashboard', tenantId, routePath, 'call', cacheKeyPart(params.startDate), cacheKeyPart(params.endDate)],
    queryFn: () => fetchCallDashboardData(params),
    placeholderData: (previousData) => previousData,
    enabled,
    retry: 1,
    retryDelay: 1000,
  });

  return {
    ...query,
    isPending: query.isPending || (query.isFetching && !query.data),
  };
}

export function useChannelDashboardQuery(analysisType: ChannelType, params: DateRangeParams) {
  const { enabled, tenantId, routePath } = useAnalyticsQueryGuard();

  const query = useQuery({
    queryKey: ['dashboard', tenantId, routePath, analysisType, cacheKeyPart(params.startDate), cacheKeyPart(params.endDate)],
    queryFn: () => fetchChannelDashboardData(analysisType, params),
    placeholderData: (previousData) => previousData,
    enabled,
    retry: 1,
    retryDelay: 1000,
  });

  return {
    ...query,
    isPending: query.isPending || (query.isFetching && !query.data),
  };
}

export function useChannelAnalyticsQuery(analysisType: ChannelType, params: DateRangeParams) {
  const { enabled, tenantId, routePath } = useAnalyticsQueryGuard();

  const query = useQuery({
    queryKey: ['analytics', tenantId, routePath, analysisType, cacheKeyPart(params.startDate), cacheKeyPart(params.endDate)],
    queryFn: () => fetchChannelAnalyticsData(analysisType, params),
    placeholderData: (previousData) => previousData,
    enabled,
    retry: 1,
    retryDelay: 1000,
  });

  return {
    ...query,
    isPending: query.isPending || (query.isFetching && !query.data),
  };
}

export function usePaginatedCallDetailsQuery(
  analysisType: AnalysisType,
  params: DateRangeParams & { page: number }
) {
  const { enabled, tenantId, routePath } = useAnalyticsQueryGuard();

  const query = useQuery({
    queryKey: [
      'details',
      tenantId,
      routePath,
      analysisType,
      params.page,
      cacheKeyPart(params.startDate),
      cacheKeyPart(params.endDate),
      cacheKeyPart(params.search),
    ],
    queryFn: () => fetchPaginatedCallDetailsData(analysisType, params),
    placeholderData: (previousData) => previousData,
    enabled,
    retry: 1,
    retryDelay: 1000,
  });

  return {
    ...query,
    isPending: query.isPending || (query.isFetching && !query.data),
  };
}

export function useComplianceReportQuery(
  analysisType: AnalysisType,
  params: DateRangeParams & { page: number }
) {
  const { enabled, tenantId, routePath } = useAnalyticsQueryGuard();

  const query = useQuery({
    queryKey: [
      'compliance',
      tenantId,
      routePath,
      analysisType,
      params.page,
      cacheKeyPart(params.startDate),
      cacheKeyPart(params.endDate),
    ],
    queryFn: () => fetchComplianceReportData(analysisType, params),
    placeholderData: (previousData) => previousData,
    enabled,
    retry: 1,
    retryDelay: 1000,
  });

  return {
    ...query,
    isPending: query.isPending || (query.isFetching && !query.data),
  };
}

export function useAgentPerformanceReportQuery(analysisType: AnalysisType, params: DateRangeParams) {
  const { enabled, tenantId, routePath } = useAnalyticsQueryGuard();

  const query = useQuery({
    queryKey: ['agent-performance', tenantId, routePath, analysisType, cacheKeyPart(params.startDate), cacheKeyPart(params.endDate)],
    queryFn: () => fetchAgentPerformanceReportData(analysisType, params),
    placeholderData: (previousData) => previousData,
    enabled,
    retry: 1,
    retryDelay: 1000,
  });

  return {
    ...query,
    isPending: query.isPending || (query.isFetching && !query.data),
  };
}

export function useAnomalyReportQuery(analysisType: AnalysisType, params: DateRangeParams) {
  const { enabled, tenantId, routePath } = useAnalyticsQueryGuard();

  const query = useQuery({
    queryKey: ['anomalies', tenantId, routePath, analysisType, cacheKeyPart(params.startDate), cacheKeyPart(params.endDate)],
    queryFn: () => fetchAnomalyReportData(analysisType, params),
    placeholderData: (previousData) => previousData,
    enabled,
    retry: 1,
    retryDelay: 1000,
  });

  return {
    ...query,
    isPending: query.isPending || (query.isFetching && !query.data),
  };
}
