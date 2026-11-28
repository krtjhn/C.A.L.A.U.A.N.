import { useEffect, useRef, useState } from 'react';
import { CalauanMap } from '../../components/CalauanMap';
import { PROBLEMS } from '../../constants';
import { useApp } from '../../context/AppContext';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export function NewReportScreen() {
  const {
    user,
    schedules,
    reports,
    editingReportId,
    submitReport,
    editReport,
    cancelNewReport,
  } = useApp();

  const existing = editingReportId
    ? reports.find((r) => r.id === editingReportId) || null
    : null;

  const [type, setType] = useState(PROBLEMS[0]);
  const [brgy, setBrgy] = useState(user.brgy);
  const [location, setLocation] = useState('');
  const [pin, setPin] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    setError('');
    if (existing) {
      setType(existing.type);
      setBrgy(existing.brgy);
      setLocation(existing.location || '');
      setPin(existing.pin || null);
      setPhoto(existing.photo || null);
      setDetails(existing.details || '');
    } else {
      setType(PROBLEMS[0]);
      setBrgy(user.brgy);
      setLocation('');
      setPin(null);
      setPhoto(null);
      setDetails('');
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [editingReportId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePhotoChange = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP).');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError('Photo is too large. Please keep attachments under 2 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setPhoto(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const cleanPin = pin ? { lat: pin.lat, lng: pin.lng } : null;
      const payload = {
        brgy,
        type,
        location,
        pin: cleanPin,
        photo,
        details,
      };

      const result = existing
        ? await editReport(existing.id, payload)
        : await submitReport(payload);

      if (!result.ok) {
        setError(result.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="panel web-narrow">
      <form onSubmit={handleSubmit}>
        <label className="f" style={{ marginTop: 0 }}>
          What happened?
        </label>
        <div className="opts">
          {PROBLEMS.map((problem) => (
            <label key={problem} className="opt">
              <input
                type="radio"
                name="type"
                value={problem}
                checked={type === problem}
                onChange={() => setType(problem)}
              />
              <span>{problem}</span>
            </label>
          ))}
        </div>

        <label className="f">
          Barangay
          <select
            className="input"
            name="brgy"
            value={brgy}
            onChange={(e) => setBrgy(e.target.value)}
          >
            {schedules.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <label className="f">
          Street / Purok / Landmark
          <input
            className="input"
            name="location"
            required
            maxLength={120}
            placeholder="e.g. Purok 3, near Barangay Hall"
            value={location}
            onChange={(e) => {
              setError('');
              setLocation(e.target.value);
            }}
          />
        </label>

        <div className="f" style={{ marginTop: 14, fontSize: 13, fontWeight: 600 }}>
          Interactive map &amp; GPS pin (optional)
          <CalauanMap
            pin={pin}
            focusBrgy={brgy}
            interactive
            onChange={setPin}
            height={230}
          />
        </div>

        <label className="f">
          Photo attachment (optional, max 2 MB)
          <input
            ref={fileInputRef}
            className="input"
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
          />
        </label>
        {photo ? (
          <div className="photo-preview">
            <img src={photo} alt="Report attachment preview" />
            <button
              type="button"
              className="btn ghost sm"
              style={{ marginTop: 8 }}
              onClick={handleRemovePhoto}
            >
              Remove photo
            </button>
          </div>
        ) : null}

        <label className="f">
          Details
          <textarea
            className="input"
            name="details"
            maxLength={300}
            placeholder="Describe the problem (when, what happened)"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
        </label>

        {error ? (
          <div className="err" role="alert">
            {error}
          </div>
        ) : null}

        <div className="row" style={{ marginTop: 22, justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn ghost"
            disabled={submitting}
            onClick={cancelNewReport}
          >
            Cancel
          </button>
          <button className="btn" disabled={submitting}>
            {submitting
              ? existing
                ? 'Saving...'
                : 'Sending...'
              : existing
                ? 'Save changes'
                : 'Send report'}
          </button>
        </div>
      </form>
    </div>
  );
}
