import { useEffect, useState } from 'react';
import { Modal } from '../../components/Modal';
import { BarangayChecklist } from './BarangayChecklist';

export function EditUserModal({
  target,
  currentUser,
  schedules,
  onSave,
  onClose,
}) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [role, setRole] = useState('resident');
  const [brgy, setBrgy] = useState('');
  const [assignedBrgys, setAssignedBrgys] = useState([]);
  const [active, setActive] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError('');
    if (target) {
      setName(target.name);
      setContact(target.contact || '');
      setRole(target.role);
      setBrgy(target.brgy || schedules[0]?.id || '');
      setAssignedBrgys(target.assignedBrgys || []);
      setActive(target.active !== false);
      setNewPassword('');
    }
  }, [target, schedules]);

  if (!target) return null;

  const isSelf = Boolean(currentUser && currentUser.id === target.id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const result = await onSave(target.id, {
        name,
        contact,
        role,
        brgy: role === 'resident' ? brgy : null,
        assignedBrgys: role === 'collector' ? assignedBrgys : [],
        active,
        newPassword,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Edit user · @${target.username}`} onClose={onClose}>
      <form onSubmit={handleSubmit} autoComplete="off">
        <label className="f">
          Full name
          <input
            className="input"
            required
            maxLength={50}
            value={name}
            onChange={(e) => {
              setError('');
              setName(e.target.value);
            }}
          />
        </label>

        <label className="f">
          Email or mobile number
          <input
            className="input"
            maxLength={60}
            placeholder="Optional recovery contact"
            value={contact}
            onChange={(e) => {
              setError('');
              setContact(e.target.value);
            }}
          />
        </label>

        <label className="f">
          Role
          <select
            className="input"
            value={role}
            disabled={isSelf}
            onChange={(e) => {
              setError('');
              setRole(e.target.value);
            }}
          >
            <option value="resident">Resident</option>
            <option value="collector">Collector</option>
            <option value="admin">Admin</option>
          </select>
        </label>

        {role === 'resident' ? (
          <label className="f">
            Barangay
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

        {role === 'collector' ? (
          <BarangayChecklist
            schedules={schedules}
            selected={assignedBrgys}
            onChange={setAssignedBrgys}
          />
        ) : null}

        <label className="f">
          Account status
          <select
            className="input"
            value={active ? 'active' : 'inactive'}
            disabled={isSelf}
            onChange={(e) => {
              setError('');
              setActive(e.target.value === 'active');
            }}
          >
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
        </label>

        <label className="f">
          Reset password (leave blank to keep current)
          <input
            className="input"
            type="password"
            placeholder="Min. 4 characters"
            value={newPassword}
            onChange={(e) => {
              setError('');
              setNewPassword(e.target.value);
            }}
          />
        </label>

        {error ? (
          <div className="err" role="alert">
            {error}
          </div>
        ) : null}

        <div className="row" style={{ marginTop: 20, justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn ghost sm"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="btn sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save user'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
