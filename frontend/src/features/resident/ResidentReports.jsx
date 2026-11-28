import { useState } from 'react';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Pagination } from '../../components/Pagination';
import { ReportCard } from '../../components/ReportCard';
import { useApp } from '../../context/AppContext';
import { findBarangayName } from '../../utils/format';

const PAGE_SIZE = 4;

export function ResidentReports() {
  const { user, reports, schedules, users, openEditReport, removeReport } = useApp();
  const [scope, setScope] = useState('mine');
  const [pageNum, setPageNum] = useState(1);

  const myBrgyName = findBarangayName(schedules, user.brgy);
  const myReports = reports
    .filter((r) => r.userId === user.id)
    .sort((a, b) => b.at - a.at);
  const brgyAlerts = reports
    .filter((r) => r.brgy === user.brgy)
    .sort((a, b) => b.at - a.at);

  const visibleReports = scope === 'mine' ? myReports : brgyAlerts;
  const totalPages = Math.max(1, Math.ceil(visibleReports.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const pagedReports = visibleReports.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  return (
    <>
      <div className="web-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Report views">
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'mine'}
            className={scope === 'mine' ? 'on' : ''}
            onClick={() => {
              setScope('mine');
              setPageNum(1);
            }}
          >
            My Reports ({myReports.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'community'}
            className={scope === 'community' ? 'on' : ''}
            onClick={() => {
              setScope('community');
              setPageNum(1);
            }}
          >
            Brgy. {myBrgyName} Alerts ({brgyAlerts.length})
          </button>
        </div>
      </div>

      {pagedReports.length > 0 ? (
        <>
          <div className="web-cards2">
            {pagedReports.map((r) => {
              const canEdit = r.userId === user.id && r.status === 'Sent';
              return (
                <ReportCard
                  key={r.id}
                  report={r}
                  schedules={schedules}
                  users={users}
                  showAuthor={scope === 'community'}
                  isMine={r.userId === user.id}
                  actions={
                    canEdit ? (
                      <div className="bar-actions">
                        <button
                          type="button"
                          className="btn ghost sm"
                          onClick={() => openEditReport(r.id)}
                        >
                          Edit
                        </button>
                        <ConfirmButton
                          label="Cancel report"
                          confirmLabel="Confirm cancel?"
                          onConfirm={() => removeReport(r.id, 'Report cancelled')}
                        />
                      </div>
                    ) : null
                  }
                />
              );
            })}
          </div>
          <Pagination
            totalItems={visibleReports.length}
            pageSize={PAGE_SIZE}
            currentPage={safePage}
            onPageChange={setPageNum}
          />
        </>
      ) : (
        <div className="empty">
          {scope === 'mine'
            ? 'You have no reports yet.'
            : `No community alerts in Brgy. ${myBrgyName} yet.`}
        </div>
      )}
    </>
  );
}
