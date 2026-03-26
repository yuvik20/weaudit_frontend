import React, { useState, useEffect } from 'react';
import { Form, Input, message, Spin } from 'antd';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import { 
  Mail, 
  Lock, 
  Building2,
  ArrowRight, 
  Shield, 
  BarChart3, 
  Headphones,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import wewinLogo from '../assets/64d0f36e2874dfb77920063d_logo_d-(1).png';

const LoginPage: React.FC = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();


  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      navigate('/dashboard');
    }
  }, [navigate]);

  const onFinish = async (values: { email: string; password: string; companySlug: string }) => {
    setIsLoading(true);

    try {
      await login(values.email.trim().toLowerCase(), values.password, values.companySlug.trim().toLowerCase());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An error occurred. Please try again.';
      message.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const features = [
    { icon: <Shield className="w-5 h-5" />, title: "Enterprise Security", desc: "Bank-grade encryption" },
    { icon: <BarChart3 className="w-5 h-5" />, title: "Advanced Analytics", desc: "Real-time insights" },
    { icon: <Headphones className="w-5 h-5" />, title: "Call Monitoring", desc: "AI-powered auditing" },
  ];

  const renderFormContent = () => (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center">
              <h2 className="text-2xl font-display font-bold mb-2" style={{ color: '#f8fafc' }}>Welcome to WinAudit</h2>
              <p style={{ color: '#94a3b8' }}>Login with tenant slug, email, and password</p>
            </div>
            
                        <Form.Item
              name="companySlug"
              rules={[{ required: true, message: 'Please enter your company slug!' }]}
            >
              <div className="relative">
                <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                <Input
                  placeholder="Company Slug (e.g. acme-support)"
                  size="large"
                  className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-12 !py-3
                           focus:!border-primary-500/50 hover:!border-white/20"
                />
              </div>
            </Form.Item>

            <Form.Item name="email" rules={[{ required: true, type: 'email', message: 'Please input a valid email!' }]}>

              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                <Input 
                  placeholder="Enter your email" 
                  size="large"
                  className="!bg-dark-800/50 !border-white/10 !text-white !rounded-xl !pl-12 !py-3
                           focus:!border-primary-500/50 hover:!border-white/20"
                />
              </div>
            </Form.Item>

            <Form.Item name="password" rules={[{ required: true, message: 'Please input your password!' }]}>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                <Input.Password
                  placeholder="Password"
                  size="large"
                  className="auth-input auth-password-input !pl-12"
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
                    Continue
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </Form.Item>

            <div className="flex items-center justify-between text-sm">
              <Link
                to={`/forgot-password${form.getFieldValue('email') ? `?email=${encodeURIComponent(form.getFieldValue('email'))}` : ''}`}
                className="text-dark-400 hover:text-primary-400 transition-colors"
              >
                Forgot Password?
              </Link>
              <Link to="/platform/login" className="text-primary-400 hover:text-primary-300 transition-colors">
                Super Admin Login
              </Link>
            </div>

            <div className="text-center">
              <p className="text-dark-500 text-sm">
                Tenant accounts are created by platform administrators.
              </p>
            </div>
          </div>
        );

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
          {/* Logo - same as dashboard sidebar */}
          <div className="flex items-center justify-center mb-12">
            <img 
              src={wewinLogo} 
              alt="We Win Logo" 
              className="h-20 w-auto object-contain"
            />
          </div>

          {/* Tagline */}
          <div className="mb-12">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary-400" />
              <span className="text-sm font-medium text-primary-400 uppercase tracking-wider">AI-Powered Audit Platform</span>
            </div>
            <h2 className="text-4xl xl:text-5xl font-display font-bold text-white leading-tight mb-6">
              Transform Your
              <br />
              <span className="text-gradient">Call / Email / Chat Quality Auditing</span>
            </h2>
            <p className="text-lg text-dark-400 max-w-md">
              Advanced analytics, real-time monitoring, and intelligent insights to elevate your customer service operations.
            </p>
          </div>

          {/* Features */}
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

          {/* Stats */}
          <div className="flex items-center gap-8 mt-12 pt-12 border-t border-white/5">
            <div>
              <p className="text-3xl font-bold text-white">99.9%</p>
              <p className="text-sm text-dark-400">Uptime SLA</p>
            </div>
            <div className="w-px h-12 bg-white/10" />
            <div>
              <p className="text-3xl font-bold text-white">10M+</p>
              <p className="text-sm text-dark-400">Calls Analyzed</p>
            </div>
            <div className="w-px h-12 bg-white/10" />
            <div>
              <p className="text-3xl font-bold text-white">500+</p>
              <p className="text-sm text-dark-400">Enterprise Clients</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 z-10">
        <div className="w-full max-w-md">
          {/* Mobile Logo - same as dashboard */}
          <div className="lg:hidden flex items-center justify-center mb-10">
            <img 
              src={wewinLogo} 
              alt="We Win Logo" 
              className="h-16 w-auto object-contain"
            />
          </div>

          {/* Form Card */}
          <div className="glass-card p-8" style={{ background: 'rgba(30, 41, 59, 0.9)', backdropFilter: 'blur(20px)' }}>
            <Spin spinning={isLoading} tip="Loading..." className="!text-white">
              <Form
                form={form}
                name="tenant_login"
                onFinish={onFinish}
                layout="vertical"
                requiredMark={false}
              >
                {renderFormContent()}
              </Form>
            </Spin>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center">
            <p className="text-sm text-dark-500">
              By continuing, you agree to our{' '}
              <a href="#" className="text-primary-400 hover:text-primary-300">Terms of Service</a>
              {' '}and{' '}
              <a href="#" className="text-primary-400 hover:text-primary-300">Privacy Policy</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
