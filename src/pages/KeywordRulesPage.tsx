import React, { useEffect, useMemo, useState } from 'react';
import { Button, Form, Input, InputNumber, Modal, Popconfirm, Select, Switch, Table, message } from 'antd';
import { Plus, Pencil, Trash2, Tag } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/authContext';
import { ClassificationService, type KeywordRule } from '../services/api/classificationService';
import PageHeader from '../components/PageHeader';

const KeywordRulesPage: React.FC = () => {
  const { theme } = useTheme();
  const { user, isReady } = useAuth();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<KeywordRule[]>([]);

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<KeywordRule | null>(null);
  const [submitLoading, setSubmitLoading] = useState(false);

  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  const canManage = useMemo(() => {
    const r = user?.role || [];
    return r.includes('owner') || r.includes('admin');
  }, [user?.role]);

  const load = async () => {
    setLoading(true);
    const res = await ClassificationService.getKeywordRules();
    if (!res.success || !res.data) {
      if ((res.message || '').toLowerCase().includes('admin access')) {
        message.info('Only tenant owners/admins can manage keyword rules.');
      } else {
        message.error(res.message || 'Failed to load keyword rules');
      }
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
  }, [isReady, location.pathname]);

  const openAdd = () => {
    form.setFieldsValue({ category: 'General', keyword: '', severity: 1, action: 'flag', is_active: true });
    setAddOpen(true);
  };

  const handleAdd = async () => {
    const values = await form.validateFields().catch(() => null);
    if (!values) return;
    setSubmitLoading(true);
    const res = await ClassificationService.createKeywordRule({
      category: String(values.category || '').trim(),
      keyword: String(values.keyword || '').trim(),
      severity: Number(values.severity ?? 1),
      action: values.action ? String(values.action) : null,
      is_active: values.is_active ? 1 : 0,
    });
    setSubmitLoading(false);
    if (!res.success) {
      message.error(res.message || 'Failed to create');
      return;
    }
    message.success('Keyword rule added');
    setAddOpen(false);
    form.resetFields();
    void load();
  };

  const openEdit = (row: KeywordRule) => {
    setEditing(row);
    editForm.setFieldsValue({
      category: row.category,
      keyword: row.keyword,
      severity: row.severity,
      action: row.action || undefined,
      is_active: (row.is_active ?? 1) === 1,
    });
    setEditOpen(true);
  };

  const handleEdit = async () => {
    if (!editing) return;
    const values = await editForm.validateFields().catch(() => null);
    if (!values) return;
    setSubmitLoading(true);
    const res = await ClassificationService.updateKeywordRule(editing.rule_id, {
      category: String(values.category || '').trim(),
      keyword: String(values.keyword || '').trim(),
      severity: Number(values.severity ?? 1),
      action: values.action ? String(values.action) : null,
      is_active: values.is_active ? 1 : 0,
    });
    setSubmitLoading(false);
    if (!res.success) {
      message.error(res.message || 'Failed to update');
      return;
    }
    message.success('Updated');
    setEditOpen(false);
    setEditing(null);
    editForm.resetFields();
    void load();
  };

  const handleDelete = async (row: KeywordRule) => {
    const res = await ClassificationService.deleteKeywordRule(row.rule_id);
    if (!res.success) {
      message.error(res.message || 'Failed to delete');
      return;
    }
    message.success('Deleted');
    void load();
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'rule_id',
      key: 'rule_id',
      width: 90,
      render: (id: number) => (
        <span className={`font-mono text-sm ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>{id}</span>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (v: string) => (
        <span className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{v}</span>
      ),
    },
    {
      title: 'Keyword',
      dataIndex: 'keyword',
      key: 'keyword',
      render: (v: string) => (
        <span className={`text-sm ${theme === 'dark' ? 'text-dark-200' : 'text-dark-800'}`}>{v}</span>
      ),
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      key: 'severity',
      width: 110,
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      width: 140,
      render: (v: string | null) => v || '—',
    },
    {
      title: 'Active',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 110,
      render: (v: number) => (
        <span className={v === 1 ? 'text-green-400 font-medium' : theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>
          {v === 1 ? 'Yes' : 'No'}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 190,
      render: (_: unknown, row: KeywordRule) => (
        <div className="flex items-center gap-2">
          <Button
            size="small"
            onClick={() => openEdit(row)}
            disabled={!canManage}
            icon={<Pencil className="w-4 h-4" />}
          >
            Edit
          </Button>
          <Popconfirm
            title="Delete this keyword rule?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => void handleDelete(row)}
            disabled={!canManage}
          >
            <Button size="small" danger disabled={!canManage} icon={<Trash2 className="w-4 h-4" />}>
              Delete
            </Button>
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        icon={<Tag className="w-6 h-6 text-primary-400" />}
        title="Keyword Rules"
        subtitle="Manage keyword-based classification rules used during call analysis."
      />

      <div className={`${theme === 'dark' ? 'glass-card' : 'light-glass-card'} overflow-hidden`}>
        <div className={`px-6 py-5 border-b flex items-center justify-between ${
          theme === 'dark' ? 'border-white/5' : 'border-black/5'
        }`}>
          <div>
            <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Rules</h2>
            <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>{rows.length} total</p>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={() => void load()} disabled={loading}>
              Refresh
            </Button>
            <Button type="primary" onClick={openAdd} disabled={!canManage} icon={<Plus className="w-4 h-4" />}>
              Add rule
            </Button>
          </div>
        </div>

        <div className="p-4">
          <Table
            rowKey="rule_id"
            columns={columns}
            dataSource={rows}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: true }}
            className="premium-table"
          />
        </div>
      </div>

      <Modal
        title="Add keyword rule"
        open={addOpen}
        onCancel={() => setAddOpen(false)}
        okText="Create"
        confirmLoading={submitLoading}
        onOk={() => void handleAdd()}
      >
        <Form layout="vertical" form={form}>
          <Form.Item name="category" label="Category" rules={[{ required: true, message: 'Category is required' }]}>
            <Input placeholder="e.g. Compliance" />
          </Form.Item>
          <Form.Item name="keyword" label="Keyword" rules={[{ required: true, message: 'Keyword is required' }]}>
            <Input placeholder="e.g. refund" />
          </Form.Item>
          <Form.Item name="severity" label="Severity" rules={[{ required: true }]}>
            <InputNumber min={1} max={5} className="w-full" />
          </Form.Item>
          <Form.Item name="action" label="Action">
            <Select allowClear placeholder="Optional">
              <Select.Option value="flag">flag</Select.Option>
              <Select.Option value="warn">warn</Select.Option>
              <Select.Option value="block">block</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="is_active" label="Active" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Edit keyword rule"
        open={editOpen}
        onCancel={() => {
          setEditOpen(false);
          setEditing(null);
        }}
        okText="Save"
        confirmLoading={submitLoading}
        onOk={() => void handleEdit()}
      >
        <Form layout="vertical" form={editForm}>
          <Form.Item name="category" label="Category" rules={[{ required: true, message: 'Category is required' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="keyword" label="Keyword" rules={[{ required: true, message: 'Keyword is required' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="severity" label="Severity" rules={[{ required: true }]}>
            <InputNumber min={1} max={5} className="w-full" />
          </Form.Item>
          <Form.Item name="action" label="Action">
            <Select allowClear placeholder="Optional">
              <Select.Option value="flag">flag</Select.Option>
              <Select.Option value="warn">warn</Select.Option>
              <Select.Option value="block">block</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="is_active" label="Active" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default KeywordRulesPage;

