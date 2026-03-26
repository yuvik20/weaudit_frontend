import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, BarChart, Bar, Legend } from 'recharts';
import dayjs from 'dayjs';
import { BarChart3, ChevronDown, Download, FileSpreadsheet, Mail, RefreshCw } from 'lucide-react';
import { message } from 'antd';
import { useDateRangeStorage } from '../hooks/useDateRangeStorage';
import DateFilter from '../components/DateFilter';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';
import { useTheme } from '../context/ThemeContext';
import { useChannelAnalyticsQuery } from '../hooks/queries/useAnalyticsQueries';
import { ExportService } from '../services/api/ExportService';

const EmailAnalyticsPage: React.FC = () => {
  const { theme } = useTheme();
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const { dateRange, saveDateRange } = useDateRangeStorage({ pageKey: 'email-analytics' });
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

  const { data, error, isPending, isFetching, refetch } = useChannelAnalyticsQuery('email', formattedRange);
  const weeklyData = data?.weeklyData ?? [];
  const sentimentData = data?.sentimentTrend ?? [];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleDateRangeChange = (startDate?: string, endDate?: string) => {
    if (startDate && endDate) {
      saveDateRange([dayjs(startDate), dayjs(endDate)]);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportMenuOpen(false);

    try {
      await ExportService.exportExcel(formattedRange.startDate, formattedRange.endDate, 'email');
      message.success('Email Excel export downloaded successfully');
    } catch (err) {
      message.error(`Export failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setExporting(false);
    }
  };

  const qualityChartData = useMemo(
    () =>
      weeklyData.map((item) => ({
        date: item.week,
        high: item.highQualityCalls,
        medium: item.mediumQualityCalls,
        low: item.lowQualityCalls,
      })),
    [weeklyData]
  );

  if (isPending && !weeklyData.length) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[480px]">
        <div className="glass-card p-8 text-center max-w-xl">
          <h2 className={`text-2xl font-semibold mb-3 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Email analytics unavailable</h2>
          <p className={theme === 'dark' ? 'text-dark-400 mb-6' : 'text-dark-500 mb-6'}>
            {error instanceof Error ? error.message : 'Failed to load email analytics'}
          </p>
          <button
            className="btn-primary inline-flex items-center gap-2"
            onClick={() => {
              void refetch();
            }}
          >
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
        icon={<BarChart3 className="w-6 h-6 text-primary-400" />}
        title="Email Analytics"
        subtitle="Compare quality and sentiment trends across email interactions."
        actions={
          <>
            <DateFilter
              selectedRange={dateRange}
              onApply={handleDateRangeChange}
              loading={isFetching}
              buttonText="Apply"
            />
            <div className="relative" ref={exportMenuRef}>
              <button
                className="btn-secondary inline-flex items-center gap-2"
                onClick={() => setExportMenuOpen((open) => !open)}
                disabled={exporting}
              >
                <Download className="w-4 h-4" />
                Export
                <ChevronDown className={`w-4 h-4 transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`} />
              </button>
              {exportMenuOpen && (
                <div className="theme-premium-menu absolute right-0 mt-2 w-52 rounded-2xl p-2 z-30">
                  <button className="theme-premium-menu-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl theme-text-primary" onClick={() => void handleExport()}>
                    <FileSpreadsheet className="w-4 h-4 text-green-400" />
                    <span>Export (Excel)</span>
                  </button>
                </div>
              )}
            </div>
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

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/10">
              <Mail className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Quality distribution over time</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>
                Compare high, medium, and low quality email outcomes
              </p>
            </div>
          </div>
          <div className="analytics-chart-surface p-4">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={qualityChartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="high" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="medium" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="low" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/10">
              <BarChart3 className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Sentiment trend</h2>
              <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>
                Positive, neutral, and negative email sentiment movement
              </p>
            </div>
          </div>
          <div className="analytics-chart-surface p-4">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sentimentData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.12} />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="positive" stroke="#10b981" strokeWidth={2} />
                  <Line type="monotone" dataKey="neutral" stroke="#f59e0b" strokeWidth={2} />
                  <Line type="monotone" dataKey="negative" stroke="#ef4444" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailAnalyticsPage;
