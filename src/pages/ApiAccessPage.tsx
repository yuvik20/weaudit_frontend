import React, { useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import { KeyRound, Copy, Plus, ShieldCheck, Trash2, ExternalLink } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/authContext';
import { ApiKeyService, type ApiKeyListItem } from '../services/api/ApiKeyService';
import PageHeader from '../components/PageHeader';

const ApiAccessPage: React.FC = () => {
  const { theme } = useTheme();
  const { user, isReady } = useAuth();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [keys, setKeys] = useState<ApiKeyListItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState('Integration Key');

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  const tenantSlug = user?.tenant?.slug;
  const roleLabel = (user?.role?.[0] || 'viewer').toLowerCase();

  const canManage = useMemo(() => {
    const r = user?.role || [];
    return r.includes('owner') || r.includes('admin');
  }, [user?.role]);

  const loadKeys = async () => {
    setLoading(true);
    const res = await ApiKeyService.list();
    if (!res.success || !res.data) {
      // If user is not allowed, show a friendlier message than a hard error.
      if ((res.message || '').toLowerCase().includes('admin access')) {
        message.info('Only tenant owners/admins can view/manage API keys.');
      } else {
        message.error(res.message || 'Failed to load API keys');
      }
      setLoading(false);
      return;
    }
    setKeys(res.data);
    setLoading(false);
  };

  useEffect(() => {
    if (!isReady) return;
    setKeys([]);
    setLoading(true);
    void loadKeys();
  }, [isReady, location.pathname]);

  const onCreate = async () => {
    if (!canManage) {
      message.error('Admin access required');
      return;
    }
    const name = newKeyName.trim();
    if (!name) {
      message.error('Please enter a key name');
      return;
    }
    setCreating(true);
    const res = await ApiKeyService.create({ name, role: 'viewer' });
    setCreating(false);
    if (!res.success || !res.data) {
      message.error(res.message || 'Failed to generate key');
      return;
    }
    setNewKeyValue(res.data.key);
    message.success('API key generated. Copy it now (it will not be shown again).');
    void loadKeys();
  };

  const onCopy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      message.success('Copied');
    } catch {
      message.error('Copy failed');
    }
  };

  const onRevoke = async (id: number) => {
    if (!canManage) {
      message.error('Admin access required');
      return;
    }
    const res = await ApiKeyService.revoke(id);
    if (!res.success) {
      message.error(res.message || 'Failed to revoke key');
      return;
    }
    message.success('Key revoked');
    void loadKeys();
  };

  const curlSnippet = useMemo(() => {
    const url = `${apiBaseUrl}/upload/audio`;
    return `curl -X POST "${url}" \\
  -H "x-api-key: <YOUR_API_KEY>" \\
  -F "file=@/path/to/call.wav" \\
  -F 'metadata={"agent_name":"John","call_id":"ABC123","call_date":"2026-03-06"}'`;
  }, [apiBaseUrl]);

  return (
    <div className="page-container">
      <div className="mb-6">
        <PageHeader
          icon={<KeyRound className="w-6 h-6 text-primary-400" />}
          title="API Access"
          subtitle="Generate an API key for your tenant and send audio + metadata directly from your server (no manual uploads)."
          actions={
            <a
              className={`inline-flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-xl border transition-colors ${
                theme === 'dark'
                  ? 'bg-dark-800/50 border-white/5 text-dark-300 hover:text-white hover:border-white/10'
                  : 'bg-white border-black/10 text-dark-600 hover:text-dark-900 hover:border-black/20'
              }`}
              href="#"
              onClick={(e) => {
                e.preventDefault();
                void onCopy(curlSnippet);
              }}
              title="Copy curl snippet"
            >
              <Copy className="w-4 h-4" />
              Copy sample curl
            </a>
          }
        />
        {tenantSlug && (
          <p className={`mt-3 text-xs ${theme === 'dark' ? 'text-dark-500' : 'text-dark-600'}`}>
            Tenant: <span className="font-mono">{tenantSlug}</span>
          </p>
        )}
        <div className={`mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs ${
          canManage
            ? theme === 'dark' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-green-500/10 border-green-500/20 text-green-700'
            : theme === 'dark' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-700'
        }`}>
          Your account role: <span className="font-semibold capitalize">{roleLabel}</span>
          {canManage ? ' — You can generate and revoke keys' : ' — Only owner/admin can manage keys'}
        </div>
      </div>

      {/* Who is owner? — explain flow */}
      <div className={`mb-6 p-4 rounded-xl border text-sm ${
        theme === 'dark' ? 'bg-dark-800/40 border-white/5' : 'bg-slate-100/80 border-black/5'
      }`}>
        <h3 className={`font-semibold mb-2 ${theme === 'dark' ? 'text-dark-200' : 'text-dark-800'}`}>Who is the owner of a tenant?</h3>
        <ul className={`space-y-1 list-disc list-inside ${theme === 'dark' ? 'text-dark-400' : 'text-dark-600'}`}>
          <li><strong className={theme === 'dark' ? 'text-dark-200' : 'text-dark-800'}>Owner</strong> — The person who signed up and created the tenant (Sign up page). There is one owner per tenant.</li>
          <li><strong className={theme === 'dark' ? 'text-dark-200' : 'text-dark-800'}>Viewer / Admin</strong> — Anyone added later via <strong>User Management → Invite User</strong> gets the role you assign (e.g. Viewer or Admin).</li>
        </ul>
        <p className={`mt-2 text-xs ${theme === 'dark' ? 'text-dark-500' : 'text-dark-500'}`}>
          The <strong>Role</strong> column in the table below is the <em>API key’s</em> permission level (what the key can do), not your account role.
        </p>
      </div>

      {/* Key Generation */}
      <div className="glass-card p-6 mb-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Generate integration key</h2>
              <p className={`text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                Only owners/admins can generate keys. Keys are shown once.
              </p>
              {!canManage && (
                <p className="mt-2 text-xs text-amber-400">
                  Your role is <span className="font-mono">{roleLabel}</span>. Ask a tenant owner/admin to generate a key.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <input
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              className={`w-full sm:w-72 px-4 py-3 rounded-xl text-sm border transition-colors ${
                theme === 'dark'
                  ? 'bg-dark-800/50 border-white/10 text-white placeholder-dark-500'
                  : 'bg-white border-black/10 text-dark-900 placeholder-dark-400'
              }`}
              placeholder="Key name (e.g. Prod Storage)"
              disabled={!canManage || creating}
            />
            <button
              onClick={() => void onCreate()}
              disabled={creating}
              className={`btn-primary flex items-center gap-2 px-4 py-3 ${!canManage ? 'opacity-70' : ''}`}
            >
              <Plus className="w-4 h-4" />
              {creating ? 'Generating…' : 'Generate'}
            </button>
          </div>
        </div>

        {newKeyValue && (
          <div className={`mt-5 p-4 rounded-xl border ${
            theme === 'dark' ? 'bg-dark-800/40 border-white/5' : 'bg-slate-100 border-black/5'
          }`}>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <p className={`text-xs uppercase tracking-wider ${theme === 'dark' ? 'text-dark-500' : 'text-dark-500'}`}>New API key (copy now)</p>
                <p className={`mt-1 font-mono text-sm break-all ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                  {newKeyValue}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => void onCopy(newKeyValue)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border ${
                    theme === 'dark'
                      ? 'bg-dark-800/60 border-white/10 text-dark-200 hover:text-white hover:border-white/20'
                      : 'bg-white border-black/10 text-dark-700 hover:text-dark-900 hover:border-black/20'
                  }`}
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setNewKeyValue(null)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border ${
                    theme === 'dark'
                      ? 'bg-dark-800/60 border-white/10 text-dark-200 hover:text-white hover:border-white/20'
                      : 'bg-white border-black/10 text-dark-700 hover:text-dark-900 hover:border-black/20'
                  }`}
                >
                  Hide
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Keys List */}
      <div className="glass-card overflow-hidden">
        <div className={`px-6 py-5 border-b ${theme === 'dark' ? 'border-white/5' : 'border-black/5'}`}>
          <h2 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>API keys</h2>
          <p className={`text-sm mt-1 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
            Use these keys in server-to-server requests. Revoked keys stop working immediately. <span className="text-xs">Column &quot;Key role&quot; = permission level of the key, not your account.</span>
          </p>
        </div>

        {loading ? (
          <div className="p-6">
            <p className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>Loading…</p>
          </div>
        ) : keys.length === 0 ? (
          <div className="p-6">
            <p className={theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}>No keys yet.</p>
          </div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 z-10">
                <tr className={`backdrop-blur-sm ${theme === 'dark' ? 'bg-dark-800/90' : 'bg-slate-100/90'}`}>
                  {['Name', 'Key role', 'Status', 'Last used', 'Actions'].map((h) => (
                    <th
                      key={h}
                      className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-primary-400 border-b border-primary-500/20"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr
                    key={k.id}
                    className={`border-b transition-colors duration-200 ${
                      theme === 'dark' ? 'border-white/5 hover:bg-primary-500/5' : 'border-black/5 hover:bg-primary-500/5'
                    }`}
                  >
                    <td className="px-6 py-4">
                      <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{k.name}</p>
                      <p className={`text-xs font-mono ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>{k.key_preview || 'wk_********'}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-sm ${theme === 'dark' ? 'text-dark-200' : 'text-dark-700'}`}>{k.role}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                        k.active
                          ? 'text-green-400 bg-green-500/10 border-green-500/20'
                          : 'text-red-400 bg-red-500/10 border-red-500/20'
                      }`}>
                        {k.active ? 'Active' : 'Revoked'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                        {k.lastUsedAt || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          disabled={!canManage || !k.active}
                          onClick={() => void onRevoke(k.id)}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                            theme === 'dark'
                              ? 'bg-dark-800/60 border-white/10 text-dark-200 hover:text-white hover:border-white/20 disabled:opacity-50'
                              : 'bg-white border-black/10 text-dark-700 hover:text-dark-900 hover:border-black/20 disabled:opacity-50'
                          }`}
                          title="Revoke key"
                        >
                          <Trash2 className="w-4 h-4" />
                          Revoke
                        </button>
                        <a
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                            theme === 'dark'
                              ? 'bg-dark-800/60 border-white/10 text-dark-200 hover:text-white hover:border-white/20'
                              : 'bg-white border-black/10 text-dark-700 hover:text-dark-900 hover:border-black/20'
                          }`}
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            void onCopy(curlSnippet);
                          }}
                          title="Copy curl"
                        >
                          <ExternalLink className="w-4 h-4" />
                          Sample
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Integration notes */}
      <div className="mt-6 glass-card p-6">
        <h3 className={`text-sm font-semibold uppercase tracking-wider ${theme === 'dark' ? 'text-dark-300' : 'text-dark-700'}`}>
          Request format
        </h3>
        <p className={`mt-2 text-sm ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
          Send a <span className="font-mono">multipart/form-data</span> request with a <span className="font-mono">file</span> field.
          Metadata is optional: send it as a JSON string in a <span className="font-mono">metadata</span> field.
        </p>
        <pre className={`mt-4 p-4 rounded-xl overflow-auto text-xs border ${
          theme === 'dark' ? 'bg-dark-900/60 border-white/5 text-dark-200' : 'bg-slate-100 border-black/5 text-dark-800'
        }`}>
{curlSnippet}
        </pre>
      </div>
    </div>
  );
};

export default ApiAccessPage;

