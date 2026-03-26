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
import { useComplianceReportQuery } from '../hooks/queries/useAnalyticsQueries';
import {
  Shield,
  RefreshCw,
  Download,
  Phone,
  Mail,
  MessageSquare,
  CheckCircle2,
  XCircle,
  Percent
} from 'lucide-react';

type AnalysisType = 'call' | 'chat' | 'email';

interface CallComplianceReportProps {
  analysisType?: AnalysisType;
}

const CallComplianceReport: React.FC<CallComplianceReportProps> = ({ analysisType = 'call' }) => {
  const { theme } = useTheme();
  const isChat = analysisType === 'chat';
  const isEmail = analysisType === 'email';
  const itemPlural = isChat ? 'Chats' : isEmail ? 'Emails' : 'Calls';
  const [currentPage, setCurrentPage] = useState(1);

  const {
    dateRange,
    saveDateRange,
    getFormattedDates
  } = useDateRangeStorage({
    pageKey: `${analysisType}-compliance`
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

  const { data, error, isPending, isFetching, refetch } = useComplianceReportQuery(analysisType, {
    ...formattedRange,
    page: currentPage,
  });
  const callDetails = data?.callDetails ?? [];
  const totalcount = data?.pagination?.total ?? data?.complianceStats.total ?? 0;
  const complianceStats = data?.complianceStats ?? {
    total: 0,
    compliant: 0,
    nonCompliant: 0,
    complianceRate: 0,
  };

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
          High: { color: 'success', label: 'HIGH' },
          Medium: { color: 'warning', label: 'MEDIUM' },
          Low: { color: 'error', label: 'LOW' },
        };
        const { color, label } = config[quality as keyof typeof config] || { color: 'default', label: quality };
        return <Tag color={color}>{label}</Tag>;
      },
      filters: [
        { text: 'High', value: 'High' },
        { text: 'Medium', value: 'Medium' },
        { text: 'Low', value: 'Low' },
      ],
      onFilter: (value, record) => record.quality === value,
    },
    {
      title: 'Compliance Status',
      key: 'compliance',
      render: (_, record) => {
        const isCompliant = record.quality === 'High' || record.quality === 'Medium';
        return (
          <Tag 
            color={isCompliant ? 'success' : 'error'}
            icon={isCompliant ? <CheckCircle2 className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
          >
            {isCompliant ? 'Compliant' : 'Non-Compliant'}
          </Tag>
        );
      },
    },
    {
      title: 'Reason for Score',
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

  const complianceRate = complianceStats.total > 0 
    ? complianceStats.complianceRate.toFixed(1)
    : '0';

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={isChat ? <MessageSquare className="w-6 h-6 text-green-400" /> : isEmail ? <Mail className="w-6 h-6 text-green-400" /> : <Shield className="w-6 h-6 text-green-400" />}
        title={isChat ? 'Chat Compliance Report' : isEmail ? 'Email Compliance Report' : 'Call Compliance Report'}
        subtitle={`Monitor ${itemPlural.toLowerCase()} quality compliance and adherence to standards`}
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
                void ExportService.exportExcel(startDate, endDate, analysisType, { report: 'compliance' });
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
        <div className="glass-card analytics-card p-[22px] stat-glow-teal">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Total {itemPlural}</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-500/10">
              {isChat ? <MessageSquare className="w-4 h-4 text-primary-400" /> : isEmail ? <Mail className="w-4 h-4 text-primary-400" /> : <Phone className="w-4 h-4 text-primary-400" />}
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{complianceStats.total.toLocaleString()}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>{itemPlural} analyzed</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-green">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Compliant {itemPlural}</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{complianceStats.compliant.toLocaleString()}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Meeting standards</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-amber">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Compliance Rate</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
              <Percent className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{complianceRate}%</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Overall score</p>
        </div>
      </div>

      {/* Details Table */}
      <div className="glass-card analytics-card overflow-hidden">
        <div className={`px-6 py-5 border-b ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
              <Shield className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{isChat ? 'Chat Details' : isEmail ? 'Email Details' : 'Call Details'}</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Detailed compliance analysis</p>
            </div>
          </div>
        </div>

        {isPending && callDetails.length === 0 ? (
          <LoadingSpinner />
        ) : error ? (
          <div className={`px-6 py-10 text-center ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
            {error instanceof Error ? error.message : 'Unable to load compliance data.'}
          </div>
        ) : (
          <Table
            columns={columns}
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

export default CallComplianceReport;
