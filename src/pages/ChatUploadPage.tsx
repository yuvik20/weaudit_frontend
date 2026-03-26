import React, { useEffect, useState } from 'react';
import { Button, Input, Table, Tag, Upload, message } from 'antd';
import type { UploadFile, UploadProps } from 'antd';
import { FileJson, FileSpreadsheet, FileText, MessageSquare, RefreshCw, Send, UploadCloud } from 'lucide-react';
import dayjs from 'dayjs';
import { UploadService } from '../services/api/uploadService';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';
import { useTheme } from '../context/ThemeContext';

const { TextArea } = Input;
const { Dragger } = Upload;

type ChatStatusItem = {
  transcription_id: number;
  title: string;
  agent_name: string;
  created_at: string | null;
  uploaded_at: number | null;
  classification_status: number;
};

const statusToTag = (statusCode: number) => {
  if (statusCode === -1) return <Tag color="error">Error</Tag>;
  if (statusCode === 0) return <Tag color="processing">Processing</Tag>;
  if (statusCode === 1) return <Tag color="success">Completed</Tag>;
  return <Tag>Pending</Tag>;
};

const ChatUploadPage: React.FC = () => {
  const [title, setTitle] = useState('');
  const [agentName, setAgentName] = useState('');
  const [transcript, setTranscript] = useState('');
  const [diarization, setDiarization] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusRows, setStatusRows] = useState<ChatStatusItem[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const { theme } = useTheme();

  const loadStatus = async () => {
    setLoadingStatus(true);
    try {
      const response = await UploadService.getChatStatus();
      if (response.success && response.data) {
        setStatusRows(response.data.chat_status);
      } else {
        message.error(response.message || 'Failed to load chat status');
      }
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const resetForm = () => {
    setTitle('');
    setAgentName('');
    setTranscript('');
    setDiarization('');
    setFileList([]);
  };

  const submitJsonChat = async () => {
    if (!transcript.trim()) {
      message.error('Please paste a chat transcript before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await UploadService.uploadChat({
        title: title.trim() || undefined,
        agent_name: agentName.trim() || undefined,
        transcript: transcript.trim(),
        diarization: diarization.trim() || undefined,
      });

      if (!response.success) {
        throw new Error(response.message || 'Chat submission failed');
      }

      message.success('Chat submitted for classification.');
      resetForm();
      void loadStatus();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to submit chat');
    } finally {
      setSubmitting(false);
    }
  };

  const uploadProps: UploadProps = {
    name: 'file',
    multiple: false,
    accept: '.txt,.csv,.json',
    fileList,
    beforeUpload: () => false,
    onChange: (info) => setFileList(info.fileList.slice(-1)),
    onRemove: () => {
      setFileList([]);
      return true;
    },
  };

  const submitFileChat = async () => {
    const file = fileList[0]?.originFileObj;
    if (!file) {
      message.error('Choose a `.txt`, `.csv`, or `.json` file first.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title.trim()) formData.append('title', title.trim());
      if (agentName.trim()) formData.append('agent_name', agentName.trim());
      if (diarization.trim()) formData.append('diarization', diarization.trim());

      const response = await UploadService.uploadChat(formData);
      if (!response.success) {
        throw new Error(response.message || 'Chat file submission failed');
      }

      message.success('Chat file submitted for classification.');
      resetForm();
      void loadStatus();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to submit chat file');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: 'Chat',
      dataIndex: 'title',
      key: 'title',
      render: (_: string, row: ChatStatusItem) => (
        <div>
          <div className="font-medium">{row.title}</div>
          <div className="text-xs text-dark-400">{row.agent_name || 'Chat Agent'}</div>
        </div>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (value: string | null) => (value ? dayjs(value).format('DD MMM YYYY, h:mm A') : '—'),
    },
    {
      title: 'Status',
      dataIndex: 'classification_status',
      key: 'classification_status',
      render: (value: number) => statusToTag(value),
    },
    {
      title: 'ID',
      dataIndex: 'transcription_id',
      key: 'transcription_id',
      render: (value: number) => <span className="text-dark-400">#{value}</span>,
    },
  ];

  if (loadingStatus && statusRows.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<UploadCloud className="w-6 h-6 text-cyan-400" />}
        title="Submit Chats For Analysis"
        subtitle="Paste a chat transcript manually or upload a text-based file. Classification starts immediately after submission."
        actions={
          <Button onClick={() => void loadStatus()} icon={<RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />}>
            Refresh Status
          </Button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-cyan-400" />
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Paste transcript</h2>
          </div>
          <Input placeholder="Conversation title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input placeholder="Agent or queue name" value={agentName} onChange={(e) => setAgentName(e.target.value)} />
          <TextArea
            rows={10}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Paste the full chat transcript here..."
          />
          <TextArea
            rows={5}
            value={diarization}
            onChange={(e) => setDiarization(e.target.value)}
            placeholder="Optional diarization/chat speaker formatting"
          />
          <Button type="primary" onClick={() => void submitJsonChat()} loading={submitting} icon={<Send className="w-4 h-4" />}>
            Submit Transcript
          </Button>
        </div>

        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary-400" />
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Upload file</h2>
          </div>
          <p className={theme === 'dark' ? 'text-dark-400 text-sm' : 'text-dark-500 text-sm'}>
            Supported formats: `.txt`, `.csv`, `.json`. For JSON, `transcript`, `chat_text`, `text`, or `messages` arrays are accepted.
          </p>
          <Dragger {...uploadProps}>
            <p className="ant-upload-drag-icon flex justify-center">
              <UploadCloud className="w-10 h-10 text-cyan-400" />
            </p>
            <p className="ant-upload-text">Drop a chat file here or click to choose one</p>
            <p className="ant-upload-hint flex items-center justify-center gap-3 text-dark-400">
              <FileText className="w-4 h-4" />
              <FileSpreadsheet className="w-4 h-4" />
              <FileJson className="w-4 h-4" />
            </p>
          </Dragger>
          <Button type="primary" onClick={() => void submitFileChat()} loading={submitting} icon={<Send className="w-4 h-4" />}>
            Submit File
          </Button>
        </div>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <RefreshCw className="w-5 h-5 text-primary-400" />
          <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Recent chat submissions</h2>
        </div>
        <Table
          rowKey="transcription_id"
          columns={columns}
          dataSource={statusRows}
          pagination={{ pageSize: 8 }}
        />
      </div>
    </div>
  );
};

export default ChatUploadPage;
