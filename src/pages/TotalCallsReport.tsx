import React, { useMemo, useState } from 'react';
import { Table, Tag, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { CallDetail } from '../types/dashboard.types';
import { useDateRangeStorage } from '../hooks/useDateRangeStorage';
import dayjs from 'dayjs';
import LoadingSpinner from '../components/LoadingSpinner';
import { ExportService } from '../services/api/ExportService';
import DateFilter, { type DateRangeValue } from '../components/DateFilter';
import PageHeader from '../components/PageHeader';
import { useTheme } from '../context/ThemeContext';
import { usePaginatedCallDetailsQuery } from '../hooks/queries/useAnalyticsQueries';
import {
  FileText,
  RefreshCw,
  Download,
  Phone,
  Mail,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  XCircle
} from 'lucide-react';

type AnalysisType = 'call' | 'chat' | 'email';

interface TotalCallsReportProps {
  analysisType?: AnalysisType;
}

const TotalCallsReport: React.FC<TotalCallsReportProps> = ({ analysisType = 'call' }) => {
  const { theme } = useTheme();
  const isChat = analysisType === 'chat';
  const isEmail = analysisType === 'email';
  const itemLabel = isChat ? 'Chat' : isEmail ? 'Email' : 'Call';
  const itemPlural = isChat ? 'Chats' : isEmail ? 'Emails' : 'Calls';
  const [currentPage, setCurrentPage] = useState(1);

  const {
    dateRange,
    saveDateRange,
    getFormattedDates
  } = useDateRangeStorage({
    pageKey: `${analysisType}-total-calls`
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

  const { data, error, isPending, isFetching, refetch } = usePaginatedCallDetailsQuery(analysisType, {
    ...formattedRange,
    page: currentPage,
  });
  const callDetails = data?.callDetails ?? [];
  const callStats = data?.callStats ?? {
    totalCalls: 0,
    highQualityCalls: 0,
    mediumQualityCalls: 0,
    lowQualityCalls: 0,
    totalCallsChange: '',
    highQualityChange: '',
    mediumQualityChange: '',
    lowQualityChange: '',
  };
  const totalcount = data?.pagination?.total ?? callStats.totalCalls;

  const handleDateChange = (_startDate?: string, _endDate?: string, range?: DateRangeValue) => {
    if (range && range[0] && range[1]) {
      saveDateRange(range);
      setCurrentPage(1);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const callDetailsColumns: ColumnsType<CallDetail> = [
    {
      title: isChat ? 'Chat Title' : isEmail ? 'Email Subject' : 'Audio File',
      dataIndex: 'itemName',
      key: 'itemName',
      className: 'premium-table-primary-column',
      fixed: 'left',
      render: (_: string, record) => {
        const text = record.itemName || record.audioFileName;
        return (
        <Tooltip title={text}>
          <span className="font-mono text-sm text-primary-400">
            {text.length > 25 ? `${text.substring(0, 22)}...` : text}
          </span>
        </Tooltip>
      );},
      sorter: (a, b) => (a.itemName || a.audioFileName).localeCompare(b.itemName || b.audioFileName),
    },
    {
      title: 'Agent Name',
      dataIndex: 'agentName',
      key: 'agentName',
      sorter: (a, b) => a.agentName.localeCompare(b.agentName),
      render: (name: string) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-400/20 to-accent-500/20 
                        flex items-center justify-center text-xs font-semibold text-primary-400">
            {name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <span className="font-medium text-white">{name}</span>
        </div>
      ),
    },
    {
      title: 'Quality',
      dataIndex: 'quality',
      key: 'quality',
      render: (quality: string) => {
        const config = {
          high: { color: 'success', label: 'HIGH' },
          medium: { color: 'warning', label: 'MEDIUM' },
          low: { color: 'error', label: 'LOW' },
        };
        const { color, label } = config[quality as keyof typeof config] || config.low;
        return <Tag color={color}>{label}</Tag>;
      },
      filters: [
        { text: 'High', value: 'high' },
        { text: 'Medium', value: 'medium' },
        { text: 'Low', value: 'low' },
      ],
      onFilter: (value, record) => record.quality.toLowerCase() === value,
    },
    {
      title: isChat ? 'Conversation Length' : isEmail ? 'Message Length' : 'Call Duration',
      dataIndex: 'callDuration',
      key: 'callDuration',
      render: (duration: number) => (
        <span className="text-dark-300">{duration ? `${duration}s` : 'N/A'}</span>
      ),
      sorter: (a, b) => (a.callDuration || 0) - (b.callDuration || 0),
    },
    {
      title: 'Created At',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => (
        <span className="text-dark-400 text-sm">
          {date ? dayjs(date).format('YYYY-MM-DD HH:mm') : 'N/A'}
        </span>
      ),
      sorter: (a, b) => {
        if (!a.createdAt) return 1;
        if (!b.createdAt) return -1;
        return dayjs(a.createdAt).unix() - dayjs(b.createdAt).unix();
      },
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={isChat ? <MessageSquare className="w-6 h-6 text-primary-400" /> : isEmail ? <Mail className="w-6 h-6 text-primary-400" /> : <FileText className="w-6 h-6 text-primary-400" />}
        title={`Total ${itemPlural} Audited Report`}
        subtitle={`Comprehensive overview of all audited ${itemPlural.toLowerCase()}`}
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
                void ExportService.exportExcel(startDate, endDate, analysisType, { report: 'call_details' });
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

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-card analytics-card p-[22px] stat-glow-teal">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Total {itemPlural}</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-500/10">
              {isChat ? <MessageSquare className="w-4 h-4 text-primary-400" /> : isEmail ? <Mail className="w-4 h-4 text-primary-400" /> : <Phone className="w-4 h-4 text-primary-400" />}
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{callStats.totalCalls.toLocaleString()}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>All audited {itemPlural.toLowerCase()}</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-green">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>High Quality</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{callStats.highQualityCalls.toLocaleString()}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
            {callStats.totalCalls > 0 
              ? `${Math.round((callStats.highQualityCalls / callStats.totalCalls) * 100)}% of total`
              : '0% of total'}
          </p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-amber">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Medium Quality</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
              <AlertCircle className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{callStats.mediumQualityCalls.toLocaleString()}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
            {callStats.totalCalls > 0 
              ? `${Math.round((callStats.mediumQualityCalls / callStats.totalCalls) * 100)}% of total`
              : '0% of total'}
          </p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-red">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Low Quality</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-500/10">
              <XCircle className="w-4 h-4 text-red-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{callStats.lowQualityCalls.toLocaleString()}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
            {callStats.totalCalls > 0 
              ? `${Math.round((callStats.lowQualityCalls / callStats.totalCalls) * 100)}% of total`
              : '0% of total'}
          </p>
        </div>
      </div>

      {/* Details Table */}
      <div className="glass-card analytics-card overflow-hidden">
        <div className={`px-6 py-5 border-b ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
              <FileText className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{itemLabel} Details</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>{totalcount.toLocaleString()} total records</p>
            </div>
          </div>
        </div>

        {isPending && callDetails.length === 0 ? (
          <LoadingSpinner />
        ) : error ? (
          <div className={`px-6 py-10 text-center ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
            {error instanceof Error ? error.message : 'Unable to load report details.'}
          </div>
        ) : (
          <Table
            columns={callDetailsColumns}
            dataSource={callDetails}
            rowKey="transcriptionId"
            loading={isFetching}
            pagination={{
              current: currentPage,
              pageSize: 10,
              total: totalcount,
              onChange: handlePageChange,
              showTotal: (total, range) => (
                <span className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>
                  {range[0]}-{range[1]} of {total} {itemPlural.toLowerCase()}
                </span>
              ),
            }}
            scroll={{ x: 'max-content' }}
            className="premium-table"
          />
        )}
      </div>
    </div>
  );
};

export default TotalCallsReport;
