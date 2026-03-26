import { Outlet, useLocation } from 'react-router-dom';
import React from 'react';
import Header from '../components/Headers';
import Sidebar from '../components/Sidebar';
import { ComponentErrorBoundary } from '../components/ErrorBoundary';
import { useTheme } from '../context/ThemeContext';
import LoadingSpinner from '../components/LoadingSpinner';

const LayoutPage: React.FC = () => {
  const { theme } = useTheme();
  const location = useLocation();

  return (
    <div className={`h-screen relative overflow-hidden transition-colors duration-300 ${
      theme === 'dark' ? 'bg-dark-950' : 'bg-slate-50'
    }`}>
      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none">
        {/* Gradient Orbs */}
        <div className={`absolute top-0 right-0 w-[800px] h-[800px] rounded-full blur-3xl translate-x-1/2 -translate-y-1/2 ${
          theme === 'dark' ? 'bg-primary-500/10' : 'bg-primary-500/5'
        }`} />
        <div className={`absolute bottom-0 left-0 w-[600px] h-[600px] rounded-full blur-3xl -translate-x-1/2 translate-y-1/2 ${
          theme === 'dark' ? 'bg-accent-500/10' : 'bg-accent-500/5'
        }`} />
        <div className={`absolute top-1/2 left-1/2 w-[400px] h-[400px] rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 ${
          theme === 'dark' ? 'bg-primary-600/5' : 'bg-primary-600/3'
        }`} />
        
        {/* Grid Pattern */}
        <div className={`absolute inset-0 bg-grid ${theme === 'dark' ? 'opacity-30' : 'opacity-20'}`} />
        
        {/* Noise Texture */}
        <div className={`absolute inset-0 ${theme === 'dark' ? 'opacity-[0.015]' : 'opacity-[0.02]'}`}
             style={{
               backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
             }} 
        />
      </div>

      {/* Main Layout */}
      <div className="relative flex h-screen">
        {/* Sidebar */}
        <Sidebar />

        {/* Main Content Area */}
        <div className="flex-1 flex h-screen flex-col overflow-hidden">
          {/* Header */}
          <Header />

          {/* Page Content */}
          <main className="flex-1 overflow-auto">
            <div className="p-6 lg:p-8">
              <ComponentErrorBoundary
                key={location.pathname}
                autoRetry
                retryDelayMs={1000}
                retryFallback={<LoadingSpinner />}
              >
                <Outlet />
              </ComponentErrorBoundary>
            </div>
          </main>

          {/* Footer */}
          <footer className={`relative border-t backdrop-blur-sm transition-colors duration-300 ${
            theme === 'dark' 
              ? 'border-white/5 bg-dark-900/50' 
              : 'border-black/5 bg-white/50'
          }`}>
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary-500/30 to-transparent" />
            <div className="px-6 py-4 flex items-center justify-between">
              <div className={`flex items-center gap-2 text-sm ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
                <span className={`font-semibold ${theme === 'dark' ? 'text-dark-400' : 'text-dark-600'}`}>WinAudit</span>
                <span>•</span>
                <span>©{new Date().getFullYear()} We-Win Limited</span>
              </div>
              <div className={`flex items-center gap-4 text-xs ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  All Systems Operational
                </span>
                <span>V.1.1</span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default LayoutPage;
