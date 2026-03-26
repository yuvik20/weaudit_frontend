import React from "react";
import { CheckCircle, AlertCircle, XCircle } from 'lucide-react';

interface QualityBadgeProps {
  quality: string;
}

const QualityBadge: React.FC<QualityBadgeProps> = ({ quality }) => {
  // Normalize quality to lowercase for comparison
  const normalizedQuality = (quality || 'low').toLowerCase();
  
  const config: Record<string, {
    className: string;
    icon: React.ReactNode;
    label: string;
  }> = {
    high: {
      className: "theme-badge theme-badge-success",
      icon: <CheckCircle className="w-3.5 h-3.5" />,
      label: "High",
    },
    medium: {
      className: "theme-badge theme-badge-warning",
      icon: <AlertCircle className="w-3.5 h-3.5" />,
      label: "Medium",
    },
    low: {
      className: "theme-badge theme-badge-danger",
      icon: <XCircle className="w-3.5 h-3.5" />,
      label: "Low",
    }
  };

  // Default to 'low' if quality not found
  const { className, icon, label } = config[normalizedQuality] || config.low;
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${className}`}>
      {icon}
      <span>{label}</span>
    </span>
  );
};

export default QualityBadge;
