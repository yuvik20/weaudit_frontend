import React, { useState } from 'react';
import type { QualityTrendData, QualityTrendsTableProps } from '../types/dashboard.types';
import { Search, BarChart2, Calendar, TrendingUp, TrendingDown } from 'lucide-react';

const QualityTrendsTable: React.FC<QualityTrendsTableProps> = ({ data }) => {
  const [searchText, setSearchText] = useState<string>('');

  const filteredData = data.filter((item: QualityTrendData) =>
    item.date.toLowerCase().includes(searchText.toLowerCase())
  );

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setSearchText(e.target.value);
  };

  const getPercentageColor = (percentage: number, type: 'high' | 'medium' | 'low'): string => {
    if (type === 'high') return percentage >= 30 ? 'text-green-400' : 'text-red-400';
    if (type === 'medium') return 'text-amber-400';
    return percentage <= 15 ? 'text-green-400' : 'text-red-400';
  };

  const getProgressBarColor = (type: 'high' | 'medium' | 'low'): string => {
    if (type === 'high') return 'bg-green-500';
    if (type === 'medium') return 'bg-amber-500';
    return 'bg-red-500';
  };

  // Calculate averages for comparison
  const avgHigh = data.length > 0 
    ? Math.round(data.reduce((sum, d) => sum + d.highQualityPercent, 0) / data.length) 
    : 0;
  const avgMedium = data.length > 0 
    ? Math.round(data.reduce((sum, d) => sum + d.mediumQualityPercent, 0) / data.length) 
    : 0;
  const avgLow = data.length > 0 
    ? Math.round(data.reduce((sum, d) => sum + d.lowQualityPercent, 0) / data.length) 
    : 0;

  return (
    <div className="theme-chart-card flex flex-col overflow-hidden" style={{ maxHeight: '500px' }}>
      {/* Header Section */}
      <div className="theme-divider border-b px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="theme-text-primary font-semibold">
              Days quality as below average
            </h2>
            {data.length > 0 && (
              <div className="flex items-center gap-4 mt-2 text-sm">
                <span className="theme-text-secondary">Averages:</span>
                <span className="text-green-400">High: {avgHigh}%</span>
                <span className="text-amber-400">Medium: {avgMedium}%</span>
                <span className="text-red-400">Low: {avgLow}%</span>
              </div>
            )}
          </div>
          <div className="relative">
            <Search className="theme-icon absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform" />
            <input
              type="text"
              placeholder="Search by date"
              value={searchText}
              onChange={handleSearchChange}
              className="input-premium w-full rounded-xl py-2 pl-10 pr-4 text-sm sm:w-64"
            />
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-auto flex-1">
        <table className="w-full min-w-max">
          <thead className="theme-table-header-row sticky top-0 z-10 backdrop-blur-sm">
            <tr>
              <th className="theme-divider border-b px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-primary-400">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-primary-500/60" />
                  <span>Date</span>
                </div>
              </th>
              <th className="theme-divider border-b px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-primary-400">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-green-500/60" />
                  <span>High Quality %</span>
                </div>
              </th>
              <th className="theme-divider border-b px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-primary-400">
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-3.5 h-3.5 text-amber-500/60" />
                  <span>Medium Quality %</span>
                </div>
              </th>
              <th className="theme-divider border-b px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-primary-400">
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-3.5 h-3.5 text-red-500/60" />
                  <span>Low Quality %</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((item: QualityTrendData, index: number) => (
              <tr 
                key={`${item.date}-${index}`} 
                className="theme-divider group border-b transition-colors duration-200 hover:bg-primary-500/5"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="theme-text-primary font-medium">{item.date}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 max-w-[100px]">
                      <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--color-surface-muted)' }}>
                        <div 
                          className={`h-full ${getProgressBarColor('high')} transition-all duration-500`}
                          style={{ width: `${item.highQualityPercent}%` }}
                        />
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${getPercentageColor(item.highQualityPercent, 'high')}`}>
                      {item.highQualityPercent}%
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 max-w-[100px]">
                      <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--color-surface-muted)' }}>
                        <div 
                          className={`h-full ${getProgressBarColor('medium')} transition-all duration-500`}
                          style={{ width: `${item.mediumQualityPercent}%` }}
                        />
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${getPercentageColor(item.mediumQualityPercent, 'medium')}`}>
                      {item.mediumQualityPercent}%
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 max-w-[100px]">
                      <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--color-surface-muted)' }}>
                        <div 
                          className={`h-full ${getProgressBarColor('low')} transition-all duration-500`}
                          style={{ width: `${item.lowQualityPercent}%` }}
                        />
                      </div>
                    </div>
                    <span className={`text-sm font-semibold ${getPercentageColor(item.lowQualityPercent, 'low')}`}>
                      {item.lowQualityPercent}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Empty State */}
        {filteredData.length === 0 && (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <div className="theme-panel mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl">
                <BarChart2 className="theme-icon h-8 w-8" />
              </div>
              <h3 className="theme-text-primary mb-1 font-medium">No data found</h3>
              <p className="theme-text-secondary text-sm">
                {searchText ? 'Try adjusting your search criteria.' : 'No quality trend data available for this period.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QualityTrendsTable;
