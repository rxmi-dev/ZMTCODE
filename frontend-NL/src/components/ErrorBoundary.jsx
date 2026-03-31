// src/components/ErrorBoundary.jsx
import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1A1E24',
          color: 'white',
          padding: '20px'
        }}>
          <div style={{
            maxWidth: '500px',
            textAlign: 'center',
            background: 'rgba(255,255,255,0.05)',
            padding: '40px',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚠️</div>
            <h2 style={{ color: '#FFD700', marginBottom: '10px' }}>Something went wrong</h2>
            <p style={{ color: '#A0AEC0', marginBottom: '20px' }}>
              We're sorry for the inconvenience. Please try refreshing the page.
            </p>
            <button 
              onClick={() => window.location.reload()}
              style={{
                padding: '12px 30px',
                background: 'linear-gradient(135deg, #008751, #00A36C)',
                border: 'none',
                borderRadius: '40px',
                color: 'white',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              Refresh Page
            </button>
            {process.env.NODE_ENV === 'development' && (
              <details style={{ marginTop: '20px', textAlign: 'left' }}>
                <summary style={{ color: '#FFD700', cursor: 'pointer' }}>Error Details</summary>
                <pre style={{
                  marginTop: '10px',
                  padding: '10px',
                  background: '#2D3748',
                  borderRadius: '8px',
                  fontSize: '12px',
                  overflow: 'auto',
                  color: '#CBD5E0'
                }}>
                  {this.state.error?.toString()}
                </pre>
                <pre style={{
                  marginTop: '10px',
                  padding: '10px',
                  background: '#2D3748',
                  borderRadius: '8px',
                  fontSize: '12px',
                  overflow: 'auto',
                  color: '#CBD5E0'
                }}>
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;