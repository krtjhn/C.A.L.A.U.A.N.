import { useState } from 'react';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Icon } from '../../components/Icon';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { STATUSES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { downloadCsv } from '../../utils/exportCsv';
import {
  dateFromKey,
  dateKeyDaysAgo,
  findBarangayName,
  findUserById,
  fmtDate,
  fmtDateTime,
} from '../../utils/format';

const PAGE_SIZE = 5;

export function AdminReports() {
  const {
    reports,
    schedules,
    users,
    updateReportStatus,
    saveReportNote,
    removeReport,
    openLightbox,
    openMapPreview,
  } = useApp();

  const [query, setQuery] = useState('');
  const [brgyFilter, setBrgyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [pageNum, setPageNum] = useState(1);

  const [noteTarget, setNoteTarget] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const cleanQuery = query.trim().toLowerCase();
  const fromTs = dateFrom ? dateFromKey(dateFrom).setHours(0, 0, 0, 0) : null;
  const toTs = dateTo ? dateFromKey(dateTo).setHours(23, 59, 59, 999) : null;

  const sortedReports = reports
    .slice()
    .sort((a, b) => b.at - a.at)
    .filter((r) => {
      if (brgyFilter !== 'all' && r.brgy !== brgyFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (fromTs && r.at < fromTs) return false;
      if (toTs && r.at > toTs) return false;
      if (cleanQuery) {
        const author = findUserById(users, r.userId);
        const hay = `${r.type} ${r.location || ''} ${r.details || ''} ${r.adminNote || ''} ${author?.name || ''}`.toLowerCase();
        if (!hay.includes(cleanQuery)) return false;
      }
      return true;
    });

  const totalPages = Math.max(1, Math.ceil(sortedReports.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const pagedReports = sortedReports.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const openNoteModal = (report) => {
    setNoteError('');
    setNoteTarget(report);
    setNoteText(report.adminNote || '');
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteTarget) return;
    setNoteError('');
    setSavingNote(true);
    try {
      const result = await saveReportNote(noteTarget.id, noteText);
      if (!result.ok) {
        setNoteError(result.error);
        return;
      }
      setNoteTarget(null);
    } finally {
      setSavingNote(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `calauan-reports-${dateKeyDaysAgo(0)}.csv`,
      ['ID', 'Date', 'Barangay', 'Type', 'Location', 'Resident', 'Details', 'Status', 'Admin Note'],
      sortedReports.map((r) => {
        const author = findUserById(users, r.userId);
        return [
          r.id,
          fmtDateTime(r.at),
          findBarangayName(schedules, r.brgy),
          r.type,
          r.location || '',
          author?.name || 'Removed user',
          r.details || '',
          r.status,
          r.adminNote || '',
        ];
      })
    );
  };

  return (
    <>
      <div className="panel">
        <div className="ph">
          <div>
            <h2>All community &amp; resident reports</h2>
            <span className="muted small">
              Showing {sortedReports.length} of {reports.length} reports
            </span>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className="btn ghost sm"
              disabled={sortedReports.length === 0}
              onClick={handleExportCsv}
            >
              <Icon name="download" /> Export CSV
            </button>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => window.print()}
            >
              <Icon name="printer" /> Print
            </button>
          </div>
        </div>

        <div className="web-toolbar">
          <div className="toolbar-controls toolbar-5col">
            <input
              className="input"
              aria-label="Search reports"
              placeholder="Search resident, location..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPageNum(1);
              }}
            />
            <select
              className="input"
              aria-label="Filter by barangay"
              value={brgyFilter}
              onChange={(e) => {
                setBrgyFilter(e.target.value);
                setPageNum(1);
              }}
            >
              <option value="all">All barangays</option>
              {schedules.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              className="input"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPageNum(1);
              }}
            >
              <option value="all">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              className="input"
              type="date"
              aria-label="From date"
              title="From date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPageNum(1);
              }}
            />
            <input
              className="input"
              type="date"
              aria-label="To date"
              title="To date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPageNum(1);
              }}
            />
          </div>
        </div>

        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Barangay</th>
                <th>Problem &amp; Evidence</th>
                <th>Resident</th>
                <th>Details &amp; Note</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedReports.length > 0 ? (
                pagedReports.map((r) => {
                  const author = findUserById(users, r.userId);
                  const brgyName = findBarangayName(schedules, r.brgy);
                  return (
                    <tr key={r.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(r.at)}</td>
                      <td className="n">{brgyName}</td>
                      <td>
                        <div>{r.type}</div>
                        {r.location ? (
                          <div className="report-meta" style={{ marginTop: 3, color: 'var(--gray)' }}>
                            <span>
                              <Icon name="pin" /> {r.location}
                            </span>
                          </div>
                        ) : null}
                        <div className="btn-group" style={{ justifyContent: 'flex-start', marginTop: 6 }}>
                          {r.pin ? (
                            <button
                              type="button"
                              className="chip gray pin-btn"
                              onClick={() =>
                                openMapPreview(
                                  r.pin,
                                  `${r.type} · Brgy. ${brgyName}`,
                                  r.location || ''
                                )
                              }
                            >
                              <Icon name="map" /> Map
                            </button>
                          ) : null}
                          {r.photo ? (
                            <button
                              type="button"
                              className="chip pin-btn"
                              onClick={() =>
                                openLightbox(
                                  r.photo,
                                  `${r.type} · Brgy. ${brgyName}`,
                                  r.location || r.details || ''
                                )
                              }
                            >
                              <Icon name="image" /> View photo
                            </button>
                          ) : null}
                        </div>
                      </td>
                      <td>{author?.name || 'Removed user'}</td>
                      <td className="muted">
                        <div>{r.details}</div>
                        {r.adminNote ? (
                          <div className="admin-note" style={{ marginTop: 6 }}>
                            <b>Note:</b> {r.adminNote}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <select
                          className="mini"
                          aria-label={`Status for ${r.type}`}
                          value={r.status}
                          onChange={(e) =>
                            updateReportStatus(r.id, e.target.value, 'Status updated')
                          }
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <div className="btn-group">
                          <button
                            type="button"
                            className="btn ghost sm"
                            onClick={() => openNoteModal(r)}
                          >
                            {r.adminNote ? 'Note / Log' : 'Reply / Log'}
                          </button>
                          <ConfirmButton
                            label="Delete"
                            onConfirm={() => removeReport(r.id, 'Report deleted')}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="empty">
                    No matching reports.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          totalItems={sortedReports.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPageNum}
        />
      </div>

      {noteTarget ? (
        <Modal
          title={`Report note & log · ${findBarangayName(schedules, noteTarget.brgy)}`}
          onClose={() => setNoteTarget(null)}
        >
          <p className="muted small" style={{ marginTop: 4 }}>
            {noteTarget.type}
            {noteTarget.location ? ` · ${noteTarget.location}` : ''}
          </p>
          {noteTarget.photo ? (
            <button
              type="button"
              className="photo-thumb-btn"
              onClick={() =>
                openLightbox(
                  noteTarget.photo,
                  `${noteTarget.type} · ${findBarangayName(schedules, noteTarget.brgy)}`,
                  noteTarget.location || ''
                )
              }
            >
              <img
                src={noteTarget.photo}
                alt="Report attachment"
                className="report-photo"
              />
              <span className="photo-zoom-tag">Click to enlarge</span>
            </button>
          ) : null}

          {Array.isArray(noteTarget.history) && noteTarget.history.length > 0 ? (
            <div style={{ marginTop: 12 }}>
              <div className="small bold">Status timeline</div>
              <ul className="history-list">
                {noteTarget.history
                  .slice()
                  .reverse()
                  .map((entry, idx) => (
                    <li key={`${entry.at}-${idx}`}>
                      <span className="history-dot" aria-hidden="true" />
                      <div>
                        <div className="small">
                          <b>{entry.status}</b> · {entry.note}
                        </div>
                        <div className="muted small">
                          {entry.byName} · {fmtDateTime(entry.at)}
                        </div>
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}

          <form onSubmit={handleSaveNote}>
            <label className="f">
              Admin response / explanation
              <textarea
                className="input"
                maxLength={300}
                placeholder="Write an update or reason for residents and collectors..."
                value={noteText}
                onChange={(e) => {
                  setNoteError('');
                  setNoteText(e.target.value);
                }}
              />
            </label>
            {noteError ? (
              <div className="err" role="alert">
                {noteError}
              </div>
            ) : null}
            <div className="row" style={{ marginTop: 18, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn ghost sm"
                disabled={savingNote}
                onClick={() => setNoteTarget(null)}
              >
                Cancel
              </button>
              <button className="btn sm" disabled={savingNote}>
                {savingNote ? 'Saving...' : 'Save note'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
