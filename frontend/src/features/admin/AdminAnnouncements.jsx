import { useState } from 'react';
import { AnnouncementCard } from '../../components/AnnouncementCard';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Pagination } from '../../components/Pagination';
import { useApp } from '../../context/AppContext';
import { AnnouncementForm } from './AnnouncementForm';

const PAGE_SIZE = 4;

export function AdminAnnouncements() {
  const { schedules, announcements, deleteAnnouncement } = useApp();
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [pageNum, setPageNum] = useState(1);

  const sorted = announcements.slice().sort((a, b) => b.at - a.at);
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const paged = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleDelete = async (id) => {
    if (editingAnnouncement && editingAnnouncement.id === id) {
      setEditingAnnouncement(null);
    }
    await deleteAnnouncement(id);
  };

  return (
    <div className="grid2">
      <div className="panel">
        <div className="ph">
          <h2>Posted ({sorted.length})</h2>
        </div>
        {paged.length > 0 ? (
          <>
            {paged.map((a) => (
              <AnnouncementCard
                key={a.id}
                announcement={a}
                schedules={schedules}
                actions={
                  <div className="btn-group">
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => setEditingAnnouncement(a)}
                    >
                      Edit
                    </button>
                    <ConfirmButton
                      label="Delete"
                      onConfirm={() => handleDelete(a.id)}
                    />
                  </div>
                }
              />
            ))}
            <Pagination
              totalItems={sorted.length}
              pageSize={PAGE_SIZE}
              currentPage={safePage}
              onPageChange={setPageNum}
            />
          </>
        ) : (
          <div className="empty">No announcements.</div>
        )}
      </div>

      <div className="panel">
        <div className="ph">
          <h2>{editingAnnouncement ? 'Edit announcement' : 'Post announcement'}</h2>
        </div>
        <AnnouncementForm
          editingAnnouncement={editingAnnouncement}
          onDone={() => setEditingAnnouncement(null)}
        />
      </div>
    </div>
  );
}
