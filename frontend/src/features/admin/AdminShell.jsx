import { WebShell } from '../../components/WebShell';
import { useApp } from '../../context/AppContext';
import { fmtFullDate } from '../../utils/format';
import { AdminAnnouncements } from './AdminAnnouncements';
import { AdminDashboard } from './AdminDashboard';
import { AdminProfile } from './AdminProfile';
import { AdminReports } from './AdminReports';
import { AdminSchedules } from './AdminSchedules';
import { AdminUsers } from './AdminUsers';
import { EditScheduleModal } from './EditScheduleModal';

const ADM_NAV = [
  ['dashboard', 'Dashboard', 'home'],
  ['schedules', 'Schedules', 'cal'],
  ['reports', 'Reports', 'doc'],
  ['announcements', 'Announcements', 'bell'],
  ['users', 'Users', 'users'],
  ['profile', 'Profile', 'user'],
];

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  schedules: 'Schedules & History',
  reports: 'Reports & Analytics',
  announcements: 'Announcements',
  users: 'Users',
  profile: 'Profile & Settings',
};

export function AdminShell() {
  const { user, page, setPage, logout } = useApp();

  const renderPage = () => {
    switch (page) {
      case 'schedules':
        return <AdminSchedules />;
      case 'reports':
        return <AdminReports />;
      case 'announcements':
        return <AdminAnnouncements />;
      case 'users':
        return <AdminUsers />;
      case 'profile':
        return <AdminProfile />;
      default:
        return <AdminDashboard />;
    }
  };

  return (
    <>
      <WebShell
        user={user}
        navItems={ADM_NAV}
        activeTab={page}
        onTabChange={setPage}
        onProfileClick={() => setPage('profile')}
        onLogout={logout}
        title={PAGE_TITLES[page] || 'Dashboard'}
        subtitle={fmtFullDate()}
      >
        {renderPage()}
      </WebShell>
      <EditScheduleModal />
    </>
  );
}
