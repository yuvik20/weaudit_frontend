import React, { useState } from 'react';
import { Upload, message, Table, Tag, Progress, DatePicker, Input, Switch, InputNumber, Select } from 'antd';
import type { UploadFile, UploadProps } from 'antd';
import { UploadService } from '../services/api/uploadService';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../hooks/useSocket';
import { UploadStepProgress, type UploadPipelineStep } from '../components/UploadStepProgress';
import dayjs from 'dayjs';
import {
  Upload as UploadIcon,
  FileAudio,
  CheckCircle,
  Clock,
  XCircle,
  RefreshCw,
  CloudUpload,
  Headphones,
  Zap,
  User,
  Phone,
  FileText,
  Award,
  ChevronDown,
  ChevronUp,
  ClipboardList
} from 'lucide-react';

const { Dragger } = Upload;
const { TextArea } = Input;

// Audit form data interface
interface AuditFormData {
  audit_date: string | null;
  call_date: string | null;
  call_id: string;
  mobile_number: string;
  agent_id: string;
  agent_name: string;
  xlite_no: string;
  process_name: string;
  auditor_name: string;
  auditor_comments: string;
  appropriate_greeting: boolean | null;
  is_voice_quality_fine: boolean | null;
  provide_customer_relevant_info: boolean | null;
  polite_on_call: boolean | null;
  active_listening: boolean | null;
  explained_hold_time_dead_air: boolean | null;
  asked_caller_satisfaction: boolean | null;
  proper_call_closure: boolean | null;
  aht_seconds: number | null;
  score_without_fatal: number | null;
  final_score_with_fatal: number | null;
  result: string;
  feedback: string;
}

const initialAuditForm: AuditFormData = {
  audit_date: null,
  call_date: null,
  call_id: '',
  mobile_number: '',
  agent_id: '',
  agent_name: '',
  xlite_no: '',
  process_name: '',
  auditor_name: '',
  auditor_comments: '',
  appropriate_greeting: null,
  is_voice_quality_fine: null,
  provide_customer_relevant_info: null,
  polite_on_call: null,
  active_listening: null,
  explained_hold_time_dead_air: null,
  asked_caller_satisfaction: null,
  proper_call_closure: null,
  aht_seconds: null,
  score_without_fatal: null,
  final_score_with_fatal: null,
  result: '',
  feedback: '',
};

// Interface for uploaded file in session
interface UploadedFileInfo {
  id: string;
  filename: string;
  size: number;
  uploadedAt: Date;
  status: 'uploading' | 'success' | 'error';
  auditId?: number | null;
  pipelineStep?: UploadPipelineStep;
}

const UploadPage: React.FC = () => {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<any[]>([]);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [auditForm, setAuditForm] = useState<AuditFormData>(initialAuditForm);
  const [showAuditForm, setShowAuditForm] = useState(false); // Form collapsed by default
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileInfo[]>([]); // Track uploaded files in session
  const { theme } = useTheme();
  const { socket } = useSocket();
  const transcriptionIdToFilenameRef = React.useRef<Record<string, string>>({});

  // Calculate AHT score
  const calculateAHTScore = (seconds: number | null): number | null => {
    if (seconds === null) return null;
    if (seconds < 120) return 8;
    if (seconds <= 150) return 4;
    return 0;
  };

  const ahtScore = calculateAHTScore(auditForm.aht_seconds);

  // Handle form field changes
  const handleFieldChange = (field: keyof AuditFormData, value: any) => {
    setAuditForm(prev => ({ ...prev, [field]: value }));
  };

  // Reset form
  const resetForm = () => {
    setAuditForm(initialAuditForm);
  };

  const applyAuditFormToUploads = () => {
    message.success('Audit form details will be applied to the next uploaded file(s).');
    setShowAuditForm(false);
  };

  // Upload configuration
  const uploadProps: UploadProps = {
    name: 'file',
    multiple: true,
    accept: '.wav,.mp3,.flac,.m4a,.m4p,.ogg,.wma',
    fileList,
    beforeUpload: (file) => {
      const isLt500M = file.size / 1024 / 1024 < 500;
      if (!isLt500M) {
        message.error('File must be smaller than 500MB!');
        return false;
      }
      return true;
    },
    customRequest: async (options) => {
      const { file, onSuccess, onError } = options;
      const uploadFile = file as File;
      const fileId = `${uploadFile.name}-${Date.now()}`;
      
      // Add file to uploaded files list with 'uploading' status
      const newFileInfo: UploadedFileInfo = {
        id: fileId,
        filename: uploadFile.name,
        size: uploadFile.size,
        uploadedAt: new Date(),
        status: 'uploading',
        pipelineStep: 'uploaded',
      };
      setUploadedFiles(prev => [newFileInfo, ...prev]);
      setUploading(true);
      
      try {
        const formData = new FormData();
        formData.append('file', uploadFile);
        
        // Append audit form data
        Object.entries(auditForm).forEach(([key, value]) => {
          if (value !== null && value !== '') {
            formData.append(key, String(value));
          }
        });
        
        const response = await UploadService.uploadAudio(formData);
        
        if (response.success) {
          message.success(`${uploadFile.name} uploaded successfully! Transcription will begin shortly.`);
          // Update file status to success
          setUploadedFiles(prev => prev.map(f => 
            f.id === fileId 
              ? { ...f, status: 'success' as const, auditId: response.data?.audit_id ?? null, pipelineStep: 'uploaded' as const }
              : f
          ));
          onSuccess?.(response.data, file as any);
          setTimeout(() => {
            loadUploadStatus().catch(() => {});
          }, 1000);
        } else {
          message.error(response.message || 'Upload failed');
          // Update file status to error
          setUploadedFiles(prev => prev.map(f => 
            f.id === fileId ? { ...f, status: 'error' as const } : f
          ));
          onError?.(new Error(response.message || 'Upload failed'));
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Upload failed';
        message.error(errorMessage);
        // Update file status to error
        setUploadedFiles(prev => prev.map(f => 
          f.id === fileId ? { ...f, status: 'error' as const } : f
        ));
        onError?.(error as Error);
      } finally {
        setUploading(false);
      }
    },
    onChange: (info) => {
      setFileList(info.fileList);
    },
    onRemove: (file) => {
      const index = fileList.indexOf(file);
      const newFileList = fileList.slice();
      newFileList.splice(index, 1);
      setFileList(newFileList);
    },
  };

  const getStatus = (statusCode: number) => {
    if (statusCode === -2) return { text: 'Pending', color: 'default', icon: <Clock className="w-3.5 h-3.5" /> };
    if (statusCode === -1) return { text: 'Error', color: 'error', icon: <XCircle className="w-3.5 h-3.5" /> };
    if (statusCode === 0) return { text: 'Processing', color: 'processing', icon: <RefreshCw className="w-3.5 h-3.5 animate-spin" /> };
    if (statusCode === 1) return { text: 'Completed', color: 'success', icon: <CheckCircle className="w-3.5 h-3.5" /> };
    return { text: 'Pending', color: 'default', icon: <Clock className="w-3.5 h-3.5" /> };
  };

  const loadUploadStatus = async () => {
    setLoadingStatus(true);
    try {
      const response = await UploadService.getUploadStatus();
      let statusList: Array<{
        key: string;
        filename: string;
        size: number;
        uploaded_at: string;
        uploaded_at_raw: number;
        status: any;
        statusCode: number;
        transcribed_at: string | null;
      }> = [];
      if (response.success && response.data) {
        const seenFilenames = new Set<string>();

        const fromFiles = (response.data.uploaded_files || []).map((file: any) => {
          const transcription = response.data?.transcription_status?.[file.filename];
          const statusCode = transcription?.classification_status ?? -2;
          const uploadedAtRaw = typeof file.uploaded_at === 'number' ? file.uploaded_at : 0;
          seenFilenames.add(file.filename);
          return {
            key: file.filename,
            filename: file.filename,
            size: file.size_mb || 0,
            uploaded_at: uploadedAtRaw
              ? dayjs.unix(uploadedAtRaw).format('DD MMM YYYY, h:mm A')
              : '—',
            uploaded_at_raw: uploadedAtRaw,
            status: getStatus(statusCode),
            statusCode: statusCode,
            transcribed_at: transcription?.transcribed_at || null,
          };
        });

        const fromTranscriptions = Object.entries(response.data.transcription_status || {}).map(
          ([filename, transcription]: [string, any]) => {
            if (seenFilenames.has(filename)) return null;
            const uploadedAtRaw =
              typeof transcription?.uploaded_at === 'number' ? transcription.uploaded_at : 0;
            return {
              key: filename,
              filename,
              size: 0,
              uploaded_at: uploadedAtRaw
                ? dayjs.unix(uploadedAtRaw).format('DD MMM YYYY, h:mm A')
                : '—',
              uploaded_at_raw: uploadedAtRaw,
              status: getStatus(transcription?.classification_status ?? -2),
              statusCode: transcription?.classification_status ?? -2,
              transcribed_at: transcription?.transcribed_at || null,
            };
          }
        ).filter(Boolean) as Array<{
          key: string;
          filename: string;
          size: number;
          uploaded_at: string;
          uploaded_at_raw: number;
          status: any;
          statusCode: number;
          transcribed_at: string | null;
        }>;

        statusList = [...fromFiles, ...fromTranscriptions];
      }

      // Merge in-session uploads so history is visible immediately; newest first
      const seen = new Set(statusList.map((r) => r.filename));
      uploadedFiles.forEach((f) => {
        if (seen.has(f.filename)) return;
        seen.add(f.filename);
        const sessionStatus =
          f.status === 'success' ? { text: 'Uploaded', color: 'success', icon: <CheckCircle className="w-3.5 h-3.5" /> }
          : f.status === 'error' ? { text: 'Error', color: 'error', icon: <XCircle className="w-3.5 h-3.5" /> }
          : { text: 'Processing', color: 'processing', icon: <RefreshCw className="w-3.5 h-3.5 animate-spin" /> };
        statusList.push({
          key: f.id,
          filename: f.filename,
          size: f.size / (1024 * 1024),
          uploaded_at: dayjs(f.uploadedAt).format('DD MMM YYYY, h:mm A'),
          uploaded_at_raw: f.uploadedAt.getTime() / 1000,
          status: sessionStatus,
          statusCode: f.status === 'success' ? 0 : f.status === 'error' ? -1 : -2,
          transcribed_at: null,
        });
      });
      statusList.sort((a, b) => b.uploaded_at_raw - a.uploaded_at_raw);
      setUploadStatus(statusList);
    } catch {
      setUploadStatus([]);
    } finally {
      setLoadingStatus(false);
    }
  };

  React.useEffect(() => {
    loadUploadStatus().catch(() => {});
  }, []);

  React.useEffect(() => {
    if (!socket) return;

    const onUploadComplete = (payload: any) => {
      const filename = payload?.filename as string | undefined;
      if (filename) {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.filename === filename ? { ...f, pipelineStep: 'uploaded' } : f))
        );
      }
      loadUploadStatus().catch(() => {});
    };

    const onProcessingStarted = (payload: any) => {
      const filename = payload?.filename as string | undefined;
      const transcriptionId = payload?.transcription_id;
      if (filename) {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.filename === filename ? { ...f, pipelineStep: 'transcribing' } : f))
        );
      }
      if (transcriptionId != null && filename) {
        transcriptionIdToFilenameRef.current[String(transcriptionId)] = filename;
      }
      loadUploadStatus().catch(() => {});
    };

    const onTranscriptionComplete = (payload: any) => {
      const filename = payload?.filename as string | undefined;
      const transcriptionId = payload?.transcription_id;
      const resolved =
        filename ||
        (transcriptionId != null ? transcriptionIdToFilenameRef.current[String(transcriptionId)] : undefined);

      if (resolved) {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.filename === resolved ? { ...f, pipelineStep: 'classifying' } : f))
        );
      }
      if (transcriptionId != null && resolved) {
        transcriptionIdToFilenameRef.current[String(transcriptionId)] = resolved;
      }
      loadUploadStatus().catch(() => {});
    };

    const onClassificationComplete = (payload: any) => {
      const transcriptionId = payload?.transcription_id;
      const filename = transcriptionId != null ? transcriptionIdToFilenameRef.current[String(transcriptionId)] : undefined;
      if (filename) {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.filename === filename ? { ...f, pipelineStep: 'done' } : f))
        );
      }
      loadUploadStatus().catch(() => {});
    };

    const onProcessingError = (payload: any) => {
      const filename = payload?.filename as string | undefined;
      if (filename) {
        setUploadedFiles((prev) =>
          prev.map((f) => (f.filename === filename ? { ...f, pipelineStep: 'error', status: 'error' } : f))
        );
      }
      loadUploadStatus().catch(() => {});
    };

    socket.on('upload_complete', onUploadComplete);
    socket.on('processing_started', onProcessingStarted);
    socket.on('transcription_complete', onTranscriptionComplete);
    socket.on('classification_complete', onClassificationComplete);
    socket.on('processing_error', onProcessingError);

    return () => {
      socket.off('upload_complete', onUploadComplete);
      socket.off('processing_started', onProcessingStarted);
      socket.off('transcription_complete', onTranscriptionComplete);
      socket.off('classification_complete', onClassificationComplete);
      socket.off('processing_error', onProcessingError);
    };
  }, [socket]);

  const columns = [
    {
      title: 'Filename',
      dataIndex: 'filename',
      key: 'filename',
      render: (text: string) => (
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-accent-500/10">
            <FileAudio className="w-4 h-4 text-accent-400" />
          </div>
          <span className={`font-medium truncate max-w-xs ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{text}</span>
        </div>
      ),
    },
    {
      title: 'Size',
      dataIndex: 'size',
      key: 'size',
      render: (size: number) => (
        <span className={theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}>{size.toFixed(2)} MB</span>
      ),
    },
    {
      title: 'Uploaded At',
      dataIndex: 'uploaded_at',
      key: 'uploaded_at',
      render: (date: string) => (
        <span className={`text-sm font-medium ${theme === 'dark' ? 'text-dark-300' : 'text-dark-700'}`} title="Date and time of upload">
          {date || '—'}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: any) => (
        <Tag 
          icon={status.icon} 
          color={status.color}
          className="flex items-center gap-1.5 !px-3 !py-1"
        >
          {status.text}
        </Tag>
      ),
    },
    {
      title: 'Transcribed At',
      dataIndex: 'transcribed_at',
      key: 'transcribed_at',
      render: (date: string | null) => (
        <span className={`text-sm font-medium ${theme === 'dark' ? 'text-dark-300' : 'text-dark-700'}`} title="Date and time of transcription">
          {date ? dayjs(date).format('DD MMM YYYY, h:mm A') : '—'}
        </span>
      ),
    },
  ];

  // Quality checkbox component
  const QualityCheckbox: React.FC<{
    label: string;
    value: boolean | null;
    onChange: (value: boolean | null) => void;
  }> = ({ label, value, onChange }) => (
    <div className={`flex items-center justify-between p-3 rounded-lg border ${
      theme === 'dark' 
        ? 'bg-dark-800/30 border-white/5' 
        : 'bg-slate-50 border-black/5'
    }`}>
      <span className={`text-sm ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>{label}</span>
      <Switch
        checked={value === true}
        onChange={(checked) => onChange(checked)}
        className={value === true ? 'bg-green-500' : ''}
      />
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<CloudUpload className="w-6 h-6 text-accent-400" />}
        title="Upload Audio Files"
        subtitle="Upload audio recordings for AI-powered transcription and quality analysis"
      />

      {/* Audit Form Toggle */}
      <div className={`${theme === 'dark' ? 'glass-card' : 'light-glass-card'} overflow-hidden`}>
        <button
          onClick={() => setShowAuditForm(!showAuditForm)}
          className={`w-full px-6 py-4 flex items-center justify-between transition-colors ${
            theme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-black/5'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary-500/10">
              <ClipboardList className="w-5 h-5 text-primary-400" />
            </div>
            <div className="text-left">
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                Call Audit Form
              </h2>
              <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                Fill in audit details before uploading (optional)
              </p>
            </div>
          </div>
          {showAuditForm ? (
            <ChevronUp className={`w-5 h-5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`} />
          ) : (
            <ChevronDown className={`w-5 h-5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`} />
          )}
        </button>

        {showAuditForm && (
          <div className={`px-6 pb-6 border-t ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
            {/* Call Information Section */}
            <div className="mt-6">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-4 flex items-center gap-2 ${
                theme === 'dark' ? 'text-primary-400' : 'text-primary-600'
              }`}>
                <Phone className="w-4 h-4" />
                Call Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Audit Date
                  </label>
                  <DatePicker
                    value={auditForm.audit_date ? dayjs(auditForm.audit_date) : null}
                    onChange={(date) => handleFieldChange('audit_date', date?.format('YYYY-MM-DD') || null)}
                    className="w-full"
                    placeholder="Select date"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Call Date
                  </label>
                  <DatePicker
                    value={auditForm.call_date ? dayjs(auditForm.call_date) : null}
                    onChange={(date) => handleFieldChange('call_date', date?.format('YYYY-MM-DD') || null)}
                    className="w-full"
                    placeholder="Select date"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Call ID / Master ID
                  </label>
                  <Input
                    value={auditForm.call_id}
                    onChange={(e) => handleFieldChange('call_id', e.target.value)}
                    placeholder="Enter Call ID"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Mobile Number
                  </label>
                  <Input
                    value={auditForm.mobile_number}
                    onChange={(e) => handleFieldChange('mobile_number', e.target.value)}
                    placeholder="Enter mobile number"
                  />
                </div>
              </div>
            </div>

            {/* Agent Information Section */}
            <div className="mt-6">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-4 flex items-center gap-2 ${
                theme === 'dark' ? 'text-primary-400' : 'text-primary-600'
              }`}>
                <User className="w-4 h-4" />
                Agent Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Agent ID
                  </label>
                  <Input
                    value={auditForm.agent_id}
                    onChange={(e) => handleFieldChange('agent_id', e.target.value)}
                    placeholder="Enter Agent ID"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Agent Name
                  </label>
                  <Input
                    value={auditForm.agent_name}
                    onChange={(e) => handleFieldChange('agent_name', e.target.value)}
                    placeholder="Enter Agent Name"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    X-Lite No.
                  </label>
                  <Input
                    value={auditForm.xlite_no}
                    onChange={(e) => handleFieldChange('xlite_no', e.target.value)}
                    placeholder="Enter X-Lite number"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Process Name
                  </label>
                  <Input
                    value={auditForm.process_name}
                    onChange={(e) => handleFieldChange('process_name', e.target.value)}
                    placeholder="Enter Process Name"
                  />
                </div>
              </div>
            </div>

            {/* Auditor Information Section */}
            <div className="mt-6">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-4 flex items-center gap-2 ${
                theme === 'dark' ? 'text-primary-400' : 'text-primary-600'
              }`}>
                <FileText className="w-4 h-4" />
                Auditor Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Auditor Name
                  </label>
                  <Input
                    value={auditForm.auditor_name}
                    onChange={(e) => handleFieldChange('auditor_name', e.target.value)}
                    placeholder="Enter Auditor Name"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Auditor Comments
                  </label>
                  <TextArea
                    value={auditForm.auditor_comments}
                    onChange={(e) => handleFieldChange('auditor_comments', e.target.value)}
                    placeholder="Enter comments"
                    rows={2}
                  />
                </div>
              </div>
            </div>

            {/* Quality Parameters Section */}
            <div className="mt-6">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-4 flex items-center gap-2 ${
                theme === 'dark' ? 'text-primary-400' : 'text-primary-600'
              }`}>
                <CheckCircle className="w-4 h-4" />
                Quality Parameters
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <QualityCheckbox
                  label="Appropriate Greeting"
                  value={auditForm.appropriate_greeting}
                  onChange={(v) => handleFieldChange('appropriate_greeting', v)}
                />
                <QualityCheckbox
                  label="Is Voice Quality Fine?"
                  value={auditForm.is_voice_quality_fine}
                  onChange={(v) => handleFieldChange('is_voice_quality_fine', v)}
                />
                <QualityCheckbox
                  label="Provide Customer Relevant Info"
                  value={auditForm.provide_customer_relevant_info}
                  onChange={(v) => handleFieldChange('provide_customer_relevant_info', v)}
                />
                <QualityCheckbox
                  label="Polite on Call"
                  value={auditForm.polite_on_call}
                  onChange={(v) => handleFieldChange('polite_on_call', v)}
                />
                <QualityCheckbox
                  label="Active Listening"
                  value={auditForm.active_listening}
                  onChange={(v) => handleFieldChange('active_listening', v)}
                />
                <QualityCheckbox
                  label="Explained Hold Time & Dead Air"
                  value={auditForm.explained_hold_time_dead_air}
                  onChange={(v) => handleFieldChange('explained_hold_time_dead_air', v)}
                />
                <QualityCheckbox
                  label="Asked Caller for Satisfaction"
                  value={auditForm.asked_caller_satisfaction}
                  onChange={(v) => handleFieldChange('asked_caller_satisfaction', v)}
                />
                <QualityCheckbox
                  label="Proper Call Closure"
                  value={auditForm.proper_call_closure}
                  onChange={(v) => handleFieldChange('proper_call_closure', v)}
                />
              </div>
            </div>

            {/* AHT Section */}
            <div className="mt-6">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-4 flex items-center gap-2 ${
                theme === 'dark' ? 'text-primary-400' : 'text-primary-600'
              }`}>
                <Clock className="w-4 h-4" />
                Average Handling Time (AHT)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    AHT (seconds)
                  </label>
                  <InputNumber
                    value={auditForm.aht_seconds}
                    onChange={(v) => handleFieldChange('aht_seconds', v)}
                    placeholder="Enter seconds"
                    min={0}
                    className="w-full"
                  />
                </div>
                <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-dark-800/50' : 'bg-slate-100'}`}>
                  <p className={`text-xs ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>AHT Score</p>
                  <p className={`text-2xl font-bold ${
                    ahtScore === 8 ? 'text-green-400' : 
                    ahtScore === 4 ? 'text-amber-400' : 
                    ahtScore === 0 ? 'text-red-400' : 
                    theme === 'dark' ? 'text-dark-500' : 'text-dark-400'
                  }`}>
                    {ahtScore !== null ? ahtScore : '—'}
                  </p>
                </div>
                <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-dark-800/50' : 'bg-slate-100'}`}>
                  <p className={`text-xs mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Score Guide</p>
                  <div className="space-y-1 text-xs">
                    <p><span className="text-green-400 font-medium">&lt; 120 sec = 8 marks</span></p>
                    <p><span className="text-amber-400 font-medium">120–150 sec = 4 marks</span></p>
                    <p><span className="text-red-400 font-medium">&gt; 150 sec = 0 marks</span></p>
                  </div>
                </div>
              </div>
            </div>

            {/* Scoring Section */}
            <div className="mt-6">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-4 flex items-center gap-2 ${
                theme === 'dark' ? 'text-primary-400' : 'text-primary-600'
              }`}>
                <Award className="w-4 h-4" />
                Scoring & Result
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Score Without Fatal
                  </label>
                  <InputNumber
                    value={auditForm.score_without_fatal}
                    onChange={(v) => handleFieldChange('score_without_fatal', v)}
                    placeholder="Enter score"
                    min={0}
                    max={100}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Final Score With Fatal
                  </label>
                  <InputNumber
                    value={auditForm.final_score_with_fatal}
                    onChange={(v) => handleFieldChange('final_score_with_fatal', v)}
                    placeholder="Enter score"
                    min={0}
                    max={100}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Result
                  </label>
                  <Select
                    value={auditForm.result || undefined}
                    onChange={(v) => handleFieldChange('result', v)}
                    placeholder="Select result"
                    className="w-full"
                    allowClear
                  >
                    <Select.Option value="Pass">Pass</Select.Option>
                    <Select.Option value="Fail">Fail</Select.Option>
                    <Select.Option value="Needs Improvement">Needs Improvement</Select.Option>
                    <Select.Option value="Pending Review">Pending Review</Select.Option>
                  </Select>
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1.5 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    Feedback
                  </label>
                  <TextArea
                    value={auditForm.feedback}
                    onChange={(e) => handleFieldChange('feedback', e.target.value)}
                    placeholder="Enter feedback"
                    rows={2}
                  />
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                onClick={applyAuditFormToUploads}
                className="btn-secondary px-4 py-2 text-sm"
              >
                Apply to Uploads
              </button>
              <button
                onClick={resetForm}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  theme === 'dark'
                    ? 'bg-dark-800/50 text-dark-400 hover:bg-dark-700/50 hover:text-white border border-white/5'
                    : 'bg-slate-100 text-dark-500 hover:bg-slate-200 hover:text-dark-900 border border-black/5'
                }`}
              >
                Reset Form
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Upload Zone */}
      <div className={`${theme === 'dark' ? 'glass-card' : 'light-glass-card'} p-6`}>
        <Dragger 
          {...uploadProps} 
          disabled={uploading}
          className={`!bg-transparent !border-2 !border-dashed !rounded-2xl transition-all duration-300 ${
            theme === 'dark' 
              ? '!border-white/10 hover:!border-primary-500/50' 
              : '!border-black/10 hover:!border-primary-500/50'
          }`}
        >
          <div className="py-8">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 
                              flex items-center justify-center">
                  <UploadIcon className="w-10 h-10 text-primary-400" />
                </div>
                <div className="absolute -bottom-2 -right-2 p-2 rounded-xl bg-accent-500/20">
                  <Headphones className="w-5 h-5 text-accent-400" />
                </div>
              </div>
            </div>
            
            <p className={`text-lg font-medium mb-2 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
              Click or drag audio files to upload
            </p>
            <p className={`text-sm mb-4 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
              Support for single or bulk upload. Files will be automatically transcribed and analyzed.
            </p>
            
            <div className="flex flex-wrap justify-center gap-2">
              {['WAV', 'MP3', 'FLAC', 'M4A', 'OGG'].map((format) => (
                <span 
                  key={format}
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    theme === 'dark'
                      ? 'bg-dark-700/50 text-dark-300 border-white/5'
                      : 'bg-slate-100 text-dark-600 border-black/5'
                  }`}
                >
                  {format}
                </span>
              ))}
              <span className="px-3 py-1 rounded-full text-xs font-medium 
                             bg-primary-500/10 text-primary-400 border border-primary-500/20">
                Max 500MB
              </span>
            </div>
          </div>
        </Dragger>
        
        {uploading && (
          <div className={`mt-6 p-4 ${theme === 'dark' ? 'glass-card' : 'light-glass-card'}`}>
            <div className="flex items-center gap-3 mb-3">
              <Zap className="w-5 h-5 text-primary-400 animate-pulse" />
              <span className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Uploading...</span>
            </div>
            <Progress 
              percent={100} 
              status="active" 
              showInfo={false}
              strokeColor={{
                '0%': '#14b8a6',
                '100%': '#a855f7',
              }}
              trailColor={theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}
            />
          </div>
        )}

        {/* Uploaded Files List (Session) */}
        {uploadedFiles.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-semibold uppercase tracking-wider flex items-center gap-2 ${
                theme === 'dark' ? 'text-primary-400' : 'text-primary-600'
              }`}>
                <CheckCircle className="w-4 h-4" />
                Uploaded Files ({uploadedFiles.length})
              </h3>
              <button
                onClick={() => setUploadedFiles([])}
                className={`text-xs px-3 py-1 rounded-lg transition-colors ${
                  theme === 'dark' 
                    ? 'text-dark-400 hover:text-white hover:bg-white/5' 
                    : 'text-dark-500 hover:text-dark-900 hover:bg-black/5'
                }`}
              >
                Clear List
              </button>
            </div>
            <div className="space-y-2">
              {uploadedFiles.map((file) => (
                <div 
                  key={file.id}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                    theme === 'dark'
                      ? 'bg-dark-800/30 border-white/5 hover:border-white/10'
                      : 'bg-slate-50 border-black/5 hover:border-black/10'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2.5 rounded-xl ${
                      file.status === 'success' ? 'bg-green-500/10' :
                      file.status === 'error' ? 'bg-red-500/10' :
                      'bg-primary-500/10'
                    }`}>
                      <FileAudio className={`w-5 h-5 ${
                        file.status === 'success' ? 'text-green-400' :
                        file.status === 'error' ? 'text-red-400' :
                        'text-primary-400'
                      }`} />
                    </div>
                    <div>
                      <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                        {file.filename}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className={`text-xs ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                          {(file.size / (1024 * 1024)).toFixed(2)} MB
                        </span>
                        <span className={`text-xs ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
                          {file.uploadedAt.toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {file.status === 'uploading' && (
                      <div className="flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 text-primary-400 animate-spin" />
                        <span className="text-sm text-primary-400">Uploading...</span>
                      </div>
                    )}
                    {file.status === 'success' && (
                      <UploadStepProgress step={file.pipelineStep || 'uploaded'} />
                    )}
                    {file.status === 'error' && (
                      <div className="flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-red-400" />
                        <span className="text-sm text-red-400">Failed</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Upload History */}
      <div className={`${theme === 'dark' ? 'glass-card' : 'light-glass-card'} overflow-hidden`}>
        <div className={`px-6 py-5 border-b flex items-center justify-between ${
          theme === 'dark' ? 'border-white/5' : 'border-black/5'
        }`}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary-500/10">
              <FileAudio className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                Upload History
              </h2>
              <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                {uploadStatus.length} files processed
              </p>
            </div>
          </div>
          
          <button
            onClick={loadUploadStatus}
            disabled={loadingStatus}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl
                     border disabled:opacity-50 transition-all duration-300 ${
                       theme === 'dark'
                         ? 'bg-dark-800/50 border-white/5 text-dark-400 hover:bg-dark-700/50 hover:text-white hover:border-white/10'
                         : 'bg-slate-100 border-black/5 text-dark-500 hover:bg-slate-200 hover:text-dark-900 hover:border-black/10'
                     }`}
          >
            <RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="p-4">
          {loadingStatus ? (
            <LoadingSpinner />
          ) : (
            <Table
              columns={columns}
              dataSource={uploadStatus}
              pagination={{ 
                pageSize: 10,
                showSizeChanger: true,
                showTotal: (total, range) => (
                  <span className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>
                    {range[0]}-{range[1]} of {total} files
                  </span>
                )
              }}
              locale={{ 
                emptyText: (
                  <div className="py-12 text-center">
                    <FileAudio className={`w-12 h-12 mx-auto mb-4 ${theme === 'dark' ? 'text-dark-600' : 'text-dark-300'}`} />
                    <p className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>No files uploaded yet</p>
                    <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
                      Upload audio files to get started
                    </p>
                  </div>
                )
              }}
              className="premium-table"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadPage;
