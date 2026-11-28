import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BARANGAY_COORDS, CALAUAN_CENTER } from '../constants';
import { Icon } from './Icon';

const PIN_ICON = L.divIcon({
  className: 'calauan-map-pin',
  html: '<div class="map-pin-dot" aria-hidden="true"><span></span></div>',
  iconSize: [28, 36],
  iconAnchor: [14, 34],
});

export function CalauanMap({
  pin = null,
  focusBrgy = '',
  interactive = false,
  onChange = null,
  height = 240,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);

  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [tileNotice, setTileNotice] = useState(false);

  onChangeRef.current = onChange;

  const focusCoords =
    pin || BARANGAY_COORDS[focusBrgy] || CALAUAN_CENTER;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [focusCoords.lat, focusCoords.lng],
      zoom: pin ? 15 : 14,
      zoomControl: true,
    });

    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });
    tiles.on('tileerror', () => setTileNotice(true));
    tiles.addTo(map);

    if (interactive) {
      map.on('click', (ev) => {
        setGpsError('');
        const nextPin = {
          lat: Number(ev.latlng.lat.toFixed(5)),
          lng: Number(ev.latlng.lng.toFixed(5)),
        };
        if (onChangeRef.current) {
          onChangeRef.current(nextPin);
        }
      });
    }

    mapRef.current = map;
    const resizeTimer = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync marker position cleanly when pin changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pin) {
      const latLng = [pin.lat, pin.lng];
      if (!markerRef.current) {
        const marker = L.marker(latLng, {
          icon: PIN_ICON,
          draggable: interactive,
        }).addTo(map);

        if (interactive) {
          marker.on('dragend', (ev) => {
            const pos = ev.target.getLatLng();
            if (onChangeRef.current) {
              onChangeRef.current({
                lat: Number(pos.lat.toFixed(5)),
                lng: Number(pos.lng.toFixed(5)),
              });
            }
          });
        }
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng(latLng);
      }
      map.panTo(latLng);
    } else if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }
  }, [pin, interactive]);

  // Recenter when selected barangay changes (only if no custom pin is dropped yet)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || pin) return;
    const target = BARANGAY_COORDS[focusBrgy] || CALAUAN_CENTER;
    map.setView([target.lat, target.lng], 14);
  }, [focusBrgy, pin]);

  const handleUseGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('GPS geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const nextPin = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        if (mapRef.current) {
          mapRef.current.setView([nextPin.lat, nextPin.lng], 16);
        }
        if (onChangeRef.current) {
          onChangeRef.current(nextPin);
        }
      },
      (err) => {
        setLocating(false);
        setGpsError(
          err.code === 1
            ? 'Location access was denied. Click directly on the map instead.'
            : 'Could not detect GPS location right now. Please tap the map directly.'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="pin-box">
      {interactive ? (
        <div className="map-toolbar">
          <button
            type="button"
            className="btn ghost sm"
            disabled={locating}
            onClick={handleUseGps}
          >
            {locating ? (
              'Locating GPS...'
            ) : (
              <>
                <Icon name="crosshair" /> Use my current location
              </>
            )}
          </button>
          {pin && onChange ? (
            <button
              type="button"
              className="btn link small"
              onClick={() => onChange(null)}
            >
              Clear pin
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        ref={containerRef}
        className="leaflet-host"
        style={{ height }}
        aria-label={interactive ? 'Interactive Calauan map picker' : 'Pinned report location map'}
      />

      <div className="row" style={{ marginTop: 8 }}>
        <span className="muted small">
          {pin
            ? `Pinned: ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`
            : interactive
              ? 'Click anywhere on the Calauan street map to drop or drag a pin'
              : 'Centered on Calauan, Laguna'}
        </span>
        {tileNotice ? (
          <span className="muted small">Offline map mode (coordinates still saved)</span>
        ) : null}
      </div>

      {gpsError ? (
        <div className="err" role="alert" style={{ marginTop: 8 }}>
          {gpsError}
        </div>
      ) : null}
    </div>
  );
}
