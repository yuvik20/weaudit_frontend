import React, { useEffect, useState } from 'react';
import {
  Table, Modal, Form, Input, Switch, Tag, Popconfirm, message, Pagination,
} from 'antd';
import type { TableProps } from 'antd';
import type { User } from '../interfaces/user.interface'; 
import { UserService } from '../services/api/userService'; 
import { useAuth } from '../context/authContext'; 
import PageHeader from '../components/PageHeader';
import {
  Users,
  UserPlus,
  Search,
  Trash2,
  Mail,
  User as UserIcon,
  Shield,
  CheckCircle,
  XCircle,
  Clock,
  Copy,
  Link as LinkIcon
} from 'lucide-react';
import { useLocation } from 'react-router-dom';

const UserManagementPage: React.FC = () => {
  const { user: currentUser, isReady } = useAuth();
  const location = useLocation();

  const [users, setUsers] = useState<User[]>([]);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState<boolean>(false);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [inviteLoading, setInviteLoading] = useState<boolean>(false);
  const [inviteLink, setInviteLink] = useState<string>('');
  const roles = (currentUser?.role || []).map((r) => (r || '').toLowerCase());
  const canManageUsers = roles.includes('tenant_admin') || roles.includes('admin') || roles.includes('owner');

  const fetchUsers = async (query: string = '') => {
    setLoading(true);
    try {
      const response = await UserService.getUsers(query);
      if (response.success && response.data) {
        const mappedUsers: User[] = response.data.map((user: any) => ({
          key: user.id.toString(),
          id: user.id,
          name: user.name,
          email: user.email,
          status: user.status === 0 ? 'active' : user.status === 1 ? 'disabled' : 'invited',
          role: user.role || 'viewer',
        }));
        setUsers(mappedUsers);
      } else {
        message.error(response.message || 'Failed to fetch users');
      }
    } catch (error: any) {
      console.error("Failed to fetch users:", error);
      message.error(error.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isReady) return;
    setUsers([]);
    setLoading(true);
    void fetchUsers(searchQuery);
  }, [isReady, location.pathname, searchQuery]);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const showInviteModal = () => setIsInviteModalOpen(true);

  const handleCancel = () => {
    setIsInviteModalOpen(false);
    form.resetFields();
    setInviteLink('');
  };

  const handleInviteUser = async (values: { email: string; name: string; role: string }) => {
    setInviteLoading(true);
    try {
      const response = await UserService.inviteUser(values);
      if (response.success && response.data?.inviteLink) {
        message.success(
          response.data.emailSent
            ? `Invite email sent to ${values.email}`
            : `Invite created for ${values.email}. Copy the access link below if email delivery is not configured.`
        );
        setInviteLink(response.data.inviteLink);
        fetchUsers(searchQuery);
      } else {
        message.error(response.message || 'Failed to send invitation');
      }
    } catch (error: any) {
      if (error?.message?.toLowerCase?.().includes('license') || error?.message?.toLowerCase?.().includes('limit')) {
        message.error(error.message || 'License limit reached. Increase seats or deactivate users.');
      } else {
        message.error(error.message || 'An unexpected error occurred.');
      }
    } finally {
      setInviteLoading(false);
    }
  };

  const handleDeleteUser = async (key: string) => {
    try {
      const response = await UserService.deleteUser(key);
      if (response.success) {
        message.success('User deleted successfully');
        fetchUsers(searchQuery);
      } else {
        message.error(response.message || 'Failed to delete user');
      }
    } catch (error: any) {
      message.error(error.message || 'An unexpected error occurred.');
    }
  };

  const handleStatusChange = async (key: string, checked: boolean) => {
    const newStatus = checked ? 0 : 1;
    try {
      const response = await UserService.updateUserStatus(key, { status: newStatus });
      if (response.success) {
        message.success('User status updated.');
        fetchUsers(searchQuery);
      } else {
        message.error(response.message || 'Failed to update status');
      }
    } catch (error: any) {
      if (error?.message?.toLowerCase?.().includes('license') || error?.message?.toLowerCase?.().includes('limit')) {
        message.error(error.message || 'License limit reached. Increase seats or deactivate users.');
      } else {
        message.error(error.message || 'An unexpected error occurred.');
      }
    }
  };

  const handleRoleChange = async (key: string, role: string) => {
    try {
      const response = await UserService.updateUserStatus(key, { role });
      if (response.success) {
        message.success('User role updated.');
        fetchUsers(searchQuery);
      } else {
        message.error(response.message || 'Failed to update role');
      }
    } catch (error: any) {
      message.error(error.message || 'An unexpected error occurred.');
    }
  };

  const columns: TableProps<User>['columns'] = [
    {
      title: 'User',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (name: string, record: User) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400/20 to-accent-500/20 
                        flex items-center justify-center text-sm font-semibold text-primary-400">
            {name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-medium text-white">{name}</p>
            <p className="text-sm text-dark-400">{record.email}</p>
          </div>
        </div>
      ),
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => {
        const r = (role || 'viewer').toLowerCase();
        const isOwner = r === 'owner' || r === 'tenant_admin';
        const isAdmin = r === 'admin';
        return (
          <Tag
            color={isOwner ? 'gold' : isAdmin ? 'blue' : r === 'auditor' ? 'purple' : 'default'}
            className="!px-2.5 !py-1 capitalize"
          >
            {r}
          </Tag>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: User['status']) => {
        const config = {
          active: { 
            icon: <CheckCircle className="w-3.5 h-3.5" />, 
            color: 'success',
            label: 'Active'
          },
          disabled: { 
            icon: <XCircle className="w-3.5 h-3.5" />, 
            color: 'error',
            label: 'Disabled'
          },
          invited: { 
            icon: <Clock className="w-3.5 h-3.5" />, 
            color: 'warning',
            label: 'Invited'
          },
        };
        const { icon, color, label } = config[status] || config.invited;
        return (
          <Tag 
            icon={icon} 
            color={color}
            className="flex items-center gap-1.5 !px-3 !py-1"
          >
            {label}
          </Tag>
        );
      },
    },
    {
      title: 'Actions',
      key: 'action',
      render: (_, record: User) => {
        const isAdmin = canManageUsers;
        const isSelf = currentUser?.id === record.id;

        return (
          <div className="flex items-center gap-3">
            <Switch
              checkedChildren="Active"
              unCheckedChildren="Disabled"
              checked={record.status === 'active'}
              onChange={(checked) => handleStatusChange(record.key, checked)}
              disabled={record.status === 'invited' || (isAdmin && isSelf)}
            />
            {isAdmin && !isSelf && (
              <select
                value={(record.role || 'viewer').toLowerCase()}
                onChange={(e) => { void handleRoleChange(record.key, e.target.value); }}
                className="bg-dark-800/60 border border-white/10 rounded-md text-xs text-white px-2 py-1"
              >
                <option value="tenant_admin">tenant_admin</option>
                <option value="admin">admin</option>
                <option value="user">user</option>
                <option value="viewer">viewer</option>
                <option value="auditor">auditor</option>
              </select>
            )}
            {isAdmin && !isSelf && (
              <Popconfirm
                title="Delete User"
                description="Are you sure you want to delete this user?"
                onConfirm={() => handleDeleteUser(record.key)}
                okText="Delete"
                cancelText="Cancel"
                okButtonProps={{ danger: true }}
              >
                <button className="p-2 rounded-lg hover:bg-red-500/10 text-dark-400 
                                 hover:text-red-400 transition-all duration-200">
                  <Trash2 className="w-4 h-4" />
                </button>
              </Popconfirm>
            )}
          </div>
        );
      },
    },
  ];

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentUsers = users.slice(startIndex, endIndex);

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<Users className="w-6 h-6 text-primary-400" />}
        title="User Management"
        subtitle="Manage team members and access permissions"
        actions={
          <>
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-dark-800/50 border border-white/10 rounded-xl
                         text-sm text-white placeholder-dark-500
                         focus:outline-none focus:border-primary-500/50 focus:bg-dark-800
                         transition-all duration-300"
              />
            </div>

            <button
              onClick={showInviteModal}
              disabled={!canManageUsers}
              className="btn-primary flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Invite User
            </button>
          </>
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 stat-glow-teal">
          <div className="flex items-center justify-between mb-4">
            <span className="text-dark-400 text-sm font-medium">Total Users</span>
            <div className="p-2 rounded-lg bg-primary-500/10">
              <Users className="w-4 h-4 text-primary-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">{users.length}</p>
          <p className="text-xs text-dark-500 mt-1">Registered accounts</p>
        </div>

        <div className="glass-card p-6 stat-glow-green">
          <div className="flex items-center justify-between mb-4">
            <span className="text-dark-400 text-sm font-medium">Active Users</span>
            <div className="p-2 rounded-lg bg-green-500/10">
              <CheckCircle className="w-4 h-4 text-green-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">
            {users.filter(u => u.status === 'active').length}
          </p>
          <p className="text-xs text-dark-500 mt-1">Currently active</p>
        </div>

        <div className="glass-card p-6 stat-glow-amber">
          <div className="flex items-center justify-between mb-4">
            <span className="text-dark-400 text-sm font-medium">Pending Invites</span>
            <div className="p-2 rounded-lg bg-amber-500/10">
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
          </div>
          <p className="text-3xl font-bold text-white">
            {users.filter(u => u.status === 'invited').length}
          </p>
          <p className="text-xs text-dark-500 mt-1">Awaiting response</p>
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-card overflow-hidden">
        <div className="px-6 py-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent-500/10">
              <Shield className="w-5 h-5 text-accent-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Team Members</h2>
              <p className="text-sm text-dark-400">{users.length} users in your organization</p>
            </div>
          </div>
        </div>

        <Table
          columns={columns}
          dataSource={currentUsers}
          rowKey="key"
          loading={loading}
          pagination={false}
          className="premium-table"
        />

        <div className="px-6 py-4 border-t border-white/5 flex justify-end">
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={users.length}
            onChange={(page, size) => {
              setCurrentPage(page);
              if (size) setPageSize(size);
            }}
            showSizeChanger
            pageSizeOptions={['5', '10', '20', '50']}
            showTotal={(total, range) => (
              <span className="text-dark-400">
                {range[0]}-{range[1]} of {total} users
              </span>
            )}
          />
        </div>
      </div>

      {/* Invite Modal */}
      <Modal
        title={null}
        open={isInviteModalOpen}
        onOk={form.submit}
        onCancel={handleCancel}
        footer={null}
        destroyOnClose
        className="!p-0"
      >
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-primary-500/10">
              <UserPlus className="w-6 h-6 text-primary-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Invite New User</h3>
              <p className="text-sm text-dark-400">Send an invitation to join your team</p>
            </div>
          </div>

          <Form 
            form={form} 
            onFinish={handleInviteUser} 
            layout="vertical" 
            requiredMark={false}
          >
            <Form.Item 
              name="name" 
              label={<span className="text-dark-300">Full Name</span>}
              rules={[{ required: true, message: 'Please input the name!' }]}
            >
              <div className="relative">
                <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500 z-10" />
                <Input 
                  placeholder="John Doe"
                  className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-11 !py-2.5
                           focus:!border-primary-500/50 hover:!border-white/20"
                />
              </div>
            </Form.Item>

            <Form.Item 
              name="email" 
              label={<span className="text-dark-300">Email Address</span>}
              rules={[
                { type: 'email', message: 'Please enter a valid email!' },
                { required: true, message: 'Please input the email!' },
              ]}
            >
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500 z-10" />
                <Input 
                  placeholder="john@example.com"
                  className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-11 !py-2.5
                           focus:!border-primary-500/50 hover:!border-white/20"
                />
              </div>
            </Form.Item>

            <Form.Item
              name="role"
              label={<span className="text-dark-300">Role</span>}
              initialValue="viewer"
              rules={[{ required: true, message: 'Please select a role!' }]}
            >
              <select className="w-full bg-dark-800/50 border border-white/10 rounded-xl text-white px-3 py-2.5">
                <option value="tenant_admin">tenant_admin</option>
                <option value="admin">admin</option>
                <option value="user">user</option>
                <option value="viewer">viewer</option>
                <option value="auditor">auditor</option>
              </select>
            </Form.Item>

            {inviteLink ? (
              <div className="mt-4 p-4 rounded-xl border border-white/10 bg-dark-900/40">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <div className="p-2 rounded-lg bg-accent-500/10 mt-0.5">
                      <LinkIcon className="w-4 h-4 text-accent-400" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Invite link</p>
                      <p className="text-xs text-dark-400 mt-0.5">Copy and send this link to the user.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(inviteLink);
                        message.success('Invite link copied');
                      } catch {
                        message.error('Failed to copy link');
                      }
                    }}
                    className="btn-secondary px-3 py-2 flex items-center gap-2"
                  >
                    <Copy className="w-4 h-4" />
                    Copy
                  </button>
                </div>
                <div className="mt-3">
                  <Input.TextArea
                    value={inviteLink}
                    readOnly
                    autoSize={{ minRows: 2, maxRows: 4 }}
                    className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl"
                  />
                </div>
              </div>
            ) : null}

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={handleCancel}
                className="flex-1 btn-secondary py-2.5"
                disabled={inviteLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 btn-primary py-2.5 flex items-center justify-center gap-2"
                disabled={inviteLoading || Boolean(inviteLink)}
              >
                {inviteLoading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Mail className="w-4 h-4" />
                    Create Invite
                  </>
                )}
              </button>
            </div>
          </Form>
        </div>
      </Modal>
    </div>
  );
};

export default UserManagementPage;
