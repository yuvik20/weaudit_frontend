import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  autoRetry?: boolean;
  retryDelayMs?: number;
  retryFallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  retrying: boolean;
  hasAutoRetried: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  private retryTimer: number | null = null;

  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    retrying: false,
    hasAutoRetried: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    
    // Call optional error handler
    this.props.onError?.(error, errorInfo);
    
    // In production, you would send this to an error reporting service
    if (import.meta.env.PROD) {
      // TODO: Send to error reporting service (Sentry, LogRocket, etc.)
    }

    if (this.props.autoRetry && !this.state.hasAutoRetried) {
      this.setState({
        hasError: false,
        error: null,
        errorInfo: null,
        retrying: true,
        hasAutoRetried: true,
      });

      this.retryTimer = window.setTimeout(() => {
        this.setState({ retrying: false });
        this.retryTimer = null;
      }, this.props.retryDelayMs ?? 1000);
    }
  }

  public componentWillUnmount() {
    if (this.retryTimer) {
      window.clearTimeout(this.retryTimer);
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/dashboard';
  };

  private handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, retrying: false, hasAutoRetried: false });
  };

  public render() {
    if (this.state.retrying) {
      return this.props.retryFallback ?? this.props.children;
    }

    if (this.state.hasError) {
      // If custom fallback is provided, use it
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div className="min-h-screen bg-dark-900 flex items-center justify-center p-4">
          <div className="glass-card max-w-lg w-full p-8 text-center">
            {/* Error Icon */}
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-red-500/10 
                          flex items-center justify-center">
              <AlertTriangle className="w-10 h-10 text-red-400" />
            </div>

            {/* Error Title */}
            <h1 className="text-2xl font-display font-bold text-white mb-3">
              Something went wrong
            </h1>

            {/* Error Message */}
            <p className="text-dark-400 mb-6">
              We encountered an unexpected error. This has been logged and we're working to fix it.
            </p>

            {/* Error Details (only in development) */}
            {import.meta.env.DEV && this.state.error && (
              <div className="mb-6 p-4 rounded-xl bg-dark-800/50 border border-red-500/20 text-left">
                <div className="flex items-center gap-2 mb-2 text-red-400">
                  <Bug className="w-4 h-4" />
                  <span className="text-sm font-medium">Error Details (Dev Only)</span>
                </div>
                <pre className="text-xs text-dark-300 overflow-x-auto whitespace-pre-wrap">
                  {this.state.error.toString()}
                </pre>
                {this.state.errorInfo && (
                  <pre className="mt-2 text-xs text-dark-400 overflow-x-auto whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={this.handleRetry}
                className="btn-primary flex items-center justify-center gap-2 px-6 py-3"
              >
                <RefreshCw className="w-4 h-4" />
                Try Again
              </button>
              
              <button
                onClick={this.handleGoHome}
                className="btn-secondary flex items-center justify-center gap-2 px-6 py-3"
              >
                <Home className="w-4 h-4" />
                Go to Dashboard
              </button>
            </div>

            {/* Reload Option */}
            <button
              onClick={this.handleReload}
              className="mt-4 text-sm text-dark-500 hover:text-dark-300 transition-colors"
            >
              or click here to reload the page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * A lighter-weight error boundary for individual components
 * Falls back to a simple error message instead of full-page error
 */
export class ComponentErrorBoundary extends Component<Props, State> {
  private retryTimer: number | null = null;

  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    retrying: false,
    hasAutoRetried: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    this.props.onError?.(error, errorInfo);

    if (this.props.autoRetry && !this.state.hasAutoRetried) {
      this.setState({
        hasError: false,
        error: null,
        errorInfo: null,
        retrying: true,
        hasAutoRetried: true,
      });

      this.retryTimer = window.setTimeout(() => {
        this.setState({ retrying: false });
        this.retryTimer = null;
      }, this.props.retryDelayMs ?? 1000);
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, retrying: false, hasAutoRetried: false });
  };

  public componentWillUnmount() {
    if (this.retryTimer) {
      window.clearTimeout(this.retryTimer);
    }
  }

  public render() {
    if (this.state.retrying) {
      return this.props.retryFallback ?? (
        <div className="p-6 rounded-xl bg-dark-800/50 border border-white/10">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary-500/10">
              <RefreshCw className="w-5 h-5 text-primary-400 animate-spin" />
            </div>
            <div className="flex-1">
              <h3 className="text-white font-medium mb-1">Loading component...</h3>
              <p className="text-sm text-dark-400">
                Retrying initialization automatically.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="p-6 rounded-xl bg-dark-800/50 border border-red-500/20">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-red-500/10">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-white font-medium mb-1">Failed to load component</h3>
              <p className="text-sm text-dark-400 mb-3">
                This section encountered an error. You can try again or continue using other parts of the application.
              </p>
              <button
                onClick={this.handleRetry}
                className="text-sm text-primary-400 hover:text-primary-300 transition-colors flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Try again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

