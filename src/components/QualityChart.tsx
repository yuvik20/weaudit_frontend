import React from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { QualityChartProps } from '../types/dashboard.types';

// Mock data generator for demonstration
const generateMockData = (days: number = 7) => {
  const data = [];
  const today = new Date();
  
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    
    data.push({
      date: date.toISOString().split('T')[0],
      displayDate: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      highQuality: Math.floor(Math.random() * 50) + 30,
      mediumQuality: Math.floor(Math.random() * 40) + 20,
      lowQuality: Math.floor(Math.random() * 30) + 10,
    });
  }
  
  return data;
};

const QualityChart: React.FC<QualityChartProps> = ({ 
  data = generateMockData(), 
  height = 400,
  showLegend = true,
  className = ""
}) => {
  return (
    <div className={`theme-chart-card p-6 ${className}`}>
      <div className="mb-4">
        <h3 className="theme-text-primary text-lg font-semibold">Call Quality Trends</h3>
        <p className="theme-text-secondary text-sm">Daily breakdown of call quality over time</p>
      </div>
      
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
          <XAxis 
            dataKey="displayDate" 
            stroke="var(--color-text-secondary)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            stroke="var(--color-text-secondary)"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--color-tooltip-bg)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              boxShadow: 'var(--shadow-card-soft)'
            }}
            labelStyle={{ color: 'var(--color-text-primary)', fontWeight: 600 }}
            itemStyle={{ color: 'var(--color-text-secondary)' }}
          />
          {showLegend && (
            <Legend 
              wrapperStyle={{ paddingTop: '20px', color: 'var(--color-text-secondary)' }}
              iconType="circle"
            />
          )}
          <Line
            type="monotone"
            dataKey="highQuality"
            stroke="#10B981"
            strokeWidth={3}
            dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: '#10B981', strokeWidth: 2 }}
            name="High Quality"
          />
          <Line
            type="monotone"
            dataKey="mediumQuality"
            stroke="#F59E0B"
            strokeWidth={3}
            dot={{ fill: '#F59E0B', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: '#F59E0B', strokeWidth: 2 }}
            name="Medium Quality"
          />
          <Line
            type="monotone"
            dataKey="lowQuality"
            stroke="#EF4444"
            strokeWidth={3}
            dot={{ fill: '#EF4444', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: '#EF4444', strokeWidth: 2 }}
            name="Low Quality"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default QualityChart;