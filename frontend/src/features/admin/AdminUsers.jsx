import { useState } from 'react';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Pagination } from '../../components/Pagination';
import { ROLE_NAMES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { findBarangayName } from '../../utils/format';
import { BarangayChecklist } from './BarangayChecklist';
import { EditUserModal } from './EditUserModal';

const PAGE_SIZE = 5;

export function AdminUsers() {
  const {
    user: currentUser,
    users,
    schedules,
    addUser,
    editUser,
    removeUser,
  } = useApp();

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pageNum, setPageNum] = useState(1);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('collector');
  const [brgy, setBrgy] = useState(schedules[0]?.id || 'balayhangin');
  const [assignedBrgys, setAssignedBrgys] = useState([]);
  const [addError, setAddError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingTarget, setEditingTarget] = useState(null);

  const cleanQuery = query.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    const isActive = u.active !== false;
    if (statusFilter === 'active' && !isActive) return false;
    if (statusFilter === 'inactive' && isActive) return false;
    if (cleanQuery) {
      const hay = `${u.name} ${u.username} ${u.contact || ''}`.toLowerCase();
      if (!hay.includes(cleanQuery)) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const pagedUsers = filteredUsers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setAddError('');
    setSubmitting(true);
    try {
      const result = await addUser({
        name,
        username,
        contact,
        password,
        role,
        brgy: role === 'resident' ? brgy : null,
        assignedBrgys: role === 'collector' ? assignedBrgys : [],
      });
      if (!result.ok) {
        setAddError(result.error);
        return;
      }
      setName('');
      setUsername('');
      setContact('');
      setPassword('');
      setAssignedBrgys([]);
    } finally {
      setSubmitting(false);
    }
  };

  const renderCoverage = (u) => {
    if (u.role === 'resident') {
      return u.brgy ? findBarangayName(schedules, u.brgy) : '-';
    }
    if (u.role === 'collector') {
      const count = (u.assignedBrgys || []).length;
      if (count === 0) return 'Unassigned';
      if (count <= 2) {
        return u.assignedBrgys.map((id) => findBarangayName(schedules, id)).join(', ');
      }
      return `${count} barangays`;
    }
    return 'All';
  };

  return (
    <>
      <div className="grid2">
        <div className="panel">
          <div className="ph">
            <h2>Accounts</h2>
            <span className="muted small">
              Showing {filteredUsers.length} of {users.length}
            </span>
          </div>

          <div className="web-toolbar">
            <div className="toolbar-controls">
              <input
                className="input"
                aria-label="Search accounts"
                placeholder="Search name, username, contact..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPageNum(1);
                }}
              />
              <select
                className="input"
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPageNum(1);
                }}
              >
                <option value="all">All roles</option>
                <option value="resident">Resident</option>
                <option value="collector">Collector</option>
                <option value="admin">Admin</option>
              </select>
              <select
                className="input"
                aria-label="Filter by account status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPageNum(1);
                }}
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Deactivated</option>
              </select>
            </div>
          </div>

          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Area / Route</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedUsers.length > 0 ? (
                  pagedUsers.map((u) => {
                    const roleChipClass =
                      u.role === 'resident' ? '' : u.role === 'admin' ? ' warn' : ' ok';
                    const isActive = u.active !== false;
                    const isSelf = currentUser && currentUser.id === u.id;
                    return (
                      <tr key={u.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{u.name}</div>
                          <div className="muted small">
                            @{u.username}
                            {u.contact ? ` · ${u.contact}` : ''}
                          </div>
                        </td>
                        <td>
                          <span className={`chip${roleChipClass}`}>{ROLE_NAMES[u.role]}</span>
                        </td>
                        <td>{renderCoverage(u)}</td>
                        <td>
                          <span className={`chip ${isActive ? 'ok' : 'gray'}`}>
                            {isActive ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td>
                          <div className="btn-group">
                            <button
                              type="button"
                              className="btn ghost sm"
                              onClick={() => setEditingTarget(u)}
                            >
                              Edit
                            </button>
                            {!isSelf ? (
                              <ConfirmButton
                                label="Delete"
                                onConfirm={() => removeUser(u.id)}
                              />
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="empty">
                      No matching accounts.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            totalItems={filteredUsers.length}
            pageSize={PAGE_SIZE}
            currentPage={safePage}
            onPageChange={setPageNum}
          />
        </div>

        <div className="panel">
          <div className="ph">
            <h2>Add staff account</h2>
          </div>
          <form onSubmit={handleAddSubmit} autoComplete="off">
            <label className="f" style={{ marginTop: 0 }}>
              Role
              <select
                className="input"
                value={role}
                onChange={(e) => {
                  setAddError('');
                  setRole(e.target.value);
                }}
              >
                <option value="collector">Collector</option>
                <option value="admin">Admin</option>
                <option value="resident">Resident</option>
              </select>
            </label>

            <label className="f">
              Full name
              <input
                className="input"
                name="name"
                required
                maxLength={50}
                placeholder="Full name"
                value={name}
                onChange={(e) => {
                  setAddError('');
                  setName(e.target.value);
                }}
              />
            </label>

            <label className="f">
              Username
              <input
                className="input"
                name="username"
                required
                maxLength={30}
                placeholder="Username (no spaces)"
                value={username}
                onChange={(e) => {
                  setAddError('');
                  setUsername(e.target.value);
                }}
              />
            </label>

            <label className="f">
              Email or mobile (optional, for password recovery)
              <input
                className="input"
                name="contact"
                maxLength={60}
                placeholder="e.g. staff@calauan.local or 09171234567"
                value={contact}
                onChange={(e) => {
                  setAddError('');
                  setContact(e.target.value);
                }}
              />
            </label>

            <label className="f">
              Password
              <input
                className="input"
                type="password"
                name="password"
                required
                minLength={4}
                placeholder="Password (min. 4)"
                value={password}
                onChange={(e) => {
                  setAddError('');
                  setPassword(e.target.value);
                }}
              />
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

            {addError ? (
              <div className="err" role="alert">
                {addError}
              </div>
            ) : null}
            <div style={{ textAlign: 'right', marginTop: 14 }}>
              <button
                className="btn sm"
                disabled={submitting}
                style={{ padding: '10px 22px', fontSize: 14 }}
              >
                {submitting ? 'Adding...' : 'Add account'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <EditUserModal
        target={editingTarget}
        currentUser={currentUser}
        schedules={schedules}
        onSave={editUser}
        onClose={() => setEditingTarget(null)}
      />
    </>
  );
}
