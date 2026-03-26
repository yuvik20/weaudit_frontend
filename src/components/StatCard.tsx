import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface EnhancedStatCardProps {
  title: string;
  value: number;
  change: string | number;
  changeColor: string;
  bgColor: string;
  lineColor: string;
  subtitle?: string;
  icon?: React.ReactNode;
  glowClass?: string;
  data?: Array<{
    date: string;
    value: number;
  }>;
}

const StatCard: React.FC<EnhancedStatCardProps> = ({
  title,
  value,
  change,
  bgColor: _bgColor,
  lineColor,
  subtitle,
  icon,
  glowClass = "stat-glow-teal",
  data = []
}) => {
  // Function to format change value
  const formatChange = (changeValue: string | number): string => {
    if (typeof changeValue === 'number') {
      const sign = changeValue >= 0 ? '+' : '';
      return `${sign}${changeValue.toFixed(1)}%`;
    }
    return changeValue;
  };

  // Determine trend direction
  const getTrend = (changeValue: string | number) => {
    if (typeof changeValue === 'number') {
      if (changeValue > 0) return 'up';
      if (changeValue < 0) return 'down';
    }
    return 'neutral';
  };

  const trend = getTrend(change);

  // Chart dimensions with padding for the end dot
  const chartWidth = 140; // Total width including padding
  const chartPadding = 12; // Padding for end dot
  const drawWidth = chartWidth - chartPadding; // Actual drawing width

  // Function to generate SVG path from data points
  const generatePath = (dataPoints: Array<{ date: string; value: number }>) => {
    if (dataPoints.length === 0) {
      return "M0,22 Q25,17 50,20 T100,14 Q115,10 128,12";
    }

    const maxValue = Math.max(...dataPoints.map(d => d.value));
    const minValue = Math.min(...dataPoints.map(d => d.value));
    const valueRange = maxValue - minValue || 1;

    const svgPoints = dataPoints.map((point, index) => {
      const x = (index / (dataPoints.length - 1)) * drawWidth;
      const normalizedValue = (point.value - minValue) / valueRange;
      const y = 38 - (normalizedValue * 32); // More vertical space
      return { x, y };
    });

    if (svgPoints.length === 1) {
      return `M${svgPoints[0].x},${svgPoints[0].y}`;
    }

    let path = `M${svgPoints[0].x},${svgPoints[0].y}`;
    
    for (let i = 1; i < svgPoints.length; i++) {
      const currentPoint = svgPoints[i];
      const previousPoint = svgPoints[i - 1];
      
      if (i === 1) {
        const controlX = previousPoint.x + (currentPoint.x - previousPoint.x) / 2;
        const controlY = previousPoint.y;
        path += ` Q${controlX},${controlY} ${currentPoint.x},${currentPoint.y}`;
      } else {
        path += ` T${currentPoint.x},${currentPoint.y}`;
      }
    }
    
    return path;
  };

  // Generate gradient fill path
  const generateAreaPath = (dataPoints: Array<{ date: string; value: number }>) => {
    const linePath = generatePath(dataPoints);
    if (dataPoints.length === 0) {
      return `${linePath} L${drawWidth},45 L0,45 Z`;
    }
    
    return `${linePath} L${drawWidth},45 L0,45 Z`;
  };

  // Calculate end point Y position for the dot
  const getEndPointY = (dataPoints: Array<{ date: string; value: number }>) => {
    if (dataPoints.length === 0) return 22;
    const maxValue = Math.max(...dataPoints.map(d => d.value));
    const minValue = Math.min(...dataPoints.map(d => d.value));
    const valueRange = maxValue - minValue || 1;
    return 38 - ((dataPoints[dataPoints.length - 1]?.value - minValue) / valueRange) * 32;
  };

  return (
    <div className={`glass-card analytics-card relative overflow-hidden group ${glowClass}`}>
      {/* Animated gradient border on hover */}
      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
           style={{
             background: `linear-gradient(135deg, ${lineColor}20, transparent, ${lineColor}10)`,
           }} />
      
      {/* Content */}
      <div className="relative px-6 py-[22px]">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <p className="analytics-card-label mb-2">{title}</p>
            <div className="flex items-baseline gap-3">
              <h3 className="analytics-card-value theme-text-primary">
                {value.toLocaleString()}
              </h3>
              {/* Trend Badge */}
              <div className={`theme-badge px-2 py-0.5 ${
                trend === 'up'
                  ? 'theme-badge-success'
                  : trend === 'down'
                    ? 'theme-badge-danger'
                    : 'theme-badge-neutral'
              }`}>
                {trend === 'up' && <TrendingUp className="w-3 h-3" />}
                {trend === 'down' && <TrendingDown className="w-3 h-3" />}
                {trend === 'neutral' && <Minus className="w-3 h-3" />}
                <span>{formatChange(change)}</span>
              </div>
            </div>
            {subtitle && (
              <p className="analytics-card-description mt-1.5">{subtitle}</p>
            )}
          </div>
          
          {/* Icon */}
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-110"
                 style={{ backgroundColor: `${lineColor}15` }}>
              <div style={{ color: lineColor }}>
                {icon}
              </div>
            </div>
          )}
        </div>

        {/* Sparkline Chart */}
        <div className="h-14 mt-4 overflow-visible">
          <svg viewBox="0 0 140 50" className="w-full h-full overflow-visible" preserveAspectRatio="xMidYMid meet">
            {/* Gradient Definition */}
            <defs>
              <linearGradient id={`gradient-${title.replace(/\s/g, '')}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={lineColor} stopOpacity="0.4" />
                <stop offset="100%" stopColor={lineColor} stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id={`lineGradient-${title.replace(/\s/g, '')}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={lineColor} stopOpacity="0.6" />
                <stop offset="50%" stopColor={lineColor} stopOpacity="1" />
                <stop offset="100%" stopColor={lineColor} stopOpacity="0.8" />
              </linearGradient>
            </defs>
            
            {/* Area Fill */}
            <path
              d={generateAreaPath(data)}
              fill={`url(#gradient-${title.replace(/\s/g, '')})`}
              className="transition-all duration-500"
            />
            
            {/* Line */}
            <path
              d={generatePath(data)}
              stroke={`url(#lineGradient-${title.replace(/\s/g, '')})`}
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="drop-shadow-sm"
            />
            
            {/* Animated End Dot */}
            {data.length > 0 && (
              <g>
                <circle
                  cx={drawWidth}
                  cy={getEndPointY(data)}
                  r="4"
                  fill={lineColor}
                  className="animate-pulse"
                />
                <circle
                  cx={drawWidth}
                  cy={getEndPointY(data)}
                  r="8"
                  fill={lineColor}
                  opacity="0.3"
                  className="animate-ping"
                />
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Bottom accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-1 opacity-50 group-hover:opacity-100 transition-opacity duration-300"
           style={{ background: `linear-gradient(90deg, transparent, ${lineColor}, transparent)` }} />
    </div>
  );
};

export default StatCard;
