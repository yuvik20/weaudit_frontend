import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, RefreshCw, ArrowRight, CheckCircle2, AlertCircle, XCircle, Activity } from 'lucide-react';
import dayjs from 'dayjs';
import { useDateRangeStorage } from '../hooks/useDateRangeStorage';
import DateFilter from '../components/DateFilter';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';
import ChannelInsightsSection from '../components/ChannelInsightsSection';
import { useTheme } from '../context/ThemeContext';
import { useChannelAnalyticsQuery, useChannelDashboardQuery } from '../hooks/queries/useAnalyticsQueries';

const StatCard: React.FC<{
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  accent: string;
}> = ({ title, value, subtitle, icon, accent }) => {
  const { theme } = useTheme();

  return (
    <div className="glass-card analytics-card px-6 py-[22px]">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>{title}</p>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>{icon}</div>
      </div>
      <p className={`analytics-card-description ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>{subtitle}</p>
    </div>
  );
};

const ChatDashboardPage: React.FC = () => {
  const { theme } = useTheme();
  const { dateRange, saveDateRange } = useDateRangeStorage({ pageKey: 'chat-dashboard' });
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

  const { data, error, isPending, isFetching, refetch } = useChannelDashboardQuery('chat', formattedRange);
  const analyticsQuery = useChannelAnalyticsQuery('chat', formattedRange);
  const stats = data?.stats ?? null;
  const weeklyData = data?.weeklyData ?? [];
  const sentimentTrend = analyticsQuery.data?.sentimentTrend ?? [];

  const handleDateRangeChange = (startDate?: string, endDate?: string) => {
    if (startDate && endDate) {
      saveDateRange([dayjs(startDate), dayjs(endDate)]);
    }
  };

  if (isPending && !stats) {
    return <LoadingSpinner />;
  }

  if (error || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[480px]">
        <div className="glass-card p-8 max-w-lg text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-5">
            <Activity className="w-8 h-8 text-red-400" />
          </div>
          <h2 className={`text-2xl font-semibold mb-3 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Chat dashboard unavailable</h2>
          <p className={theme === 'dark' ? 'text-dark-400 mb-6' : 'text-dark-500 mb-6'}>
            {error instanceof Error ? error.message : 'Unable to load chat analytics right now.'}
          </p>
          <button className="btn-primary inline-flex items-center gap-2" onClick={() => {
            void refetch();
          }}>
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
        icon={<MessageSquare className="w-6 h-6 text-cyan-400" />}
        title="Chat Analysis Dashboard"
        subtitle="Track classified chat conversations separately from calls."
        actions={
          <>
            <DateFilter
              selectedRange={dateRange}
              onApply={handleDateRangeChange}
              loading={isFetching}
              buttonText="Apply"
            />
            <button
              className="btn-secondary inline-flex items-center gap-2"
              onClick={() => {
                void refetch();
              }}
              disabled={isFetching}
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          title="Total Chats"
          value={stats.totalCalls}
          subtitle="Classified chat conversations"
          icon={<MessageSquare className="w-5 h-5 text-cyan-400" />}
          accent="bg-cyan-500/10"
        />
        <StatCard
          title="High Quality"
          value={stats.highQualityCalls}
          subtitle="Chats with strong quality signals"
          icon={<CheckCircle2 className="w-5 h-5 text-green-400" />}
          accent="bg-green-500/10"
        />
        <StatCard
          title="Medium Quality"
          value={stats.mediumQualityCalls}
          subtitle="Chats requiring moderate review"
          icon={<AlertCircle className="w-5 h-5 text-amber-400" />}
          accent="bg-amber-500/10"
        />
        <StatCard
          title="Low Quality"
          value={stats.lowQualityCalls}
          subtitle="Chats with potential issues"
          icon={<XCircle className="w-5 h-5 text-red-400" />}
          accent="bg-red-500/10"
        />
      </div>

      <ChannelInsightsSection
        title="Chat Intelligence Overview"
        subtitle="Premium visual reporting for chat quality, distribution, and sentiment."
        weeklyData={weeklyData}
        sentimentTrend={sentimentTrend}
        stats={stats}
        accentColor="#06b6d4"
        accentSoftClass="bg-cyan-500/10"
        icon={<MessageSquare className="w-5 h-5 text-cyan-400" />}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="glass-card analytics-card p-[22px]">
          <div className="mb-5">
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Next actions</h2>
            <p className={theme === 'dark' ? 'text-sm text-dark-400 mt-1.5' : 'text-sm text-dark-500 mt-1.5'}>
              Continue common chat workflow actions from one place
            </p>
          </div>
          <div className="space-y-3">
            <Link to="/chat/upload" className="analytics-action-item flex items-center justify-between rounded-xl px-4 py-3">
              <div>
                <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Submit new chats</p>
                <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Paste transcript text or upload `.txt`, `.csv`, `.json`.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-cyan-400" />
            </Link>
            <Link to="/chat/details" className="analytics-action-item flex items-center justify-between rounded-xl px-4 py-3">
              <div>
                <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Review classified chats</p>
                <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Open transcripts, diarization, and quality outcomes.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-cyan-400" />
            </Link>
            <Link to="/chat/analytics" className="analytics-action-item flex items-center justify-between rounded-xl px-4 py-3">
              <div>
                <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Explore analytics</p>
                <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Inspect chat quality and sentiment trends.</p>
              </div>
              <ArrowRight className="w-4 h-4 text-cyan-400" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatDashboardPage;
