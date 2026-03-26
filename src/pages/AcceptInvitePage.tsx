import React, { useEffect, useMemo, useState } from 'react';
import { Form, Input, message, Spin } from 'antd';
import { useSearchParams, Link } from 'react-router-dom';
import { Building2, Lock, Mail, User, ArrowRight, Zap } from 'lucide-react';
import { useAuth } from '../context/authContext';
import { UserService } from '../services/api/userService';

const AcceptInvitePage: React.FC = () => {
  const [form] = Form.useForm();
  const [params] = useSearchParams();
  const { handleSuccessfulAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [inviteLoading, setInviteLoading] = useState(true);
  const [inviteContext, setInviteContext] = useState<{
    email: string;
    name: string | null;
    role: string;
    tenant: { id: number; slug: string; companyName: string };
    expiresAt: string;
  } | null>(null);

  const token = useMemo(() => (params.get('token') || '').trim(), [params]);

  useEffect(() => {
    const run = async () => {
      if (!token) {
        setInviteLoading(false);
        message.error('Invite token is missing.');
        return;
      }
      setInviteLoading(true);
      try {
        const res = await UserService.lookupInvite(token);
        if (res.success && res.data) {
          setInviteContext(res.data);
          form.setFieldsValue({
            fullName: res.data.name || '',
            email: res.data.email,
            tenant: res.data.tenant.companyName || res.data.tenant.slug,
          });
        } else {
          message.error(res.message || 'Invalid invite link.');
        }
      } catch {
        message.error('Failed to validate invite link.');
      } finally {
        setInviteLoading(false);
      }
    };
    void run();
  }, [token, form]);

  const onFinish = async (values: any) => {
    if (!token) return;
    const password = values.password as string;
    const confirmPassword = values.confirmPassword as string;
    if (password !== confirmPassword) {
      message.error('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await UserService.acceptInvite({
        token,
        password,
        name: values.fullName,
      });
      if (res.success && res.data) {
        message.success('Invite accepted. You are now signed in.');
        handleSuccessfulAuth(res.data);
        return;
      }
      message.error(res.message || 'Failed to accept invite.');
    } catch (e: any) {
      message.error(e?.message || 'Failed to accept invite.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-dark-950 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-0 w-[800px] h-[800px] bg-primary-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-accent-500/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        <div className="absolute inset-0 bg-grid opacity-30" />
      </div>

      <div className="w-full flex items-center justify-center p-6 lg:p-12 z-10">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-center gap-3 mb-10">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-neon">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-display font-bold text-white">WinAudit</h1>
          </div>

          <div className="glass-card p-8" style={{ background: 'rgba(30, 41, 59, 0.9)', backdropFilter: 'blur(20px)' }}>
            <Spin spinning={inviteLoading || loading} tip={inviteLoading ? 'Validating invite...' : 'Activating...'} className="!text-white">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-display font-bold text-white mb-2">Accept Invitation</h2>
                <p className="text-dark-400">
                  Set your password to join{' '}
                  <span className="text-primary-400 font-medium">
                    {inviteContext?.tenant?.companyName || inviteContext?.tenant?.slug || 'your tenant'}
                  </span>
                </p>
              </div>

              <Form form={form} name="accept-invite" onFinish={onFinish} layout="vertical" requiredMark={false}>
                <Form.Item name="tenant">
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input
                      value={inviteContext?.tenant?.companyName || inviteContext?.tenant?.slug || ''}
                      readOnly
                      placeholder="Tenant"
                      size="large"
                      className="!bg-dark-800/30 !border-white/10 !text-dark-200 !rounded-xl !pl-12 !py-3"
                    />
                  </div>
                </Form.Item>

                <Form.Item name="email">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input
                      value={inviteContext?.email || ''}
                      readOnly
                      placeholder="Email"
                      size="large"
                      className="!bg-dark-800/30 !border-white/10 !text-dark-200 !rounded-xl !pl-12 !py-3"
                    />
                  </div>
                </Form.Item>

                <Form.Item
                  name="fullName"
                  rules={[{ required: true, message: 'Please enter your full name!' }, { min: 2, message: 'Name must be at least 2 characters' }]}
                >
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input
                      placeholder="Full Name"
                      size="large"
                      className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-12 !py-3 focus:!border-primary-500/50 hover:!border-white/20"
                    />
                  </div>
                </Form.Item>

                <Form.Item name="password" rules={[{ required: true, message: 'Please create a password!' }, { min: 6, message: 'Password must be at least 6 characters' }]}>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input.Password
                      placeholder="Create Password"
                      size="large"
                      className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-12 !py-3 focus:!border-primary-500/50 hover:!border-white/20"
                    />
                  </div>
                </Form.Item>

                <Form.Item
                  name="confirmPassword"
                  dependencies={['password']}
                  rules={[
                    { required: true, message: 'Please confirm your password!' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('password') === value) return Promise.resolve();
                        return Promise.reject(new Error('The two passwords do not match!'));
                      },
                    }),
                  ]}
                >
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input.Password
                      placeholder="Confirm Password"
                      size="large"
                      className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-12 !py-3 focus:!border-primary-500/50 hover:!border-white/20"
                    />
                  </div>
                </Form.Item>

                <Form.Item>
                  <button type="submit" disabled={loading || inviteLoading || !inviteContext} className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base">
                    Activate Account
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </Form.Item>

                <div className="text-center">
                  <p className="text-dark-500 text-sm">
                    Already activated?{' '}
                    <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium transition-colors">
                      Sign in
                    </Link>
                  </p>
                </div>
              </Form>
            </Spin>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AcceptInvitePage;

