import React, { useMemo, useState } from 'react';
import { Table, Tag, Tooltip, Badge } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { CallDetail } from '../types/dashboard.types';
import { useDateRangeStorage } from '../hooks/useDateRangeStorage';
import dayjs from 'dayjs';
import LoadingSpinner from '../components/LoadingSpinner';
import { ExportService } from '../services/api/ExportService';
import DateFilter, { type DateRangeValue } from '../components/DateFilter';
import PageHeader from '../components/PageHeader';
import { useTheme } from '../context/ThemeContext';
import { useAnomalyReportQuery } from '../hooks/queries/useAnalyticsQueries';
import {
  AlertTriangle,
  RefreshCw,
  Download,
  AlertCircle,
  Bell,
  XCircle,
  Activity,
  Mail,
  MessageSquare
} from 'lucide-react';

type AnalysisType = 'call' | 'chat' | 'email';

interface AnomalyAlertReportProps {
  analysisType?: AnalysisType;
}

const AnomalyAlertReport: React.FC<AnomalyAlertReportProps> = ({ analysisType = 'call' }) => {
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
    pageKey: `${analysisType}-anomalies`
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

  const { data, error, isPending, isFetching, refetch } = useAnomalyReportQuery(analysisType, formattedRange);
  const callDetails = data?.allCallDetails ?? [];
  const anomalies = data?.anomalies ?? [];
  const urgentAlerts = data?.urgentAlerts ?? [];
  const pagedAnomalies = useMemo(() => {
    const pageSize = 10;
    const start = (currentPage - 1) * pageSize;
    return anomalies.slice(start, start + pageSize);
  }, [anomalies, currentPage]);

  const handleDateChange = (_startDate?: string, _endDate?: string, range?: DateRangeValue) => {
    if (range && range[0] && range[1]) {
      saveDateRange(range);
      setCurrentPage(1);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const columns: ColumnsType<CallDetail> = [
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
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-400/20 to-orange-500/20 
                        flex items-center justify-center text-xs font-semibold text-red-400">
            {name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <span className="font-medium text-white">{name}</span>
        </div>
      ),
    },
    {
      title: 'Anomaly Type',
      key: 'anomalyType',
      render: (_, record) => {
        const types: string[] = [];
        if (record.quality === 'Low') types.push('Low Quality');
        return (
          <div className="flex gap-2">
            {types.map((type, idx) => (
              <Tag color="error" key={idx} icon={<AlertTriangle className="w-3 h-3 mr-1" />}>
                {type}
              </Tag>
            ))}
          </div>
        );
      },
    },
    {
      title: 'Quality',
      dataIndex: 'quality',
      key: 'quality',
      render: (quality: string) => {
        const config = {
          High: { color: 'success', label: 'HIGH' },
          Medium: { color: 'warning', label: 'MEDIUM' },
          Low: { color: 'error', label: 'LOW' },
        };
        const { color, label } = config[quality as keyof typeof config] || { color: 'error', label: quality };
        return <Tag color={color}>{label}</Tag>;
      },
    },
    {
      title: 'Reason',
      dataIndex: 'reasonForScore',
      key: 'reasonForScore',
      render: (reason: string | number) => {
        if (typeof reason === 'string') {
          return (
            <Tooltip title={reason}>
              <span className="text-dark-300 text-sm">
                {reason.length > 50 ? `${reason.substring(0, 47)}...` : reason}
              </span>
            </Tooltip>
          );
        }
        return <span className="text-dark-500">N/A</span>;
      },
    },
    {
      title: isChat ? 'Conversation Length' : isEmail ? 'Message Length' : 'Call Duration',
      dataIndex: 'callDuration',
      key: 'callDuration',
      render: (duration: number) => (
        <span className="text-dark-300">{duration ? `${duration}s` : 'N/A'}</span>
      ),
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
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={isChat ? <MessageSquare className="w-6 h-6 text-red-400" /> : isEmail ? <Mail className="w-6 h-6 text-red-400" /> : <AlertTriangle className="w-6 h-6 text-red-400" />}
        title={isChat ? 'Chat Anomaly & Alert Report' : isEmail ? 'Email Anomaly & Alert Report' : 'Anomaly & Alert Report'}
        subtitle={`Monitor and respond to quality anomalies and alerts across ${itemPlural.toLowerCase()}`}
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
                void ExportService.exportExcel(startDate, endDate, analysisType, { report: 'anomalies' });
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card analytics-card p-[22px] stat-glow-red">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Total Anomalies</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-500/10">
              <AlertCircle className="w-4 h-4 text-red-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{anomalies.length}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Detected issues</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-amber">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Urgent Alerts</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
              <Bell className="w-4 h-4 text-amber-400 animate-pulse" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{urgentAlerts.length}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Require immediate attention</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-teal">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Detection Rate</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-500/10">
              <Activity className="w-4 h-4 text-primary-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
            {callDetails.length > 0 
              ? `${Math.round((anomalies.length / callDetails.length) * 100)}%`
              : '0%'}
          </p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Of total {itemPlural.toLowerCase()}</p>
        </div>
      </div>

      {/* Urgent Alerts Section */}
      {urgentAlerts.length > 0 && (
        <div className="glass-card analytics-card overflow-hidden border-l-4 border-red-500">
          <div className={`px-6 py-5 border-b ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 animate-pulse">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h2 className={`text-lg font-semibold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                  Urgent Alerts
                  <Badge count={urgentAlerts.length} className="ml-2" />
                </h2>
                <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Require immediate attention</p>
              </div>
            </div>
          </div>
          
          <div className="p-4 space-y-3">
            {urgentAlerts.map((alert) => (
              <div 
                key={alert.transcriptionId}
                className="analytics-action-item flex items-start gap-4 p-4 rounded-xl border-red-500/20 hover:bg-red-500/10"
              >
                <div className="p-2 rounded-lg bg-red-500/10">
                  <XCircle className="w-5 h-5 text-red-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium truncate ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                    Low Quality {itemLabel}: {alert.itemName || alert.audioFileName}
                  </p>
                  <p className={theme === 'dark' ? 'text-sm text-dark-400 mt-1' : 'text-sm text-dark-500 mt-1'}>
                    Agent: {alert.agentName} | Reason: {typeof alert.reasonForScore === 'string' ? alert.reasonForScore : 'N/A'}
                  </p>
                </div>
                <span className={`text-xs whitespace-nowrap ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
                  {alert.createdAt ? dayjs(alert.createdAt).format('HH:mm') : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Anomalous Items Table */}
      <div className="glass-card analytics-card overflow-hidden">
        <div className={`px-6 py-5 border-b ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
              <AlertCircle className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                {isChat ? 'Anomalous Chats' : isEmail ? 'Anomalous Emails' : 'Anomalous Calls'}
                <Badge count={anomalies.length} className="ml-2" />
              </h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>All detected {itemPlural.toLowerCase()} anomalies</p>
            </div>
          </div>
        </div>

        {isPending && anomalies.length === 0 ? (
          <LoadingSpinner />
        ) : error ? (
          <div className={`px-6 py-10 text-center ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
            {error instanceof Error ? error.message : 'Unable to load anomaly data.'}
          </div>
        ) : (
          <Table
            columns={columns}
            dataSource={pagedAnomalies}
            rowKey="transcriptionId"
            loading={isFetching}
            pagination={{
              current: currentPage,
              pageSize: 10,
              total: anomalies.length,
              onChange: handlePageChange,
              showTotal: (total, range) => (
                <span className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>
                  {range[0]}-{range[1]} of {total} anomalies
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

export default AnomalyAlertReport;
