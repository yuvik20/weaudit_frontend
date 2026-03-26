import React, { useEffect, useMemo, useState } from 'react';
import { Form, Input, message, Spin } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Lock, Mail, User, ArrowRight, Sparkles, Shield, BarChart3, Headphones, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/authContext';
import { UserService } from '../services/api/userService';
import wewinLogo from '../assets/64d0f36e2874dfb77920063d_logo_d-(1).png';

const SignupPage: React.FC = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const { handleSuccessfulAuth } = useAuth();

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) navigate('/dashboard');
  }, [navigate]);

  const features = useMemo(
    () => [
      { icon: <Shield className="w-5 h-5" />, title: "Enterprise Security", desc: "Bank-grade encryption" },
      { icon: <BarChart3 className="w-5 h-5" />, title: "Advanced Analytics", desc: "Real-time insights" },
      { icon: <Headphones className="w-5 h-5" />, title: "Call Monitoring", desc: "AI-powered auditing" },
    ],
    []
  );

  const onFinish = async (values: any) => {
    setIsLoading(true);
    try {
      const password = values.password as string;
      const confirmPassword = values.confirmPassword as string;
      if (password !== confirmPassword) {
        message.error('Passwords do not match.');
        return;
      }

      const response = await UserService.signup({
        email: values.email,
        name: values.fullName,
        password,
        companyName: values.companyName,
        gstNumber: String(values.gstNumber || '').trim().toUpperCase(),
        companySlug: values.companySlug?.trim().toLowerCase(),
      });

      if (response.success && response.data) {
        message.success('Account created successfully! Welcome!');
        handleSuccessfulAuth(response.data);
      } else {
        message.error(response.message || 'Signup failed. Please try again.');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An error occurred. Please try again.';
      message.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-dark-950 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-0 w-[800px] h-[800px] bg-primary-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-accent-500/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        <div className="absolute top-1/2 left-1/3 w-[400px] h-[400px] bg-primary-600/5 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-grid opacity-30" />
      </div>

      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 via-transparent to-accent-500/5" />
        <div className="relative flex flex-col justify-center px-12 xl:px-20">
          <div className="flex items-center justify-center mb-12">
            <img
              src={wewinLogo}
              alt="We Win Logo"
              className="h-20 w-auto object-contain"
            />
          </div>

          <div className="mb-12">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary-400" />
              <span className="text-sm font-medium text-primary-400 uppercase tracking-wider">Multi-tenant Platform</span>
            </div>
            <h2 className="text-4xl xl:text-5xl font-display font-bold text-white leading-tight mb-6">
              Create your
              <br />
              <span className="text-gradient">Tenant Workspace</span>
            </h2>
            <p className="text-lg text-dark-400 max-w-md">
              Set up your company tenant and start auditing calls with real-time dashboards and actionable insights.
            </p>
          </div>

          <div className="space-y-4">
            {features.map((feature, index) => (
              <div
                key={index}
                className="flex items-center gap-4 p-4 glass-card group hover:border-primary-500/30 transition-all duration-300"
              >
                <div className="p-3 rounded-xl bg-primary-500/10 text-primary-400 group-hover:bg-primary-500/20 transition-colors">
                  {feature.icon}
                </div>
                <div>
                  <h3 className="font-semibold text-white">{feature.title}</h3>
                  <p className="text-sm text-dark-400">{feature.desc}</p>
                </div>
                <CheckCircle2 className="w-5 h-5 text-primary-500 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 z-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-center mb-10">
            <img
              src={wewinLogo}
              alt="We Win Logo"
              className="h-14 w-auto object-contain"
            />
          </div>

          <div className="glass-card p-8" style={{ background: 'rgba(30, 41, 59, 0.9)', backdropFilter: 'blur(20px)' }}>
            <Spin spinning={isLoading} tip="Creating account..." className="!text-white">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-display font-bold text-white mb-2">Create Account</h2>
                <p className="text-dark-400">Sign up with your company tenant details</p>
              </div>

              <Form form={form} name="signup" onFinish={onFinish} layout="vertical" requiredMark={false}>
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

                <Form.Item name="companyName" rules={[{ required: true, message: 'Please enter your company name!' }]}>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input
                      placeholder="Company Name"
                      size="large"
                      className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-12 !py-3 focus:!border-primary-500/50 hover:!border-white/20"
                    />
                  </div>
                </Form.Item>

                <Form.Item
                  name="gstNumber"
                  rules={[
                    { required: true, message: 'Please enter your GSTIN!' },
                    {
                      pattern: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
                      message: 'Please enter a valid GSTIN (15 characters)',
                    },
                  ]}
                >
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input
                      placeholder="GSTIN (e.g. 27ABCDE1234F1Z5)"
                      size="large"
                      autoCapitalize="characters"
                      className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-12 !py-3 focus:!border-primary-500/50 hover:!border-white/20"
                    />
                  </div>
                </Form.Item>

                <Form.Item name="companySlug" rules={[{ required: true, message: 'Please enter a company slug!' }]}>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input
                      placeholder="Company Slug (e.g. acme-support)"
                      size="large"
                      className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-12 !py-3 focus:!border-primary-500/50 hover:!border-white/20"
                    />
                  </div>
                </Form.Item>

                <Form.Item name="email" rules={[{ required: true, type: 'email', message: 'Please input a valid email!' }]}>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                    <Input
                      placeholder="Email"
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
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base"
                  >
                    {isLoading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        Create Account
                        <ArrowRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </Form.Item>

                <div className="text-center">
                  <p className="text-dark-500 text-sm">
                    Already have an account?{' '}
                    <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium transition-colors">
                      Sign In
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

export default SignupPage;

