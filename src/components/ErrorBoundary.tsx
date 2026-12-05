import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isPermissionError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      isPermissionError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readableMessage = error.message || 'An unexpected error occurred.';
    let isPermissionError = false;

    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readableMessage = parsed.error;
        isPermissionError =
          parsed.error.toLowerCase().includes('permission') ||
          parsed.error.toLowerCase().includes('insufficient');
      }
    } catch {
      // Standard Error string
    }

    return {
      hasError: true,
      message: readableMessage,
      isPermissionError,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '', isPermissionError: false });
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E6E6E2] rounded-xl p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-5">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-medium text-[#141619] mb-2">
            {this.state.isPermissionError ? 'Access Restricted' : 'Something went wrong'}
          </h1>
          <p className="text-sm text-[#525866] leading-relaxed mb-6">
            {this.state.isPermissionError
              ? 'You do not have permission to perform this database operation. Please sign in with an authorized administrator account.'
              : this.state.message}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#141619] rounded-lg hover:bg-[#272B30] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reload Application
          </button>
        </div>
      </div>
    );
  }
}
