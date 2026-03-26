import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  FileText,
  MessageSquare,
  Phone,
  Search,
  Shield,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import wewinLogo from '../assets/64d0f36e2874dfb77920063d_logo_d-(1).png';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/authContext';

const LandingPage: React.FC = () => {
  const { setTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const theme = 'dark' as const;
  const previousThemeRef = React.useRef<'light' | 'dark'>(
    document.documentElement.classList.contains('light') ? 'light' : 'dark'
  );

  React.useEffect(() => {
    setTheme('dark');

    return () => {
      setTheme(previousThemeRef.current);
    };
  }, [setTheme]);

  const featureCards = [
    {
      icon: <Phone className="w-5 h-5 text-primary-400" />,
      largeIcon: <Phone className="w-7 h-7 text-primary-400" />,
      title: 'Call intelligence',
      description: 'Audit every conversation with quality scoring, anomaly detection, and trend visibility.',
    },
    {
      icon: <MessageSquare className="w-5 h-5 text-cyan-400" />,
      largeIcon: <MessageSquare className="w-7 h-7 text-cyan-400" />,
      title: 'Chat intelligence',
      description: 'Track chat quality, classify sentiment, and surface actionable coaching opportunities.',
    },
    {
      icon: <Shield className="w-5 h-5 text-green-400" />,
      largeIcon: <Shield className="w-7 h-7 text-green-400" />,
      title: 'Compliance assurance',
      description: 'Monitor standards, spot risky interactions quickly, and export audit-ready reporting.',
    },
  ];

  const platformHighlights = [
    'Unified dashboards for calls, chats, and reports',
    'Smart quality breakdowns with premium analytics UI',
    'Export-ready reports for compliance and operations',
  ];

  const productAreas = [
    {
      title: 'Monitor',
      description: 'Keep a live view of quality signals, trends, and agent activity across channels.',
      icon: <BarChart3 className="w-5 h-5 text-accent-400" />,
    },
    {
      title: 'Review',
      description: 'Drill into conversations, inspect transcripts, and validate classification outcomes.',
      icon: <CheckCircle2 className="w-5 h-5 text-green-400" />,
    },
    {
      title: 'Improve',
      description: 'Turn insights into coaching, workflow fixes, and measurable quality uplift.',
      icon: <Zap className="w-5 h-5 text-primary-400" />,
    },
  ];

  const workflowSteps = [
    {
      title: 'Upload Data',
      description: 'Bring in call recordings, chat transcripts, and operational inputs.',
      icon: <Upload className="w-5 h-5 text-primary-400" />,
    },
    {
      title: 'Analyze Conversations',
      description: 'Turn raw interactions into structured quality intelligence.',
      icon: <Search className="w-5 h-5 text-cyan-400" />,
    },
    {
      title: 'Detect Issues',
      description: 'Spot compliance gaps, anomalies, and sentiment shifts quickly.',
      icon: <Shield className="w-5 h-5 text-amber-400" />,
    },
    {
      title: 'Generate Reports',
      description: 'Export polished summaries for leaders, auditors, and operations teams.',
      icon: <FileText className="w-5 h-5 text-accent-400" />,
    },
  ];

  return (
    <div className={`min-h-screen relative overflow-hidden ${theme === 'dark' ? 'bg-dark-950' : 'bg-slate-50'}`}>
      <div className="absolute inset-0 pointer-events-none">
        <div className="landing-hero-glow absolute inset-0 opacity-90" />
        <div className={`landing-orb absolute top-0 left-0 w-[820px] h-[820px] rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 ${
          theme === 'dark' ? 'bg-primary-500/12' : 'bg-primary-500/8'
        }`} />
        <div className={`landing-orb landing-orb-delayed absolute bottom-0 right-0 w-[700px] h-[700px] rounded-full blur-3xl translate-x-1/3 translate-y-1/3 ${
          theme === 'dark' ? 'bg-accent-500/12' : 'bg-accent-500/8'
        }`} />
        <div className={`absolute top-[18%] right-[20%] w-56 h-56 rounded-full blur-3xl ${
          theme === 'dark' ? 'bg-primary-500/8' : 'bg-primary-500/6'
        }`} />
        <div className={`absolute inset-0 bg-grid ${theme === 'dark' ? 'opacity-30' : 'opacity-20'}`} />
      </div>

      <div className="relative z-10">
        <header className={`sticky top-0 z-20 backdrop-blur-xl border-b ${
          theme === 'dark' ? 'bg-dark-950/70 border-white/5' : 'bg-white/70 border-black/5'
        }`}>
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img src={wewinLogo} alt="We Win Logo" className="h-12 w-auto object-contain" />
              <div className="hidden md:block">
                <p className={`text-sm font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>WinAudit</p>
                <p className={`text-xs ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Quality intelligence platform</p>
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-6">
              <a href="#features" className={theme === 'dark' ? 'text-dark-300 hover:text-white transition-colors text-sm' : 'text-dark-500 hover:text-dark-900 transition-colors text-sm'}>Features</a>
              <a href="#workflow" className={theme === 'dark' ? 'text-dark-300 hover:text-white transition-colors text-sm' : 'text-dark-500 hover:text-dark-900 transition-colors text-sm'}>Workflow</a>
              <a href="#platform" className={theme === 'dark' ? 'text-dark-300 hover:text-white transition-colors text-sm' : 'text-dark-500 hover:text-dark-900 transition-colors text-sm'}>Platform</a>
            </div>

            <div className="flex items-center gap-3">
              {isAuthenticated && (
                <Link to="/dashboard" className="btn-secondary px-4 py-2.5 inline-flex items-center gap-2">
                  Open Dashboard
                  <ChevronRight className="w-4 h-4" />
                </Link>
              )}

              <Link to="/login" className="btn-primary px-5 py-2.5 inline-flex items-center gap-2">
                Login
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-14 lg:py-24 space-y-20">
          <section className="grid grid-cols-1 lg:grid-cols-[1.03fr_0.97fr] gap-10 lg:gap-16 items-center min-h-[calc(100vh-112px)]">
            <div className="space-y-10">
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border ${
                theme === 'dark'
                  ? 'bg-primary-500/10 border-primary-500/20 text-primary-400'
                  : 'bg-primary-500/8 border-primary-500/15 text-primary-600'
              }`}>
                <Sparkles className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-[0.2em]">Website + Product Experience</span>
              </div>

              <div className="space-y-6">
                <h1 className={`text-5xl md:text-6xl xl:text-[64px] font-display font-bold leading-[1.02] tracking-[-0.03em] ${
                  theme === 'dark' ? 'text-white' : 'text-dark-900'
                }`}>
                  Make your first impression feel like a premium product for
                  <span className="text-gradient block mt-2">quality operations</span>
                </h1>
                <p className={`text-base md:text-lg leading-8 max-w-2xl opacity-80 ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                  WinAudit now starts with a polished website-style experience before login, giving your product
                  a stronger first impression while still leading teams directly into the analytics platform.
                </p>
              </div>

              <div className="flex flex-wrap gap-4">
                <Link to="/platform/login" className="btn-primary px-6 py-3 inline-flex items-center gap-2 hover:scale-[1.02]">
                  Platform Admin Login
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/login" className="btn-secondary px-6 py-3 inline-flex items-center gap-2 hover:scale-[1.02]">
                  Explore the Platform
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="glass-card analytics-card p-[22px] stat-glow-teal">
                  <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Channels</p>
                  <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>3</p>
                  <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Calls, chats, reports</p>
                </div>
                <div className="glass-card analytics-card p-[22px] stat-glow-green">
                  <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Insights</p>
                  <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>24/7</p>
                  <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>Always-on monitoring</p>
                </div>
                <div className="glass-card analytics-card p-[22px] stat-glow-amber">
                  <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Exports</p>
                  <p className={`analytics-card-value ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Ready</p>
                  <p className={`analytics-card-description mt-1.5 ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>CSV, Excel, PDF</p>
                </div>
              </div>
            </div>

            <div id="platform" className="relative">
              <div className="absolute -inset-6 bg-gradient-to-r from-primary-500/10 via-transparent to-accent-500/10 blur-3xl opacity-80" />
              <div className="landing-preview-card glass-card analytics-card p-6 lg:p-8 space-y-6 relative">
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Platform Snapshot</p>
                    <h2 className={`text-2xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Interactive product preview</h2>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-500/10">
                    <BarChart3 className="w-6 h-6 text-primary-400" />
                  </div>
                </div>

                <div className="analytics-chart-surface p-5 space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Operations dashboard</p>
                      <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>A miniature analytics surface inspired by the product.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
                      <span className={theme === 'dark' ? 'text-xs text-dark-400' : 'text-xs text-dark-500'}>Live</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="analytics-action-item rounded-2xl p-3">
                      <p className={`analytics-card-label mb-1 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Calls</p>
                      <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>9.4k</p>
                    </div>
                    <div className="analytics-action-item rounded-2xl p-3">
                      <p className={`analytics-card-label mb-1 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Quality</p>
                      <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>91%</p>
                    </div>
                    <div className="analytics-action-item rounded-2xl p-3">
                      <p className={`analytics-card-label mb-1 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Alerts</p>
                      <p className={`text-2xl font-bold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>18</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-[1.2fr_0.8fr] gap-4">
                    <div className="analytics-action-item rounded-2xl p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Quality trend</p>
                        <span className="text-xs text-primary-400">+12.4%</span>
                      </div>
                      <div className="h-32 flex items-end gap-2">
                        {[36, 52, 44, 70, 62, 84, 74, 91].map((value, index) => (
                          <div key={index} className="flex-1 rounded-t-xl bg-gradient-to-t from-primary-500/35 via-primary-500/60 to-accent-500/80" style={{ height: `${value}%` }} />
                        ))}
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className={theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}>Mon</span>
                        <span className={theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}>Sun</span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="analytics-action-item rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Live monitor</p>
                          <Phone className="w-4 h-4 text-primary-400" />
                        </div>
                        {[82, 64, 91].map((value, index) => (
                          <div key={index} className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className={theme === 'dark' ? 'text-xs text-dark-400' : 'text-xs text-dark-500'}>
                                {index === 0 ? 'Compliance' : index === 1 ? 'Sentiment' : 'Resolution'}
                              </span>
                              <span className={theme === 'dark' ? 'text-xs text-white' : 'text-xs text-dark-900'}>{value}%</span>
                            </div>
                            <div className={`h-2 rounded-full overflow-hidden ${theme === 'dark' ? 'bg-dark-800' : 'bg-dark-200'}`}>
                              <div className="h-full rounded-full bg-gradient-to-r from-primary-500 to-accent-500" style={{ width: `${value}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="analytics-action-item rounded-2xl p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10">
                            <Shield className="w-5 h-5 text-red-400" />
                          </div>
                          <div>
                            <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>3 critical issues</p>
                            <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Need immediate review</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="analytics-chart-surface p-5 space-y-3">
                  <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>What teams get immediately</p>
                  <div className="space-y-3">
                    {platformHighlights.map((item) => (
                      <div key={item} className="flex items-center gap-3">
                        <CheckCircle2 className="w-4 h-4 text-primary-400 shrink-0" />
                        <span className={theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="features" className="space-y-8">
            <div className="max-w-3xl space-y-4">
              <p className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Feature surfaces</p>
              <h2 className={`text-3xl lg:text-[32px] font-display font-bold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                Built for teams that need clarity across every customer interaction
              </h2>
              <p className={`text-base opacity-80 ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                A cleaner public experience should still reflect the power of the product itself, from monitoring to reporting.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {featureCards.map((feature, index) => (
                <div
                  key={feature.title}
                  className={`glass-card analytics-card landing-feature-card p-6 ${index === 0 ? 'stat-glow-teal' : index === 1 ? 'stat-glow-green' : 'stat-glow-amber'}`}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 mb-5">
                    {feature.largeIcon}
                  </div>
                  <h3 className={`text-xl font-semibold mb-3 ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{feature.title}</h3>
                  <p className={`text-base opacity-80 leading-7 ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>{feature.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {productAreas.map((area, index) => (
              <div key={area.title} className={`glass-card analytics-card p-[22px] ${index === 0 ? 'stat-glow-teal' : index === 1 ? 'stat-glow-green' : 'stat-glow-amber'}`}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className={`analytics-card-label mb-2 ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Product stage</p>
                    <h3 className={`text-xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{area.title}</h3>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5">
                    {area.icon}
                  </div>
                </div>
                <p className={`analytics-card-description ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>{area.description}</p>
              </div>
            ))}
          </section>

          <section id="workflow" className="space-y-8">
            <div className="max-w-3xl space-y-4">
              <p className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Workflow</p>
              <h2 className={`text-3xl lg:text-[32px] font-display font-bold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                A product flow designed for faster operational decisions
              </h2>
              <p className={`text-base opacity-80 ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                Show teams exactly how WinAudit moves from raw interaction data to measurable reporting outcomes.
              </p>
            </div>

            <div className="relative">
              <div className="hidden lg:block absolute top-9 left-[12.5%] right-[12.5%] h-px landing-workflow-line" />
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {workflowSteps.map((step, index) => (
                  <div key={step.title} className="glass-card analytics-card landing-feature-card p-6 relative">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 mb-5">
                      {step.icon}
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>{step.title}</h3>
                        <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-dark-500' : 'text-dark-400'}`}>0{index + 1}</span>
                      </div>
                      <p className={`text-sm leading-7 opacity-80 ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="glass-card analytics-card landing-cta-shell p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8 items-center">
              <div className="space-y-4">
                <p className={`analytics-card-label ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>Launch experience</p>
                <h2 className={`text-3xl lg:text-4xl font-display font-bold ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>
                  Start improving quality operations today
                </h2>
                <p className={`text-base ${theme === 'dark' ? 'text-dark-300' : 'text-dark-600'}`}>
                  Use this page as the front door for your SaaS, then send users into the login flow when they are
                  ready to access dashboards, reports, and operational quality intelligence.
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <Link to="/platform/login" className="btn-primary px-6 py-3 inline-flex items-center gap-2 hover:scale-[1.02]">
                    Platform Admin Login
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link to="/login" className="btn-secondary px-6 py-3 inline-flex items-center gap-2 hover:scale-[1.02]">
                    Explore the Platform
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="analytics-chart-surface p-6 space-y-4">
                <div className="analytics-action-item rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500/10">
                      <Upload className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                      <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Upload and review</p>
                      <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Submit files, inspect calls, and validate outcomes.</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-primary-400" />
                </div>
                <div className="analytics-action-item rounded-2xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500/10">
                      <BarChart3 className="w-5 h-5 text-accent-400" />
                    </div>
                    <div>
                      <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-dark-900'}`}>Measure and export</p>
                      <p className={theme === 'dark' ? 'text-sm text-dark-400' : 'text-sm text-dark-500'}>Track trends, generate reports, and share insights.</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-accent-400" />
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default LandingPage;
