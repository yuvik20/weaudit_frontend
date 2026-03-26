import React, { useEffect, useMemo, useState } from 'react';
import { Input, Select, Table, message, Button } from 'antd';
import { ClipboardList, RefreshCw } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/authContext';
import { UserService } from '../services/api/userService';
import dayjs, { Dayjs } from 'dayjs';
import DateFilter from '../components/DateFilter';
import PageHeader from '../components/PageHeader';

type AuditEvent = {
  event_id: number;
  event_type: string;
  event_source: string;
  event_description: string;
  created_at: string | null;
  created_by: string | null;
  request_ip: string | null;
};

const AuditLogPage: React.FC = () => {
  const { theme } = useTheme();
  const { user, isReady } = useAuth();
  const location = useLocation();
  const canView = useMemo(() => {
    const r = user?.role || [];
    return r.includes('owner') || r.includes('admin');
  }, [user?.role]);

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<AuditEvent[]>([]);
  const [eventType, setEventType] = useState<string | undefined>(undefined);
  const [userFilter, setUserFilter] = useState('');
  const [ipFilter, setIpFilter] = useState('');
  const [range, setRange] = useState<[Dayjs | null, Dayjs | null]>([null, null]);

  const load = async () => {
    if (!canView) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const from = range[0]?.format('YYYY-MM-DD');
    const to = range[1]?.format('YYYY-MM-DD');
    const res = await UserService.getAuditLog({
      event_type: eventType,
      from_date: from,
      to_date: to,
      user: userFilter.trim() || undefined,
      request_ip: ipFilter.trim() || undefined,
      limit: 200,
    });
    if (!res.success || !res.data) {
      message.error(res.message || 'Failed to load audit log');
      setRows([]);
    } else {
      setRows(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!isReady) return;
    setRows([]);
    setLoading(true);
    void load();
  }, [isReady, canView, location.pathname]);

  const columns = [
    {
      title: 'Time',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 190,
      render: (v: string | null) => (
        <span className={`text-sm font-mono ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
          {v ? dayjs(v).format('DD MMM YYYY, h:mm A') : '—'}
        </span>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'event_type',
      key: 'event_type',
      width: 160,
      render: (v: string) => (
        <span className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{v}</span>
      ),
    },
    {
      title: 'Source',
      dataIndex: 'event_source',
      key: 'event_source',
      width: 180,
    },
    {
      title: 'Description',
      dataIndex: 'event_description',
      key: 'event_description',
      render: (v: string) => (
        <span className={theme === 'dark' ? 'text-dark-200' : 'text-dark-700'}>{v}</span>
      ),
    },
    {
      title: 'By',
      dataIndex: 'created_by',
      key: 'created_by',
      width: 200,
      render: (v: string | null) => v || '—',
    },
    {
      title: 'IP Address',
      dataIndex: 'request_ip',
      key: 'request_ip',
      width: 170,
      render: (v: string | null) => (
        <span className={`font-mono text-sm ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
          {v || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        icon={<ClipboardList className="w-6 h-6 text-accent-400" />}
        title="Audit Log"
        subtitle="Chronological log of system actions with actor and originating IP address."
      />

      <div className={`${theme === 'dark' ? 'glass-card' : 'light-glass-card'} overflow-hidden`}>
        <div className={`px-6 py-5 border-b flex items-center justify-between gap-4 flex-wrap ${
          theme === 'dark' ? 'border-white/5' : 'border-black/5'
        }`}>
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              allowClear
              placeholder="Event type"
              value={eventType}
              onChange={(v) => setEventType(v)}
              style={{ width: 180 }}
              options={[
                { value: 'login', label: 'login' },
                { value: 'upload', label: 'upload' },
                { value: 'user_change', label: 'user_change' },
                { value: 'export', label: 'export' },
                { value: 'classification', label: 'classification' },
              ]}
            />
            <DateFilter
              selectedRange={range}
              onChange={(nextRange) => setRange(nextRange ?? [null, null])}
              showApplyButton={false}
            />
            <Input
              placeholder="User/email contains…"
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              style={{ width: 220 }}
            />
            <Input
              placeholder="IP address contains…"
              value={ipFilter}
              onChange={(e) => setIpFilter(e.target.value)}
              style={{ width: 190 }}
            />
            <Button type="primary" onClick={() => void load()} icon={<RefreshCw className="w-4 h-4" />}>
              Apply
            </Button>
          </div>
        </div>

        <div className="p-4">
          <Table
            rowKey="event_id"
            columns={columns}
            dataSource={rows}
            loading={loading}
            pagination={{ pageSize: 20, showSizeChanger: true }}
            className="premium-table"
            locale={{
              emptyText: canView
                ? 'No audit events recorded yet. New events will appear after logins, uploads, exports, or admin changes.'
                : 'Only owner/admin users can view audit events.',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default AuditLogPage;

