import React from 'react';
import { Clock3, Mail, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const EmailAnalysisComingSoonPage: React.FC = () => {
  const { theme } = useTheme();

  return (
    <div className="min-h-[70vh] flex items-center justify-center animate-fade-in">
      <div className="glass-card p-10 max-w-2xl w-full text-center">
        <div className="w-20 h-20 rounded-3xl bg-primary-500/10 flex items-center justify-center mx-auto mb-6">
          <Mail className="w-10 h-10 text-primary-400" />
        </div>
        <h1 className={`text-3xl font-display font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
          Email Analysis
        </h1>
        <p className={`text-lg mb-8 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
          Coming soon. The UI section is ready so email analysis can be added later without mixing it into calls or chats.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
          <div className="rounded-2xl border border-white/5 p-5">
            <Mail className="w-5 h-5 text-primary-400 mb-3" />
            <h2 className="font-semibold text-white mb-1">Dedicated space</h2>
            <p className="text-sm text-dark-400">Email analysis now has its own section in navigation and routing.</p>
          </div>
          <div className="rounded-2xl border border-white/5 p-5">
            <Sparkles className="w-5 h-5 text-cyan-400 mb-3" />
            <h2 className="font-semibold text-white mb-1">Future-ready</h2>
            <p className="text-sm text-dark-400">We can plug in ingestion, classification, and analytics here later.</p>
          </div>
          <div className="rounded-2xl border border-white/5 p-5">
            <Clock3 className="w-5 h-5 text-amber-400 mb-3" />
            <h2 className="font-semibold text-white mb-1">Staged rollout</h2>
            <p className="text-sm text-dark-400">Calls and chats can move forward now while email remains intentionally paused.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailAnalysisComingSoonPage;
