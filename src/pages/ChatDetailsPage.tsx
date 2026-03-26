import React, { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Empty, Input, Modal, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { FileSearch, MessageSquare, RefreshCw, Sparkles } from 'lucide-react';
import { AnalyticsService } from '../services/api/AnalyticsService';
import { useDateRangeStorage } from '../hooks/useDateRangeStorage';
import DateFilter from '../components/DateFilter';
import ChannelInsightsSection from '../components/ChannelInsightsSection';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';
import QualityBadge from '../components/QualityBadge';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useChannelAnalyticsQuery, useChannelDashboardQuery, usePaginatedCallDetailsQuery } from '../hooks/queries/useAnalyticsQueries';
import type { CallDetail } from '../types/dashboard.types';

const { Search, TextArea } = Input;

type ConversationNote = {
  note_id: number;
  transcription_id: number;
  user_id: number | null;
  note_text: string;
  timestamp_sec: number | null;
  created_at: string | null;
  user_name?: string | null;
  user_email?: string | null;
};

const ChatDetailsPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedChat, setSelectedChat] = useState<CallDetail | null>(null);
  const [notes, setNotes] = useState<ConversationNote[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [tagLoading, setTagLoading] = useState(false);
  const queryClient = useQueryClient();
  const { dateRange, saveDateRange } = useDateRangeStorage({ pageKey: 'chat-details' });
  const debouncedSearch = useDebouncedValue(search.trim(), 400);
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

  const { data, isPending, isFetching, refetch } = usePaginatedCallDetailsQuery('chat', {
    ...formattedRange,
    page,
    search: debouncedSearch || undefined,
  });
  const dashboardQuery = useChannelDashboardQuery('chat', formattedRange);
  const analyticsQuery = useChannelAnalyticsQuery('chat', formattedRange);
  const rows = data?.callDetails ?? [];
  const pagination = data?.pagination ?? null;

  useEffect(() => {
    if (!selectedChat) {
      setNotes([]);
      setNoteText('');
      setTagInput('');
      return;
    }

    const loadNotes = async () => {
      setNotesLoading(true);
      try {
        const response = await AnalyticsService.getConversationNotes(selectedChat.transcriptionId);
        if (response.success && response.data) {
          setNotes(response.data);
        } else {
          setNotes([]);
        }
      } finally {
        setNotesLoading(false);
      }
    };

    void loadNotes();
  }, [selectedChat]);

  const updateSelectedChatTags = (transcriptionId: number, updater: (tags: string[]) => string[]) => {
    setSelectedChat((prev) => {
      if (!prev || prev.transcriptionId !== transcriptionId) return prev;
      return { ...prev, tags: updater([...(prev.tags || [])]) };
    });
  };

  const handleAddNote = async () => {
    if (!selectedChat || !noteText.trim()) return;
    setAddingNote(true);
    try {
      const response = await AnalyticsService.addConversationNote(selectedChat.transcriptionId, { note_text: noteText.trim() });
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Failed to add note');
      }
      setNotes((prev) => [...prev, response.data as ConversationNote]);
      setNoteText('');
      message.success('Note added');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to add note');
    } finally {
      setAddingNote(false);
    }
  };

  const handleAddTag = async () => {
    if (!selectedChat || !tagInput.trim()) return;
    const normalizedTag = tagInput.trim();
    setTagLoading(true);
    try {
      const response = await AnalyticsService.bulkUpdateConversationTags({
        transcription_ids: [selectedChat.transcriptionId],
        tag: normalizedTag,
        action: 'add',
      });
      if (!response.success) {
        throw new Error(response.message || 'Failed to add tag');
      }
      updateSelectedChatTags(selectedChat.transcriptionId, (tags) => Array.from(new Set([...tags, normalizedTag])));
      setTagInput('');
      await queryClient.invalidateQueries({ queryKey: ['details', 'chat'] });
      message.success('Tag added');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to add tag');
    } finally {
      setTagLoading(false);
    }
  };

  const handleRemoveTag = async (tag: string) => {
    if (!selectedChat) return;
    setTagLoading(true);
    try {
      const response = await AnalyticsService.bulkUpdateConversationTags({
        transcription_ids: [selectedChat.transcriptionId],
        tag,
        action: 'remove',
      });
      if (!response.success) {
        throw new Error(response.message || 'Failed to remove tag');
      }
      updateSelectedChatTags(selectedChat.transcriptionId, (tags) => tags.filter((value) => value !== tag));
      await queryClient.invalidateQueries({ queryKey: ['details', 'chat'] });
      message.success('Tag removed');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to remove tag');
    } finally {
      setTagLoading(false);
    }
  };

  const columns: ColumnsType<CallDetail> = [
    {
      title: 'Chat',
      key: 'itemName',
      render: (_, row) => (
        <div>
          <div className="font-medium">{row.itemName || row.audioFileName || `Chat #${row.transcriptionId}`}</div>
          <div className="text-xs text-dark-400">{row.agentName || 'Chat Agent'}</div>
        </div>
      ),
    },
    {
      title: 'Quality',
      dataIndex: 'quality',
      key: 'quality',
      render: (value: CallDetail['quality']) => <QualityBadge quality={(String(value).charAt(0).toUpperCase() + String(value).slice(1).toLowerCase()) as 'High' | 'Medium' | 'Low'} />,
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value?: string) => (value ? dayjs(value).format('DD MMM YYYY, h:mm A') : '—'),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, row) => (
        <Button type="link" onClick={() => setSelectedChat(row)}>
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<FileSearch className="w-6 h-6 text-cyan-400" />}
        title="Chat Analysis Details"
        subtitle="Review individual chat transcripts, diarization, sentiment, and classification output."
        actions={
          <>
            <DateFilter
              selectedRange={dateRange}
              onApply={(startDate?: string, endDate?: string) => {
                if (startDate && endDate) {
                  saveDateRange([dayjs(startDate), dayjs(endDate)]);
                }
                setPage(1);
              }}
              loading={isFetching}
              buttonText="Apply"
            />
            <Button onClick={() => {
              void refetch();
            }} icon={<RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />}>
              Refresh
            </Button>
          </>
        }
      />

      <ChannelInsightsSection
        title="Chat Review Insights"
        subtitle="See quality distribution and sentiment movement before diving into individual chat records."
        weeklyData={dashboardQuery.data?.weeklyData ?? []}
        sentimentTrend={analyticsQuery.data?.sentimentTrend ?? []}
        stats={dashboardQuery.data?.stats ?? null}
        accentColor="#06b6d4"
        accentSoftClass="bg-cyan-500/10"
        icon={<MessageSquare className="w-5 h-5 text-cyan-400" />}
      />

      <div className="glass-card p-6 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <Search
            placeholder="Search chats by title, agent, or transcript"
            allowClear
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ maxWidth: 420 }}
          />
          <div className="text-sm text-dark-400">
            {pagination ? `${pagination.total} chats found` : 'No chats found yet'}
          </div>
        </div>

        {isPending && rows.length === 0 ? (
          <LoadingSpinner />
        ) : rows.length === 0 ? (
          <Empty description="No classified chats available yet." />
        ) : (
          <Table
            rowKey="transcriptionId"
            columns={columns}
            dataSource={rows}
            pagination={{
              current: pagination?.currentPage || page,
              total: pagination?.total || 0,
              pageSize: 10,
              onChange: (nextPage) => {
                setPage(nextPage);
              },
            }}
            loading={isFetching}
          />
        )}
      </div>

      <Modal
        open={Boolean(selectedChat)}
        onCancel={() => setSelectedChat(null)}
        footer={null}
        width={1000}
        title={selectedChat?.itemName || selectedChat?.audioFileName || 'Chat review'}
      >
        {selectedChat && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-dark-500 mb-1">Agent</p>
                <p className="font-medium">{selectedChat.agentName || 'Chat Agent'}</p>
              </div>
              <div className="rounded-xl border border-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-dark-500 mb-1">Quality</p>
                <QualityBadge quality={(String(selectedChat.quality).charAt(0).toUpperCase() + String(selectedChat.quality).slice(1).toLowerCase()) as 'High' | 'Medium' | 'Low'} />
              </div>
              <div className="rounded-xl border border-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-dark-500 mb-1">Sentiment</p>
                <p className="font-medium capitalize">{selectedChat.sentimentLabel || 'Neutral'}</p>
              </div>
            </div>

            <div className="rounded-xl border border-white/5 p-4">
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-4 h-4 text-cyan-400" />
                <h3 className="font-semibold">Transcript</h3>
              </div>
              <TextArea value={selectedChat.transcript} readOnly autoSize={{ minRows: 8, maxRows: 18 }} />
            </div>

            <div className="rounded-xl border border-white/5 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-primary-400" />
                <h3 className="font-semibold">Diarization / structured chat</h3>
              </div>
              <TextArea value={selectedChat.diarization || 'No diarization provided.'} readOnly autoSize={{ minRows: 6, maxRows: 16 }} />
            </div>

            <div className="rounded-xl border border-white/5 p-4">
              <h3 className="font-semibold mb-3">Reason for score</h3>
              <p className="text-dark-300">{selectedChat.reasonForScore || 'No classifications available'}</p>
            </div>

            <div className="rounded-xl border border-white/5 p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">Tags</h3>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add tag"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onPressEnter={() => void handleAddTag()}
                  />
                  <Button onClick={() => void handleAddTag()} loading={tagLoading}>Add Tag</Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(selectedChat.tags || []).length > 0 ? (
                  (selectedChat.tags || []).map((tag) => (
                    <Tag key={tag} closable onClose={(e) => {
                      e.preventDefault();
                      void handleRemoveTag(tag);
                    }}>
                      {tag}
                    </Tag>
                  ))
                ) : (
                  <span className="text-dark-400 text-sm">No tags added yet.</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/5 p-4 space-y-4">
              <h3 className="font-semibold">Reviewer notes</h3>
              <div className="flex gap-2">
                <TextArea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add a reviewer note for this chat"
                  autoSize={{ minRows: 2, maxRows: 4 }}
                />
                <Button type="primary" onClick={() => void handleAddNote()} loading={addingNote}>Add Note</Button>
              </div>
              <div className="space-y-3">
                {notesLoading ? (
                  <p className="text-dark-400 text-sm">Loading notes…</p>
                ) : notes.length > 0 ? (
                  notes.map((note) => (
                    <div key={note.note_id} className="rounded-lg border border-white/5 p-3">
                      <div className="text-xs text-dark-500 mb-1">
                        {(note.user_name || note.user_email || 'Reviewer')} • {note.created_at ? dayjs(note.created_at).format('DD MMM, h:mm A') : '—'}
                      </div>
                      <p className="text-dark-300">{note.note_text}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-dark-400 text-sm">No notes added yet.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ChatDetailsPage;
