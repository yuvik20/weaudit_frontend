import React, { useEffect, useState } from 'react';
import { Form, Input, Typography, message, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import {
  Lock,
  Mail,
  Shield,
  ArrowRight,
} from 'lucide-react';
import wewinLogo from '../assets/64d0f36e2874dfb77920063d_logo_d-(1).png';

const { Title, Text } = Typography;

const PlatformLoginPage: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { platformLogin } = useAuth();

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) navigate('/platform');
  }, [navigate]);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      await platformLogin(values.email, values.password);
      message.success('Platform login successful');
    } catch {
      // handled by auth context
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dark min-h-screen flex bg-dark-950 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-0 w-[800px] h-[800px] bg-primary-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-accent-500/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        <div className="absolute top-1/2 left-1/3 w-[420px] h-[420px] bg-primary-600/5 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-grid opacity-30" />
      </div>

      {/* Form side */}
      <div className="w-full flex items-center justify-center p-6 lg:p-12 z-10">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center justify-center mb-10">
            <img src={wewinLogo} alt="WinAudit Logo" className="h-14 w-auto object-contain" />
          </div>

          <div
            className="glass-card p-8"
            style={{ background: 'rgba(30, 41, 59, 0.9)', backdropFilter: 'blur(20px)' }}
          >
            <Spin spinning={loading} tip="Logging in..." className="!text-white">
              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2 justify-center">
                  <Shield className="w-5 h-5 text-primary-400" />
                  <span className="text-sm font-medium text-primary-400 uppercase tracking-wider">
                    WinAudit Platform
                  </span>
                </div>
                <Title level={3} style={{ margin: 0, color: '#f8fafc' }}>
                  Super Admin Login
                </Title>
                <Text className="text-dark-400" style={{ display: 'block' }}>
                  Manage tenants, seat licenses, billing state, and tenant admins.
                </Text>
              </div>

              <Form
                form={form}
                name="platform_login"
                onFinish={onFinish}
                layout="vertical"
                requiredMark={false}
              >
                <Form.Item
                  name="email"
                  rules={[
                    { required: true, message: 'Email is required' },
                    { type: 'email', message: 'Enter a valid email' },
                  ]}
                >
                  <Input
                    placeholder="superadmin@company.com"
                    size="large"
                    className="auth-input"
                    prefix={<Mail className="w-5 h-5 text-dark-500" />}
                  />
                </Form.Item>

                <Form.Item
                  name="password"
                  rules={[
                    { required: true, message: 'Password is required' },
                  ]}
                >
                  <Input.Password
                    placeholder="Enter password"
                    size="large"
                    className="auth-input auth-password-input"
                    prefix={<Lock className="w-5 h-5 text-dark-500" />}
                  />
                </Form.Item>

                <Form.Item>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        Login to Platform
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </Form.Item>

                <div className="text-center text-sm text-dark-400">
                  Need tenant access? Use <span className="text-primary-400">Tenant Login</span>.
                </div>
              </Form>
            </Spin>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlatformLoginPage;
