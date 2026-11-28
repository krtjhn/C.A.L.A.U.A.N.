import { WebShell } from '../../components/WebShell';
import { useApp } from '../../context/AppContext';
import { findSchedule } from '../../utils/format';
import { NewReportScreen } from './NewReportScreen';
import { ResidentHome } from './ResidentHome';
import { ResidentProfile } from './ResidentProfile';
import { ResidentReports } from './ResidentReports';
import { ResidentSchedule } from './ResidentSchedule';

const RES_NAV = [
  ['home', 'Home', 'home'],
  ['schedule', 'Schedule', 'cal'],
  ['reports', 'Reports', 'doc'],
  ['profile', 'Profile', 'user'],
];

export function ResidentShell() {
  const {
    user,
    schedules,
    tab,
    screen,
    editingReportId,
    setTab,
    openNewReport,
    cancelNewReport,
    logout,
  } = useApp();

  const mySchedule = findSchedule(schedules, user.brgy);
  const brgyLabel = `Brgy. ${mySchedule?.name || '-'}`;
  const firstName = user.name.split(' ')[0];

  let title = `Hello, ${firstName}`;
  let subtitle = brgyLabel;
  let headerAction = null;
  let content;

  if (screen === 'newReport') {
    title = editingReportId ? 'Edit report' : 'Report a problem';
    subtitle = editingReportId
      ? 'Update report details before the collection team starts checking'
      : 'Send a collection or litter concern to your barangay team';
    headerAction = (
      <button type="button" className="btn ghost sm" onClick={cancelNewReport}>
        ← Back to Reports
      </button>
    );
    content = <NewReportScreen />;
  } else if (tab === 'home') {
    headerAction = (
      <button type="button" className="btn sm" onClick={openNewReport}>
        + Report a problem
      </button>
    );
    content = <ResidentHome />;
  } else if (tab === 'schedule') {
    title = 'Schedule & History';
    subtitle = 'Garbage collection directory and past pickup logs';
    content = <ResidentSchedule />;
  } else if (tab === 'reports') {
    title = 'Reports & Alerts';
    subtitle = `Your reports and community alerts in ${brgyLabel}`;
    headerAction = (
      <button type="button" className="btn sm" onClick={openNewReport}>
        + Report a problem
      </button>
    );
    content = <ResidentReports />;
  } else {
    title = 'Profile';
    subtitle = brgyLabel;
    content = <ResidentProfile />;
  }

  return (
    <WebShell
      user={user}
      userSub={brgyLabel}
      navItems={RES_NAV}
      activeTab={screen === 'newReport' ? 'reports' : tab}
      onTabChange={setTab}
      onProfileClick={() => setTab('profile')}
      onLogout={logout}
      title={title}
      subtitle={subtitle}
      headerAction={headerAction}
    >
      {content}
    </WebShell>
  );
}
