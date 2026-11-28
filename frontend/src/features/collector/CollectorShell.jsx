import { WebShell } from '../../components/WebShell';
import { DAYS } from '../../constants';
import { useApp } from '../../context/AppContext';
import { fmtDate, todayDow } from '../../utils/format';
import { CollectorHome } from './CollectorHome';
import { CollectorProfile } from './CollectorProfile';
import { CollectorReports } from './CollectorReports';
import { CollectorSchedule } from './CollectorSchedule';
import { CollectorUpdates } from './CollectorUpdates';

const COL_NAV = [
  ['home', 'Home', 'home'],
  ['schedule', 'Schedule', 'cal'],
  ['reports', 'Reports', 'doc'],
  ['updates', 'Updates', 'bell'],
  ['profile', 'Profile', 'user'],
];

export function CollectorShell() {
  const { user, reports, tab, setTab, logout } = useApp();

  const firstName = user.name.split(' ')[0];
  const assignedCount = (user.assignedBrgys || []).length;
  const openCount = reports.filter((r) => r.status !== 'Fixed').length;

  let title = `Hello, ${firstName}`;
  let subtitle = `Collector · ${DAYS[todayDow()]}, ${fmtDate(Date.now())}`;
  let content;

  if (tab === 'home') {
    content = <CollectorHome />;
  } else if (tab === 'schedule') {
    title = 'Weekly Schedule & History';
    subtitle = `Full 17-barangay schedule (${assignedCount} assigned to your route)`;
    content = <CollectorSchedule />;
  } else if (tab === 'reports') {
    title = 'Reports';
    subtitle = `${openCount} open across Calauan`;
    content = <CollectorReports />;
  } else if (tab === 'updates') {
    title = 'Announcements & Route Updates';
    subtitle = 'Read admin notices and post quick truck delay updates';
    content = <CollectorUpdates />;
  } else {
    title = 'Profile & Settings';
    subtitle = 'Update your details, password, and view assigned route';
    content = <CollectorProfile />;
  }

  return (
    <WebShell
      user={user}
      userSub={`Collector · ${assignedCount} brgys`}
      navItems={COL_NAV}
      activeTab={tab}
      onTabChange={setTab}
      onProfileClick={() => setTab('profile')}
      onLogout={logout}
      title={title}
      subtitle={subtitle}
    >
      {content}
    </WebShell>
  );
}
