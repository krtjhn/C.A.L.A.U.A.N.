import { ErrorBoundary } from './components/ErrorBoundary';
import { MapViewerModal } from './components/MapViewerModal';
import { PhotoLightbox } from './components/PhotoLightbox';
import { Toast } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import { AdminShell } from './features/admin/AdminShell';
import { LoginPage } from './features/auth/LoginPage';
import { CollectorShell } from './features/collector/CollectorShell';
import { ResidentShell } from './features/resident/ResidentShell';

function AppView() {
  const { user, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="error-fallback" role="status" aria-live="polite">
        <div className="panel web-narrow" style={{ margin: '48px auto', textAlign: 'center' }}>
          <p className="muted">Loading C.A.L.A.U.A.N. prototype...</p>
        </div>
      </div>
    );
  }

  let view;
  if (!user) {
    view = <LoginPage />;
  } else if (user.role === 'admin') {
    view = <AdminShell />;
  } else if (user.role === 'collector') {
    view = <CollectorShell />;
  } else {
    view = <ResidentShell />;
  }

  return (
    <>
      {view}
      <PhotoLightbox />
      <MapViewerModal />
      <Toast />
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppView />
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;
