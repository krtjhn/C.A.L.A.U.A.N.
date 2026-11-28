import { AccountSettingsForm } from '../../components/AccountSettingsForm';
import { useApp } from '../../context/AppContext';
import { findBarangayName } from '../../utils/format';

export function CollectorProfile() {
  const { user, schedules } = useApp();
  const assigned = user.assignedBrgys || [];

  return (
    <div className="web-col web-narrow">
      <div className="panel">
        <div className="ph">
          <h2>Assigned barangays ({assigned.length})</h2>
          <span className="chip ok">Collector route</span>
        </div>
        {assigned.length > 0 ? (
          <div className="opts" style={{ marginTop: 0 }}>
            {assigned.map((id) => (
              <span key={id} className="chip">
                {findBarangayName(schedules, id)}
              </span>
            ))}
          </div>
        ) : (
          <div className="empty">No barangays assigned yet.</div>
        )}
      </div>

      <AccountSettingsForm />
    </div>
  );
}
