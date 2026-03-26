import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ExternalLink, IdCard, Shield, User } from 'lucide-react';
import { useAuth } from '../context/authContext';
import { useTheme } from '../context/ThemeContext';
import PageHeader from '../components/PageHeader';

const ProfileSettingsPage: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();

  const isOwnerOrAdmin = (user?.role || []).includes('owner') || (user?.role || []).includes('admin');
  const primaryRole = user?.role?.[0] || 'viewer';

  const tenantDisplay = useMemo(() => {
    const companyName = user?.tenant?.companyName?.trim();
    const slug = user?.tenant?.slug?.trim();
    return companyName || slug || '—';
  }, [user?.tenant?.companyName, user?.tenant?.slug]);

  const cardBg = theme === 'dark' ? 'bg-dark-800/60 border-white/10' : 'bg-white/70 border-black/10';
  const subtleText = theme === 'dark' ? 'text-dark-400' : 'text-dark-500';
  const strongText = theme === 'dark' ? 'text-white' : 'text-dark-900';

  const SectionHeader = ({
    icon,
    title,
    description,
  }: {
    icon: React.ReactNode;
    title: string;
    description?: string;
  }) => (
    <div className="flex items-start gap-3">
      <div className={`p-2 rounded-xl ${theme === 'dark' ? 'bg-primary-500/10' : 'bg-primary-500/15'}`}>
        {icon}
      </div>
      <div>
        <h2 className={`text-lg font-semibold ${strongText}`}>{title}</h2>
        {description ? <p className={`text-sm ${subtleText}`}>{description}</p> : null}
      </div>
    </div>
  );

  const FieldRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3 border-b last:border-b-0 border-white/5">
      <span className={`text-sm font-medium ${subtleText}`}>{label}</span>
      <span className={`text-sm ${strongText}`}>{value}</span>
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in">
      <PageHeader
        icon={<IdCard className="w-6 h-6 text-accent-400" />}
        title="Profile Settings"
        subtitle="View your account, organization, and preferences."
      />

      {/* User information */}
      <div className={`glass-card px-7 py-6 border ${cardBg}`}>
        <SectionHeader
          icon={<User className="w-5 h-5 text-primary-400" />}
          title="Account"
          description="Your basic user information."
        />

        <div className="mt-5">
          <FieldRow label="Full name" value={user?.name || 'User'} />
          <FieldRow label="Email" value={user?.email || '—'} />
          <FieldRow label="User ID" value={user?.id ?? '—'} />
        </div>

        <div
          className="my-6 h-px"
          style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)' }}
        />

        <div className="mt-5">
          <SectionHeader
            icon={<Building2 className="w-5 h-5 text-primary-400" />}
            title="Organization"
            description="Tenant and access roles."
          />

          <div className="mt-5">
            <FieldRow label="Tenant / Company" value={tenantDisplay} />
            <FieldRow label="Tenant slug" value={user?.tenant?.slug || '—'} />
            <FieldRow
              label="Role(s)"
              value={
                <span className="inline-flex flex-wrap items-center gap-2 justify-end">
                  <span className="capitalize">{primaryRole}</span>
                  {(user?.role || []).slice(1).map((r) => (
                    <span
                      key={r}
                      className={`px-2 py-0.5 rounded-lg text-xs font-semibold border ${
                        theme === 'dark'
                          ? 'bg-dark-700/50 border-white/10 text-dark-200'
                          : 'bg-slate-100 border-black/10 text-dark-700'
                      }`}
                    >
                      {r}
                    </span>
                  ))}
                </span>
              }
            />
          </div>
        </div>
      </div>

      {/* Quick links */}
      {isOwnerOrAdmin ? (
        <div className={`glass-card p-6 border ${cardBg}`}>
          <SectionHeader
            icon={<Shield className="w-5 h-5 text-primary-400" />}
            title="Quick links"
            description="Shortcuts for owner/admin users."
          />

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate('/api-access')}
              className={`flex items-center justify-between gap-3 p-4 rounded-xl border transition-colors ${
                theme === 'dark'
                  ? 'bg-dark-700/30 border-white/10 hover:bg-dark-700/60'
                  : 'bg-white/60 border-black/10 hover:bg-white'
              }`}
            >
              <div className="text-left">
                <p className={`text-sm font-semibold ${strongText}`}>API Access</p>
                <p className={`text-sm ${subtleText}`}>Manage API keys and access.</p>
              </div>
              <ExternalLink className={`w-4 h-4 ${subtleText}`} />
            </button>

            <button
              type="button"
              onClick={() => navigate('/users')}
              className={`flex items-center justify-between gap-3 p-4 rounded-xl border transition-colors ${
                theme === 'dark'
                  ? 'bg-dark-700/30 border-white/10 hover:bg-dark-700/60'
                  : 'bg-white/60 border-black/10 hover:bg-white'
              }`}
            >
              <div className="text-left">
                <p className={`text-sm font-semibold ${strongText}`}>User Management</p>
                <p className={`text-sm ${subtleText}`}>Invite and manage tenant users.</p>
              </div>
              <ExternalLink className={`w-4 h-4 ${subtleText}`} />
            </button>
          </div>
        </div>
      ) : null}

    </div>
  );
};

export default ProfileSettingsPage;

