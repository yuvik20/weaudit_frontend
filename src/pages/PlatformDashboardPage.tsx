import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Form, Input, InputNumber, message, Modal, Select, Statistic, Table, Tag } from 'antd';
import { Building2, KeyRound, Shield, Users } from 'lucide-react';
import { PlatformService, type PlatformOverview, type PlatformTenant } from '../services/api/platformService';
import { useAuth } from '../context/authContext';
import PageHeader from '../components/PageHeader';
import { useNavigate } from 'react-router-dom';

const roleOptions = ['tenant_admin', 'admin', 'user', 'viewer', 'auditor'] as const;
type LastInviteState = { email?: string; inviteLink?: string; emailSent?: boolean } | null;

const PlatformDashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isInviteOpen, setInviteOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<PlatformTenant | null>(null);
  const [lastInvite, setLastInvite] = useState<LastInviteState>(null);
  const [search, setSearch] = useState('');
  const [billingFilter, setBillingFilter] = useState<'all' | 'active' | 'past_due' | 'paused'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [dbFilter, setDbFilter] = useState<'all' | 'ready' | 'suspended'>('all');
  const [createForm] = Form.useForm();
  const [inviteForm] = Form.useForm();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const loadData = async () => {
    setLoading(true);
    try {
      const [overviewRes, tenantRes] = await Promise.all([PlatformService.getOverview(), PlatformService.listTenants()]);
      if (overviewRes.success) setOverview(overviewRes.data ?? null);
      if (tenantRes.success) setTenants(tenantRes.data ?? []);
    } catch (error) {
      console.error(error);
      message.error('Failed to load platform data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const utilization = useMemo(() => {
    if (!overview?.totalLicensedSeats) return 0;
    return Math.round((overview.totalActiveUsers / overview.totalLicensedSeats) * 100);
  }, [overview]);

  const filteredTenants = useMemo(() => {
    return tenants.filter((tenant) => {
      const q = search.trim().toLowerCase();
      const matchesSearch = !q || tenant.companyName.toLowerCase().includes(q) || tenant.slug.toLowerCase().includes(q);
      const matchesBilling = billingFilter === 'all' || tenant.billingStatus === billingFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && tenant.isActive) ||
        (statusFilter === 'inactive' && !tenant.isActive);
      const matchesDb =
        dbFilter === 'all' ||
        (dbFilter === 'ready' && !tenant.dbAccessSuspended) ||
        (dbFilter === 'suspended' && Boolean(tenant.dbAccessSuspended));
      return matchesSearch && matchesBilling && matchesStatus && matchesDb;
    });
  }, [billingFilter, dbFilter, search, statusFilter, tenants]);

  const onCreateTenant = async () => {
    const values = await createForm.validateFields();
    try {
      const res = await PlatformService.createTenant(values);
      if (!res.success) throw new Error(res.message || 'Create failed');
      message.success('Tenant created');
      setCreateOpen(false);
      createForm.resetFields();
      void loadData();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to create tenant');
    }
  };

  const confirmToggleActive = (tenant: PlatformTenant, active: boolean) => {
    Modal.confirm({
      title: active ? `Activate ${tenant.companyName}?` : `Deactivate ${tenant.companyName}?`,
      content: active
        ? 'Users will be able to sign in again after activation.'
        : 'Tenant users will lose access until this tenant is reactivated.',
      okText: active ? 'Activate' : 'Deactivate',
      onOk: async () => {
        const res = await PlatformService.updateTenant(tenant.id, { isActive: active });
        if (!res.success) throw new Error(res.message || 'Update failed');
        message.success(active ? 'Tenant activated' : 'Tenant deactivated');
        await loadData();
      },
    });
  };

  const confirmToggleDb = (tenant: PlatformTenant, suspend: boolean) => {
    Modal.confirm({
      title: suspend ? `Suspend DB access for ${tenant.companyName}?` : `Resume DB access for ${tenant.companyName}?`,
      content: suspend
        ? 'Tenant-scoped requests will fail until DB access is resumed.'
        : 'Tenant-scoped requests will be allowed again.',
      okText: suspend ? 'Suspend' : 'Resume',
      onOk: async () => {
        const res = suspend
          ? await PlatformService.suspendTenantDbAccess(tenant.id)
          : await PlatformService.resumeTenantDbAccess(tenant.id);
        if (!res.success) throw new Error(res.message || 'Update failed');
        message.success(suspend ? 'DB access suspended' : 'DB access resumed');
        await loadData();
      },
    });
  };

  const onUpdateMaxUsers = async (tenant: PlatformTenant, maxUsers: number) => {
    if (!Number.isFinite(maxUsers) || maxUsers < 1) {
      message.error('Max users must be at least 1');
      return;
    }
    try {
      const res = await PlatformService.updateTenant(tenant.id, { maxUsers });
      if (!res.success) throw new Error(res.message || 'Update failed');
      message.success('License limit updated');
      void loadData();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to update license');
    }
  };

  const openInvite = (tenant: PlatformTenant) => {
    setSelectedTenant(tenant);
    setInviteOpen(true);
    setLastInvite(null);
    inviteForm.resetFields();
    inviteForm.setFieldsValue({ role: 'tenant_admin' });
  };

  const onInviteTenantAdmin = async () => {
    if (!selectedTenant) return;
    const values = await inviteForm.validateFields();
    try {
      const res = await PlatformService.inviteTenantAdmin(selectedTenant.id, values);
      if (!res.success) throw new Error(res.message || 'Invite failed');
      message.success(res.data?.emailSent ? 'Tenant admin invited' : 'Invite created. Share the link manually if needed.');
      setLastInvite(res.data ?? null);
      void loadData();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to invite');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<Shield className="w-6 h-6 text-primary-400" />}
        title="Platform Control Center"
        subtitle="Triage tenants, enforce billing and seat controls, and open dedicated tenant workspaces."
        actions={(
          <div className="flex gap-3">
            <button onClick={() => setCreateOpen(true)} className="btn-primary px-4 py-2.5">Create Tenant</button>
            <button onClick={() => void logout()} className="btn-secondary px-4 py-2.5">Logout</button>
          </div>
        )}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="glass-card analytics-card p-6 stat-glow-teal">
          <div className="flex items-center justify-between mb-3">
            <span className="analytics-card-label">Total Tenants</span>
            <Users className="w-5 h-5 text-primary-400" />
          </div>
          <Statistic value={overview?.totalTenants ?? 0} valueStyle={{ color: 'var(--color-text-primary)', fontSize: 30, fontWeight: 700 }} />
        </div>
        <div className="glass-card analytics-card p-6 stat-glow-green">
          <div className="flex items-center justify-between mb-3">
            <span className="analytics-card-label">Active Tenants</span>
            <Building2 className="w-5 h-5 text-green-400" />
          </div>
          <Statistic value={overview?.activeTenants ?? 0} valueStyle={{ color: 'var(--color-text-primary)', fontSize: 30, fontWeight: 700 }} />
        </div>
        <div className="glass-card analytics-card p-6 stat-glow-amber">
          <div className="flex items-center justify-between mb-3">
            <span className="analytics-card-label">Seat Utilization</span>
            <KeyRound className="w-5 h-5 text-amber-400" />
          </div>
          <Statistic value={utilization} suffix="%" valueStyle={{ color: 'var(--color-text-primary)', fontSize: 30, fontWeight: 700 }} />
        </div>
        <div className="glass-card analytics-card p-6 stat-glow-red">
          <div className="flex items-center justify-between mb-3">
            <span className="analytics-card-label">Billing Issues</span>
            <Shield className="w-5 h-5 text-red-400" />
          </div>
          <Statistic value={overview?.billingIssues ?? 0} valueStyle={{ color: 'var(--color-text-primary)', fontSize: 30, fontWeight: 700 }} />
        </div>
      </div>

      <div className="glass-card p-6 space-y-4">
        <div className="flex flex-col xl:flex-row gap-4 xl:items-end xl:justify-between">
          <div>
            <h3 className="text-white text-lg font-semibold">Tenant Registry</h3>
            <p className="text-dark-400 text-sm">Search and filter tenants, then open a dedicated workspace for deeper management.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 xl:min-w-[860px]">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or slug"
              className="input-premium"
            />
            <Select value={billingFilter} onChange={setBillingFilter} options={[
              { value: 'all', label: 'All billing' },
              { value: 'active', label: 'Active billing' },
              { value: 'past_due', label: 'Past due' },
              { value: 'paused', label: 'Paused' },
            ]} />
            <Select value={statusFilter} onChange={setStatusFilter} options={[
              { value: 'all', label: 'All statuses' },
              { value: 'active', label: 'Active only' },
              { value: 'inactive', label: 'Inactive only' },
            ]} />
            <Select value={dbFilter} onChange={setDbFilter} options={[
              { value: 'all', label: 'All DB states' },
              { value: 'ready', label: 'DB ready' },
              { value: 'suspended', label: 'DB suspended' },
            ]} />
          </div>
        </div>

        <Table<PlatformTenant>
          className="premium-table"
          rowKey="id"
          loading={loading}
          dataSource={filteredTenants}
          pagination={{ pageSize: 8 }}
          locale={{ emptyText: <span className="text-dark-400">No tenants matched the current filters.</span> }}
          columns={[
            {
              title: 'Tenant',
              dataIndex: 'companyName',
              render: (_: string, row) => (
                <div>
                  <div className="text-white font-medium">{row.companyName}</div>
                  <div className="text-dark-400 text-xs">{row.slug}</div>
                </div>
              ),
            },
            {
              title: 'Status',
              render: (_, row) => (
                <div className="flex flex-col gap-2">
                  <Tag color={row.isActive ? 'success' : 'default'}>{row.isActive ? 'active' : 'inactive'}</Tag>
                  <Tag color={row.dbAccessSuspended ? 'error' : 'processing'}>
                    {row.dbAccessSuspended ? 'db suspended' : 'db ready'}
                  </Tag>
                </div>
              ),
            },
            {
              title: 'Billing',
              render: (_, row) => (
                <div className="flex flex-col gap-2">
                  <Tag className="capitalize">{row.plan}</Tag>
                  <Tag color={row.billingStatus === 'active' ? 'success' : 'warning'} className="capitalize">{row.billingStatus}</Tag>
                </div>
              ),
            },
            {
              title: 'Seats',
              render: (_, row) => (
                <div className="space-y-2">
                  <div className="text-white font-medium">{row.activeUsers}/{row.maxUsers}</div>
                  <InputNumber
                    min={1}
                    value={row.maxUsers}
                    size="small"
                    onBlur={(e) => {
                      const target = e.target as HTMLInputElement | null;
                      const nextVal = Number(target?.value);
                      if (!Number.isNaN(nextVal)) void onUpdateMaxUsers(row, nextVal);
                    }}
                  />
                </div>
              ),
            },
            {
              title: 'Actions',
              render: (_, row) => (
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => navigate(`/platform/tenants/${row.id}`)}>Open Workspace</Button>
                  <Button onClick={() => openInvite(row)}>Invite Admin</Button>
                  <Button onClick={() => confirmToggleActive(row, !row.isActive)}>
                    {row.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button danger={Boolean(!row.dbAccessSuspended)} onClick={() => confirmToggleDb(row, !row.dbAccessSuspended)}>
                    {row.dbAccessSuspended ? 'Resume DB' : 'Suspend DB'}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      </div>

      <Modal title="Create Tenant" open={isCreateOpen} onCancel={() => setCreateOpen(false)} onOk={() => void onCreateTenant()}>
        <Form form={createForm} layout="vertical" initialValues={{ plan: 'starter', billingStatus: 'active', maxUsers: 5 }}>
          <Form.Item name="companyName" label="Company Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="companySlug" label="Company Slug" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="gstNumber" label="GST Number"><Input /></Form.Item>
          <Form.Item name="plan" label="Plan" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="billingStatus" label="Billing Status" rules={[{ required: true }]}>
            <Select options={[{ value: 'active' }, { value: 'past_due' }, { value: 'paused' }]} />
          </Form.Item>
          <Form.Item name="maxUsers" label="Max Users" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`Invite Admin${selectedTenant ? ` - ${selectedTenant.companyName}` : ''}`}
        open={isInviteOpen}
        onCancel={() => setInviteOpen(false)}
        onOk={() => void onInviteTenantAdmin()}
      >
        <Form form={inviteForm} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="email" label="Email" rules={[{ required: true }, { type: 'email' }]}><Input /></Form.Item>
          <Form.Item name="role" label="Role" initialValue="tenant_admin">
            <Select options={roleOptions.map((value) => ({ value, label: value }))} />
          </Form.Item>
        </Form>
        {lastInvite?.inviteLink && (
          <Alert
            type="info"
            showIcon
            style={{ marginTop: 12 }}
            message={lastInvite.emailSent ? 'Invite sent successfully' : 'Invite created for manual sharing'}
            description={(
              <div className="space-y-2">
                <div className="text-dark-300">Invite link</div>
                <code className="break-all text-white">{lastInvite.inviteLink}</code>
              </div>
            )}
          />
        )}
      </Modal>
    </div>
  );
};

export default PlatformDashboardPage;
