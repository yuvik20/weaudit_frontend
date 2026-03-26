import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Form, Input, InputNumber, message, Modal, Select, Switch, Tabs, Tag } from 'antd';
import PageHeader from '../components/PageHeader';
import {
  PlatformService,
  type PlatformInvitation,
  type PlatformTenantUser,
  type PlatformTenantWorkspace,
} from '../services/api/platformService';
import { Building2 } from 'lucide-react';

const roleOptions = ['tenant_admin', 'admin', 'user', 'viewer', 'auditor'] as const;
type TenantRole = typeof roleOptions[number];
type LastInviteState = { email?: string; inviteLink?: string; emailSent?: boolean } | null;

const featureLabels: Record<string, string> = {
  calls_enabled: 'Calls',
  chat_enabled: 'Chats',
  email_enabled: 'Emails',
  api_access_enabled: 'API Access',
  classification_customization_enabled: 'Classifications',
  audit_log_enabled: 'Audit Log',
};

const PlatformTenantWorkspacePage: React.FC = () => {
  const { tenantId } = useParams<{ tenantId: string }>();
  const navigate = useNavigate();
  const tenantIdNum = Number(tenantId);
  const [loading, setLoading] = useState(false);
  const [workspace, setWorkspace] = useState<PlatformTenantWorkspace | null>(null);
  const [features, setFeatures] = useState<Record<string, boolean>>({});
  const [roleFeatures, setRoleFeatures] = useState<Record<string, Record<string, boolean>>>({});
  const [invitations, setInvitations] = useState<PlatformInvitation[]>([]);
  const [suspendReason, setSuspendReason] = useState('');
  const [lastInvite, setLastInvite] = useState<LastInviteState>(null);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteForm] = Form.useForm();
  const [licenseDraft, setLicenseDraft] = useState<number | null>(null);

  const loadWorkspace = async () => {
    if (!Number.isFinite(tenantIdNum)) return;
    setLoading(true);
    try {
      const [workspaceRes, inviteRes] = await Promise.all([
        PlatformService.getTenantWorkspace(tenantIdNum),
        PlatformService.listTenantInvitations(tenantIdNum),
      ]);

      if (workspaceRes.success && workspaceRes.data) {
        setWorkspace(workspaceRes.data);
        setFeatures(workspaceRes.data.features || {});
        setLicenseDraft(workspaceRes.data?.licenses?.maxUsers ?? null);
        if (workspaceRes.data.permissionsMatrix) {
          setRoleFeatures(workspaceRes.data.permissionsMatrix);
        } else {
          const fallback: Record<string, Record<string, boolean>> = {};
          for (const role of roleOptions) fallback[role] = { ...(workspaceRes.data.features || {}) };
          setRoleFeatures(fallback);
        }
      } else {
        message.error(workspaceRes.message || 'Failed to load tenant workspace');
      }

      if (inviteRes.success) {
        setInvitations(inviteRes.data ?? []);
      }
    } catch (error) {
      console.error(error);
      message.error('Failed to load tenant workspace');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, [tenantIdNum]);

  const onUpdateLicense = async (maxUsers: number) => {
    try {
      const res = await PlatformService.updateTenantLicenses(tenantIdNum, maxUsers);
      if (!res.success) throw new Error(res.message || 'Failed to update license');
      message.success('License updated');
      void loadWorkspace();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to update license');
    }
  };

  const onUpdateBilling = async (plan: string, billingStatus: string) => {
    try {
      const res = await PlatformService.updateTenantBilling(tenantIdNum, { plan, billingStatus });
      if (!res.success) throw new Error(res.message || 'Failed to update billing');
      message.success('Billing updated');
      void loadWorkspace();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to update billing');
    }
  };

  const onUpdateTenantActive = async (isActive: boolean) => {
    try {
      const res = await PlatformService.updateTenant(tenantIdNum, { isActive });
      if (!res.success) throw new Error(res.message || 'Failed to update tenant');
      message.success(isActive ? 'Tenant activated' : 'Tenant deactivated');
      await loadWorkspace();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to update tenant');
    }
  };

  const onUpdateUser = async (user: PlatformTenantUser, patch: Partial<{ role: string; isActive: boolean }>) => {
    try {
      const res = await PlatformService.updateTenantUser(tenantIdNum, user.id, patch);
      if (!res.success) throw new Error(res.message || 'Failed to update user');
      message.success('User updated');
      void loadWorkspace();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to update user');
    }
  };

  const onSaveFeatures = async () => {
    try {
      const rolesPayload = roleFeatures as Record<TenantRole, Record<string, boolean>>;
      const res = await PlatformService.updateTenantPermissionsMatrix(tenantIdNum, { roles: rolesPayload });
      if (!res.success) throw new Error(res.message || 'Failed to save permissions matrix');
      message.success('Permissions matrix updated');
      void loadWorkspace();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to save permissions matrix');
    }
  };

  const title = useMemo(() => workspace?.tenant.companyName || 'Tenant Workspace', [workspace]);
  const dbSuspended = Boolean(workspace?.tenant.dbAccessSuspended);
  const featureKeys = Object.keys(features || {});

  const onToggleDbAccess = async (nextSuspended: boolean) => {
    try {
      const res = nextSuspended
        ? await PlatformService.suspendTenantDbAccess(tenantIdNum, { reason: suspendReason || undefined })
        : await PlatformService.resumeTenantDbAccess(tenantIdNum, { reason: suspendReason || undefined });
      if (!res.success) throw new Error(res.message || 'DB access update failed');
      message.success(nextSuspended ? 'DB access suspended' : 'DB access resumed');
      setSuspendReason('');
      await loadWorkspace();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'DB access update failed');
    }
  };

  const onInviteTenantUser = async () => {
    try {
      const values = await inviteForm.validateFields();
      setInviteSubmitting(true);
      const email = String(values.email).trim().toLowerCase();
      const name = String(values.name || '').trim();
      const role = values.role as TenantRole;

      const res = await PlatformService.inviteTenantUser(tenantIdNum, { email, name, role });
      if (!res.success) throw new Error(res.message || 'Failed to invite user');

      setLastInvite(res.data ?? null);
      message.success(res.data?.emailSent ? 'Invite created and emailed' : 'Invite created for manual sharing');
      setInviteModalOpen(false);
      inviteForm.resetFields();
      await loadWorkspace();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Invite failed');
    } finally {
      setInviteSubmitting(false);
    }
  };

  const onRevokeInvitation = (invite: PlatformInvitation) => {
    Modal.confirm({
      title: `Revoke invite for ${invite.email}?`,
      content: 'The pending invitation will stop working immediately.',
      okText: 'Revoke',
      okButtonProps: { danger: true },
      onOk: async () => {
        const res = await PlatformService.revokeTenantInvitation(tenantIdNum, invite.id);
        if (!res.success) throw new Error(res.message || 'Failed to revoke invitation');
        message.success('Invitation revoked');
        await loadWorkspace();
      },
    });
  };

  const onResendInvitation = async (invite: PlatformInvitation) => {
    try {
      const res = await PlatformService.resendTenantInvitation(tenantIdNum, { invitationId: invite.id });
      if (!res.success) throw new Error(res.message || 'Failed to resend invitation');
      setLastInvite(res.data ?? null);
      message.success(res.data?.emailSent ? 'Invitation resent' : 'Invitation recreated. Share the link manually if needed.');
      await loadWorkspace();
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Failed to resend invitation');
    }
  };

  const copyInviteLink = async (inviteLink?: string) => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      message.success('Invite link copied');
    } catch {
      message.error('Failed to copy invite link');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<Building2 className="w-6 h-6 text-primary-400" />}
        title={title}
        subtitle="Manage profile, billing, seats, users, invitations, permissions, and tenant data controls."
        actions={(
          <div className="flex gap-3">
            <button onClick={() => navigate('/platform')} className="btn-secondary px-4 py-2.5">
              Back to Platform
            </button>
            <button className="btn-primary px-4 py-2.5" onClick={() => setInviteModalOpen(true)}>
              Invite User
            </button>
          </div>
        )}
      />

      {lastInvite?.inviteLink ? (
        <Alert
          type="info"
          showIcon
          message={lastInvite.emailSent ? 'Invitation processed successfully' : 'Manual sharing may be needed'}
          description={(
            <div className="space-y-2">
              <div className="text-dark-300">Latest invite link for {lastInvite.email}</div>
              <code className="break-all text-white">{lastInvite.inviteLink}</code>
              <div>
                <button className="btn-secondary px-3 py-1.5" onClick={() => void copyInviteLink(lastInvite.inviteLink)}>
                  Copy Invite Link
                </button>
              </div>
            </div>
          )}
        />
      ) : null}

      {loading ? <div className="glass-card p-6 text-dark-300">Loading workspace...</div> : null}

      {workspace && (
        <Tabs
          defaultActiveKey="profile"
          items={[
            {
              key: 'profile',
              label: 'Profile',
              children: (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="glass-card p-6 space-y-4">
                    <div>
                      <p className="analytics-card-label">Tenant Profile</p>
                      <div className="mt-3 space-y-1 text-sm text-dark-200">
                        <p><span className="text-dark-400">Slug:</span> {workspace.tenant.slug}</p>
                        <p><span className="text-dark-400">GST:</span> {workspace.tenant.gstNumber || '-'}</p>
                        <p><span className="text-dark-400">DB:</span> {workspace.tenant.dbUrlMasked}</p>
                        <p><span className="text-dark-400">Tenant Status:</span> {workspace.tenant.isActive ? 'active' : 'inactive'}</p>
                        <p><span className="text-dark-400">DB Access:</span> {dbSuspended ? 'suspended' : 'ready'}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-dark-200 text-sm font-medium">Activation</div>
                      <Switch
                        checked={workspace.tenant.isActive}
                        onChange={(checked) => {
                          Modal.confirm({
                            title: checked ? 'Activate tenant?' : 'Deactivate tenant?',
                            content: checked
                              ? 'Tenant users will be able to sign in again.'
                              : 'Tenant users will be blocked until reactivation.',
                            okText: checked ? 'Activate' : 'Deactivate',
                            onOk: () => void onUpdateTenantActive(checked),
                          });
                        }}
                      />
                    </div>
                  </div>

                  <div className="glass-card p-6">
                    <p className="analytics-card-label">Seats</p>
                    <p className="text-2xl font-semibold text-white mt-2">{workspace.licenses.activeUsers}/{workspace.licenses.maxUsers}</p>
                    <p className="text-dark-400 text-sm mt-2">Available seats: {workspace.licenses.availableSeats}</p>
                  </div>

                  <div className="glass-card p-6">
                    <p className="analytics-card-label">Billing Snapshot</p>
                    <div className="mt-3 space-y-2 text-sm text-dark-200">
                      <p><span className="text-dark-400">Plan:</span> {workspace.billing.plan}</p>
                      <p><span className="text-dark-400">Status:</span> {workspace.billing.status}</p>
                    </div>
                  </div>
                </div>
              ),
            },
            {
              key: 'licenses',
              label: 'Licenses',
              children: (
                <div className="glass-card p-6 space-y-4 max-w-2xl">
                  <div>
                    <h3 className="text-white font-semibold text-lg">Seat Management</h3>
                    <p className="text-dark-400 text-sm">Seat limits are enforced on invites and user activations.</p>
                  </div>
                  <div className="text-2xl font-semibold text-white">{workspace.licenses.activeUsers}/{workspace.licenses.maxUsers}</div>
                  <InputNumber
                    min={1}
                    value={licenseDraft ?? workspace.licenses.maxUsers}
                    className="w-full"
                    style={{ width: '100%' }}
                    onChange={(val) => {
                      if (typeof val === 'number' && Number.isFinite(val)) {
                        setLicenseDraft(val);
                      }
                    }}
                    onBlur={() => {
                      if (typeof licenseDraft === 'number' && Number.isFinite(licenseDraft)) {
                        void onUpdateLicense(licenseDraft);
                      }
                    }}
                  />
                </div>
              ),
            },
            {
              key: 'billing',
              label: 'Billing',
              children: (
                <div className="glass-card p-6 max-w-2xl space-y-4">
                  <h3 className="text-white font-semibold text-lg">Billing Controls</h3>
                  <Input
                    defaultValue={workspace.billing.plan}
                    className="input-premium"
                    onBlur={(e) => void onUpdateBilling(e.target.value, workspace.billing.status)}
                  />
                  <select
                    defaultValue={workspace.billing.status}
                    className="input-premium w-full"
                    onChange={(e) => void onUpdateBilling(workspace.billing.plan, e.target.value)}
                  >
                    <option value="active">active</option>
                    <option value="past_due">past_due</option>
                    <option value="paused">paused</option>
                  </select>
                </div>
              ),
            },
            {
              key: 'users_roles',
              label: 'Users & Roles',
              children: (
                <div className="glass-card p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-white font-semibold text-lg">Users and Roles</h3>
                    <Tag color="processing">{workspace.users.length} members</Tag>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="premium-table w-full">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Active</th>
                        </tr>
                      </thead>
                      <tbody>
                        {workspace.users.map((u) => (
                          <tr key={u.id}>
                            <td>{u.name}</td>
                            <td>{u.email}</td>
                            <td>
                              <select
                                value={u.role}
                                className="input-premium"
                                onChange={(e) => void onUpdateUser(u, { role: e.target.value })}
                              >
                                {roleOptions.map((role) => (
                                  <option key={role} value={role}>{role}</option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <Switch
                                checked={u.isActive}
                                onChange={(checked) => void onUpdateUser(u, { isActive: checked })}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ),
            },
            {
              key: 'invitations',
              label: 'Invitations',
              children: (
                <div className="glass-card p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-white font-semibold text-lg">Pending Invitations</h3>
                      <p className="text-dark-400 text-sm">Manage pending tenant invitations, revoke stale ones, or resend a fresh link.</p>
                    </div>
                    <Tag color="gold">{invitations.length} pending</Tag>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="premium-table w-full">
                      <thead>
                        <tr>
                          <th>Email</th>
                          <th>Name</th>
                          <th>Role</th>
                          <th>Expires</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invitations.map((invite) => (
                          <tr key={invite.id}>
                            <td>{invite.email}</td>
                            <td>{invite.name || '-'}</td>
                            <td><Tag className="capitalize">{invite.role}</Tag></td>
                            <td>{invite.expiresAt ? new Date(invite.expiresAt).toLocaleString() : '-'}</td>
                            <td>
                              <div className="flex flex-wrap gap-2">
                                <button className="btn-secondary px-3 py-1.5" onClick={() => void onResendInvitation(invite)}>
                                  Resend
                                </button>
                                <button className="btn-secondary px-3 py-1.5" onClick={() => void onRevokeInvitation(invite)}>
                                  Revoke
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {invitations.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center text-dark-400 py-8">
                              No pending invitations.
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                </div>
              ),
            },
            {
              key: 'features',
              label: 'Permission Matrix',
              children: (
                <div className="glass-card p-6">
                  <div className="mb-4">
                    <h3 className="text-white font-semibold text-lg">Role Permission Matrix</h3>
                    <p className="text-dark-400 text-sm">
                      Tenant feature defaults are shown by role. These values are enforced in tenant APIs.
                    </p>
                  </div>

                  <div className="overflow-x-auto max-h-[520px] rounded-xl border border-white/10">
                    <table className="premium-table w-full">
                      <thead className="sticky top-0">
                        <tr>
                          <th className="sticky left-0 bg-dark-900 z-10">Role</th>
                          {featureKeys.map((key) => (
                            <th key={key}>{featureLabels[key] || key}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {roleOptions.map((role) => (
                          <tr key={role}>
                            <td className="whitespace-nowrap font-medium capitalize sticky left-0 bg-dark-900 z-[1]">
                              {role.replaceAll('_', ' ')}
                            </td>
                            {featureKeys.map((key) => (
                              <td key={`${role}-${key}`} className="text-center">
                                <Switch
                                  checked={Boolean(roleFeatures[role]?.[key])}
                                  onChange={(checked) => {
                                    setRoleFeatures((prev) => ({
                                      ...prev,
                                      [role]: {
                                        ...(prev[role] || {}),
                                        [key]: checked,
                                      },
                                    }));
                                  }}
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4">
                    <button className="btn-primary px-4 py-2.5" onClick={() => void onSaveFeatures()}>
                      Save Permission Matrix
                    </button>
                  </div>
                </div>
              ),
            },
            {
              key: 'data_controls',
              label: 'Data Controls',
              children: (
                <div className="glass-card p-6 space-y-4">
                  <h3 className="text-white font-semibold text-lg">Per-Tenant DB Access</h3>
                  <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-white/10 bg-dark-800/30">
                    <div>
                      <p className="text-white font-semibold">DB Access Status: {dbSuspended ? 'suspended' : 'ready'}</p>
                      <p className="text-dark-400 text-sm">
                        When suspended, tenant-scoped requests fail auth checks and cannot resolve tenant DB access.
                      </p>
                    </div>
                    <Switch
                      checked={dbSuspended}
                      checkedChildren="Suspended"
                      unCheckedChildren="Ready"
                      onChange={(checked) => {
                        Modal.confirm({
                          title: checked ? 'Suspend tenant DB access?' : 'Resume tenant DB access?',
                          content: checked
                            ? 'Tenant requests will be blocked until you resume. You can provide a reason below.'
                            : 'Tenant requests will be allowed again after resuming.',
                          okText: checked ? 'Suspend' : 'Resume',
                          cancelText: 'Cancel',
                          onOk: () => void onToggleDbAccess(checked),
                        });
                      }}
                    />
                  </div>

                  <Form layout="vertical" className="max-w-xl">
                    <Form.Item label="Reason (optional)">
                      <Input.TextArea
                        rows={3}
                        value={suspendReason}
                        onChange={(e) => setSuspendReason(e.target.value)}
                        placeholder={dbSuspended ? 'Reason for resuming (optional)' : 'Reason for suspension (optional)'}
                      />
                    </Form.Item>
                  </Form>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        title="Invite Tenant User"
        open={inviteModalOpen}
        onCancel={() => setInviteModalOpen(false)}
        okText="Create Invite"
        confirmLoading={inviteSubmitting}
        onOk={() => void onInviteTenantUser()}
      >
        <Form form={inviteForm} layout="vertical" initialValues={{ role: 'viewer' }}>
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: 'Email is required' },
              { type: 'email', message: 'Enter a valid email' },
            ]}
          >
            <Input placeholder="user@company.com" />
          </Form.Item>
          <Form.Item label="Name (optional)" name="name">
            <Input placeholder="User name" />
          </Form.Item>
          <Form.Item label="Role" name="role" rules={[{ required: true, message: 'Role is required' }]}>
            <Select options={roleOptions.map((value) => ({ value, label: value }))} />
          </Form.Item>
          <div className="text-dark-400 text-sm">
            License limits and tenant membership checks are enforced on the server.
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default PlatformTenantWorkspacePage;
