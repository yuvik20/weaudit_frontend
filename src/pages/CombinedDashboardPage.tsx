import React, { useMemo } from 'react';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle,
  Mail,
  MessageSquare,
  Percent,
  Phone,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DateFilter from '../components/DateFilter';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';
import { useTheme } from '../context/ThemeContext';
import { useDateRangeStorage } from '../hooks/useDateRangeStorage';
import { useCallDashboardQuery, useChannelAnalyticsQuery, useChannelDashboardQuery } from '../hooks/queries/useAnalyticsQueries';
import CallQualityChart from '../components/CallQualityChart';

type ChannelSummary = {
  key: 'call' | 'chat' | 'email';
  title: string;
  total: number;
  high: number;
  medium: number;
  low: number;
  accent: string;
  icon: React.ReactNode;
  linkTo: string;
  description: string;
};

type MergedWeek = {
  week: string;
  totalCalls: number;
  highQualityCalls: number;
  mediumQualityCalls: number;
  lowQualityCalls: number;
};

type MergedSentimentWeek = {
  date: string;
  positive: number;
  neutral: number;
  negative: number;
};

const formatCompact = (value: number) => Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value);

const PremiumTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="theme-tooltip-card p-4 min-w-[180px]">
      <p className="theme-text-primary mb-2 font-semibold">{label}</p>
      <div className="space-y-1.5">
        {payload.map((entry: any) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="theme-text-secondary text-sm">{entry.name}</span>
            </div>
            <span className="theme-text-primary text-sm font-medium">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const SummaryCard: React.FC<ChannelSummary & { totalPortfolio: number }> = ({
  title,
  total,
  high,
  medium,
  low,
  accent,
  icon,
  linkTo,
  description,
  totalPortfolio,
}) => {
  const share = totalPortfolio > 0 ? (total / totalPortfolio) * 100 : 0;

  return (
    <Link to={linkTo} className="glass-card analytics-card p-6 block hover:-translate-y-1 transition-all duration-300 group">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <p className="analytics-card-label mb-2">{title}</p>
          <p className="analytics-card-value">{formatCompact(total)}</p>
          <p className="analytics-card-description mt-2">{description}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent} shadow-lg`}>
          {icon}
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="theme-text-secondary">Portfolio contribution</span>
          <span className="theme-text-primary font-semibold">{share.toFixed(1)}%</span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-surface-muted)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(share, 100)}%`,
              background: 'linear-gradient(90deg, rgba(20,184,166,0.95), rgba(168,85,247,0.95))',
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-sm">
        <div className="theme-panel px-3 py-2">
          <div className="text-green-400 font-semibold">{high}</div>
          <div className="theme-text-secondary text-xs">High</div>
        </div>
        <div className="theme-panel px-3 py-2">
          <div className="text-amber-400 font-semibold">{medium}</div>
          <div className="theme-text-secondary text-xs">Medium</div>
        </div>
        <div className="theme-panel px-3 py-2">
          <div className="text-red-400 font-semibold">{low}</div>
          <div className="theme-text-secondary text-xs">Low</div>
        </div>
      </div>

      <div className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary-400 group-hover:translate-x-0.5 transition-transform">
        Open dashboard
        <ArrowRight className="w-4 h-4" />
      </div>
    </Link>
  );
};

const CombinedDashboardPage: React.FC = () => {
  const { theme } = useTheme();
  const { dateRange, saveDateRange } = useDateRangeStorage({ pageKey: 'combined-dashboard' });
  const formattedRange = useMemo(() => {
    if (dateRange && dateRange[0] && dateRange[1]) {
      return {
        startDate: dateRange[0].format('YYYY-MM-DD'),
        endDate: dateRange[1].format('YYYY-MM-DD'),
      };
    }

    return {
      startDate: undefined,
      endDate: undefined,
    };
  }, [dateRange]);

  const callQuery = useChannelDashboardQuery('call', formattedRange);
  const chatQuery = useChannelDashboardQuery('chat', formattedRange);
  const emailQuery = useChannelDashboardQuery('email', formattedRange);
  const callInsightsQuery = useCallDashboardQuery(formattedRange);
  const chatInsightsQuery = useChannelAnalyticsQuery('chat', formattedRange);
  const emailInsightsQuery = useChannelAnalyticsQuery('email', formattedRange);

  const isPending = callQuery.isPending || chatQuery.isPending || emailQuery.isPending;
  const isFetching =
    callQuery.isFetching ||
    chatQuery.isFetching ||
    emailQuery.isFetching ||
    callInsightsQuery.isFetching ||
    chatInsightsQuery.isFetching ||
    emailInsightsQuery.isFetching;
  const error =
    callQuery.error ||
    chatQuery.error ||
    emailQuery.error ||
    callInsightsQuery.error ||
    chatInsightsQuery.error ||
    emailInsightsQuery.error;

  const totals = useMemo(() => {
    const channels = [callQuery.data?.stats, chatQuery.data?.stats, emailQuery.data?.stats].filter(Boolean);
    return channels.reduce(
      (acc, stats) => ({
        totalCalls: acc.totalCalls + (stats?.totalCalls || 0),
        highQualityCalls: acc.highQualityCalls + (stats?.highQualityCalls || 0),
        mediumQualityCalls: acc.mediumQualityCalls + (stats?.mediumQualityCalls || 0),
        lowQualityCalls: acc.lowQualityCalls + (stats?.lowQualityCalls || 0),
      }),
      { totalCalls: 0, highQualityCalls: 0, mediumQualityCalls: 0, lowQualityCalls: 0 }
    );
  }, [callQuery.data?.stats, chatQuery.data?.stats, emailQuery.data?.stats]);

  const mergedWeeklyData = useMemo<MergedWeek[]>(() => {
    const map = new Map<string, MergedWeek>();
    const datasets = [
      callQuery.data?.weeklyData ?? [],
      chatQuery.data?.weeklyData ?? [],
      emailQuery.data?.weeklyData ?? [],
    ];

    datasets.forEach((items) => {
      items.forEach((item) => {
        const existing = map.get(item.week) ?? {
          week: item.week,
          totalCalls: 0,
          highQualityCalls: 0,
          mediumQualityCalls: 0,
          lowQualityCalls: 0,
        };

        existing.totalCalls += item.totalCalls || 0;
        existing.highQualityCalls += item.highQualityCalls || 0;
        existing.mediumQualityCalls += item.mediumQualityCalls || 0;
        existing.lowQualityCalls += item.lowQualityCalls || 0;
        map.set(item.week, existing);
      });
    });

    return Array.from(map.values()).sort((left, right) => dayjs(left.week).valueOf() - dayjs(right.week).valueOf());
  }, [callQuery.data?.weeklyData, chatQuery.data?.weeklyData, emailQuery.data?.weeklyData]);

  const qualityScore = totals.totalCalls > 0 ? Math.round((totals.highQualityCalls / totals.totalCalls) * 100) : 0;
  const reviewRate = totals.totalCalls > 0 ? Math.round(((totals.mediumQualityCalls + totals.lowQualityCalls) / totals.totalCalls) * 100) : 0;
  const dailyAverage = mergedWeeklyData.length > 0 ? Math.round(totals.totalCalls / mergedWeeklyData.length) : 0;

  const channelCards = useMemo<ChannelSummary[]>(() => [
    {
      key: 'call',
      title: 'Call Analysis',
      total: callQuery.data?.stats.totalCalls ?? 0,
      high: callQuery.data?.stats.highQualityCalls ?? 0,
      medium: callQuery.data?.stats.mediumQualityCalls ?? 0,
      low: callQuery.data?.stats.lowQualityCalls ?? 0,
      accent: 'bg-primary-500/10',
      icon: <Phone className="w-5 h-5 text-primary-400" />,
      linkTo: '/call/dashboard',
      description: 'Recording quality, talk-over, silence, and review detail.',
    },
    {
      key: 'chat',
      title: 'Chat Analysis',
      total: chatQuery.data?.stats.totalCalls ?? 0,
      high: chatQuery.data?.stats.highQualityCalls ?? 0,
      medium: chatQuery.data?.stats.mediumQualityCalls ?? 0,
      low: chatQuery.data?.stats.lowQualityCalls ?? 0,
      accent: 'bg-cyan-500/10',
      icon: <MessageSquare className="w-5 h-5 text-cyan-400" />,
      linkTo: '/chat/dashboard',
      description: 'Conversation quality trends across classified chat sessions.',
    },
    {
      key: 'email',
      title: 'Email Analysis',
      total: emailQuery.data?.stats.totalCalls ?? 0,
      high: emailQuery.data?.stats.highQualityCalls ?? 0,
      medium: emailQuery.data?.stats.mediumQualityCalls ?? 0,
      low: emailQuery.data?.stats.lowQualityCalls ?? 0,
      accent: 'bg-emerald-500/10',
      icon: <Mail className="w-5 h-5 text-emerald-400" />,
      linkTo: '/email/dashboard',
      description: 'Structured message quality and sentiment overview.',
    },
  ], [callQuery.data?.stats, chatQuery.data?.stats, emailQuery.data?.stats]);

  const channelMix = useMemo(
    () => channelCards.map((item) => ({
      name: item.title.replace(' Analysis', ''),
      value: item.total,
      color:
        item.key === 'call'
          ? '#14b8a6'
          : item.key === 'chat'
            ? '#06b6d4'
            : '#10b981',
    })),
    [channelCards]
  );

  const mergedSentimentData = useMemo<MergedSentimentWeek[]>(() => {
    const map = new Map<string, MergedSentimentWeek>();
    const datasets = [
      callInsightsQuery.data?.sentimentTrend ?? [],
      chatInsightsQuery.data?.sentimentTrend ?? [],
      emailInsightsQuery.data?.sentimentTrend ?? [],
    ];

    datasets.forEach((items) => {
      items.forEach((item) => {
        const existing = map.get(item.date) ?? { date: item.date, positive: 0, neutral: 0, negative: 0 };
        existing.positive += item.positive || 0;
        existing.neutral += item.neutral || 0;
        existing.negative += item.negative || 0;
        map.set(item.date, existing);
      });
    });

    return Array.from(map.values()).sort((left, right) => dayjs(left.date).valueOf() - dayjs(right.date).valueOf());
  }, [callInsightsQuery.data?.sentimentTrend, chatInsightsQuery.data?.sentimentTrend, emailInsightsQuery.data?.sentimentTrend]);

  const sentimentTotals = useMemo(() => {
    return mergedSentimentData.reduce(
      (acc, item) => ({
        positive: acc.positive + item.positive,
        neutral: acc.neutral + item.neutral,
        negative: acc.negative + item.negative,
      }),
      { positive: 0, neutral: 0, negative: 0 }
    );
  }, [mergedSentimentData]);

  const sentimentHealth = useMemo(() => {
    const totalSentiment = sentimentTotals.positive + sentimentTotals.neutral + sentimentTotals.negative;
    return totalSentiment > 0 ? Math.round((sentimentTotals.positive / totalSentiment) * 100) : 0;
  }, [sentimentTotals]);

  const handleRefresh = () => {
    void Promise.all([
      callQuery.refetch(),
      chatQuery.refetch(),
      emailQuery.refetch(),
      callInsightsQuery.refetch(),
      chatInsightsQuery.refetch(),
      emailInsightsQuery.refetch(),
    ]);
  };

  if (isPending && totals.totalCalls === 0) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[480px]">
        <div className="glass-card p-8 max-w-xl text-center">
          <h2 className={`text-2xl font-semibold mb-3 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Dashboard unavailable</h2>
          <p className={theme === 'dark' ? 'text-dark-400 mb-6' : 'text-dark-500 mb-6'}>
            {error instanceof Error ? error.message : 'Unable to load combined analytics right now.'}
          </p>
          <button className="btn-primary inline-flex items-center gap-2" onClick={handleRefresh}>
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<Sparkles className="w-6 h-6 text-primary-400" />}
        title="Unified Analysis Dashboard"
        subtitle="Monitor call, chat, and email quality from a single overview."
        actions={
          <>
            <DateFilter
              selectedRange={dateRange}
              onApply={(startDate?: string, endDate?: string) => {
                if (startDate && endDate) {
                  saveDateRange([dayjs(startDate), dayjs(endDate)]);
                }
              }}
              loading={isFetching}
              buttonText="Apply"
            />
            <button className="btn-secondary inline-flex items-center gap-2" onClick={handleRefresh} disabled={isFetching}>
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </>
        }
      />

      <div className="glass-card overflow-hidden relative group">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.24),transparent_32%),radial-gradient(circle_at_bottom_right,rgba(168,85,247,0.22),transparent_28%),linear-gradient(135deg,rgba(15,23,42,0.18),transparent)] pointer-events-none transition-transform duration-700 group-hover:scale-[1.02]" />
        <div className="absolute inset-y-0 right-[16%] w-px bg-gradient-to-b from-transparent via-white/10 to-transparent hidden xl:block" />
        <div className="relative grid grid-cols-1 xl:grid-cols-[1.45fr_0.85fr] gap-6 p-6 lg:p-7">
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 mb-4">
                  <Sparkles className="w-3.5 h-3.5 text-primary-400" />
                  <span className="analytics-card-label uppercase tracking-[0.22em]">Executive Overview</span>
                </div>
                <h2 className={`text-3xl md:text-4xl font-semibold leading-tight ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                  Premium cross-channel visibility
                </h2>
                <p className={`mt-3 max-w-2xl text-sm md:text-base ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                  A single flagship dashboard for calls, chats, and emails with portfolio health, quality distribution,
                  and channel contribution in one place.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="theme-panel p-5 border border-white/5 transition-all duration-300 hover:-translate-y-1 hover:border-primary-500/20">
                <div className="flex items-center justify-between mb-4">
                  <span className="analytics-card-label">Portfolio Volume</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/10">
                    <Activity className="w-5 h-5 text-primary-400" />
                  </div>
                </div>
                <p className={`text-3xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{formatCompact(totals.totalCalls)}</p>
                <p className="analytics-card-description mt-2">Total interactions in the selected range</p>
              </div>
              <div className="theme-panel p-5 border border-white/5 transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/20">
                <div className="flex items-center justify-between mb-4">
                  <span className="analytics-card-label">Quality Score</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
                    <Target className="w-5 h-5 text-amber-400" />
                  </div>
                </div>
                <p className={`text-3xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{qualityScore}%</p>
                <p className="analytics-card-description mt-2">High-quality share across the portfolio</p>
              </div>
              <div className="theme-panel p-5 border border-white/5 transition-all duration-300 hover:-translate-y-1 hover:border-accent-500/20">
                <div className="flex items-center justify-between mb-4">
                  <span className="analytics-card-label">Needs Review</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
                    <Percent className="w-5 h-5 text-accent-400" />
                  </div>
                </div>
                <p className={`text-3xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{reviewRate}%</p>
                <p className="analytics-card-description mt-2">Medium and low quality interactions combined</p>
              </div>
              <div className="theme-panel p-5 border border-white/5 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-500/20">
                <div className="flex items-center justify-between mb-4">
                  <span className="analytics-card-label">Daily Average</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
                    <TrendingUp className="w-5 h-5 text-cyan-400" />
                  </div>
                </div>
                <p className={`text-3xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{dailyAverage}</p>
                <p className="analytics-card-description mt-2">Average interactions per active data point</p>
              </div>
            </div>
          </div>

          <div className="theme-panel p-5 border border-white/5 transition-all duration-300 hover:border-accent-500/20">
            <div className="flex items-start gap-3 mb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
                <Sparkles className="w-5 h-5 text-accent-400" />
              </div>
              <div>
                <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Quality Mix</h3>
                <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>
                  Portfolio-wide quality distribution
                </p>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={[
                      { name: 'High', value: totals.highQualityCalls, color: '#10b981' },
                      { name: 'Medium', value: totals.mediumQualityCalls, color: '#f59e0b' },
                      { name: 'Low', value: totals.lowQualityCalls, color: '#ef4444' },
                    ].filter((item) => item.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={86}
                    paddingAngle={4}
                  >
                    {[
                      { name: 'High', value: totals.highQualityCalls, color: '#10b981' },
                      { name: 'Medium', value: totals.mediumQualityCalls, color: '#f59e0b' },
                      { name: 'Low', value: totals.lowQualityCalls, color: '#ef4444' },
                    ]
                      .filter((item) => item.value > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.color} strokeWidth={0} />
                      ))}
                  </Pie>
                  <Tooltip content={<PremiumTooltip />} />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-3">
              <div className="theme-panel px-3 py-3">
                <div className="text-green-400 font-semibold">{formatCompact(totals.highQualityCalls)}</div>
                <div className="theme-text-secondary text-xs mt-1">High</div>
              </div>
              <div className="theme-panel px-3 py-3">
                <div className="text-amber-400 font-semibold">{formatCompact(totals.mediumQualityCalls)}</div>
                <div className="theme-text-secondary text-xs mt-1">Medium</div>
              </div>
              <div className="theme-panel px-3 py-3">
                <div className="text-red-400 font-semibold">{formatCompact(totals.lowQualityCalls)}</div>
                <div className="theme-text-secondary text-xs mt-1">Low</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="glass-card analytics-card p-6 stat-glow-teal">
          <p className="analytics-card-label mb-2">Total Interactions</p>
          <p className="analytics-card-value">{totals.totalCalls}</p>
          <p className="analytics-card-description mt-3">Combined volume across calls, chats, and emails.</p>
        </div>
        <div className="glass-card analytics-card p-6 stat-glow-green">
          <p className="analytics-card-label mb-2">High Quality</p>
          <p className="analytics-card-value text-green-400">{totals.highQualityCalls}</p>
          <p className="analytics-card-description mt-3">Interactions with strong quality outcomes.</p>
        </div>
        <div className="glass-card analytics-card p-6 stat-glow-amber">
          <p className="analytics-card-label mb-2">Medium Quality</p>
          <p className="analytics-card-value text-amber-400">{totals.mediumQualityCalls}</p>
          <p className="analytics-card-description mt-3">Interactions needing moderate review.</p>
        </div>
        <div className="glass-card analytics-card p-6 stat-glow-red">
          <p className="analytics-card-label mb-2">Low Quality</p>
          <p className="analytics-card-value text-red-400">{totals.lowQualityCalls}</p>
          <p className="analytics-card-description mt-3">Interactions with the highest review priority.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/10">
              <TrendingUp className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Cross-Channel Quality Trends</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>
                Premium breakdown of aggregated interaction quality over time
              </p>
            </div>
          </div>
          <div className="analytics-chart-surface p-4">
            <CallQualityChart data={mergedWeeklyData} />
          </div>
        </div>

        <div className="glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
              <Activity className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Channel Mix</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>
                Relative interaction volume by channel
              </p>
            </div>
          </div>

          <div className="analytics-chart-surface p-4 mb-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelMix} layout="vertical" margin={{ top: 8, right: 12, left: 12, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" horizontal={false} />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} width={70} />
                  <Tooltip content={<PremiumTooltip />} />
                  <Bar dataKey="value" radius={[0, 10, 10, 0]}>
                    {channelMix.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-3">
            {channelCards.map((channel) => {
              const pct = totals.totalCalls > 0 ? (channel.total / totals.totalCalls) * 100 : 0;
              return (
                <div key={channel.key} className="theme-panel px-4 py-3">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      {channel.icon}
                      <span className="theme-text-primary text-sm font-medium">{channel.title}</span>
                    </div>
                    <span className="theme-text-secondary text-xs">{pct.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-surface-muted)' }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: channelMix.find((item) => item.name === channel.title.replace(' Analysis', ''))?.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6">
        <div className="glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10">
              <Activity className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Executive Sentiment Pulse</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>
                Positive, neutral, and negative movement across all monitored channels
              </p>
            </div>
          </div>

          {mergedSentimentData.length === 0 ? (
            <div className="analytics-chart-surface flex items-center justify-center h-72">
              <p className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>No sentiment pulse data available</p>
            </div>
          ) : (
            <div className="analytics-chart-surface p-4">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={mergedSentimentData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }}
                      tickFormatter={(value) => {
                        const parsed = dayjs(value);
                        return parsed.isValid() ? parsed.format('DD MMM') : String(value);
                      }}
                    />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} />
                    <Tooltip content={<PremiumTooltip />} />
                    <Line type="monotone" dataKey="positive" name="Positive" stroke="#10b981" strokeWidth={3} dot={false} />
                    <Line type="monotone" dataKey="neutral" name="Neutral" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="negative" name="Negative" stroke="#ef4444" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>

        <div className="glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/10">
              <Target className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Sentiment Health</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>
                A quick executive readout of customer tone
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="theme-panel p-5 border border-white/5 transition-all duration-300 hover:-translate-y-1 hover:border-green-500/20">
              <div className="flex items-center justify-between mb-3">
                <span className="analytics-card-label">Positive Health</span>
                <span className="text-green-400 text-sm font-semibold">{sentimentHealth}%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden mb-3" style={{ backgroundColor: 'var(--color-surface-muted)' }}>
                <div className="h-full rounded-full bg-gradient-to-r from-green-400 via-primary-400 to-cyan-400" style={{ width: `${Math.min(sentimentHealth, 100)}%` }} />
              </div>
              <p className="analytics-card-description">Share of positive sentiment across all captured interactions.</p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="theme-panel p-4 transition-all duration-300 hover:-translate-y-1">
                <div className="text-green-400 font-semibold text-lg">{formatCompact(sentimentTotals.positive)}</div>
                <div className="theme-text-secondary text-xs mt-1">Positive</div>
              </div>
              <div className="theme-panel p-4 transition-all duration-300 hover:-translate-y-1">
                <div className="text-amber-400 font-semibold text-lg">{formatCompact(sentimentTotals.neutral)}</div>
                <div className="theme-text-secondary text-xs mt-1">Neutral</div>
              </div>
              <div className="theme-panel p-4 transition-all duration-300 hover:-translate-y-1">
                <div className="text-red-400 font-semibold text-lg">{formatCompact(sentimentTotals.negative)}</div>
                <div className="theme-text-secondary text-xs mt-1">Negative</div>
              </div>
            </div>

            <div className="theme-panel p-4 border border-white/5">
              <p className="theme-text-primary text-sm font-medium mb-1">Executive takeaway</p>
              <p className="theme-text-secondary text-sm leading-relaxed">
                {sentimentHealth >= 55
                  ? 'Customer tone is trending positively across the portfolio.'
                  : sentimentHealth >= 35
                    ? 'Customer sentiment is balanced, with room to improve consistency.'
                    : 'Customer sentiment is under pressure and should be reviewed closely.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {channelCards.map((channel) => (
          <SummaryCard {...channel} totalPortfolio={totals.totalCalls} />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card analytics-card p-[22px] border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="analytics-card-label mb-2">High Quality Portfolio</p>
              <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{totals.highQualityCalls}</p>
              <p className="text-green-400 text-sm mt-1.5">{qualityScore}% of total interactions</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10">
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </div>
        </div>

        <div className="glass-card analytics-card p-[22px] border-l-4 border-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="analytics-card-label mb-2">Watchlist Volume</p>
              <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{totals.mediumQualityCalls}</p>
              <p className="text-amber-400 text-sm mt-1.5">
                {totals.totalCalls > 0 ? ((totals.mediumQualityCalls / totals.totalCalls) * 100).toFixed(1) : '0.0'}% medium quality
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <AlertTriangle className="w-8 h-8 text-amber-400" />
            </div>
          </div>
        </div>

        <div className="glass-card analytics-card p-[22px] border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="analytics-card-label mb-2">Priority Reviews</p>
              <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{totals.lowQualityCalls}</p>
              <p className="text-red-400 text-sm mt-1.5">
                {totals.totalCalls > 0 ? ((totals.lowQualityCalls / totals.totalCalls) * 100).toFixed(1) : '0.0'}% low quality
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10">
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card analytics-card p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Next Actions</h2>
            <p className={theme === 'dark' ? 'text-sm text-dark-400 mt-1.5' : 'text-sm text-dark-500 mt-1.5'}>
              Jump directly into the detailed dashboards and review queues.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Link to="/call/dashboard" className="analytics-action-item flex items-center justify-between rounded-xl px-4 py-3">
            <div>
              <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Open call dashboard</p>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Inspect recordings, exports, and reports.</p>
            </div>
            <ArrowRight className="w-4 h-4 text-primary-400" />
          </Link>
          <Link to="/chat/dashboard" className="analytics-action-item flex items-center justify-between rounded-xl px-4 py-3">
            <div>
              <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Open chat dashboard</p>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Review classified chat conversations.</p>
            </div>
            <ArrowRight className="w-4 h-4 text-cyan-400" />
          </Link>
          <Link to="/email/dashboard" className="analytics-action-item flex items-center justify-between rounded-xl px-4 py-3">
            <div>
              <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Open email dashboard</p>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Track email quality and sentiment trends.</p>
            </div>
            <ArrowRight className="w-4 h-4 text-emerald-400" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CombinedDashboardPage;
