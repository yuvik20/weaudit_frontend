import React, { useEffect, useMemo, useRef, useState } from "react";
import type { WeeklyData } from '../types/dashboard.types';
import { ExportService } from '../services/api/ExportService';
import LoadingSpinner from '../components/LoadingSpinner';
import StatsSection from '../components/StatsSection';
import { useDateRangeStorage } from "../hooks/useDateRangeStorage";
import { useTheme } from '../context/ThemeContext';
import { message } from 'antd';
import QualityTrendsTable from "../components/QualityTrendsTable";
import CallQualityChart from "../components/CallQualityChart";
import DateFilter from '../components/DateFilter';
import PageHeader from '../components/PageHeader';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { useCallDashboardQuery } from '../hooks/queries/useAnalyticsQueries';
import { 
  Download, 
  RefreshCw, 
  Activity, 
  FileSpreadsheet, 
  ChevronDown,
  Phone,
  ArrowRight,
  BarChart3,
  TrendingUp,
  PieChart,
  Target,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Percent
} from 'lucide-react';
import {
  PieChart as RechartsPie,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';

const QualityPieChart: React.FC<{ data: WeeklyData[]; theme: 'light' | 'dark' }> = ({ data, theme }) => {
  const totalHigh = data.reduce((sum, d) => sum + (d.highQualityCalls || 0), 0);
  const totalMedium = data.reduce((sum, d) => sum + (d.mediumQualityCalls || 0), 0);
  const totalLow = data.reduce((sum, d) => sum + (d.lowQualityCalls || 0), 0);
  const total = totalHigh + totalMedium + totalLow;

  const pieData = [
    { name: 'High Quality', value: totalHigh, color: '#10b981' },
    { name: 'Medium Quality', value: totalMedium, color: '#f59e0b' },
    { name: 'Low Quality', value: totalLow, color: '#ef4444' },
  ].filter((item) => item.value > 0);

  if (pieData.length === 0 || total === 0) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-center">
          <PieChart className={`w-12 h-12 mx-auto mb-2 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-300'}`} />
          <p className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>No quality data</p>
        </div>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      const percentage = ((point.value / total) * 100).toFixed(1);

      return (
        <div className={`backdrop-blur-md rounded-xl p-3 shadow-2xl border ${
          theme === 'dark' ? 'bg-dark-800/95 border-white/10' : 'bg-white/95 border-black/10'
        }`}>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: point.color }} />
            <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{point.name}</span>
          </div>
          <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
            {point.value} calls ({percentage}%)
          </p>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPie>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            innerRadius={45}
            outerRadius={70}
            paddingAngle={3}
            dataKey="value"
          >
            {pieData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
        </RechartsPie>
      </ResponsiveContainer>
      <div className="flex justify-center gap-4 -mt-2">
        {pieData.map((entry, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className={`text-xs ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>{entry.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const CallQualityDashboard: React.FC = () => {
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();

  const { 
    dateRange, 
    saveDateRange
  } = useDateRangeStorage({
    pageKey: 'call-quality-dashboard'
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

  const {
    data,
    error,
    isPending,
    isFetching,
    refetch,
  } = useCallDashboardQuery(formattedRange);

  const callStats = data?.callStats ?? null;
  const analyticsGraphData = data?.analyticsGraphData ?? null;
  const weeklyData = data?.weeklyData ?? [];
  const qualityTrends = data?.qualityTrends ?? [];
  const sentimentTrend = data?.sentimentTrend ?? [];

  // Close export menu when clicking outside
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

  const handleRetry = () => {
    void refetch();
  };

  const handleExport = async () => {
    setExporting(true);
    setExportMenuOpen(false);

    try {
      await ExportService.exportExcel(formattedRange.startDate, formattedRange.endDate);
      message.success('Excel export downloaded successfully');
    } catch (err) {
      message.error(`Export failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setExporting(false);
    }
  };

  if (isPending && !callStats) {
    return <LoadingSpinner />;
  }

  const analyticsSummary = useMemo(() => {
    if (!weeklyData || weeklyData.length === 0) {
      return {
        avgCalls: 0,
        qualityScore: 0,
        dataPoints: 0,
        totalHigh: 0,
        totalMedium: 0,
        totalLow: 0,
        totalCalls: 0,
      };
    }

    const totalHigh = weeklyData.reduce((sum, d) => sum + (d.highQualityCalls || 0), 0);
    const totalMedium = weeklyData.reduce((sum, d) => sum + (d.mediumQualityCalls || 0), 0);
    const totalLow = weeklyData.reduce((sum, d) => sum + (d.lowQualityCalls || 0), 0);
    const totalCalls = totalHigh + totalMedium + totalLow;

    return {
      avgCalls: weeklyData.length > 0 ? Math.round(totalCalls / weeklyData.length) : 0,
      qualityScore: totalCalls > 0 ? Math.round((totalHigh / totalCalls) * 100) : 0,
      dataPoints: weeklyData.length,
      totalHigh,
      totalMedium,
      totalLow,
      totalCalls,
    };
  }, [weeklyData]);

  if (error || !callStats) {
    return (
      <div className="flex items-center justify-center min-h-[600px]">
        <div className="glass-card p-8 text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-500/10 flex items-center justify-center">
            <Activity className="w-8 h-8 text-red-400" />
          </div>
          <h3 className={`text-xl font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Unable to Load Data</h3>
          <p className={`mb-6 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
            {error instanceof Error ? error.message : 'There was an error loading the dashboard data. Please try again.'}
          </p>
          <button 
            className="btn-primary flex items-center gap-2 mx-auto"
            onClick={handleRetry}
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
        icon={<Activity className="w-6 h-6 text-primary-400" />}
        title="Call Quality Dashboard"
        subtitle="Monitor and analyze call quality metrics in real-time"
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
                className="btn-secondary flex items-center gap-2 px-4 py-2.5"
                type="button"
                onClick={() => setExportMenuOpen(!exportMenuOpen)}
                disabled={exporting}
              >
                {exporting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">Export</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {exportMenuOpen && (
                <div className="theme-premium-menu absolute right-0 mt-2 w-48 rounded-2xl overflow-hidden p-2 z-50 animate-fade-in">
                  <button
                    onClick={() => void handleExport()}
                    className={`theme-premium-menu-item w-full rounded-xl px-4 py-3 flex items-center gap-3 text-left ${
                      theme === 'dark'
                        ? 'text-dark-300 hover:text-white'
                        : 'text-dark-600 hover:text-dark-900'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 text-primary-400" />
                    <span>Export (Excel)</span>
                  </button>
                </div>
              )}
            </div>

            <button
              className={`p-2.5 rounded-xl border transition-all duration-300 ${
                theme === 'dark'
                  ? 'bg-dark-800/50 border-white/5 text-dark-400 hover:text-white hover:bg-dark-700/50 hover:border-white/10'
                  : 'bg-white/50 border-black/5 text-dark-500 hover:text-dark-900 hover:bg-white hover:border-black/10'
              }`}
              onClick={handleRetry}
              disabled={isFetching}
            >
              <RefreshCw className={`w-5 h-5 ${isFetching ? 'animate-spin' : ''}`} />
            </button>
          </>
        }
      />

      {/* Stats Section */}
      <StatsSection 
        callStats={callStats}
        analyticsGraphData={analyticsGraphData}
        timeSeriesData={analyticsGraphData?.timeSeriesData}
      />

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="glass-card analytics-card p-[22px] stat-glow-teal">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Total Calls</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-500/10">
              <Activity className="w-4 h-4 text-primary-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{analyticsSummary.totalCalls}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>In selected period</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-green">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Daily Average</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
              <TrendingUp className="w-4 h-4 text-green-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{analyticsSummary.avgCalls}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Calls per day</p>
        </div>

        <div className="glass-card analytics-card p-[22px] stat-glow-amber">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Quality Score</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
              <Target className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{analyticsSummary.qualityScore}%</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>High quality rate</p>
        </div>

        <div className="glass-card analytics-card p-[22px]">
          <div className="flex items-center justify-between mb-4">
            <span className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Data Points</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-500/10">
              <BarChart3 className="w-4 h-4 text-accent-400" />
            </div>
          </div>
          <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{analyticsSummary.dataPoints}</p>
          <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Days analyzed</p>
        </div>
      </div>

      {/* Quality Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card analytics-card p-[22px] border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>High Quality Calls</p>
              <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{analyticsSummary.totalHigh}</p>
              <p className="text-green-400 text-sm mt-1.5">
                {analyticsSummary.totalCalls > 0 ? ((analyticsSummary.totalHigh / analyticsSummary.totalCalls) * 100).toFixed(1) : 0}% of total
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10">
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </div>
        </div>

        <div className="glass-card analytics-card p-[22px] border-l-4 border-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Medium Quality Calls</p>
              <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{analyticsSummary.totalMedium}</p>
              <p className="text-amber-400 text-sm mt-1.5">
                {analyticsSummary.totalCalls > 0 ? ((analyticsSummary.totalMedium / analyticsSummary.totalCalls) * 100).toFixed(1) : 0}% of total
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
              <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Low Quality Calls</p>
              <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{analyticsSummary.totalLow}</p>
              <p className="text-red-400 text-sm mt-1.5">
                {analyticsSummary.totalCalls > 0 ? ((analyticsSummary.totalLow / analyticsSummary.totalCalls) * 100).toFixed(1) : 0}% of total
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10">
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
              <PieChart className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Quality Distribution</h2>
              <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Overall breakdown</p>
            </div>
          </div>
          <div className="analytics-chart-surface p-4">
            <QualityPieChart data={weeklyData} theme={theme} />
          </div>
        </div>

        <div className="lg:col-span-2 glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/10">
              <BarChart3 className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Call Quality Trends</h2>
              <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Daily breakdown of call quality metrics</p>
            </div>
          </div>
          <div className="analytics-chart-surface p-4">
            <CallQualityChart data={weeklyData} />
          </div>
        </div>
      </div>

      {/* Sentiment Trend */}
      <div className="glass-card analytics-card p-[22px]">
        <div className="flex items-start gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10">
            <Activity className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Sentiment Trend</h2>
            <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Positive vs negative over time</p>
          </div>
        </div>

        {sentimentTrend.length === 0 ? (
          <div className="analytics-chart-surface flex items-center justify-center h-44">
            <p className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>No sentiment trend data</p>
          </div>
        ) : (
          <div className="analytics-chart-surface p-4">
            <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sentimentTrend} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(v) => {
                    const d = dayjs(v);
                    return d.isValid() ? d.format('DD MMM') : String(v);
                  }}
                />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="positive" stroke="#10b981" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="negative" stroke="#ef4444" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="neutral" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Quality Trends Table */}
      <div className="glass-card analytics-card overflow-hidden">
        <div className={`px-6 py-5 border-b ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
              <Percent className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Quality Trends Analysis</h2>
              <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Detailed quality metrics by period</p>
            </div>
          </div>
        </div>
        <QualityTrendsTable data={qualityTrends} />
      </div>

      {/* Quick Link to Call Details */}
      <Link 
        to="/calls"
        className="glass-card analytics-card px-6 py-[22px] flex items-center justify-between group"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-500/10 group-hover:bg-primary-500/20 transition-colors">
            <Phone className="w-6 h-6 text-primary-400" />
          </div>
          <div>
            <h3 className={`text-lg font-semibold group-hover:text-primary-400 transition-colors ${
              theme === 'dark' ? 'text-white' : 'text-dark-900'
            }`}>
              View All Call Details
            </h3>
            <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
              Browse individual calls, transcriptions, and speaker diarizations
            </p>
          </div>
        </div>
        <ArrowRight className={`w-5 h-5 group-hover:text-primary-400 group-hover:translate-x-1 transition-all ${
          theme === 'dark' ? 'text-dark-400' : 'text-dark-500'
        }`} />
      </Link>
    </div>
  );
};

export default CallQualityDashboard;
