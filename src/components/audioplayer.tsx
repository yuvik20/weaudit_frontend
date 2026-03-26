import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Play, Pause, SkipBack, SkipForward, Download, RefreshCw, Lock, User, MessageSquare } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

interface AudioPlayerProps {
  audioUrl: string;
  telecallerId: string;
  agentName: string;
  transcript?: string;
  diarization?: string;
  onTimeUpdate?: (seconds: number) => void;
  onSeekAvailable?: (seek: (seconds: number) => void) => void;
}

interface DiarizationSegment {
  startTime: number;
  endTime: number;
  speaker: string;
  text: string;
}

// Parse diarization text into structured segments
function parseDiarization(diarization: string): DiarizationSegment[] {
  if (!diarization) return [];
  
  const segments: DiarizationSegment[] = [];
  const lines = diarization.split('\n').filter(line => line.trim());
  
  // Pattern: [0.00 - 5.23] SPEAKER_00: text here
  const pattern = /\[(\d+\.?\d*)\s*-\s*(\d+\.?\d*)\]\s*(\w+):\s*(.+)/;
  
  for (const line of lines) {
    const match = line.match(pattern);
    if (match) {
      segments.push({
        startTime: parseFloat(match[1]),
        endTime: parseFloat(match[2]),
        speaker: match[3],
        text: match[4].trim()
      });
    }
  }
  
  return segments;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({
  audioUrl,
  telecallerId,
  agentName,
//  transcript,
  diarization,
  onTimeUpdate,
  onSeekAvailable,
}) => {
  const { theme } = useTheme();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioReady, setAudioReady] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const resetAudioState = useCallback(() => {
    setLoading(true);
    setError(null);
    setAudioReady(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  const setupAudioEventListeners = useCallback((audio: HTMLAudioElement) => {
    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      setLoading(false);
      setAudioReady(true);
      setError(null);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      onTimeUpdate?.(audio.currentTime);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    const handleError = () => {
      setLoading(false);
      setError(
        "Failed to load audio. The audio file may be temporarily unavailable."
      );
      setAudioReady(false);
      setIsPlaying(false);
    };

    const handleCanPlayThrough = () => {
      setError(null);
      setAudioReady(true);
    };

    const handleLoadStart = () => {
      setLoading(true);
      setError(null);
    };

    const handleLoadedData = () => {
      setLoading(false);
    };

    const handleCanPlay = () => {
      setAudioReady(true);
    };

    // Add all event listeners
    const events = [
      ["loadedmetadata", handleLoadedMetadata],
      ["timeupdate", handleTimeUpdate],
      ["ended", handleEnded],
      ["error", handleError],
      ["canplaythrough", handleCanPlayThrough],
      ["loadstart", handleLoadStart],
      ["loadeddata", handleLoadedData],
      ["canplay", handleCanPlay],
    ] as const;

    events.forEach(([event, handler]) => {
      audio.addEventListener(event, handler);
    });

    return () => {
      events.forEach(([event, handler]) => {
        audio.removeEventListener(event, handler);
      });
    };
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    resetAudioState();

    const cleanup = setupAudioEventListeners(audio);

    audio.preload = "metadata";
    audio.src = audioUrl;
    audio.load();

    return () => {
      cleanup();
      audio.pause();
      audio.src = "";
    };
  }, [audioUrl, resetAudioState, setupAudioEventListeners]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (audio.paused) {
        if (!audioReady && audio.readyState >= 2) {
          setAudioReady(true);
        }

        await audio.play();
        setIsPlaying(true);
        setError(null);
      } else {
        audio.pause();
        setIsPlaying(false);
      }
    } catch (playError) {
      setError("Failed to play audio. Please try again in a moment.");
      setIsPlaying(false);
    }
  }, [audioReady]);

  const seekAudio = useCallback(
    (seekTime: number) => {
      const audio = audioRef.current;
      if (audio && (audioReady || audio.readyState >= 2)) {
        audio.currentTime = seekTime;
        setCurrentTime(seekTime);
        onTimeUpdate?.(seekTime);
      }
    },
    [audioReady, onTimeUpdate]
  );

  useEffect(() => {
    if (onSeekAvailable) onSeekAvailable(seekAudio);
  }, [onSeekAvailable, seekAudio]);

  const skipTime = useCallback(
    (seconds: number) => {
      seekAudio(Math.max(0, Math.min(duration, currentTime + seconds)));
    },
    [currentTime, duration, seekAudio]
  );

  const formatTime = useCallback((time: number): string => {
    if (!time || isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }, []);

  const handleDownload = useCallback(async () => {
    const canDirectDownload = audioUrl && !audioUrl.startsWith("blob:");

    try {
      if (canDirectDownload) {
        const link = document.createElement("a");
        link.href = audioUrl;
        link.download = `call-${telecallerId}.m4a`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        const response = await fetch(audioUrl);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `call-${telecallerId}.m4a`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (downloadError) {
      alert("Failed to download audio file.");
    }
  }, [audioUrl, telecallerId]);

  const handleRetry = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      setError(null);
      setLoading(true);
      setAudioReady(false);
      audio.load();
    }
  }, []);

  const isAuthenticated = audioUrl.startsWith("blob:");
  const canInteract = !loading && (audioReady || !error);

  // Parse diarization into segments for click-to-seek
  const diarizationSegments = useMemo(() => {
    return diarization ? parseDiarization(diarization) : [];
  }, [diarization]);

  // Find currently active segment based on playback time
  const activeSegmentIndex = useMemo(() => {
    for (let i = 0; i < diarizationSegments.length; i++) {
      const seg = diarizationSegments[i];
      if (currentTime >= seg.startTime && currentTime < seg.endTime) {
        return i;
      }
    }
    return -1;
  }, [currentTime, diarizationSegments]);

  // Handle click on transcript segment to seek
  const handleSegmentClick = useCallback((segment: DiarizationSegment) => {
    seekAudio(segment.startTime);
  }, [seekAudio]);

  // Get speaker color based on speaker ID
  const getSpeakerColor = (speaker: string): string => {
    const speakerNum = parseInt(speaker.replace(/\D/g, '')) || 0;
    const colors = [
      'text-primary-400 bg-primary-500/10 border-primary-500/30',
      'text-accent-400 bg-accent-500/10 border-accent-500/30',
      'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
      'text-amber-400 bg-amber-500/10 border-amber-500/30',
    ];
    return colors[speakerNum % colors.length];
  };

  // Format speaker name for display
  const formatSpeaker = (speaker: string): string => {
    const num = parseInt(speaker.replace(/\D/g, ''), 10) || 0;
    return `Speaker ${num + 1}`;
  };

  return (
    <div className="space-y-6">
      {/* Player Card */}
      <div className="glass-card p-6">
        {/* Header with agent info */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400/20 to-accent-500/20 
                          flex items-center justify-center">
              <User className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <div className="theme-text-primary font-medium">{agentName}</div>
              <div className="theme-text-secondary text-xs">ID: {telecallerId}</div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                             theme-badge theme-badge-success">
                <Lock className="w-3 h-3" />
                Secure
              </span>
            )}
            <button
              onClick={handleDownload}
              disabled={!canInteract}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium
                       bg-primary-500/10 text-primary-400 border border-primary-500/20
                       hover:bg-primary-500/20 hover:border-primary-500/30
                       disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
            <p className="text-red-400 text-sm mb-3">{error}</p>
            <div className="flex gap-3">
              <button
                onClick={handleRetry}
                className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="relative h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--color-panel-bg-strong)' }}>
            <div 
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full transition-all"
              style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
            />
            <input
              type="range"
              min="0"
              max={duration || 0}
              value={currentTime}
              onChange={(e) => seekAudio(parseFloat(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={!canInteract}
              aria-label="Audio progress"
            />
          </div>
          <div className="theme-text-secondary mt-2 flex justify-between text-xs">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => skipTime(-10)}
            disabled={!canInteract}
            className={`rounded-xl p-3 transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              theme === 'dark'
                ? 'bg-dark-800/50 text-dark-400 hover:bg-dark-700/50 hover:text-white'
                : 'bg-slate-100 text-dark-500 hover:bg-slate-200 hover:text-dark-900'
            }`}
            title="Rewind 10s"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            onClick={togglePlay}
            disabled={!canInteract}
            className="p-4 rounded-2xl bg-gradient-to-r from-primary-500 to-primary-600 text-white
                     shadow-neon hover:shadow-neon-lg disabled:opacity-50 disabled:cursor-not-allowed
                     transition-all duration-300"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {loading ? (
              <RefreshCw className="w-8 h-8 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-8 h-8" />
            ) : (
              <Play className="w-8 h-8 ml-1" />
            )}
          </button>

          <button
            onClick={() => skipTime(10)}
            disabled={!canInteract}
            className={`rounded-xl p-3 transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
              theme === 'dark'
                ? 'bg-dark-800/50 text-dark-400 hover:bg-dark-700/50 hover:text-white'
                : 'bg-slate-100 text-dark-500 hover:bg-slate-200 hover:text-dark-900'
            }`}
            title="Forward 10s"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        {/* Loading indicator */}
        {loading && (
          <div className="theme-text-muted mt-4 flex items-center justify-center gap-2 text-xs">
            <RefreshCw className="w-3 h-3 animate-spin" />
            Loading audio...
          </div>
        )}
      </div>

      {/* Synchronized Transcript - Click to Seek */}
      {diarizationSegments.length > 0 && (
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="w-5 h-5 text-primary-400" />
            <h4 className="theme-text-primary font-medium">Transcript</h4>
            <span className="theme-text-muted ml-2 text-xs">Click any segment to jump to that time</span>
          </div>
          
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {diarizationSegments.map((segment, index) => {
              const isActive = index === activeSegmentIndex;
              const speakerColor = getSpeakerColor(segment.speaker);
              
              return (
                <div
                  key={index}
                  onClick={() => handleSegmentClick(segment)}
                  className={`group p-4 rounded-xl cursor-pointer transition-all duration-300
                            ${isActive 
                              ? 'bg-primary-500/10 border-2 border-primary-500/50 shadow-neon' 
                              : theme === 'dark'
                                ? 'bg-dark-800/30 border border-white/5 hover:bg-dark-800/50 hover:border-white/10'
                                : 'bg-white border border-black/10 hover:bg-slate-50 hover:border-black/20'
                            }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Speaker indicator */}
                    <div className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium border ${speakerColor}`}>
                      {formatSpeaker(segment.speaker)}
                    </div>
                    
                    {/* Timestamp */}
                    <div className="theme-text-muted flex-shrink-0 pt-1 text-xs tabular-nums">
                      {formatTime(segment.startTime)}
                    </div>
                    
                    {/* Text content */}
                    <p className={`flex-1 text-sm leading-relaxed transition-colors
                                ${isActive ? 'theme-text-primary' : theme === 'dark' ? 'text-dark-300 group-hover:text-dark-200' : 'text-dark-700 group-hover:text-dark-900'}`}>
                      {segment.text}
                    </p>
                  </div>
                  
                  {/* Progress indicator for active segment */}
                  {isActive && (
                    <div className="mt-3 h-1 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--color-panel-bg-strong)' }}>
                      <div 
                        className="h-full bg-primary-500 transition-all duration-200"
                        style={{ 
                          width: `${Math.min(100, ((currentTime - segment.startTime) / (segment.endTime - segment.startTime)) * 100)}%` 
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Fallback: Raw diarization if parsing failed */}
      {diarization && diarizationSegments.length === 0 && (
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="w-5 h-5 text-primary-400" />
            <h4 className="theme-text-primary font-medium">Transcript</h4>
          </div>
          <div className="theme-panel max-h-60 overflow-y-auto rounded-xl p-4">
            <p className="theme-text-secondary whitespace-pre-line text-sm leading-relaxed">
              {diarization}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};



export default AudioPlayer;
