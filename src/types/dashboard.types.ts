
export type AnalysisType = 'call' | 'chat' | 'email';

interface CallStats {
  totalCalls: number;
  totalCallsChange: string;
  highQualityCalls: number;
  highQualityChange: string;
  mediumQualityCalls: number;
  mediumQualityChange: string;
  lowQualityCalls: number;
  lowQualityChange: string;
}

interface CallDetail {
  transcriptionId: number;
  analysisType?: AnalysisType;
  itemName?: string;
  telecallerId: string;
  agentName: string;
  quality: 'High' | 'Medium' | 'Low' | 'high' | 'medium' | 'low';
  reasonForScore: string;   
  transcript: string;     
  diarization: string | null;
  audioUrl?: string;
  audioFileName: string;
  callDuration?: number;
  callStartTime?: string;
  createdAt?: string;
  // Call metrics
  silenceTime?: number;
  silenceCount?: number;
  talkOverCount?: number;
  talkOverPercentage?: number;
  sentimentScore?: number | null;
  sentimentLabel?: string | null;
  emotionScores?: string | Record<string, number> | null;
  tags?: string[];
  // Evaluation domains (four-domain framework)
  evaluationDomains?: EvaluationDomains;
}

/** Four-domain evaluation: Tone & Behavior, Compliance, Process Adherence, Commercial Integrity */
export interface EvaluationDomains {
  toneAndBehavior?: Record<string, boolean>;
  compliance?: Record<string, boolean>;
  processAdherence?: Record<string, boolean>;
  commercialIntegrity?: Record<string, boolean>;
}

interface StatCardProps {
  title: string;
  value: number;
  change: string;
  changeColor: string;
  bgColor: string;
  lineColor: string;
  data?: DataPoint[]; 
}

interface QualityBadgeProps {
  quality: 'High' | 'Medium' | 'Low';
}
export interface QualityChartData {
  date: string;
  displayDate: string;
  highQuality: number;
  mediumQuality: number;
  lowQuality: number;
}

export interface QualityChartProps {
  data?: QualityChartData[];
  height?: number;
  showLegend?: boolean;
  className?: string;
}
export interface DataPoint {
  date: string;
  value: number;
}
export interface TimeSeriesData {
  totalCalls: DataPoint[];
  highQualityCalls: DataPoint[];
  mediumQualityCalls: DataPoint[];
  lowQualityCalls: DataPoint[];
}
interface StatsSectionProps {
  callStats: CallStats;
   timeSeriesData?: TimeSeriesData;
}

interface CallDetailsTableProps {
  callDetails: CallDetail[];
  totalcount: number;
  pagination: {
    currentPage: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  currentPage: number;
  onPageChange: (newPage: number) => void;
}

interface WeeklyData {
  week: string;
  totalCalls: number;
  highQualityCalls: number;
  mediumQualityCalls: number;
  lowQualityCalls: number;
}

interface QualityTrendData {
  date: string;
  highQualityPercent: number;
  mediumQualityPercent: number;
  lowQualityPercent: number;
}

interface LineChartProps {
  data: WeeklyData[];
}

interface QualityTrendsTableProps {
  data: QualityTrendData[];
}

export type { CallStats, CallDetail, StatCardProps, QualityBadgeProps, StatsSectionProps, CallDetailsTableProps, WeeklyData, QualityTrendData, LineChartProps, QualityTrendsTableProps };
