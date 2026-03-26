import React from 'react';
import { Activity, AlertTriangle, CheckCircle, Target } from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import dayjs from 'dayjs';
import type { CallStats, WeeklyData } from '../types/dashboard.types';
import CallQualityChart from './CallQualityChart';

type SentimentPoint = {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
};

interface ChannelInsightsSectionProps {
  title: string;
  subtitle: string;
  weeklyData: WeeklyData[];
  sentimentTrend: SentimentPoint[];
  stats: CallStats | null;
  accentColor: string;
  accentSoftClass: string;
  icon: React.ReactNode;
}

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="theme-tooltip-card p-4 min-w-[180px]">
      <p className="theme-text-primary mb-2 font-semibold">{label}</p>
      <div className="space-y-1.5">
        {payload.map((entry: any) => (
          <div key={`${entry.dataKey}-${entry.name}`} className="flex items-center justify-between gap-4">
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

const ChannelInsightsSection: React.FC<ChannelInsightsSectionProps> = ({
  title,
  subtitle,
  weeklyData,
  sentimentTrend,
  stats,
  accentColor,
  accentSoftClass,
  icon,
}) => {
  const total = stats?.totalCalls ?? 0;
  const high = stats?.highQualityCalls ?? 0;
  const medium = stats?.mediumQualityCalls ?? 0;
  const low = stats?.lowQualityCalls ?? 0;
  const qualityScore = total > 0 ? Math.round((high / total) * 100) : 0;
  const reviewRate = total > 0 ? Math.round(((medium + low) / total) * 100) : 0;
  const pieData = [
    { name: 'High', value: high, color: '#10b981' },
    { name: 'Medium', value: medium, color: '#f59e0b' },
    { name: 'Low', value: low, color: '#ef4444' },
  ].filter((item) => item.value > 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card analytics-card p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="analytics-card-label">Volume</span>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accentSoftClass}`}>
              <Activity className="w-5 h-5" style={{ color: accentColor }} />
            </div>
          </div>
          <p className="analytics-card-value">{total}</p>
          <p className="analytics-card-description mt-2">Total items in selected range</p>
        </div>

        <div className="glass-card analytics-card p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="analytics-card-label">Quality Score</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10">
              <Target className="w-5 h-5 text-green-400" />
            </div>
          </div>
          <p className="analytics-card-value">{qualityScore}%</p>
          <p className="analytics-card-description mt-2">High-quality share across current results</p>
        </div>

        <div className="glass-card analytics-card p-5">
          <div className="flex items-center justify-between mb-4">
            <span className="analytics-card-label">Needs Review</span>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>
          </div>
          <p className="analytics-card-value">{reviewRate}%</p>
          <p className="analytics-card-description mt-2">Medium and low quality items combined</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accentSoftClass}`}>
              {icon}
            </div>
            <div>
              <h2 className="theme-text-primary text-lg font-semibold">{title}</h2>
              <p className="theme-text-secondary text-sm">{subtitle}</p>
            </div>
          </div>
          <div className="analytics-chart-surface p-4">
            <CallQualityChart data={weeklyData} />
          </div>
        </div>

        <div className="glass-card analytics-card p-[22px]">
          <div className="flex items-start gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
              <CheckCircle className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className="theme-text-primary text-lg font-semibold">Quality Mix</h2>
              <p className="theme-text-secondary text-sm">Visual breakdown of current quality share</p>
            </div>
          </div>

          <div className="analytics-chart-surface p-4">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={86} paddingAngle={4}>
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="theme-panel px-3 py-3">
              <div className="text-green-400 font-semibold">{high}</div>
              <div className="theme-text-secondary text-xs mt-1">High</div>
            </div>
            <div className="theme-panel px-3 py-3">
              <div className="text-amber-400 font-semibold">{medium}</div>
              <div className="theme-text-secondary text-xs mt-1">Medium</div>
            </div>
            <div className="theme-panel px-3 py-3">
              <div className="text-red-400 font-semibold">{low}</div>
              <div className="theme-text-secondary text-xs mt-1">Low</div>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card analytics-card p-[22px]">
        <div className="flex items-start gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10">
            <Activity className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="theme-text-primary text-lg font-semibold">Sentiment Trend</h2>
            <p className="theme-text-secondary text-sm">Visualize customer tone and directional shifts over time</p>
          </div>
        </div>

        {sentimentTrend.length === 0 ? (
          <div className="analytics-chart-surface flex items-center justify-center h-52">
            <p className="theme-text-secondary">No sentiment trend data available</p>
          </div>
        ) : (
          <div className="analytics-chart-surface p-4">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sentimentTrend} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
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
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ color: 'var(--color-text-secondary)' }} />
                  <Line type="monotone" dataKey="positive" name="Positive" stroke="#10b981" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="neutral" name="Neutral" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="negative" name="Negative" stroke="#ef4444" strokeWidth={2.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChannelInsightsSection;
