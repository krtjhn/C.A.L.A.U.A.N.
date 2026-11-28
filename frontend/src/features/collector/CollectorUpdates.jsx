import { useEffect, useState } from 'react';
import { AnnouncementCard } from '../../components/AnnouncementCard';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Pagination } from '../../components/Pagination';
import { useApp } from '../../context/AppContext';

const QUICK_PRESETS = [
  ['Truck delayed', 'Garbage truck is delayed by ~30 minutes due to traffic/load.'],
  ['Truck breakdown', 'Pickup is temporarily delayed while a backup truck is dispatched.'],
  ['Early collection', 'Collection truck is arriving earlier than usual today.'],
];

const PAGE_SIZE = 4;

export function CollectorUpdates() {
  const {
    user,
    schedules,
    announcements,
    createAnnouncement,
    editAnnouncement,
    deleteAnnouncement,
  } = useApp();

  const assignedList = user.assignedBrgys || [];
  const assignedSet = new Set(assignedList);
  const routeBarangays = schedules.filter((b) => assignedSet.has(b.id));

  const [targetBrgy, setTargetBrgy] = useState(routeBarangays[0]?.id || '');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [scope, setScope] = useState('route');
  const [pageNum, setPageNum] = useState(1);

  useEffect(() => {
    if (routeBarangays.length > 0 && !assignedSet.has(targetBrgy)) {
      setTargetBrgy(routeBarangays[0].id);
    }
  }, [user.assignedBrgys]); // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = announcements
    .slice()
    .sort((a, b) => b.at - a.at)
    .filter((a) => {
      if (scope === 'all') return true;
      return !a.targetBrgy || assignedSet.has(a.targetBrgy) || a.authorId === user.id;
    });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const paged = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleStartEdit = (ann) => {
    setError('');
    setEditingId(ann.id);
    setTargetBrgy(ann.targetBrgy || routeBarangays[0]?.id || '');
    setTitle(ann.title);
    setMessage(ann.message);
  };

  const handleCancelEdit = () => {
    setError('');
    setEditingId(null);
    setTitle('');
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!targetBrgy) {
      setError('Select a barangay from your assigned route.');
      return;
    }
    setSubmitting(true);
    try {
      const result = editingId
        ? await editAnnouncement(editingId, { title, message, targetBrgy })
        : await createAnnouncement({ title, message, targetBrgy });

      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditingId(null);
      setTitle('');
      setMessage('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="web-grid2">
      <div className="web-col">
        <div className="panel">
          <div className="ph">
            <h2>{editingId ? 'Edit route update' : 'Post route / delay update'}</h2>
          </div>

          {routeBarangays.length === 0 ? (
            <div className="empty">
              You have no assigned barangays yet. Ask an Admin to assign your route first.
            </div>
          ) : (
            <>
              <div className="opts" style={{ marginTop: 0, marginBottom: 12 }}>
                {QUICK_PRESETS.map(([presetTitle, presetMsg]) => (
                  <button
                    key={presetTitle}
                    type="button"
                    className="btn ghost sm"
                    onClick={() => {
                      setError('');
                      setTitle(presetTitle);
                      setMessage(presetMsg);
                    }}
                  >
                    {presetTitle}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit}>
                <label className="f" style={{ marginTop: 0 }}>
                  Target Barangay (your route)
                  <select
                    className="input"
                    value={targetBrgy}
                    onChange={(e) => setTargetBrgy(e.target.value)}
                  >
                    {routeBarangays.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="f">
                  Title
                  <input
                    className="input"
                    required
                    maxLength={60}
                    placeholder="e.g. Truck delayed in Brgy. Dayap"
                    value={title}
                    onChange={(e) => {
                      setError('');
                      setTitle(e.target.value);
                    }}
                  />
                </label>
                <label className="f">
                  Message
                  <textarea
                    className="input"
                    required
                    maxLength={300}
                    placeholder="Share a quick update for residents..."
                    style={{ minHeight: 80 }}
                    value={message}
                    onChange={(e) => {
                      setError('');
                      setMessage(e.target.value);
                    }}
                  />
                </label>
                {error ? (
                  <div className="err" role="alert">
                    {error}
                  </div>
                ) : null}
                <div className="btn-group" style={{ marginTop: 12 }}>
                  {editingId ? (
                    <button
                      type="button"
                      className="btn ghost sm"
                      disabled={submitting}
                      onClick={handleCancelEdit}
                    >
                      Cancel
                    </button>
                  ) : null}
                  <button className="btn sm" disabled={submitting}>
                    {submitting
                      ? 'Saving...'
                      : editingId
                        ? 'Save update'
                        : 'Post update'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      <div className="web-col">
        <div className="panel">
          <div className="ph">
            <h2>Announcements &amp; updates</h2>
            <div className="filter-tabs" role="tablist" aria-label="Announcement scope">
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'route'}
                className={scope === 'route' ? 'on' : ''}
                onClick={() => {
                  setScope('route');
                  setPageNum(1);
                }}
              >
                My Route
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'all'}
                className={scope === 'all' ? 'on' : ''}
                onClick={() => {
                  setScope('all');
                  setPageNum(1);
                }}
              >
                All
              </button>
            </div>
          </div>

          {paged.length > 0 ? (
            <>
              {paged.map((a) => {
                const isMine = a.authorId === user.id;
                return (
                  <AnnouncementCard
                    key={a.id}
                    announcement={a}
                    schedules={schedules}
                    actions={
                      isMine ? (
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn ghost sm"
                            onClick={() => handleStartEdit(a)}
                          >
                            Edit
                          </button>
                          <ConfirmButton
                            label="Delete"
                            onConfirm={() => {
                              if (editingId === a.id) handleCancelEdit();
                              deleteAnnouncement(a.id);
                            }}
                          />
                        </div>
                      ) : null
                    }
                  />
                );
              })}
              <Pagination
                totalItems={sorted.length}
                pageSize={PAGE_SIZE}
                currentPage={safePage}
                onPageChange={setPageNum}
              />
            </>
          ) : (
            <div className="empty">No announcements yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
