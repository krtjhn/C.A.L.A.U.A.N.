export function Pagination({
  totalItems,
  pageSize = 6,
  currentPage,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="pagination" role="navigation" aria-label="Pagination">
      <span className="muted small">
        Showing {start}–{end} of {totalItems}
      </span>
      <div className="page-btns">
        <button
          type="button"
          className="btn ghost sm"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          ← Prev
        </button>
        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
          <button
            key={pageNum}
            type="button"
            className={`btn sm ${pageNum === safePage ? '' : 'ghost'}`}
            aria-current={pageNum === safePage ? 'page' : undefined}
            onClick={() => onPageChange(pageNum)}
          >
            {pageNum}
          </button>
        ))}
        <button
          type="button"
          className="btn ghost sm"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
