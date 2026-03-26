import React, { useEffect, useMemo, useState } from 'react';
import { message, Modal, Form, Input, InputNumber, Table, Button, Popconfirm } from 'antd';
import { Tag, Plus, Pencil, Trash2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/authContext';
import { ClassificationService } from '../services/api/classificationService';
import type { Classification } from '../types/classification.types';
import PageHeader from '../components/PageHeader';

const ClassificationsPage: React.FC = () => {
  const { theme } = useTheme();
  const { user, isReady } = useAuth();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState<Classification[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<Classification | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  const canManage = useMemo(() => {
    const r = user?.role || [];
    return r.includes('owner') || r.includes('admin');
  }, [user?.role]);

  const loadList = async () => {
    setLoading(true);
    const res = await ClassificationService.getClassifications();
    if (!res.success || !res.data) {
      if ((res.message || '').toLowerCase().includes('admin access')) {
        message.info('Only tenant owners/admins can manage quality flags.');
      } else {
        message.error(res.message || 'Failed to load classifications');
      }
      setList([]);
    } else {
      setList(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!isReady) return;
    setList([]);
    setLoading(true);
    void loadList();
  }, [isReady, location.pathname]);

  const systemList = useMemo(() => list.filter((c) => c.is_system), [list]);
  const customList = useMemo(() => list.filter((c) => !c.is_system), [list]);

  const openAdd = () => {
    form.setFieldsValue({ classification_description: '', classification_score: 0 });
    setAddModalOpen(true);
  };

  const handleAdd = async () => {
    const values = await form.validateFields().catch(() => null);
    if (!values) return;
    setSubmitLoading(true);
    const res = await ClassificationService.createClassification({
      classification_description: values.classification_description?.trim() || '',
      classification_score: values.classification_score ?? 0,
    });
    setSubmitLoading(false);
    if (!res.success) {
      message.error(res.message || 'Failed to create');
      return;
    }
    message.success('Custom flag added');
    setAddModalOpen(false);
    form.resetFields();
    void loadList();
  };

  const openEdit = (row: Classification) => {
    setEditingRow(row);
    editForm.setFieldsValue({
      classification_description: row.classification_description,
      classification_score: row.classification_score,
    });
    setEditModalOpen(true);
  };

  const handleEdit = async () => {
    if (!editingRow) return;
    const values = await editForm.validateFields().catch(() => null);
    if (!values) return;
    setSubmitLoading(true);
    const res = await ClassificationService.updateClassification(editingRow.classification_id, {
      classification_description: values.classification_description?.trim(),
      classification_score: values.classification_score,
    });
    setSubmitLoading(false);
    if (!res.success) {
      message.error(res.message || 'Failed to update');
      return;
    }
    message.success('Updated');
    setEditModalOpen(false);
    setEditingRow(null);
    editForm.resetFields();
    void loadList();
  };

  const handleDelete = async (row: Classification) => {
    const res = await ClassificationService.deleteClassification(row.classification_id);
    if (!res.success) {
      message.error(res.message || 'Failed to delete');
      return;
    }
    message.success('Deleted');
    void loadList();
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'classification_id',
      key: 'classification_id',
      width: 90,
      render: (id: number) => (
        <span className={`font-mono text-sm ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>{id}</span>
      ),
    },
    {
      title: 'Description',
      dataIndex: 'classification_description',
      key: 'classification_description',
      render: (t: string) => (
        <span className={theme === 'dark' ? 'text-white' : 'text-dark-900'}>{t}</span>
      ),
    },
    {
      title: 'Score',
      dataIndex: 'classification_score',
      key: 'classification_score',
      width: 90,
      render: (s: number) => (
        <span className={theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}>{s}</span>
      ),
    },
    {
      title: 'Type',
      key: 'type',
      width: 100,
      render: (_: unknown, row: Classification) => (
        <span className={row.is_system ? 'text-blue-400' : 'text-amber-400'}>
          {row.is_system ? 'System' : 'Custom'}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 140,
      render: (_: unknown, row: Classification) => (
        <div className="flex items-center gap-2">
          <Button
            type="text"
            size="small"
            icon={<Pencil className="w-4 h-4" />}
            onClick={() => openEdit(row)}
            disabled={!canManage}
          >
            Edit
          </Button>
          {!row.is_system && canManage && (
            <Popconfirm
              title="Delete this custom flag?"
              onConfirm={() => handleDelete(row)}
              okText="Delete"
              cancelText="Cancel"
            >
              <Button type="text" size="small" danger icon={<Trash2 className="w-4 h-4" />}>
                Delete
              </Button>
            </Popconfirm>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <div className="mb-6">
        <PageHeader
          icon={<Tag className="w-6 h-6 text-primary-400" />}
          title="Quality Flags (Classifications)"
          subtitle="Manage system and custom classification flags used in call quality and reason-for-score. Only owners/admins can add or remove custom flags."
        />
        {!canManage && (
          <p className="mt-3 text-amber-500 text-sm">
            Your role does not allow editing. Only owner or admin can add/edit/delete custom flags.
          </p>
        )}
      </div>

      <div className="glass-card overflow-hidden">
        <div className={`px-6 py-5 border-b flex items-center justify-between ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <div>
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>All flags</h2>
            <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
              System flags (ID 1–22) are read-only; you can edit their description/score. Custom flags can be added, edited, or deleted.
            </p>
          </div>
          {canManage && (
            <Button type="primary" icon={<Plus className="w-4 h-4" />} onClick={openAdd}>
              Add custom flag
            </Button>
          )}
        </div>

        {loading ? (
          <div className="p-6">
            <p className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>Loading…</p>
          </div>
        ) : (
          <div className="overflow-auto">
            <div className="px-6 py-4">
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-600'}`}>
                System flags
              </h3>
              <Table
                dataSource={systemList}
                columns={columns}
                rowKey="classification_id"
                pagination={false}
                size="small"
                className="mb-6"
              />
              <h3 className={`text-sm font-semibold uppercase tracking-wider mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-600'}`}>
                Custom flags
              </h3>
              <Table
                dataSource={customList}
                columns={columns}
                rowKey="classification_id"
                pagination={false}
                size="small"
              />
            </div>
          </div>
        )}
      </div>

      <Modal
        title="Add custom flag"
        open={addModalOpen}
        onOk={() => void handleAdd()}
        onCancel={() => { setAddModalOpen(false); form.resetFields(); }}
        confirmLoading={submitLoading}
        okText="Add"
        destroyOnClose
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item
            name="classification_description"
            label="Description"
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input
              placeholder="e.g. Follow-up promised"
              maxLength={200}
              showCount
              className={theme === 'dark' ? '!bg-dark-800 !text-white placeholder:!text-dark-500' : '!bg-white !text-dark-900 placeholder:!text-dark-500'}
              style={theme === 'dark' ? { backgroundColor: 'rgb(30 41 59)', color: '#fff' } : { backgroundColor: '#fff', color: '#111827' }}
            />
          </Form.Item>
          <Form.Item name="classification_score" label="Score" initialValue={0}>
            <InputNumber
              min={-100}
              max={100}
              className={`w-full ${theme === 'dark' ? '!bg-dark-800 !text-white' : '!bg-white !text-dark-900'}`}
              style={theme === 'dark' ? { backgroundColor: 'rgb(30 41 59)', color: '#fff' } : { backgroundColor: '#fff', color: '#111827' }}
              controls={false}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Edit flag"
        open={editModalOpen}
        onOk={() => void handleEdit()}
        onCancel={() => { setEditModalOpen(false); setEditingRow(null); editForm.resetFields(); }}
        confirmLoading={submitLoading}
        okText="Save"
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" className="mt-4">
          <Form.Item
            name="classification_description"
            label="Description"
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input
              placeholder="Description"
              maxLength={200}
              showCount
              className={theme === 'dark' ? '!bg-dark-800 !text-white placeholder:!text-dark-500' : '!bg-white !text-dark-900 placeholder:!text-dark-500'}
              style={theme === 'dark' ? { backgroundColor: 'rgb(30 41 59)', color: '#fff' } : { backgroundColor: '#fff', color: '#111827' }}
            />
          </Form.Item>
          <Form.Item name="classification_score" label="Score">
            <InputNumber
              min={-100}
              max={100}
              className={`w-full ${theme === 'dark' ? '!bg-dark-800 !text-white' : '!bg-white !text-dark-900'}`}
              style={theme === 'dark' ? { backgroundColor: 'rgb(30 41 59)', color: '#fff' } : { backgroundColor: '#fff', color: '#111827' }}
              controls={false}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ClassificationsPage;
