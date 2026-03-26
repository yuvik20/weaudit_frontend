import React, { useState } from 'react';
import { Form, Input, message } from 'antd';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { UserService } from '../services/api/userService';
import wewinLogo from '../assets/64d0f36e2874dfb77920063d_logo_d-(1).png';

const ForgotPasswordPage: React.FC = () => {
  const [form] = Form.useForm();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = (searchParams.get('token') || '').trim();
  const email = (searchParams.get('email') || '').trim();
  const [submitting, setSubmitting] = useState(false);

  const handleRequestReset = async (values: { email: string }) => {
    setSubmitting(true);
    try {
      const response = await UserService.requestPasswordReset(values.email);
      if (response.success) {
        message.success(response.message || 'If the account exists, a reset link has been sent.');
        navigate('/login');
      } else {
        message.error(response.message || 'Unable to send reset link.');
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to send reset link.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (values: { password: string; confirmPassword: string }) => {
    if (values.password !== values.confirmPassword) {
      message.error('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await UserService.resetPassword(token, values.password);
      if (response.success) {
        message.success(response.message || 'Password reset successful.');
        navigate('/login');
      } else {
        message.error(response.message || 'Unable to reset password.');
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (values: { email?: string; password?: string; confirmPassword?: string }) => {
    if (token) {
      await handleResetPassword({
        password: values.password || '',
        confirmPassword: values.confirmPassword || '',
      });
      return;
    }

    await handleRequestReset({
      email: values.email || '',
    });
  };

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md glass-card p-8 md:p-10">
        <div className="flex justify-center mb-8">
          <img src={wewinLogo} alt="We Win" className="h-10 w-auto" />
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-display font-bold text-white mb-2">
            {token ? 'Set a New Password' : 'Forgot Password'}
          </h1>
          <p className="text-dark-400">
            {token
              ? 'Choose a new password for your account.'
              : 'Enter your email address and we will send you a reset link.'}
          </p>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          className="space-y-5"
        >
          {!token ? (
            <Form.Item
              name="email"
              initialValue={email || undefined}
              rules={[
                { required: true, message: 'Please enter your email address.' },
                { type: 'email', message: 'Please enter a valid email address.' },
              ]}
            >
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                <Input
                  placeholder="Email address"
                  size="large"
                  className="auth-input !pl-12"
                />
              </div>
            </Form.Item>
          ) : (
            <>
              <Form.Item
                name="password"
                rules={[{ required: true, message: 'Please enter a new password.' }]}
              >
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                  <Input.Password
                    placeholder="New password"
                    size="large"
                    className="auth-input auth-password-input !pl-12"
                  />
                </div>
              </Form.Item>
              <Form.Item
                name="confirmPassword"
                rules={[{ required: true, message: 'Please confirm your new password.' }]}
              >
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500 z-10" />
                  <Input.Password
                    placeholder="Confirm new password"
                    size="large"
                    className="auth-input auth-password-input !pl-12"
                  />
                </div>
              </Form.Item>
            </>
          )}

          <Form.Item>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3.5 text-base"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {token ? 'Reset Password' : 'Send Reset Link'}
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </Form.Item>
        </Form>

        <div className="mt-6 text-center">
          <Link to="/login" className="text-sm text-dark-400 hover:text-primary-400 transition-colors">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
