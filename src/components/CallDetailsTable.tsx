import React, { useState, useRef, useEffect } from "react";
import type {
  CallDetailsTableProps,
  CallDetail,
} from "../types/dashboard.types";
import QualityBadge from "./QualityBadge";
import AudioPlayer from "./audioplayer";
import { AnalyticsService } from "../services/api/AnalyticsService";
import LoadingSpinner from "./LoadingSpinner";
import { useTheme } from "../context/ThemeContext";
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
  Frown
} from "lucide-react";

interface CallDetailsTablePropsWithSearch extends CallDetailsTableProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  loading: boolean;
}

interface ExtendedCallDetail extends CallDetail {
  audioBlobUrl?: string;
}

// Helper to render sentiment badge
const SentimentBadge: React.FC<{ label?: string | null; score?: number | null }> = ({ label, score }) => {
  if (!label) return <span className="theme-text-muted">—</span>;
  
  const normalized = label.toLowerCase();
  const config = {
    positive: { icon: <Smile className="w-3.5 h-3.5" />, color: 'theme-badge theme-badge-success' },
    negative: { icon: <Frown className="w-3.5 h-3.5" />, color: 'theme-badge theme-badge-danger' },
    neutral: { icon: <Meh className="w-3.5 h-3.5" />, color: 'theme-badge theme-badge-warning' },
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

const CallDetailsTable: React.FC<CallDetailsTablePropsWithSearch> = ({
  callDetails,
  totalcount,
  pagination,
  currentPage,
  onPageChange,
  searchText,
  onSearchChange,
  loading,
}) => {
  const { theme } = useTheme();
  const [selectedCall, setSelectedCall] = useState<ExtendedCallDetail | null>(null);
  const [modalType, setModalType] = useState<"Transcription" | "Diarization" | "Audio" | null>(null);
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement | null }>({});
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);
  const [activeBlobUrls, setActiveBlobUrls] = useState<Set<string>>(new Set());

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

  const openModal = async (
    call: ExtendedCallDetail,
    type: "Transcription" | "Diarization" | "Audio"
  ) => {
    if (type === "Transcription" || type === "Diarization") {
      setSelectedCall(call);
      setModalType(type);
      document.body.style.overflow = "hidden";
      return;
    }

    if (type === "Audio") {
      setSelectedCall(call);
      setModalType("Audio");
      setIsAudioLoading(true);
      document.body.style.overflow = "hidden";

      try {
        const blobUrl = await AnalyticsService.getAuthenticatedAudioBlob(call.audioUrl!);

        if (blobUrl) {
          setSelectedCall({ ...call, audioBlobUrl: blobUrl });
        } else {
          alert("Could not load audio file. Please try again.");
          closeModal();
        }
      } catch {
        alert("An error occurred while loading the audio.");
        closeModal();
      } finally {
        setIsAudioLoading(false);
      }
    }
  };

  const closeModal = () => {
    setSelectedCall(null);
    setModalType(null);
    setIsAudioLoading(false);
    document.body.style.overflow = "auto";

    if (selectedCall) {
      const audioElement = audioRefs.current[selectedCall.telecallerId];
      if (audioElement && !audioElement.paused) {
        audioElement.pause();
      }
    }
  };

  const getAudioUrl = (call: ExtendedCallDetail): string | null => {
    return call.audioBlobUrl || call.audioUrl || null;
  };

  const renderPageNumbers = () => {
    if (!pagination || !pagination.totalPages) {
      return null;
    }
    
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
          onClick={() => onPageChange(p)}
          disabled={p === currentPage}
          className={`w-10 h-10 rounded-lg text-sm font-medium transition-all duration-300 ${
            p === currentPage
              ? "bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-neon"
              : theme === 'dark'
                ? "bg-dark-800/50 text-dark-400 hover:bg-dark-700/50 hover:text-white border border-white/5"
                : "bg-white text-dark-500 hover:bg-slate-100 hover:text-dark-900 border border-black/10"
          }`}
        >
          {p}
        </button>
      ) : (
        <span key={`ellipsis-${idx}`} className="theme-text-muted px-2">
          <MoreHorizontal className="w-4 h-4" />
        </span>
      )
    );
  };

  useEffect(() => {
    return () => {
      Object.values(audioRefs.current).forEach((audio) => {
        if (audio) {
          audio.pause();
          audio.src = "";
        }
      });

      activeBlobUrls.forEach((blobUrl) => {
        AnalyticsService.revokeAudioBlob(blobUrl);
      });
    };
  }, []);

  useEffect(() => {
    const newBlobUrls = new Set<string>();
    (callDetails as ExtendedCallDetail[]).forEach((call) => {
      if (call.audioBlobUrl) {
        newBlobUrls.add(call.audioBlobUrl);
      }
    });

    setActiveBlobUrls((prev) => new Set([...prev, ...newBlobUrls]));
  }, [callDetails]);

  return (
    <div className="theme-table-surface relative overflow-hidden rounded-2xl">
      {/* Loading Overlay */}
      {loading && (
        <div className="theme-loader-overlay absolute inset-0 z-20 flex items-center justify-center">
          <LoadingSpinner />
        </div>
      )}

      {/* Table Header */}
      <div className="theme-divider px-6 py-5 border-b">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="theme-text-primary flex items-center gap-2 text-lg font-semibold">
              <FileText className="w-5 h-5 text-primary-400" />
              Call Details
            </h2>
            <p className="theme-text-secondary mt-1 text-sm">
              {totalcount.toLocaleString()} total records
            </p>
          </div>
          
          {/* Search Input */}
          <div className="relative w-full sm:w-80">
            <Search className="theme-icon absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by Agent or ID..."
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
              className={`input-premium w-full rounded-xl py-3 pl-11 pr-4 text-sm transition-all duration-300 ${
                theme === 'dark' ? 'focus:bg-dark-800' : 'focus:bg-white'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-auto max-h-[65vh]">
        <table className="w-full">
          <thead className="sticky top-0 z-10">
            <tr className="theme-table-header-row">
              {[
                { label: "ID", icon: <Hash className="w-3.5 h-3.5" /> },
                { label: "Agent", icon: <User className="w-3.5 h-3.5" /> },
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
                  className="theme-divider border-b px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-primary-400"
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
            {(callDetails as ExtendedCallDetail[]).map((call, index) => {
              const audioUrl = getAudioUrl(call);
              return (
                <tr
                  key={`${call.telecallerId}-${index}`}
                  className={`group border-b transition-colors duration-200 hover:bg-primary-500/5 ${
                    theme === 'dark' ? 'border-white/5' : 'border-black/5'
                  }`}
                >
                  <td className="px-4 py-4">
                    <span className="theme-text-secondary font-mono text-xs">
                      {call.transcriptionId}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-400/20 to-accent-500/20 
                                    flex items-center justify-center text-xs font-semibold text-primary-400">
                        {call.agentName?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <span className="theme-text-primary max-w-[100px] truncate text-sm font-medium" title={call.agentName}>
                        {call.agentName}
                      </span>
                    </div>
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
                      <span className="theme-text-secondary">{call.silenceTime || 0}s</span>
                      {(call.silenceCount ?? 0) > 0 && (
                        <span className="theme-text-muted">({call.silenceCount}x)</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-1.5 text-xs">
                      <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                      <span className="theme-text-secondary">{call.talkOverCount || 0}x</span>
                      {(call.talkOverPercentage ?? 0) > 0 && (
                        <span className="theme-text-muted">({call.talkOverPercentage}%)</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="theme-text-secondary block max-w-[150px] truncate text-xs" title={call.reasonForScore}>
                      {call.reasonForScore?.length > 30 
                        ? call.reasonForScore.substring(0, 30) + '...' 
                        : call.reasonForScore}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      onClick={() => openModal(call, "Audio")}
                      disabled={!audioUrl}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                               bg-accent-500/10 text-accent-400 border border-accent-500/20
                               hover:bg-accent-500/20 hover:border-accent-500/30
                               disabled:opacity-50
                               disabled:cursor-not-allowed transition-all duration-200"
                    >
                      <Play className="w-3 h-3" />
                      Play
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      onClick={() => openModal(call, "Transcription")}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                               bg-primary-500/10 text-primary-400 border border-primary-500/20
                               hover:bg-primary-500/20 hover:border-primary-500/30
                               transition-all duration-200"
                    >
                      <FileText className="w-3 h-3" />
                      View
                    </button>
                  </td>
                  <td className="px-4 py-4">
                    <button
                      onClick={() => openModal(call, "Diarization")}
                      disabled={!call.diarization}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                               bg-purple-500/10 text-purple-400 border border-purple-500/20
                               hover:bg-purple-500/20 hover:border-purple-500/30
                               disabled:opacity-50
                               disabled:cursor-not-allowed transition-all duration-200"
                    >
                      <Users className="w-3 h-3" />
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className={`flex items-center justify-between border-t px-6 py-4 ${
        theme === 'dark' ? 'border-white/5' : 'border-black/5'
      }`}>
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!pagination || currentPage <= 1 || !pagination.hasPreviousPage}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-200
                   disabled:cursor-not-allowed disabled:opacity-50 ${
            theme === 'dark'
              ? 'bg-dark-800/50 text-dark-400 border-white/5 hover:bg-dark-700/50 hover:text-white hover:border-white/10'
              : 'bg-white text-dark-500 border-black/10 hover:bg-slate-100 hover:text-dark-900 hover:border-black/20'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>
        
        <div className="flex items-center gap-2">
          {renderPageNumbers()}
        </div>
        
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!pagination || currentPage >= pagination.totalPages || !pagination.hasNextPage}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-all duration-200
                   disabled:cursor-not-allowed disabled:opacity-50 ${
            theme === 'dark'
              ? 'bg-dark-800/50 text-dark-400 border-white/5 hover:bg-dark-700/50 hover:text-white hover:border-white/10'
              : 'bg-white text-dark-500 border-black/10 hover:bg-slate-100 hover:text-dark-900 hover:border-black/20'
          }`}
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Modal */}
      {selectedCall && modalType && (
        <div className="fixed inset-0 modal-overlay z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0" 
            onClick={closeModal}
          />
          <div className="theme-modal-surface relative w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl animate-scale-in">
            {/* Modal Header */}
            <div className="theme-modal-header flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-primary-500/10">
                  {modalType === "Audio" && <Headphones className="w-5 h-5 text-primary-400" />}
                  {modalType === "Transcription" && <FileText className="w-5 h-5 text-primary-400" />}
                  {modalType === "Diarization" && <Users className="w-5 h-5 text-primary-400" />}
                </div>
                <div>
                  <h3 className="theme-text-primary text-lg font-semibold">
                    {modalType}
                  </h3>
                  <p className="theme-text-secondary text-sm">{selectedCall.agentName}</p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className={`p-2 rounded-lg transition-all duration-200 ${
                  theme === 'dark'
                    ? 'text-dark-400 hover:bg-white/10 hover:text-white'
                    : 'text-dark-500 hover:bg-black/5 hover:text-dark-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
              {modalType === "Audio" && (
                <>
                  {isAudioLoading ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <LoadingSpinner />
                      <p className="theme-text-secondary mt-4">Loading audio...</p>
                    </div>
                  ) : (
                    selectedCall.audioBlobUrl && (
                      <AudioPlayer
                        audioUrl={selectedCall.audioBlobUrl}
                        telecallerId={selectedCall.telecallerId}
                        agentName={selectedCall.agentName}
                        transcript={selectedCall.transcript}
                        diarization={selectedCall.diarization || undefined}
                      />
                    )
                  )}
                </>
              )}

              {modalType === "Transcription" && (
                <div className="prose max-w-none">
                  <div className="theme-panel p-4">
                    <p className="theme-text-primary whitespace-pre-wrap leading-relaxed">
                      {selectedCall.transcript}
                    </p>
                  </div>
                </div>
              )}

              {modalType === "Diarization" && (
                <div className="prose max-w-none">
                  <div className="theme-panel p-4">
                    <p className="theme-text-primary whitespace-pre-wrap leading-relaxed">
                      {selectedCall.diarization}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CallDetailsTable;
