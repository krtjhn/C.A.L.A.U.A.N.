import { useEffect } from 'react';

export function Modal({ title, onClose, wide = false, children }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const titleId = 'modal-dialog-title';

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`box${wide ? ' box-wide' : ''}`}>
        <div className="row" style={{ marginBottom: 6 }}>
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="btn link sm"
            aria-label="Close modal"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
