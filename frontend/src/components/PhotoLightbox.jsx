import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Modal } from './Modal';

export function PhotoLightbox() {
  const { lightboxPhoto, closeLightbox } = useApp();
  const [zoomed, setZoomed] = useState(false);

  if (!lightboxPhoto) return null;

  return (
    <Modal
      title={lightboxPhoto.title || 'Attached photo'}
      onClose={() => {
        setZoomed(false);
        closeLightbox();
      }}
    >
      {lightboxPhoto.subtitle ? (
        <p className="muted small" style={{ marginTop: 2, marginBottom: 12 }}>
          {lightboxPhoto.subtitle}
        </p>
      ) : null}
      <div className={`lightbox-frame${zoomed ? ' zoomed' : ''}`}>
        <img
          src={lightboxPhoto.src}
          alt={lightboxPhoto.title || 'Full size report evidence'}
          onClick={() => setZoomed((prev) => !prev)}
        />
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => setZoomed((prev) => !prev)}
        >
          {zoomed ? 'Fit to screen' : 'Zoom in'}
        </button>
        <button
          type="button"
          className="btn sm"
          onClick={() => {
            setZoomed(false);
            closeLightbox();
          }}
        >
          Done
        </button>
      </div>
    </Modal>
  );
}
