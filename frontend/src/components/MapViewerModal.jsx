import { useApp } from '../context/AppContext';
import { CalauanMap } from './CalauanMap';
import { Modal } from './Modal';

export function MapViewerModal() {
  const { mapPreview, closeMapPreview } = useApp();

  if (!mapPreview) return null;

  const { pin, title, subtitle } = mapPreview;
  const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lng}`;

  return (
    <Modal title={title || 'Report location'} onClose={closeMapPreview} wide>
      {subtitle ? (
        <p className="muted small" style={{ marginBottom: 12 }}>
          {subtitle}
        </p>
      ) : null}
      <CalauanMap pin={pin} interactive={false} height={320} />
      <div className="row" style={{ marginTop: 14 }}>
        <a
          href={gmapsUrl}
          target="_blank"
          rel="noreferrer"
          className="btn ghost sm"
          style={{ textDecoration: 'none' }}
        >
          Open in Google Maps ↗
        </a>
        <button type="button" className="btn sm" onClick={closeMapPreview}>
          Close
        </button>
      </div>
    </Modal>
  );
}
