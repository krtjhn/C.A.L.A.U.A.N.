import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

export function AccountSettingsForm({ showBarangay = false }) {
  const { user, schedules, updateMyProfile, logout } = useApp();

  const [name, setName] = useState(user.name);
  const [contact, setContact] = useState(user.contact || '');
  const [brgy, setBrgy] = useState(user.brgy || '');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setName(user.name);
    setContact(user.contact || '');
    setBrgy(user.brgy || '');
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    setSavingProfile(true);
    try {
      const payload = { name, contact };
      if (showBarangay) payload.brgy = brgy;
      const result = await updateMyProfile(payload);
      if (!result.ok) {
        setProfileError(result.error);
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const result = await updateMyProfile({ currentPassword, newPassword });
      if (result.ok) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordError(result.error);
      }
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="web-col web-narrow">
      <div className="panel">
        <div className="ph">
          <h2>Account details</h2>
          <div className="btn-group">
            <span className="chip">@{user.username}</span>
            {user.contactVerified ? <span className="chip ok">Verified</span> : null}
          </div>
        </div>
        <form onSubmit={handleProfileSave}>
          <label className="f" style={{ marginTop: 0 }}>
            Full name
            <input
              className="input"
              required
              maxLength={50}
              value={name}
              onChange={(e) => {
                setProfileError('');
                setName(e.target.value);
              }}
            />
          </label>
          <label className="f">
            Email or mobile number
            <input
              className="input"
              maxLength={60}
              placeholder="e.g. name@email.com or 09171234567"
              value={contact}
              onChange={(e) => {
                setProfileError('');
                setContact(e.target.value);
              }}
            />
          </label>
          {showBarangay ? (
            <label className="f">
              My barangay
              <select
                className="input"
                value={brgy}
                onChange={(e) => setBrgy(e.target.value)}
              >
                {schedules.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {profileError ? (
            <div className="err" role="alert">
              {profileError}
            </div>
          ) : null}
          <div style={{ textAlign: 'right', marginTop: 14 }}>
            <button className="btn sm" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>

      <div className="panel">
        <div className="ph">
          <h2>Change password</h2>
        </div>
        <form onSubmit={handlePasswordSave} autoComplete="off">
          <label className="f" style={{ marginTop: 0 }}>
            Current password
            <input
              className="input"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => {
                setPasswordError('');
                setCurrentPassword(e.target.value);
              }}
            />
          </label>
          <label className="f">
            New password
            <input
              className="input"
              type="password"
              required
              minLength={4}
              placeholder="At least 4 characters"
              value={newPassword}
              onChange={(e) => {
                setPasswordError('');
                setNewPassword(e.target.value);
              }}
            />
          </label>
          <label className="f">
            Confirm new password
            <input
              className="input"
              type="password"
              required
              minLength={4}
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => {
                setPasswordError('');
                setConfirmPassword(e.target.value);
              }}
            />
          </label>
          {passwordError ? (
            <div className="err" role="alert">
              {passwordError}
            </div>
          ) : null}
          <div style={{ textAlign: 'right', marginTop: 14 }}>
            <button className="btn sm" disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update password'}
            </button>
          </div>
        </form>
      </div>

      <div>
        <button type="button" className="btn ghost" onClick={logout}>
          Log out
        </button>
      </div>
    </div>
  );
}
