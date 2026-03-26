import React, { useState, useEffect } from "react";
import type {
  WeeklyData,
  QualityTrendData,
} from "../types/dashboard.types";
import { AnalyticsService } from "../services/api/AnalyticsService";
import LoadingSpinner from "../components/LoadingSpinner";
import QualityTrendsTable from "../components/QualityTrendsTable";
import CallQualityChart from "../components/CallQualityChart";
import DateFilter from "../components/DateFilter";
import { useDateRangeStorage } from "../hooks/useDateRangeStorage";
import { ExportService } from "../services/api/ExportService";
import dayjs from 'dayjs';
import { message } from 'antd';
import { 
  BarChart3, 
  Download, 
  RefreshCw, 
  TrendingUp,
  Activity,
  PieChart,
  Target,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Percent,
  FileSpreadsheet,
  ChevronDown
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

// Quality distribution pie chart component
const QualityPieChart: React.FC<{ data: WeeklyData[] }> = ({ data }) => {
  const totalHigh = data.reduce((sum, d) => sum + (d.highQualityCalls || 0), 0);
  const totalMedium = data.reduce((sum, d) => sum + (d.mediumQualityCalls || 0), 0);
  const totalLow = data.reduce((sum, d) => sum + (d.lowQualityCalls || 0), 0);
  const total = totalHigh + totalMedium + totalLow;

  const pieData = [
    { name: 'High Quality', value: totalHigh, color: '#10b981' },
    { name: 'Medium Quality', value: totalMedium, color: '#f59e0b' },
    { name: 'Low Quality', value: totalLow, color: '#ef4444' },
  ].filter(item => item.value > 0);

  if (pieData.length === 0 || total === 0) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="text-center">
          <PieChart className="w-12 h-12 text-dark-500 mx-auto mb-2" />
          <p className="text-dark-400">No quality data</p>
        </div>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = ((data.value / total) * 100).toFixed(1);
      return (
        <div className="bg-dark-800/95 backdrop-blur-md border border-white/10 rounded-xl p-3 shadow-2xl">
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: data.color }}
            />
            <span className="text-white font-medium">{data.name}</span>
          </div>
          <p className="text-dark-300 text-sm mt-1">{data.value} calls ({percentage}%)</p>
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
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-dark-400 text-xs">{entry.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const AnalyticsPage: React.FC = () => {
  const [weeklyData, setWeeklyData] = useState<WeeklyData[]>([]);
  const [qualityTrends, setQualityTrends] = useState<QualityTrendData[]>([]);
  const [sentimentTrend, setSentimentTrend] = useState<Array<{ date: string; positive: number; negative: number; neutral: number }>>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const exportMenuRef = React.useRef<HTMLDivElement>(null);

  const {
    dateRange,
    saveDateRange,
    getFormattedDates
  } = useDateRangeStorage({
    pageKey: 'analytics'
  });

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

  const fetchData = async (startDate?: string, endDate?: string): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const [weeklyResponse, trendsResponse, sentimentResponse] = await Promise.all([
        AnalyticsService.getWeeklyData(startDate, endDate),
        AnalyticsService.getQualityTrends(startDate, endDate),
        AnalyticsService.getSentimentTrend(startDate, endDate),
      ]);

      if (!trendsResponse.success || !trendsResponse.data) {
        throw new Error(trendsResponse.message || 'Failed to fetch quality trends');
      }

      setWeeklyData(weeklyResponse);
      setQualityTrends(trendsResponse.data.qualityTrends);
      setSentimentTrend(sentimentResponse.success && sentimentResponse.data ? sentimentResponse.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const { startDate, endDate } = getFormattedDates();
    fetchData(startDate, endDate);
  }, []);

  const handleDateRangeChange = (startDate?: string, endDate?: string) => {
    if (startDate && endDate) {
      saveDateRange([dayjs(startDate), dayjs(endDate)]);
    }
    fetchData(startDate, endDate);
  };

  const handleRetry = () => {
    setError(null);
    const { startDate, endDate } = getFormattedDates();
    fetchData(startDate, endDate);
  };

  const handleExport = async () => {
    setExporting(true);
    setExportMenuOpen(false);
    const { startDate, endDate } = getFormattedDates();

    try {
      await ExportService.exportExcel(startDate, endDate);
      message.success('Excel exported successfully');
    } catch (err) {
      message.error(`Export failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setExporting(false);
    }
  };

  // Calculate statistics with NaN protection
  const calculateStats = () => {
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

    const avgCalls = weeklyData.length > 0 ? Math.round(totalCalls / weeklyData.length) : 0;
    const qualityScore = totalCalls > 0 ? Math.round((totalHigh / totalCalls) * 100) : 0;

    return {
      avgCalls,
      qualityScore,
      dataPoints: weeklyData.length,
      totalHigh,
      totalMedium,
      totalLow,
      totalCalls,
    };
  };

  const stats = calculateStats();

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[600px]">
        <div className="glass-card p-8 text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-500/10 flex items-center justify-center">
            <Activity className="w-8 h-8 text-red-400" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Unable to Load Data</h3>
          <p className="text-dark-400 mb-6">{error}</p>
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
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-accent-500/10">
              <BarChart3 className="w-6 h-6 text-accent-400" />
            </div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-white">
              Analytics Dashboard
            </h1>
          </div>
          <p className="text-dark-400">
            Deep dive into call quality trends and performance metrics
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Date Range Filter */}
          <DateFilter
              selectedRange={dateRange}
              onApply={handleDateRangeChange}
              loading={loading}
              buttonText="Apply"
            />

          {/* Export Dropdown */}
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
                  className="theme-premium-menu-item w-full px-4 py-3 flex items-center gap-3 rounded-xl text-left text-dark-300 hover:text-white"
                >
                  <FileSpreadsheet className="w-4 h-4 text-primary-400" />
                  <span>Export (Excel)</span>
                </button>
              </div>
            )}
          </div>

          {/* Refresh Button */}
          <button 
            className="p-2.5 rounded-xl bg-dark-800/50 border border-white/5 text-dark-400 
                     hover:text-white hover:bg-dark-700/50 hover:border-white/10
                     transition-all duration-300"
            onClick={handleRetry}
            disabled={loading}
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Cards - Top Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Calls */}
        <div className="glass-card p-6 stat-glow-teal">
          <div className="flex items-center justify-between mb-4">
            <span className="text-dark-400 text-sm font-medium">Total Calls</span>
            <div className="p-2 rounded-lg bg-primary-500/10">
              <Activity className="w-4 h-4 text-primary-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{stats.totalCalls}</p>
          <p className="text-xs text-dark-500 mt-1">In selected period</p>
        </div>

        {/* Average per Day */}
        <div className="glass-card p-6 stat-glow-green">
          <div className="flex items-center justify-between mb-4">
            <span className="text-dark-400 text-sm font-medium">Daily Average</span>
            <div className="p-2 rounded-lg bg-green-500/10">
              <TrendingUp className="w-4 h-4 text-green-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{stats.avgCalls}</p>
          <p className="text-xs text-dark-500 mt-1">Calls per day</p>
        </div>

        {/* Quality Score */}
        <div className="glass-card p-6 stat-glow-amber">
          <div className="flex items-center justify-between mb-4">
            <span className="text-dark-400 text-sm font-medium">Quality Score</span>
            <div className="p-2 rounded-lg bg-amber-500/10">
              <Target className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{stats.qualityScore}%</p>
          <p className="text-xs text-dark-500 mt-1">High quality rate</p>
        </div>

        {/* Data Points */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-dark-400 text-sm font-medium">Data Points</span>
            <div className="p-2 rounded-lg bg-accent-500/10">
              <BarChart3 className="w-4 h-4 text-accent-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{stats.dataPoints}</p>
          <p className="text-xs text-dark-500 mt-1">Days analyzed</p>
        </div>
      </div>

      {/* Quality Breakdown Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* High Quality */}
        <div className="glass-card p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-400 text-sm mb-1">High Quality Calls</p>
              <p className="text-2xl font-bold text-white">{stats.totalHigh}</p>
              <p className="text-green-400 text-sm mt-1">
                {stats.totalCalls > 0 ? ((stats.totalHigh / stats.totalCalls) * 100).toFixed(1) : 0}% of total
              </p>
            </div>
            <div className="p-3 rounded-xl bg-green-500/10">
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </div>
        </div>

        {/* Medium Quality */}
        <div className="glass-card p-6 border-l-4 border-amber-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-400 text-sm mb-1">Medium Quality Calls</p>
              <p className="text-2xl font-bold text-white">{stats.totalMedium}</p>
              <p className="text-amber-400 text-sm mt-1">
                {stats.totalCalls > 0 ? ((stats.totalMedium / stats.totalCalls) * 100).toFixed(1) : 0}% of total
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10">
              <AlertTriangle className="w-8 h-8 text-amber-400" />
            </div>
          </div>
        </div>

        {/* Low Quality */}
        <div className="glass-card p-6 border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-dark-400 text-sm mb-1">Low Quality Calls</p>
              <p className="text-2xl font-bold text-white">{stats.totalLow}</p>
              <p className="text-red-400 text-sm mt-1">
                {stats.totalCalls > 0 ? ((stats.totalLow / stats.totalCalls) * 100).toFixed(1) : 0}% of total
              </p>
            </div>
            <div className="p-3 rounded-xl bg-red-500/10">
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pie Chart */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-accent-500/10">
              <PieChart className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Quality Distribution</h2>
              <p className="text-sm text-dark-400">Overall breakdown</p>
            </div>
          </div>
          <QualityPieChart data={weeklyData} />
        </div>

        {/* Main Charts Section */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary-500/10">
              <BarChart3 className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Call Quality Trends</h2>
              <p className="text-sm text-dark-400">Daily breakdown of call quality metrics</p>
            </div>
          </div>
          <CallQualityChart data={weeklyData} />
        </div>
      </div>

      {/* Sentiment Trend */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-purple-500/10">
            <Activity className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Sentiment trend</h2>
            <p className="text-sm text-dark-400">Positive vs negative over time</p>
          </div>
        </div>

        {sentimentTrend.length === 0 ? (
          <div className="flex items-center justify-center h-44">
            <p className="text-dark-400">No sentiment trend data</p>
          </div>
        ) : (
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
        )}
      </div>

      {/* Quality Trends Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent-500/10">
              <Percent className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Quality Trends Analysis</h2>
              <p className="text-sm text-dark-400">Detailed quality metrics by period</p>
            </div>
          </div>
        </div>
        <QualityTrendsTable data={qualityTrends} />
      </div>
    </div>
  );
};

export default AnalyticsPage;
