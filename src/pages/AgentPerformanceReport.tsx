import React, { useMemo } from 'react';
import { Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useDateRangeStorage } from '../hooks/useDateRangeStorage';
import dayjs from 'dayjs';
import LoadingSpinner from '../components/LoadingSpinner';
import { ExportService } from '../services/api/ExportService';
import DateFilter, { type DateRangeValue } from '../components/DateFilter';
import PageHeader from '../components/PageHeader';
import { useTheme } from '../context/ThemeContext';
import {
  useAgentPerformanceReportQuery,
  type AgentCallDetail,
  type AgentPerformanceRecord,
} from '../hooks/queries/useAnalyticsQueries';
import {
  TrendingUp,
  RefreshCw,
  Download,
  Users,
  Phone,
  Mail,
  MessageSquare,
  BarChart3,
  Award
} from 'lucide-react';

type AnalysisType = 'call' | 'chat' | 'email';

interface AgentPerformanceReportProps {
  analysisType?: AnalysisType;
}

const AgentPerformanceReport: React.FC<AgentPerformanceReportProps> = ({ analysisType = 'call' }) => {
  const { theme } = useTheme();
  const isChat = analysisType === 'chat';
  const isEmail = analysisType === 'email';
  const itemPlural = isChat ? 'Chats' : isEmail ? 'Emails' : 'Calls';

  const {
    dateRange,
    saveDateRange,
    getFormattedDates
  } = useDateRangeStorage({
    pageKey: `${analysisType}-agent-performance`
  });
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

  const { data, error, isPending, isFetching, refetch } = useAgentPerformanceReportQuery(analysisType, formattedRange);
  const agents = data?.agents ?? [];
  const agentCalls = data?.agentCalls ?? {};

  const handleDateChange = (_startDate?: string, _endDate?: string, range?: DateRangeValue) => {
    if (range && range[0] && range[1]) {
      saveDateRange(range);
    }
  };

  const columns: ColumnsType<AgentPerformanceRecord> = [
    {
      title: 'Agent',
      dataIndex: 'agent_name',
      key: 'agent_name',
      sorter: (a, b) => a.agent_name.localeCompare(b.agent_name),
      render: (name: string) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400/20 to-accent-500/20 
                        flex items-center justify-center text-sm font-semibold text-primary-400">
            {name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <span className="font-medium text-white">{name}</span>
        </div>
      ),
    },
    {
      title: `Total ${itemPlural}`,
      dataIndex: 'total_calls',
      key: 'total_calls',
      sorter: (a, b) => a.total_calls - b.total_calls,
      render: (value: number) => (
        <span className="font-semibold text-white">{value}</span>
      ),
    },
    {
      title: 'Avg Sentiment',
      dataIndex: 'avg_sentiment',
      key: 'avg_sentiment',
      render: (value: number) => (
        <span className="text-dark-300">{value ? `${value.toFixed(1)}%` : 'N/A'}</span>
      ),
    },
    {
      title: 'Avg Silence Time',
      dataIndex: 'avg_silence_time',
      key: 'avg_silence_time',
      render: (value: number) => (
        <span className="text-dark-300">{value ? `${value}s` : 'N/A'}</span>
      ),
    },
    {
      title: 'Avg Talk-Over %',
      dataIndex: 'avg_talk_over',
      key: 'avg_talk_over',
      render: (value: number) => (
        <span className="text-dark-300">{value ? `${value.toFixed(1)}%` : 'N/A'}</span>
      ),
    },
  ];

  const expandedRowRender = (record: AgentPerformanceRecord) => {
    const calls = agentCalls[record.agent_name] || [];
    
    const callColumns: ColumnsType<AgentCallDetail> = [
      {
        title: isChat ? 'Chat Title' : isEmail ? 'Email Subject' : 'Audio File',
        dataIndex: 'audioFileName',
        key: 'audioFileName',
        className: 'premium-table-primary-column',
        render: (text: string) => (
          <Tooltip title={text}>
            <span className="font-mono text-sm text-primary-400">
              {text.length > 25 ? `${text.substring(0, 22)}...` : text}
            </span>
          </Tooltip>
        ),
      },
      {
        title: 'Quality',
        dataIndex: 'quality',
        key: 'quality',
        render: (quality: string) => {
          const color = quality === 'high' ? 'success' : quality === 'medium' ? 'warning' : 'error';
          return <Tag color={color}>{quality.toUpperCase()}</Tag>;
        },
      },
      {
        title: 'Duration',
        dataIndex: 'callDuration',
        key: 'callDuration',
        render: (duration: number) => (
          <span className="text-dark-300">{duration ? `${duration}s` : 'N/A'}</span>
        ),
      },
      {
        title: 'Sentiment',
        dataIndex: 'sentiment_label',
        key: 'sentiment_label',
        render: (label: string, record: AgentCallDetail) => {
          if (record.sentiment_score !== undefined) {
            const color = label === 'positive' ? 'success' : label === 'negative' ? 'error' : 'default';
            return <Tag color={color}>{label} ({record.sentiment_score}%)</Tag>;
          }
          return <span className="text-dark-400">N/A</span>;
        },
      },
      {
        title: 'Date',
        dataIndex: 'createdAt',
        key: 'createdAt',
        render: (date: string) => (
          <span className="text-dark-400 text-sm">
            {date ? dayjs(date).format('YYYY-MM-DD HH:mm') : 'N/A'}
          </span>
        ),
      },
    ];

    return (
      <Table
        columns={callColumns}
        dataSource={calls}
        rowKey="transcriptionId"
        pagination={false}
        size="small"
        className="premium-table"
      />
    );
  };

  // Calculate summary stats
  const totalAgents = agents.length;
  const totalCalls = agents.reduce((acc, a) => acc + a.total_calls, 0);
  const avgCallsPerAgent = totalAgents > 0 ? Math.round(totalCalls / totalAgents) : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<TrendingUp className="w-6 h-6 text-primary-400" />}
        title={isChat ? 'Chat Agent Performance Report' : isEmail ? 'Email Agent Performance Report' : 'Agent Performance Report'}
        subtitle={`Monitor individual agent performance metrics and trends across ${itemPlural.toLowerCase()}`}
        actions={
          <>
            <DateFilter
              selectedRange={dateRange}
              onApply={handleDateChange}
              loading={isFetching}
            />

            <button
              className="btn-secondary flex items-center gap-2 px-4 py-2.5"
              type="button"
              onClick={() => {
                const { startDate, endDate } = getFormattedDates();
                void ExportService.exportExcel(startDate, endDate, analysisType, { report: 'agent_performance' });
              }}
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <button
              onClick={() => void refetch()}
              disabled={isFetching}
              className="p-2.5 rounded-xl bg-dark-800/50 border border-white/5 text-dark-400 
                       hover:text-white hover:bg-dark-700/50 hover:border-white/10
                       transition-all duration-300"
            >
              <RefreshCw className={`w-5 h-5 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
          </>
        }
      />

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card analytics-card p-[22px] stat-glow-teal">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Total Agents</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-500/10">
              <Users className="w-4 h-4 text-primary-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{totalAgents}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Active team members</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-green">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Total {itemPlural}</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
              {isChat ? <MessageSquare className="w-4 h-4 text-green-400" /> : isEmail ? <Mail className="w-4 h-4 text-green-400" /> : <Phone className="w-4 h-4 text-green-400" />}
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{totalCalls}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>In selected period</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-amber">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Avg Per Agent</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
              <BarChart3 className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{avgCallsPerAgent}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>{itemPlural.toLowerCase()} per agent</p>
        </div>
      </div>

      {/* Performance Table */}
      <div className="glass-card analytics-card overflow-hidden">
        <div className={`px-6 py-5 border-b ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
              <Award className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Performance Overview</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Detailed metrics for each agent</p>
            </div>
          </div>
        </div>

        {isPending && agents.length === 0 ? (
          <LoadingSpinner />
        ) : error ? (
          <div className={`px-6 py-10 text-center ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
            {error instanceof Error ? error.message : 'Unable to load agent performance data.'}
          </div>
        ) : (
          <Table
            columns={columns}
            dataSource={agents}
            rowKey="agent_name"
            loading={isFetching}
            pagination={{ pageSize: 10 }}
            expandable={{ expandedRowRender }}
            scroll={{ x: 'max-content' }}
            className="premium-table"
          />
        )}
      </div>
    </div>
  );
};

export default AgentPerformanceReport;
