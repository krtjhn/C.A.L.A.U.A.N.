import { Component } from 'react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-fallback">
          <div className="panel web-narrow" style={{ margin: '48px auto', textAlign: 'center' }}>
            <h2>Something went wrong</h2>
            <p className="muted" style={{ marginTop: 8 }}>
              The prototype encountered an unexpected UI error.
            </p>
            <button
              type="button"
              className="btn sm"
              style={{ marginTop: 18 }}
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
