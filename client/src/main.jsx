import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Visual SQL Studio render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{ minHeight: '100vh', background: '#111820', color: '#edf2f7', fontFamily: 'Arial, sans-serif', padding: '48px 24px' }}>
          <section style={{ maxWidth: 620, margin: '40px auto', padding: 28, border: '1px solid #394653', borderRadius: 10, background: '#1b252f' }}>
            <h1 style={{ fontSize: 22, marginTop: 0 }}>This page could not be displayed</h1>
            <p style={{ color: '#b8c2cc', lineHeight: 1.6 }}>A page component ran into an error. Refresh the page to try again. If this keeps happening, check the browser console and server terminal for the error details.</p>
            <button onClick={() => window.location.reload()} style={{ background: '#426b8a', color: '#fff', border: 0, borderRadius: 6, padding: '10px 16px', cursor: 'pointer' }}>Reload application</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);
