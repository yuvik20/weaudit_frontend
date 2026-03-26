import React from 'react';
import { Button, Empty } from 'antd';
import { Bell, CheckCheck, CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../hooks/useSocket';

type NotificationType =
  | 'processing_started'
  | 'transcription_complete'
  | 'classification_complete'
  | 'anomaly_detected'
  | 'upload_complete'
  | 'stats_update'
  | 'processing_error'
  | 'connected';

export type NotificationItem = {
  id: string;
  type: NotificationType;
  message: string;
  createdAt: number;
  read: boolean;
  payload?: Record<string, unknown>;
};

function iconFor(type: NotificationType) {
  switch (type) {
    case 'transcription_complete':
    case 'classification_complete':
    case 'upload_complete':
      return <CircleCheck className="w-4 h-4 text-green-400" />;
    case 'anomaly_detected':
      return <TriangleAlert className="w-4 h-4 text-amber-400" />;
    case 'processing_error':
      return <CircleAlert className="w-4 h-4 text-red-400" />;
    case 'processing_started':
      return <Info className="w-4 h-4 text-primary-400" />;
    default:
      return <Info className="w-4 h-4 text-dark-400" />;
  }
}

function titleFor(type: NotificationType) {
  switch (type) {
    case 'processing_started':
      return 'Processing started';
    case 'transcription_complete':
      return 'Transcription complete';
    case 'classification_complete':
      return 'Classification complete';
    case 'anomaly_detected':
      return 'Anomaly detected';
    case 'upload_complete':
      return 'Upload complete';
    case 'stats_update':
      return 'Stats updated';
    case 'processing_error':
      return 'Processing error';
    case 'connected':
      return 'Connected';
    default:
      return 'Notification';
  }
}

function toNotificationItem(type: NotificationType, payload: any): NotificationItem {
  const msg = typeof payload?.message === 'string' ? payload.message : type;
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    message: msg,
    createdAt: Date.now(),
    read: false,
    payload: payload && typeof payload === 'object' ? payload : undefined,
  };
}

export const NotificationCenter: React.FC<{
  onUnreadCountChange?: (count: number) => void;
}> = ({ onUnreadCountChange }) => {
  const { theme } = useTheme();
  const { socket } = useSocket();
  const [items, setItems] = React.useState<NotificationItem[]>([]);

  React.useEffect(() => {
    if (!socket) return;

    const events: NotificationType[] = [
      'processing_started',
      'transcription_complete',
      'classification_complete',
      'anomaly_detected',
      'upload_complete',
      'stats_update',
      'processing_error',
      'connected',
    ];

    const handlers = events.map((evt) => {
      const handler = (payload: any) => {
        setItems((prev) => [toNotificationItem(evt, payload), ...prev].slice(0, 50));
      };
      socket.on(evt, handler);
      return { evt, handler };
    });

    return () => {
      handlers.forEach(({ evt, handler }) => socket.off(evt, handler));
    };
  }, [socket]);

  const unreadCount = React.useMemo(() => items.filter((n) => !n.read).length, [items]);

  React.useEffect(() => {
    onUnreadCountChange?.(unreadCount);
  }, [onUnreadCountChange, unreadCount]);

  const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  const clearAll = () => setItems([]);

  return (
    <div className="theme-modal-surface w-[420px] max-w-[90vw] overflow-hidden rounded-2xl">
      <div className="theme-modal-header flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <Bell className="theme-text-primary h-4 w-4" />
          <div>
            <div className="theme-text-primary text-sm font-semibold">Notifications</div>
            <div className="theme-text-secondary text-xs">
              {unreadCount} unread
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="small"
            onClick={markAllRead}
            disabled={items.length === 0 || unreadCount === 0}
            icon={<CheckCheck className="w-4 h-4" />}
          >
            Mark all read
          </Button>
          <Button size="small" danger onClick={clearAll} disabled={items.length === 0}>
            Clear
          </Button>
        </div>
      </div>

      <div className="max-h-[420px] overflow-auto">
        {items.length === 0 ? (
          <div className="p-6">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={<span className="theme-text-secondary">No notifications yet</span>}
            />
          </div>
        ) : (
          <div>
            {items.map((n) => (
              <button
                key={n.id}
                onClick={() => setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))}
                className={`theme-divider w-full border-b px-4 py-3 text-left transition-colors ${
                  theme === 'dark'
                    ? 'hover:bg-white/5'
                    : 'hover:bg-black/5'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{iconFor(n.type)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <div className="theme-text-primary truncate text-sm font-medium">
                        {titleFor(n.type)}
                      </div>
                      {!n.read && (
                        <span className="shrink-0 w-2 h-2 rounded-full bg-primary-500" />
                      )}
                    </div>
                    <div className="theme-text-secondary mt-0.5 text-xs">
                      {n.message}
                    </div>
                    <div className="theme-text-muted mt-1 text-[11px]">
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

