import React, { useEffect, useState } from 'react';
import { Button, Input, Table, Tag, Upload, message } from 'antd';
import type { UploadFile, UploadProps } from 'antd';
import { FileJson, FileSpreadsheet, FileText, Mail, RefreshCw, Send, UploadCloud } from 'lucide-react';
import dayjs from 'dayjs';
import { UploadService } from '../services/api/uploadService';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';
import { useTheme } from '../context/ThemeContext';

const { TextArea } = Input;
const { Dragger } = Upload;

type EmailStatusItem = {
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

const EmailUploadPage: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [sender, setSender] = useState('');
  const [body, setBody] = useState('');
  const [headers, setHeaders] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusRows, setStatusRows] = useState<EmailStatusItem[]>([]);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const { theme } = useTheme();

  const loadStatus = async () => {
    setLoadingStatus(true);
    try {
      const response = await UploadService.getEmailStatus();
      if (response.success && response.data) {
        setStatusRows(response.data.email_status);
      } else {
        message.error(response.message || 'Failed to load email status');
      }
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const resetForm = () => {
    setSubject('');
    setSender('');
    setBody('');
    setHeaders('');
    setFileList([]);
  };

  const submitEmailBody = async () => {
    if (!body.trim()) {
      message.error('Please paste an email body before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await UploadService.uploadEmail({
        subject: subject.trim() || undefined,
        sender: sender.trim() || undefined,
        body: body.trim(),
        headers: headers.trim() || undefined,
      });

      if (!response.success) {
        throw new Error(response.message || 'Email submission failed');
      }

      message.success('Email submitted for classification.');
      resetForm();
      void loadStatus();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to submit email');
    } finally {
      setSubmitting(false);
    }
  };

  const uploadProps: UploadProps = {
    name: 'file',
    multiple: false,
    accept: '.txt,.csv,.json,.eml',
    fileList,
    beforeUpload: () => false,
    onChange: (info) => setFileList(info.fileList.slice(-1)),
    onRemove: () => {
      setFileList([]);
      return true;
    },
  };

  const submitFileEmail = async () => {
    const file = fileList[0]?.originFileObj;
    if (!file) {
      message.error('Choose a `.txt`, `.csv`, `.json`, or `.eml` file first.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (subject.trim()) formData.append('subject', subject.trim());
      if (sender.trim()) formData.append('sender', sender.trim());
      if (headers.trim()) formData.append('headers', headers.trim());

      const response = await UploadService.uploadEmail(formData);
      if (!response.success) {
        throw new Error(response.message || 'Email file submission failed');
      }

      message.success('Email file submitted for classification.');
      resetForm();
      void loadStatus();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to submit email file');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: 'Email',
      dataIndex: 'title',
      key: 'title',
      render: (_: string, row: EmailStatusItem) => (
        <div>
          <div className="font-medium">{row.title}</div>
          <div className="text-xs text-dark-400">{row.agent_name || 'Email Sender'}</div>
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
        icon={<UploadCloud className="w-6 h-6 text-primary-400" />}
        title="Submit Emails For Analysis"
        subtitle="Paste an email body manually or upload a text-based email file. Classification starts immediately after submission."
        actions={
          <Button onClick={() => void loadStatus()} icon={<RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />}>
            Refresh Status
          </Button>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary-400" />
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Paste email content</h2>
          </div>
          <Input placeholder="Email subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Input placeholder="Sender or mailbox name" value={sender} onChange={(e) => setSender(e.target.value)} />
          <TextArea
            rows={10}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Paste the email body here..."
          />
          <TextArea
            rows={5}
            value={headers}
            onChange={(e) => setHeaders(e.target.value)}
            placeholder="Optional headers or structured email metadata"
          />
          <Button type="primary" onClick={() => void submitEmailBody()} loading={submitting} icon={<Send className="w-4 h-4" />}>
            Submit Email
          </Button>
        </div>

        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary-400" />
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Upload file</h2>
          </div>
          <p className={theme === 'dark' ? 'text-dark-400 text-sm' : 'text-dark-500 text-sm'}>
            Supported formats: `.txt`, `.csv`, `.json`, `.eml`. JSON may include `body`, `email_body`, `subject`, and `sender`.
          </p>
          <Dragger {...uploadProps}>
            <p className="ant-upload-drag-icon flex justify-center">
              <UploadCloud className="w-10 h-10 text-primary-400" />
            </p>
            <p className="ant-upload-text">Drop an email file here or click to choose one</p>
            <p className="ant-upload-hint flex items-center justify-center gap-3 text-dark-400">
              <FileText className="w-4 h-4" />
              <FileSpreadsheet className="w-4 h-4" />
              <FileJson className="w-4 h-4" />
            </p>
          </Dragger>
          <Button type="primary" onClick={() => void submitFileEmail()} loading={submitting} icon={<Send className="w-4 h-4" />}>
            Submit File
          </Button>
        </div>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <RefreshCw className="w-5 h-5 text-primary-400" />
          <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Recent email submissions</h2>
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

export default EmailUploadPage;
