import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from '@tanstack/react-query';
import type { CallDetail, EvaluationDomains } from '../types/dashboard.types';
import { AnalyticsService } from '../services/api/AnalyticsService';
import LoadingSpinner from '../components/LoadingSpinner';
import QualityBadge from '../components/QualityBadge';
import AudioPlayer from '../components/audioplayer';
import DateFilter from '../components/DateFilter';
import ChannelInsightsSection from '../components/ChannelInsightsSection';
import PageHeader from '../components/PageHeader';
import { useDateRangeStorage } from "../hooks/useDateRangeStorage";
import { useTheme } from '../context/ThemeContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useCallDashboardQuery, usePaginatedCallDetailsQuery } from '../hooks/queries/useAnalyticsQueries';
import { Button, Input, message } from 'antd';
import dayjs from 'dayjs';
import { 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  FileText, 
  Users, 
  X,
  Headphones,
  Hash,
  User,
  Gauge,
  MoreHorizontal,
  VolumeX,
  MessageSquare,
  Smile,
  Meh,
  Frown,
  Phone,
  Calendar,
  RefreshCw,
  Clock,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Briefcase,
  Scale
} from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface ExtendedCallDetail extends CallDetail {
  audioBlobUrl?: string;
}

type CallNote = {
  note_id: number;
  transcription_id: number;
  user_id: number | null;
  note_text: string;
  timestamp_sec: number | null;
  created_at: string | null;
  user_name?: string | null;
  user_email?: string | null;
};

// Evaluation domain display labels
const DOMAIN_LABELS: Record<string, { title: string; icon: React.ReactNode }> = {
  toneAndBehavior: { title: 'Tone & Behavior', icon: <Smile className="w-4 h-4" /> },
  compliance: { title: 'Compliance', icon: <ShieldCheck className="w-4 h-4" /> },
  processAdherence: { title: 'Process Adherence', icon: <Briefcase className="w-4 h-4" /> },
  commercialIntegrity: { title: 'Commercial Integrity', icon: <Scale className="w-4 h-4" /> },
};
const SUBMETRIC_LABELS: Record<string, string> = {
  empathy: 'Empathy',
  politeness: 'Politeness',
  abuseDetected: 'Abuse detected',
  deescalationAttempted: 'De-escalation attempted',
  clarity: 'Clarity',
  professionalism: 'Professionalism',
  mandatoryDisclosures: 'Mandatory disclosures',
  forbiddenPhraseUsed: 'Forbidden phrase used',
  regulatoryScriptPresent: 'Regulatory script present',
  contractualObligationMet: 'Contractual obligation met',
  regulatoryScripts: 'Script adherence',
  personalInfoHandling: 'Personal info handling',
  identityVerification: 'Identity verification',
  openingClosingProtocols: 'Opening/closing protocols',
  escalationHandling: 'Escalation handling',
  documentationSteps: 'Documentation steps',
  escalationProtocolFollowed: 'Escalation protocol followed',
  missellingDetected: 'Mis-selling detected',
  overpromising: 'Over-promising',
  offerDeviation: 'Offer deviation',
  pricingConsistency: 'Pricing consistency',
};
const NEGATIVE_METRICS = new Set(['abuseDetected', 'forbiddenPhraseUsed', 'missellingDetected', 'overpromising', 'offerDeviation']);

function parseEmotionScores(raw: any): Array<{ emotion: string; score: number }> {
  if (!raw) return [];
  let obj: any = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!obj || typeof obj !== 'object') return [];
  const keys = ['joy', 'anger', 'sadness', 'fear', 'surprise'];
  const out = keys
    .map((k) => {
      const v = obj[k];
      const num = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
      return { emotion: k, score: Number.isFinite(num) ? num : 0 };
    })
    .filter((x) => x.emotion);
  return out;
}

const EmotionBreakdownChart: React.FC<{ emotionScores?: any }> = ({ emotionScores }) => {
  const { theme } = useTheme();
  const data = React.useMemo(() => parseEmotionScores(emotionScores), [emotionScores]);

  if (!data.length) {
    return (
      <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
        No emotion data available.
      </p>
    );
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const p = payload[0]?.payload;
    return (
      <div className="bg-dark-800/95 backdrop-blur-md border border-white/10 rounded-xl p-3 shadow-2xl">
        <p className="text-white font-medium capitalize">{p.emotion}</p>
        <p className="text-dark-300 text-sm mt-1">{Number(p.score).toFixed(3)}</p>
      </div>
    );
  };

  return (
    <div className="h-44">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
          <XAxis dataKey="emotion" tickFormatter={(v) => String(v).slice(0, 3)} />
          <YAxis domain={[0, 'auto']} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="score" fill={theme === 'dark' ? '#a855f7' : '#7c3aed'} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

// Format date/time for call list: prefer call start, fallback to created
function formatCallDateTime(call: CallDetail): string {
  const raw = call.callStartTime || call.createdAt;
  if (!raw) return '—';
  const d = dayjs(raw);
  return d.isValid() ? d.format('DD MMM YYYY, h:mm A') : '—';
}

// Sentiment Badge Component
const SentimentBadge: React.FC<{ label?: string | null; score?: number | null }> = ({ label, score }) => {
  if (!label) return <span className="text-dark-500">—</span>;
  
  const normalized = label.toLowerCase();
  const config = {
    positive: { icon: <Smile className="w-3.5 h-3.5" />, color: 'text-green-400 bg-green-500/10 border-green-500/20' },
    negative: { icon: <Frown className="w-3.5 h-3.5" />, color: 'text-red-400 bg-red-500/10 border-red-500/20' },
    neutral: { icon: <Meh className="w-3.5 h-3.5" />, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  };
  
  const { icon, color } = config[normalized as keyof typeof config] || config.neutral;
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${color}`}>
      {icon}
      {label}
      {score !== null && score !== undefined && (
        <span className="opacity-70">({score})</span>
      )}
    </span>
  );
};

// Parse diarization text into structured segments
const parseDiarization = (text: string) => {
  const segments: Array<{ speaker: string; time?: string; text: string }> = [];
  
  // Match pattern like [0.01 - 0.57] SPEAKER_01: text or [0.01 - 0.57] SPEAKER_00: text
  const regex = /\[(\d+\.?\d*)\s*-\s*(\d+\.?\d*)\]\s*(SPEAKER_\d+|Speaker\s*\d+|Agent|Customer|Caller|Receiver)[:\s]+([^[\]]+?)(?=\[|$)/gi;
  
  let match;
  while ((match = regex.exec(text)) !== null) {
    const startTime = parseFloat(match[1]);
    const endTime = parseFloat(match[2]);
    const speaker = match[3];
    const content = match[4].trim();
    
    // Format time as MM:SS
    const formatTime = (seconds: number) => {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };
    
    if (content) {
      segments.push({
        speaker: speaker,
        time: `${formatTime(startTime)} - ${formatTime(endTime)}`,
        text: content
      });
    }
  }
  
  // If no matches found with timestamp pattern, try simple line-by-line parsing
  if (segments.length === 0) {
    const lines = text.split('\n').filter(line => line.trim());
    for (const line of lines) {
      const simpleMatch = line.match(/^(SPEAKER_\d+|Speaker\s*\d+|Agent|Customer|Caller|Receiver)[:\s]+(.+)/i);
      if (simpleMatch) {
        segments.push({
          speaker: simpleMatch[1],
          text: simpleMatch[2].trim()
        });
      } else if (line.trim()) {
        segments.push({ speaker: 'Unknown', text: line.trim() });
      }
    }
  }
  
  return segments;
};

const getSpeakerIndex = (speaker: string): number => {
  const lowered = speaker.toLowerCase();
  if (lowered.includes('agent') || lowered.includes('receiver')) return 0;
  if (lowered.includes('customer') || lowered.includes('caller')) return 1;

  const match = lowered.match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : 0;
};

const isPrimarySpeaker = (speaker: string): boolean => getSpeakerIndex(speaker) % 2 === 0;

const getSpeakerLabel = (speaker: string): string => `Speaker ${getSpeakerIndex(speaker) + 1}`;

const getSpeakerInitial = (speaker: string): string => `S${getSpeakerIndex(speaker) + 1}`;

const CallDetailsPage: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState<string>("");
  const [transcriptSearch, setTranscriptSearch] = useState<string>("");
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkTag, setBulkTag] = useState('');
  const [bulkApplying, setBulkApplying] = useState(false);
  
  // Modal states
  const [selectedCall, setSelectedCall] = useState<ExtendedCallDetail | null>(null);
  const [modalType, setModalType] = useState<"Transcription" | "Diarization" | "Audio" | "Analysis" | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement | null }>({});
  const [notes, setNotes] = useState<CallNote[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [audioTimeSec, setAudioTimeSec] = useState(0);
  const seekToRef = useRef<((sec: number) => void) | null>(null);

  const { 
    dateRange, 
    saveDateRange
  } = useDateRangeStorage({
    pageKey: 'call-details-page'
  });
  const debouncedTranscriptSearch = useDebouncedValue(transcriptSearch.trim(), 400);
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

  const queryResult = usePaginatedCallDetailsQuery('call', {
    ...formattedRange,
    page: currentPage,
    search: debouncedTranscriptSearch || undefined,
  });
  const dashboardInsightsQuery = useCallDashboardQuery(formattedRange);
  const { data, isPending, isFetching, refetch } = queryResult;
  const callDetails = data?.callDetails ?? [];
  const pagination = data?.pagination ?? null;
  const totalCount = pagination?.total ?? data?.callStats.totalCalls ?? 0;

  useEffect(() => {
    if (debouncedTranscriptSearch !== transcriptSearch.trim()) {
      setCurrentPage(1);
    }
  }, [debouncedTranscriptSearch, transcriptSearch]);

  useEffect(() => {
    if (queryResult.error) {
      setError(queryResult.error instanceof Error ? queryResult.error.message : 'An unexpected error occurred');
      return;
    }

    setError(null);
  }, [queryResult.error]);

  // Modal handlers
  const openModal = async (
    call: ExtendedCallDetail,
    type: "Transcription" | "Diarization" | "Audio" | "Analysis"
  ) => {
    if (type === "Transcription" || type === "Diarization") {
      setSelectedCall(call);
      setModalType(type);
      document.body.style.overflow = "hidden";
      return;
    }

    if (type === "Audio" || type === "Analysis") {
      setSelectedCall(call);
      setModalType(type);
      setIsAudioLoading(true);
      document.body.style.overflow = "hidden";

      try {
        // Audio is optional for analysis view; load it if present
        if (call.audioUrl) {
          const blobUrl = await AnalyticsService.getAuthenticatedAudioBlob(call.audioUrl);
          if (blobUrl) {
            setSelectedCall({ ...call, audioBlobUrl: blobUrl });
          }
        }
      } catch {
        // Don't block analysis view if audio fails
        if (type === "Audio") {
          message.error("An error occurred while loading the audio.");
          closeModal();
        }
      } finally {
        setIsAudioLoading(false);
      }
    }
  };

  const closeModal = () => {
    setSelectedCall(null);
    setModalType(null);
    setIsAudioLoading(false);
    setNotes([]);
    setNoteText('');
    setAudioTimeSec(0);
    seekToRef.current = null;
    document.body.style.overflow = "auto";

    if (selectedCall) {
      const audioElement = audioRefs.current[selectedCall.telecallerId];
      if (audioElement && !audioElement.paused) {
        audioElement.pause();
      }
    }
  };

  const formatMmSs = (sec: number | null | undefined) => {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    const mm = Math.floor(s / 60);
    const ss = Math.floor(s % 60);
    return `${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')}`;
  };

  const loadNotes = async (transcriptionId: number) => {
    setNotesLoading(true);
    try {
      const res = await AnalyticsService.getCallNotes(transcriptionId);
      if (res.success && res.data) setNotes(res.data as any);
      else setNotes([]);
    } catch {
      setNotes([]);
    } finally {
      setNotesLoading(false);
    }
  };

  const addNote = async () => {
    if (!selectedCall) return;
    const text = noteText.trim();
    if (!text) return;
    setAddingNote(true);
    const ts = Math.max(0, Math.floor(audioTimeSec || 0));
    const res = await AnalyticsService.addCallNote(selectedCall.transcriptionId, { note_text: text, timestamp_sec: ts });
    setAddingNote(false);
    if (!res.success) {
      message.error(res.message || 'Failed to add note');
      return;
    }
    setNoteText('');
    void loadNotes(selectedCall.transcriptionId);
  };

  // Keyboard handler for modal
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeModal();
      }
    };

    if (modalType) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalType]);

  useEffect(() => {
    const tid = selectedCall?.transcriptionId;
    if (!tid || modalType !== 'Analysis') return;
    void loadNotes(tid);
  }, [modalType, selectedCall?.transcriptionId]);

  const handlePageChange = (newPage: number) => {
    if (!pagination) return;
    if (newPage >= 1 && newPage <= pagination.totalPages && newPage !== currentPage) {
      setCurrentPage(newPage);
    }
  };

  const handleDateRangeChange = (startDate?: string, endDate?: string) => {
    if (startDate && endDate) {
      saveDateRange([dayjs(startDate), dayjs(endDate)]);
    }
    setCurrentPage(1);
  };

  const handleRetry = () => {
    setError(null);
    void refetch();
  };

  const filteredCallDetails = callDetails.filter(
    (call) =>
      call.agentName.toLowerCase().includes(searchText.toLowerCase()) ||
      call.telecallerId.toString().toLowerCase().includes(searchText.toLowerCase())
  );

  const applyBulkTag = async () => {
    const tag = bulkTag.trim();
    if (!tag || selectedIds.size === 0) return;
    setBulkApplying(true);
    const res = await AnalyticsService.bulkUpdateCallTags({
      transcription_ids: Array.from(selectedIds),
      tag,
      action: 'add',
    });
    setBulkApplying(false);
    if (!res.success) {
      message.error(res.message || 'Failed to apply tag');
      return;
    }
    message.success(`Tagged ${selectedIds.size} call(s)`);
    setBulkTag('');
    setSelectedIds(new Set());
    await queryClient.invalidateQueries({ queryKey: ['details', 'call'] });
    void refetch();
  };

  const renderPageNumbers = () => {
    if (!pagination || !pagination.totalPages) return null;
    
    const pages: (number | string)[] = [];
    const totalPages = pagination.totalPages;

    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 4) pages.push("...");
      const startPage = Math.max(2, currentPage - 1);
      const endPage = Math.min(totalPages - 1, currentPage + 1);
      for (let i = startPage; i <= endPage; i++) pages.push(i);
      if (currentPage < totalPages - 3) pages.push("...");
      pages.push(totalPages);
    }

    return pages.map((p, idx) =>
      typeof p === "number" ? (
        <button
          key={`page-${p}`}
          onClick={() => handlePageChange(p)}
          disabled={p === currentPage}
          className={`w-10 h-10 rounded-lg text-sm font-medium transition-all duration-300 ${
            p === currentPage
              ? "bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-neon"
              : theme === 'dark'
                ? "bg-dark-800/50 text-dark-400 hover:bg-dark-700/50 hover:text-white border border-white/5"
                : "bg-white text-dark-500 hover:bg-dark-100 hover:text-dark-900 border border-black/10"
          }`}
        >
          {p}
        </button>
      ) : (
        <span key={`ellipsis-${idx}`} className={`px-2 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
          <MoreHorizontal className="w-4 h-4" />
        </span>
      )
    );
  };

  if (isPending && callDetails.length === 0) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[600px]">
        <div className="glass-card p-8 text-center max-w-md">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-500/10 flex items-center justify-center">
            <Phone className="w-8 h-8 text-red-400" />
          </div>
          <h3 className={`text-xl font-semibold mb-2 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Unable to Load Calls</h3>
          <p className={`mb-6 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>{error}</p>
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
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        icon={<Phone className="w-6 h-6 text-primary-400" />}
        title="Call Details"
        subtitle="View and analyze individual call recordings, transcriptions, and diarizations"
        actions={
          <>
            <DateFilter
              selectedRange={dateRange}
              onApply={handleDateRangeChange}
              loading={isFetching}
              buttonText="Apply"
            />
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

      <ChannelInsightsSection
        title="Call Review Insights"
        subtitle="Use premium quality and sentiment visuals to understand the selected call set before reviewing individual records."
        weeklyData={dashboardInsightsQuery.data?.weeklyData ?? []}
        sentimentTrend={dashboardInsightsQuery.data?.sentimentTrend ?? []}
        stats={dashboardInsightsQuery.data?.callStats ?? null}
        accentColor="#14b8a6"
        accentSoftClass="bg-primary-500/10"
        icon={<Phone className="w-5 h-5 text-primary-400" />}
      />

      {/* Main Content Card */}
      <div className="relative glass-card overflow-hidden">
        {isFetching && (
          <div className={`absolute inset-0 backdrop-blur-sm flex items-center justify-center z-20 ${
            theme === 'dark' ? 'bg-dark-900/80' : 'bg-white/80'
          }`}>
            <LoadingSpinner />
          </div>
        )}

        {/* Table Header */}
        <div className={`px-6 py-5 border-b ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className={`text-lg font-semibold flex items-center gap-2 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                <FileText className="w-5 h-5 text-primary-400" />
                All Calls
              </h2>
              <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                {totalCount.toLocaleString()} total records
              </p>
            </div>
            
            <div className="relative w-full sm:w-80">
              <Search className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`} />
              <input
                type="text"
                placeholder="Search by Agent or ID..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                className={`w-full pl-11 pr-4 py-3 rounded-xl text-sm
                         focus:outline-none focus:border-primary-500/50
                         transition-all duration-300 ${
                  theme === 'dark'
                    ? 'bg-dark-800/50 border border-white/10 text-white placeholder-dark-500 focus:bg-dark-800'
                    : 'bg-white/80 border border-black/10 text-dark-900 placeholder-dark-400 focus:bg-white'
                }`}
              />
            </div>

            <div className="relative w-full sm:w-96">
              <Search className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`} />
              <input
                type="text"
                placeholder="Search transcript text…"
                value={transcriptSearch}
                onChange={(e) => {
                  setTranscriptSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className={`w-full pl-11 pr-4 py-3 rounded-xl text-sm
                         focus:outline-none focus:border-primary-500/50
                         transition-all duration-300 ${
                  theme === 'dark'
                    ? 'bg-dark-800/50 border border-white/10 text-white placeholder-dark-500 focus:bg-dark-800'
                    : 'bg-white/80 border border-black/10 text-dark-900 placeholder-dark-400 focus:bg-white'
                }`}
              />
            </div>
          </div>

          {/* Bulk actions */}
          {selectedIds.size > 0 && (
            <div className={`mt-4 p-4 rounded-xl border flex items-center justify-between gap-3 flex-wrap ${
              theme === 'dark' ? 'bg-dark-800/30 border-white/5' : 'bg-white border-black/5'
            }`}>
              <div className={`text-sm ${theme === 'dark' ? 'text-dark-200' : 'text-dark-700'}`}>
                <span className="font-semibold text-primary-400">{selectedIds.size}</span> selected
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Input
                  value={bulkTag}
                  onChange={(e) => setBulkTag(e.target.value)}
                  placeholder="Tag (e.g. VIP)"
                  style={{ width: 220 }}
                />
                <Button type="primary" onClick={() => void applyBulkTag()} loading={bulkApplying} disabled={!bulkTag.trim()}>
                  Apply tag
                </Button>
                <Button onClick={() => setSelectedIds(new Set())}>
                  Clear
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 z-10">
              <tr className={`backdrop-blur-sm ${theme === 'dark' ? 'bg-dark-800/90' : 'bg-slate-100/90'}`}>
                {[
                  { label: "", icon: null },
                  { label: "Date & Time", icon: <Clock className="w-3.5 h-3.5" /> },
                  { label: "ID", icon: <Hash className="w-3.5 h-3.5" /> },
                  { label: "Agent", icon: <User className="w-3.5 h-3.5" /> },
                  { label: "Tags", icon: null },
                  { label: "Quality", icon: <Gauge className="w-3.5 h-3.5" /> },
                  { label: "Sentiment", icon: <Smile className="w-3.5 h-3.5" /> },
                  { label: "Silence", icon: <VolumeX className="w-3.5 h-3.5" /> },
                  { label: "Talk-Over", icon: <MessageSquare className="w-3.5 h-3.5" /> },
                  { label: "Score", icon: null },
                  { label: "Audio", icon: <Headphones className="w-3.5 h-3.5" /> },
                  { label: "Transcription", icon: <FileText className="w-3.5 h-3.5" /> },
                  { label: "Diarization", icon: <Users className="w-3.5 h-3.5" /> },
                ].map(({ label, icon }) => (
                  <th
                    key={label}
                    className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider 
                             text-primary-400 border-b border-primary-500/20"
                  >
                    <div className="flex items-center gap-2">
                      {icon && <span className="text-primary-500/60">{icon}</span>}
                      {label}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredCallDetails.map((call, index) => (
                <tr
                  key={`${call.telecallerId}-${index}`}
                  className={`group border-b transition-colors duration-200 ${
                    theme === 'dark' 
                      ? 'border-white/5 hover:bg-primary-500/5' 
                      : 'border-black/5 hover:bg-primary-500/5'
                  }`}
                >
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(call.transcriptionId)}
                      onChange={(e) => {
                        setSelectedIds((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(call.transcriptionId);
                          else next.delete(call.transcriptionId);
                          return next;
                        });
                      }}
                      className="h-4 w-4 accent-primary-500"
                      aria-label={`Select call ${call.transcriptionId}`}
                    />
                  </td>
                  <td className="px-4 py-4">
                    <div className={`flex flex-col text-xs ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                      <span className="font-medium whitespace-nowrap">{formatCallDateTime(call)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`font-mono text-xs ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`} title={call.audioFileName}>
                      {call.audioFileName || call.transcriptionId}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-400/20 to-accent-500/20 
                                    flex items-center justify-center text-xs font-semibold text-primary-400">
                        {call.agentName?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <span className={`font-medium text-sm truncate max-w-[100px] ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`} title={call.agentName}>
                        {call.agentName}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    {call.tags && call.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 max-w-[180px]">
                        {call.tags.slice(0, 3).map((t) => (
                          <span
                            key={t}
                            className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border ${
                              theme === 'dark'
                                ? 'bg-primary-500/10 text-primary-300 border-primary-500/20'
                                : 'bg-primary-500/10 text-primary-700 border-primary-500/20'
                            }`}
                            title={t}
                          >
                            {t}
                          </span>
                        ))}
                        {call.tags.length > 3 && (
                          <span className={`text-[11px] ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                            +{call.tags.length - 3}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className={theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}>—</span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <QualityBadge quality={call.quality} />
                  </td>
                  <td className="px-4 py-4">
                    <SentimentBadge label={call.sentimentLabel} score={call.sentimentScore} />
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5 text-xs">
                      <VolumeX className="w-3.5 h-3.5 text-amber-400" />
                      <span className={theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}>{call.silenceTime || 0}s</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5 text-xs">
                      <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                      <span className={theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}>{call.talkOverCount || 0}x</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`text-xs truncate max-w-[150px] block ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`} title={call.reasonForScore}>
                      {call.reasonForScore?.length > 30 
                        ? call.reasonForScore.substring(0, 30) + '...' 
                        : call.reasonForScore}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      onClick={() => openModal(call as ExtendedCallDetail, "Audio")}
                      disabled={!call.audioUrl}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium
                               bg-accent-500/10 text-accent-400 border border-accent-500/20
                               hover:bg-accent-500/20 hover:border-accent-500/30
                               disabled:bg-dark-800/50 disabled:text-dark-500 disabled:border-dark-700
                               disabled:cursor-not-allowed transition-all duration-200"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Play
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      onClick={() => openModal(call as ExtendedCallDetail, "Analysis")}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium
                               bg-primary-500/10 text-primary-400 border border-primary-500/20
                               hover:bg-primary-500/20 hover:border-primary-500/30
                               transition-all duration-200"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Analyze
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      onClick={() => openModal(call as ExtendedCallDetail, "Diarization")}
                      disabled={!call.diarization}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium
                               bg-purple-500/10 text-purple-400 border border-purple-500/20
                               hover:bg-purple-500/20 hover:border-purple-500/30
                               disabled:bg-dark-800/50 disabled:text-dark-500 disabled:border-dark-700
                               disabled:cursor-not-allowed transition-all duration-200"
                    >
                      <Users className="w-3.5 h-3.5" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className={`flex items-center justify-between px-6 py-4 border-t ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={!pagination || currentPage <= 1}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                     disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 ${
              theme === 'dark'
                ? 'bg-dark-800/50 text-dark-400 border border-white/5 hover:bg-dark-700/50 hover:text-white hover:border-white/10'
                : 'bg-white text-dark-500 border border-black/10 hover:bg-dark-100 hover:text-dark-900 hover:border-black/20'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          
          <div className="flex items-center gap-2">
            {renderPageNumbers()}
          </div>
          
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={!pagination || currentPage >= pagination.totalPages}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium
                     disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 ${
              theme === 'dark'
                ? 'bg-dark-800/50 text-dark-400 border border-white/5 hover:bg-dark-700/50 hover:text-white hover:border-white/10'
                : 'bg-white text-dark-500 border border-black/10 hover:bg-dark-100 hover:text-dark-900 hover:border-black/20'
            }`}
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Enhanced Modal */}
      {selectedCall && modalType && (
        <div className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0" 
            onClick={closeModal}
          />
          <div className="theme-modal-surface relative w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-2xl animate-scale-in">
            {/* Modal Header */}
            <div className="theme-modal-header flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-4">
                <button
                  onClick={closeModal}
                  className={`p-2 rounded-lg transition-all duration-200 ${
                    theme === 'dark' 
                      ? 'hover:bg-white/10 text-dark-400 hover:text-white'
                      : 'hover:bg-black/5 text-dark-500 hover:text-dark-900'
                  }`}
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${
                    modalType === "Audio" ? "bg-accent-500/10" :
                    modalType === "Transcription" || modalType === "Analysis" ? "bg-primary-500/10" :
                    "bg-purple-500/10"
                  }`}>
                    {modalType === "Audio" && <Headphones className="w-6 h-6 text-accent-400" />}
                    {modalType === "Transcription" && <FileText className="w-6 h-6 text-primary-400" />}
                    {modalType === "Analysis" && <Sparkles className="w-6 h-6 text-primary-400" />}
                    {modalType === "Diarization" && <Users className="w-6 h-6 text-purple-400" />}
                  </div>
                  <div>
                    <h3 className="theme-text-primary text-xl font-semibold">
                      {modalType === "Audio" && "Audio Playback"}
                      {modalType === "Transcription" && "Call Transcription"}
                      {modalType === "Analysis" && "Post-Call Analysis"}
                      {modalType === "Diarization" && "Speaker Diarization"}
                    </h3>
                    <div className="theme-text-secondary flex items-center gap-3 text-sm">
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" />
                        {selectedCall.agentName}
                      </span>
                      <span>•</span>
                      <span className="font-mono">ID: {selectedCall.transcriptionId}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <QualityBadge quality={selectedCall.quality} />
                <button
                  onClick={closeModal}
                  className={`p-2 rounded-lg transition-all duration-200 ml-2 ${
                    theme === 'dark' 
                      ? 'hover:bg-white/10 text-dark-400 hover:text-white'
                      : 'hover:bg-black/5 text-dark-500 hover:text-dark-900'
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-100px)]">
              {/* Audio Modal */}
              {modalType === "Audio" && (
                <>
                  {isAudioLoading ? (
                    <div className="flex flex-col items-center justify-center py-16">
                      <LoadingSpinner />
                      <p className="theme-text-secondary mt-4">Loading audio file...</p>
                    </div>
                  ) : (
                    selectedCall.audioBlobUrl && (
                      <AudioPlayer
                        audioUrl={selectedCall.audioBlobUrl}
                        telecallerId={selectedCall.telecallerId}
                        agentName={selectedCall.agentName}
                        transcript={selectedCall.transcript}
                        diarization={selectedCall.diarization || undefined}
                        onTimeUpdate={setAudioTimeSec}
                        onSeekAvailable={(seek) => { seekToRef.current = seek; }}
                      />
                    )
                  )}
                </>
              )}

              {/* Analysis Modal */}
              {modalType === "Analysis" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left: Call meta + scoring */}
                  <aside className="lg:col-span-4 space-y-4">
                    <div className="theme-panel p-4">
                      <h4 className="text-sm font-semibold text-primary-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        Overview
                      </h4>

                      <div className="flex flex-wrap items-center gap-3">
                        <QualityBadge quality={selectedCall.quality} />
                        <SentimentBadge label={selectedCall.sentimentLabel} score={selectedCall.sentimentScore} />
                      </div>

                      <div className="mt-4 space-y-2 text-sm">
                        <div className={`flex items-center justify-between ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                          <span className="flex items-center gap-2">
                            <VolumeX className="w-4 h-4 text-amber-400" />
                            Silence
                          </span>
                          <span className="font-mono">{selectedCall.silenceTime || 0}s</span>
                        </div>
                        <div className={`flex items-center justify-between ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                          <span className="flex items-center gap-2">
                            <MessageSquare className="w-4 h-4 text-purple-400" />
                            Talk-over
                          </span>
                          <span className="font-mono">{selectedCall.talkOverCount || 0}x</span>
                        </div>
                        {selectedCall.callStartTime && (
                          <div className={`flex items-center justify-between ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                            <span className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-primary-400" />
                              Call time
                            </span>
                            <span className="font-mono">{selectedCall.callStartTime}</span>
                          </div>
                        )}
                        {selectedCall.callDuration !== undefined && (
                          <div className={`flex items-center justify-between ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                            <span className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-accent-400" />
                              Duration
                            </span>
                            <span className="font-mono">{selectedCall.callDuration}s</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="theme-panel p-4">
                      <h4 className="text-sm font-semibold text-purple-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        Emotion breakdown
                      </h4>
                      <EmotionBreakdownChart emotionScores={(selectedCall as any)?.emotionScores} />
                    </div>

                    <div className="theme-panel p-4">
                      <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Gauge className="w-4 h-4" />
                        Scoring signals
                      </h4>
                      {selectedCall.reasonForScore ? (
                        <ul className="space-y-2">
                          {selectedCall.reasonForScore
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean)
                            .slice(0, 12)
                            .map((item, idx) => (
                              <li
                                key={`${item}-${idx}`}
                                className={`text-sm px-3 py-2 rounded-lg border ${
                                  theme === 'dark'
                                    ? 'bg-amber-500/5 border-amber-500/15 text-dark-200'
                                    : 'bg-amber-500/10 border-amber-500/20 text-dark-800'
                                }`}
                              >
                                {item}
                              </li>
                            ))}
                        </ul>
                      ) : (
                        <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                          No scoring details available.
                        </p>
                      )}
                    </div>

                    {/* Evaluation domains (four-domain framework) */}
                    {selectedCall.evaluationDomains && (
                      <div className="theme-panel p-4">
                        <h4 className="text-sm font-semibold text-primary-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <Sparkles className="w-4 h-4" />
                          Evaluation domains
                        </h4>
                        <div className="space-y-3">
                          {(Object.entries(selectedCall.evaluationDomains) as [keyof EvaluationDomains, Record<string, boolean>][]).map(([domainKey, subMetrics]) => {
                            const meta = DOMAIN_LABELS[domainKey];
                            if (!meta || !subMetrics || typeof subMetrics !== 'object') return null;
                            const entries = Object.entries(subMetrics).filter(([, v]) => v !== undefined);
                            if (entries.length === 0) return null;
                            return (
                              <div key={domainKey} className="space-y-1.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-primary-400">
                                  {meta.icon}
                                  {meta.title}
                                </div>
                                <ul className="space-y-1 pl-6">
                                  {entries.map(([key, value]) => {
                                    const label = SUBMETRIC_LABELS[key] || key;
                                    const isNegative = NEGATIVE_METRICS.has(key);
                                    const pass = isNegative ? !value : value;
                                    return (
                                      <li
                                        key={key}
                                        className={`text-xs px-2 py-1 rounded border ${
                                          pass
                                            ? theme === 'dark' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-green-500/10 border-green-500/20 text-green-700'
                                            : theme === 'dark' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-red-500/10 border-red-500/20 text-red-700'
                                        }`}
                                      >
                                        {label}: {pass ? (isNegative ? 'Not detected' : 'Pass') : (isNegative ? 'Detected' : 'Not detected')}
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </aside>

                  {/* Center: Audio + conversation */}
                  <section className="lg:col-span-8 space-y-4">
                    <div className="theme-panel p-4">
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <h4 className="text-sm font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                          <MessageSquare className="w-4 h-4" />
                          Notes
                        </h4>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-mono ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                            {formatMmSs(audioTimeSec)}
                          </span>
                          <Button size="small" onClick={() => selectedCall && void loadNotes(selectedCall.transcriptionId)} disabled={notesLoading}>
                            Refresh
                          </Button>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Input.TextArea
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Leave coaching feedback linked to this moment…"
                          autoSize={{ minRows: 2, maxRows: 4 }}
                        />
                        <Button type="primary" onClick={() => void addNote()} loading={addingNote} disabled={!noteText.trim()}>
                          Add @ {formatMmSs(audioTimeSec)}
                        </Button>
                      </div>

                      <div className="mt-4">
                        {notesLoading ? (
                          <div className="py-6"><LoadingSpinner /></div>
                        ) : notes.length === 0 ? (
                          <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>No notes yet.</p>
                        ) : (
                          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                            {notes.map((n) => (
                              <button
                                key={n.note_id}
                                onClick={() => {
                                  if (n.timestamp_sec != null) seekToRef.current?.(n.timestamp_sec);
                                }}
                                className={`w-full text-left p-3 rounded-xl border transition-colors ${
                                  theme === 'dark'
                                    ? 'bg-dark-900/20 border-white/5 hover:border-white/10 hover:bg-white/5'
                                    : 'bg-slate-50 border-black/5 hover:border-black/10 hover:bg-black/5'
                                }`}
                                title={n.timestamp_sec != null ? 'Click to jump to timestamp' : undefined}
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <span className="text-xs font-mono text-primary-400">
                                    {n.timestamp_sec != null ? formatMmSs(n.timestamp_sec) : '—'}
                                  </span>
                                  <span className={`text-[11px] ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
                                    {n.user_name || n.user_email || 'User'} • {n.created_at ? dayjs(n.created_at).format('DD MMM, h:mm A') : '—'}
                                  </span>
                                </div>
                                <p className={`mt-1 text-sm whitespace-pre-wrap ${
                                  theme === 'dark' ? 'text-dark-200' : 'text-dark-700'
                                }`}>
                                  {n.note_text}
                                </p>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="theme-panel p-4">
                      <h4 className="text-sm font-semibold text-accent-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Headphones className="w-4 h-4" />
                        Playback
                      </h4>
                      {isAudioLoading ? (
                        <div className="flex items-center gap-3">
                          <LoadingSpinner />
                          <span className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>Loading audio…</span>
                        </div>
                      ) : selectedCall.audioBlobUrl ? (
                        <AudioPlayer
                          audioUrl={selectedCall.audioBlobUrl}
                          telecallerId={selectedCall.telecallerId}
                          agentName={selectedCall.agentName}
                          transcript={selectedCall.transcript}
                          diarization={selectedCall.diarization || undefined}
                          onTimeUpdate={setAudioTimeSec}
                          onSeekAvailable={(seek) => { seekToRef.current = seek; }}
                        />
                      ) : (
                        <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                          No audio available for this call.
                        </p>
                      )}
                    </div>

                    <div className="theme-panel p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-semibold text-purple-400 uppercase tracking-wider flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          Conversation
                        </h4>
                        <button
                          onClick={() => setModalType(selectedCall.diarization ? "Diarization" : "Transcription")}
                          className={`text-xs font-medium px-3 py-2 rounded-lg border transition-colors ${
                            theme === 'dark'
                              ? 'bg-dark-800/60 border-white/5 text-dark-300 hover:text-white hover:border-white/10'
                              : 'bg-slate-100 border-black/10 text-dark-600 hover:text-dark-900 hover:border-black/20'
                          }`}
                        >
                          Open {selectedCall.diarization ? 'Diarization' : 'Transcript'}
                        </button>
                      </div>

                      {/* Chat-style render from diarization if present, else fallback to transcript */}
                      {selectedCall.diarization ? (
                        <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
                          {parseDiarization(selectedCall.diarization).map((segment, index) => {
                            const isPrimary = isPrimarySpeaker(segment.speaker);

                            return (
                              <div key={index} className={`flex ${isPrimary ? 'justify-start' : 'justify-end'}`}>
                                <div
                                  className={`max-w-[85%] rounded-2xl px-4 py-3 border ${
                                    isPrimary
                                      ? theme === 'dark'
                                        ? 'bg-primary-500/10 border-primary-500/20 text-dark-100'
                                        : 'bg-primary-500/10 border-primary-500/20 text-dark-900'
                                      : theme === 'dark'
                                        ? 'bg-accent-500/10 border-accent-500/20 text-dark-100'
                                        : 'bg-accent-500/10 border-accent-500/20 text-dark-900'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-3 mb-1">
                                    <span className={`text-[11px] font-semibold ${
                                      isPrimary ? 'text-primary-400' : 'text-accent-400'
                                    }`}>
                                      {getSpeakerLabel(segment.speaker)}
                                    </span>
                                    {segment.time && (
                                      <span className={`text-[10px] font-mono ${
                                        theme === 'dark' ? 'text-dark-400' : 'text-dark-500'
                                      }`}>
                                        {segment.time}
                                      </span>
                                    )}
                                  </div>
                                  <p className={`text-sm leading-relaxed whitespace-pre-wrap ${
                                    theme === 'dark' ? 'text-dark-100' : 'text-dark-800'
                                  }`}>
                                    {segment.text}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className={`text-sm whitespace-pre-wrap leading-relaxed ${
                          theme === 'dark' ? 'text-dark-200' : 'text-dark-700'
                        }`}>
                          {selectedCall.transcript || 'No transcription available.'}
                        </p>
                      )}
                    </div>
                  </section>
                </div>
              )}

              {/* Transcription Modal */}
              {modalType === "Transcription" && (
                <div className="space-y-4">
                  {/* Call Info Bar */}
                  <div className="theme-panel flex flex-wrap items-center gap-4 p-4">
                    <div className="flex items-center gap-2 text-sm">
                      <SentimentBadge label={selectedCall.sentimentLabel} score={selectedCall.sentimentScore} />
                    </div>
                    <div className={`flex items-center gap-2 text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                      <VolumeX className="w-4 h-4 text-amber-400" />
                      <span>Silence: {selectedCall.silenceTime || 0}s</span>
                    </div>
                    <div className={`flex items-center gap-2 text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                      <MessageSquare className="w-4 h-4 text-purple-400" />
                      <span>Talk-over: {selectedCall.talkOverCount || 0}x</span>
                    </div>
                  </div>

                  {/* Transcription Content */}
                  <div className="theme-panel p-6">
                    <h4 className="text-sm font-semibold text-primary-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <FileText className="w-4 h-4" />
                      Full Transcription
                    </h4>
                    <div className={`prose max-w-none ${theme === 'dark' ? 'prose-invert' : ''}`}>
                      <p className={`whitespace-pre-wrap leading-relaxed text-base ${theme === 'dark' ? 'text-dark-200' : 'text-dark-700'}`}>
                        {selectedCall.transcript || "No transcription available."}
                      </p>
                    </div>
                  </div>

                  {/* Score Reason */}
                  {selectedCall.reasonForScore && (
                    <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20">
                      <h4 className="text-sm font-semibold text-amber-400 mb-2 flex items-center gap-2">
                        <Gauge className="w-4 h-4" />
                        Quality Assessment
                      </h4>
                      <p className={`text-sm ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>{selectedCall.reasonForScore}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Diarization Modal */}
              {modalType === "Diarization" && (
                <div className="space-y-4">
                  {/* Call Info Bar */}
                  <div className="theme-panel flex flex-wrap items-center gap-4 p-4">
                    <div className="flex items-center gap-2 text-sm">
                      <SentimentBadge label={selectedCall.sentimentLabel} score={selectedCall.sentimentScore} />
                    </div>
                    <div className={`flex items-center gap-2 text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                      <Users className="w-4 h-4 text-purple-400" />
                      <span>Speaker Analysis</span>
                    </div>
                  </div>

                  {/* Diarization Content - Line by Line */}
                  <div className="theme-panel p-4">
                    <h4 className="text-sm font-semibold text-purple-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Conversation Flow
                    </h4>
                    
                    {selectedCall.diarization ? (
                      <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                        {parseDiarization(selectedCall.diarization).map((segment, index) => {
                          const isPrimary = isPrimarySpeaker(segment.speaker);
                          return (
                            <div 
                              key={index}
                              className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
                                theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-black/5'
                              } ${
                                isPrimary 
                                  ? theme === 'dark' ? 'bg-primary-500/10' : 'bg-primary-500/15' 
                                  : theme === 'dark' ? 'bg-accent-500/10' : 'bg-accent-500/15'
                              }`}
                            >
                              {/* Speaker Badge */}
                              <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                                isPrimary 
                                  ? 'bg-primary-500/20 text-primary-600' 
                                  : 'bg-accent-500/20 text-accent-600'
                              }`}>
                                {getSpeakerInitial(segment.speaker)}
                              </div>
                              
                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`text-xs font-semibold ${
                                    isPrimary ? 'text-primary-600' : 'text-accent-600'
                                  }`}>
                                    {getSpeakerLabel(segment.speaker)}
                                  </span>
                                  {segment.time && (
                                    <span className={`text-[10px] flex items-center gap-1 font-mono ${
                                      theme === 'dark' ? 'text-dark-400' : 'text-dark-500'
                                    }`}>
                                      <Clock className="w-3 h-3" />
                                      {segment.time}
                                    </span>
                                  )}
                                </div>
                                <p className={`text-sm leading-relaxed ${
                                  theme === 'dark' ? 'text-dark-200' : 'text-dark-700'
                                }`}>
                                  {segment.text}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className={`text-center py-8 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>No diarization data available.</p>
                    )}
                  </div>

                  {/* Raw Diarization (collapsible) */}
                  {selectedCall.diarization && (
                    <details className="group">
                      <summary className={`cursor-pointer p-4 rounded-xl border text-sm transition-colors ${
                        theme === 'dark' 
                          ? 'bg-dark-800/30 border-white/5 text-dark-400 hover:text-white' 
                          : 'bg-slate-100 border-black/5 text-dark-500 hover:text-dark-900'
                      }`}>
                        <span className="ml-2">View Raw Diarization Text</span>
                      </summary>
                      <div className="theme-panel mt-2 p-4">
                        <pre className={`text-xs whitespace-pre-wrap font-mono overflow-x-auto ${
                          theme === 'dark' ? 'text-dark-300' : 'text-dark-600'
                        }`}>
                          {selectedCall.diarization}
                        </pre>
                      </div>
                    </details>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CallDetailsPage;

