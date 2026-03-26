import React, { useEffect, useState } from "react";
import type { StatsSectionProps } from "../types/dashboard.types";
import StatCard from "./StatCard";
import { 
  Phone, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  VolumeX, 
  Users2, 
  TrendingUp,
  Smile
} from "lucide-react";
import api from "../api/axios";

// Interface for analytics graph data with both totals and time series
interface AnalyticsGraphData {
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
}

// Call metrics summary interface
interface CallMetricsSummary {
  avgSilenceTime: number;
  avgTalkOverCount: number;
  avgTalkOverPercentage: number;
  avgSentimentScore: number;
  sentimentDistribution: {
    positive: number;
    negative: number;
    neutral: number;
  };
  totalCalls: number;
}

// Enhanced props interface
interface EnhancedStatsSectionProps extends StatsSectionProps {
  analyticsGraphData?: AnalyticsGraphData | null;
  timeSeriesData?: {
    totalCalls: Array<{ date: string; value: number }>;
    highQualityCalls: Array<{ date: string; value: number }>;
    mediumQualityCalls: Array<{ date: string; value: number }>;
    lowQualityCalls: Array<{ date: string; value: number }>;
  };
  dateRange?: { startDate?: string; endDate?: string };
}

const StatsSection: React.FC<EnhancedStatsSectionProps> = ({
  callStats,
  analyticsGraphData,
  timeSeriesData,
  dateRange,
}) => {
  const [metricsData, setMetricsData] = useState<CallMetricsSummary | null>(null);

  // Fetch call metrics summary
  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const params = new URLSearchParams();
        if (dateRange?.startDate) params.append('from_date', dateRange.startDate);
        if (dateRange?.endDate) params.append('to_date', dateRange.endDate);
        
        const response = await api.get(`/analytics/call-metrics-summary?${params.toString()}`);
        if (response.data.success) {
          setMetricsData(response.data.data);
        }
      } catch {
        // Silently fail - metrics are optional
      }
    };
    
    fetchMetrics();
  }, [dateRange]);

  // Default time series data for visualization (fallback)
  const defaultTimeSeriesData = {
    totalCalls: [
      { date: "2024-01-01", value: 1200 },
      { date: "2024-01-02", value: 1350 },
      { date: "2024-01-03", value: 1100 },
      { date: "2024-01-04", value: 1600 },
      { date: "2024-01-05", value: 1800 },
      { date: "2024-01-06", value: 1500 },
      { date: "2024-01-07", value: 2100 },
    ],
    highQualityCalls: [
      { date: "2024-01-01", value: 800 },
      { date: "2024-01-02", value: 900 },
      { date: "2024-01-03", value: 750 },
      { date: "2024-01-04", value: 1100 },
      { date: "2024-01-05", value: 1200 },
      { date: "2024-01-06", value: 1000 },
      { date: "2024-01-07", value: 1400 },
    ],
    mediumQualityCalls: [
      { date: "2024-01-01", value: 300 },
      { date: "2024-01-02", value: 350 },
      { date: "2024-01-03", value: 250 },
      { date: "2024-01-04", value: 400 },
      { date: "2024-01-05", value: 450 },
      { date: "2024-01-06", value: 380 },
      { date: "2024-01-07", value: 520 },
    ],
    lowQualityCalls: [
      { date: "2024-01-01", value: 100 },
      { date: "2024-01-02", value: 100 },
      { date: "2024-01-03", value: 100 },
      { date: "2024-01-04", value: 100 },
      { date: "2024-01-05", value: 150 },
      { date: "2024-01-06", value: 120 },
      { date: "2024-01-07", value: 180 },
    ],
  };

  // Determine which time series data to use
  const chartData =
    timeSeriesData ||
    analyticsGraphData?.timeSeriesData ||
    defaultTimeSeriesData;

  // Use analytics graph data if available, otherwise fallback to callStats
  const statsToDisplay = {
    totalCalls: analyticsGraphData?.totalCalls ?? callStats.totalCalls,
    highQualityCalls:
      analyticsGraphData?.highQualityCalls ?? callStats.highQualityCalls,
    mediumQualityCalls:
      analyticsGraphData?.mediumQualityCalls ?? callStats.mediumQualityCalls,
    lowQualityCalls:
      analyticsGraphData?.lowQualityCalls ?? callStats.lowQualityCalls,
  };

  // Calculate percentages for better insights
  const totalCalls = statsToDisplay.totalCalls;
  const highQualityPercentage =
    totalCalls > 0
      ? Math.round((statsToDisplay.highQualityCalls / totalCalls) * 100)
      : 0;
  const mediumQualityPercentage =
    totalCalls > 0
      ? Math.round((statsToDisplay.mediumQualityCalls / totalCalls) * 100)
      : 0;
  const lowQualityPercentage =
    totalCalls > 0
      ? Math.round((statsToDisplay.lowQualityCalls / totalCalls) * 100)
      : 0;

  // Calculate sentiment percentage
  const sentimentTotal = metricsData 
    ? (metricsData.sentimentDistribution.positive + 
       metricsData.sentimentDistribution.negative + 
       metricsData.sentimentDistribution.neutral)
    : 0;
  const positivePercentage = sentimentTotal > 0 
    ? Math.round((metricsData?.sentimentDistribution.positive || 0) / sentimentTotal * 100)
    : 0;

  return (
    <div className="space-y-8">
      {/* Quality Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          title="Total Calls Audited"
          value={statsToDisplay.totalCalls}
          change={callStats.totalCallsChange || 0}
          changeColor="text-primary-400"
          bgColor="bg-primary-500/10"
          lineColor="#14b8a6"
          glowClass="stat-glow-teal"
          icon={<Phone className="w-5 h-5" />}
          data={chartData.totalCalls}
          subtitle={analyticsGraphData ? "From Analytics API" : "From Call Stats"}
        />
        <StatCard
          title="High Quality Calls"
          value={statsToDisplay.highQualityCalls}
          change={callStats.highQualityChange || 0}
          changeColor="text-green-400"
          bgColor="bg-green-500/10"
          lineColor="#10b981"
          glowClass="stat-glow-green"
          icon={<CheckCircle2 className="w-5 h-5" />}
          data={chartData.highQualityCalls}
          subtitle={`${highQualityPercentage}% of total calls`}
        />
        <StatCard
          title="Medium Quality Calls"
          value={statsToDisplay.mediumQualityCalls}
          change={callStats.mediumQualityChange || 0}
          changeColor="text-amber-400"
          bgColor="bg-amber-500/10"
          lineColor="#f59e0b"
          glowClass="stat-glow-amber"
          icon={<AlertCircle className="w-5 h-5" />}
          data={chartData.mediumQualityCalls}
          subtitle={`${mediumQualityPercentage}% of total calls`}
        />
        <StatCard
          title="Low Quality Calls"
          value={statsToDisplay.lowQualityCalls}
          change={callStats.lowQualityChange || 0}
          changeColor="text-red-400"
          bgColor="bg-red-500/10"
          lineColor="#ef4444"
          glowClass="stat-glow-red"
          icon={<XCircle className="w-5 h-5" />}
          data={chartData.lowQualityCalls}
          subtitle={`${lowQualityPercentage}% of total calls`}
        />
      </div>

      {/* Call Metrics Row */}
      {metricsData && metricsData.totalCalls > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {/* Average Silence Time */}
          <div className="glass-card analytics-card p-[22px]">
            <div className="flex items-center justify-between mb-4">
              <span className="analytics-card-label text-dark-400">Avg Silence Time</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
                <VolumeX className="w-4 h-4 text-purple-400" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="analytics-card-value text-white">
                {typeof metricsData.avgSilenceTime === 'number' ? metricsData.avgSilenceTime.toFixed(1) : '0.0'}
              </p>
              <span className="analytics-card-label text-dark-400">seconds</span>
            </div>
            <p className="analytics-card-description text-dark-500 mt-1.5">
              Average dead air per call
            </p>
          </div>

          {/* Average Talk-Over */}
          <div className="glass-card analytics-card p-[22px]">
            <div className="flex items-center justify-between mb-4">
              <span className="analytics-card-label text-dark-400">Talk-Over Rate</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/10">
                <Users2 className="w-4 h-4 text-cyan-400" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="analytics-card-value text-white">
                {typeof metricsData.avgTalkOverPercentage === 'number' ? metricsData.avgTalkOverPercentage.toFixed(1) : '0.0'}
              </p>
              <span className="analytics-card-label text-dark-400">%</span>
            </div>
            <p className="analytics-card-description text-dark-500 mt-1.5">
              {typeof metricsData.avgTalkOverCount === 'number' ? metricsData.avgTalkOverCount.toFixed(1) : '0'} interruptions avg
            </p>
          </div>

          {/* Sentiment Score */}
          <div className="glass-card analytics-card p-[22px]">
            <div className="flex items-center justify-between mb-4">
              <span className="analytics-card-label text-dark-400">Sentiment Score</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/10">
                <Smile className="w-4 h-4 text-pink-400" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="analytics-card-value text-white">
                {typeof metricsData.avgSentimentScore === 'number' ? metricsData.avgSentimentScore.toFixed(0) : '0'}
              </p>
              <span className="analytics-card-label text-dark-400">/ 100</span>
            </div>
            <p className="analytics-card-description text-dark-500 mt-1.5">
              {positivePercentage}% positive calls
            </p>
          </div>

          {/* Sentiment Distribution */}
          <div className="glass-card analytics-card p-[22px]">
            <div className="flex items-center justify-between mb-4">
              <span className="analytics-card-label text-dark-400">Sentiment Breakdown</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-500/10">
                <TrendingUp className="w-4 h-4 text-accent-400" />
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-dark-400">Positive</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-dark-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500 rounded-full transition-all duration-500"
                      style={{ width: `${sentimentTotal > 0 ? (metricsData.sentimentDistribution.positive / sentimentTotal * 100) : 0}%` }}
                    />
                  </div>
                  <span className="text-xs text-white font-medium w-8">
                    {metricsData.sentimentDistribution.positive}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-dark-400">Neutral</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-dark-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 rounded-full transition-all duration-500"
                      style={{ width: `${sentimentTotal > 0 ? (metricsData.sentimentDistribution.neutral / sentimentTotal * 100) : 0}%` }}
                    />
                  </div>
                  <span className="text-xs text-white font-medium w-8">
                    {metricsData.sentimentDistribution.neutral}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-dark-400">Negative</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-dark-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-red-500 rounded-full transition-all duration-500"
                      style={{ width: `${sentimentTotal > 0 ? (metricsData.sentimentDistribution.negative / sentimentTotal * 100) : 0}%` }}
                    />
                  </div>
                  <span className="text-xs text-white font-medium w-8">
                    {metricsData.sentimentDistribution.negative}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StatsSection;
