import { useState } from 'react';
import { Pagination } from '../../components/Pagination';
import { ReportCard } from '../../components/ReportCard';
import { STATUSES } from '../../constants';
import { useApp } from '../../context/AppContext';
import { findUserById } from '../../utils/format';
import { CollectorActions } from './CollectorActions';

const PAGE_SIZE = 4;

export function CollectorReports() {
  const { user, reports, schedules, users } = useApp();
  const [query, setQuery] = useState('');
  const [brgyFilter, setBrgyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [pageNum, setPageNum] = useState(1);

  const assignedSet = new Set(user.assignedBrgys || []);
  const cleanQuery = query.trim().toLowerCase();

  const filtered = reports
    .slice()
    .sort((a, b) => b.at - a.at)
    .filter((r) => {
      if (brgyFilter === 'mine' && !assignedSet.has(r.brgy)) return false;
      if (brgyFilter !== 'all' && brgyFilter !== 'mine' && r.brgy !== brgyFilter) {
        return false;
      }
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (cleanQuery) {
        const author = findUserById(users, r.userId);
        const hay = `${r.type} ${r.location || ''} ${r.details || ''} ${author?.name || ''}`.toLowerCase();
        if (!hay.includes(cleanQuery)) return false;
      }
      return true;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <>
      <div className="web-toolbar">
        <div className="toolbar-controls">
          <input
            className="input"
            placeholder="Search type, location, resident..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPageNum(1);
            }}
          />
          <select
            className="input"
            value={brgyFilter}
            onChange={(e) => {
              setBrgyFilter(e.target.value);
              setPageNum(1);
            }}
          >
            <option value="all">All barangays</option>
            <option value="mine">My assigned route</option>
            {schedules.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            className="input"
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
        </div>
        <span className="muted small">
          Showing {filtered.length} of {reports.length} reports
        </span>
      </div>

      {paged.length > 0 ? (
        <>
          <div className="web-cards2">
            {paged.map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                schedules={schedules}
                users={users}
                showAuthor
                actions={<CollectorActions report={r} />}
              />
            ))}
          </div>
          <Pagination
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            currentPage={safePage}
            onPageChange={setPageNum}
          />
        </>
      ) : (
        <div className="empty">No matching reports found.</div>
      )}
    </>
  );
}
