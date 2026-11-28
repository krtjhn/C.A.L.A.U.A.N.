import { useEffect, useState } from 'react';
import { Modal } from '../../components/Modal';
import { DAYS_SHORT, WEEK_ORDER } from '../../constants';
import { useApp } from '../../context/AppContext';
import { findSchedule } from '../../utils/format';

export function EditScheduleModal() {
  const { schedules, editingScheduleId, closeScheduleModal, saveSchedule } = useApp();
  const barangay = editingScheduleId ? findSchedule(schedules, editingScheduleId) : null;

  const [days, setDays] = useState([]);
  const [time, setTime] = useState('06:00');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError('');
    if (barangay) {
      setDays(barangay.days);
      setTime(barangay.time);
    }
  }, [editingScheduleId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!barangay) return null;

  const toggleDay = (d) => {
    setDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await saveSchedule(barangay.id, { days, time });
      if (res && !res.ok) {
        setError(res.error);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Edit schedule · ${barangay.name}`} onClose={closeScheduleModal}>
      <form onSubmit={handleSubmit}>
        <label className="f">Collection days</label>
        <div className="days">
          {WEEK_ORDER.map((d) => (
            <label key={d} className="opt">
              <input
                type="checkbox"
                name="day"
                value={d}
                checked={days.includes(d)}
                onChange={() => toggleDay(d)}
              />
              <span>{DAYS_SHORT[d]}</span>
            </label>
          ))}
        </div>
        {days.length === 0 ? (
          <p className="muted small" style={{ marginTop: 8 }}>
            No days selected — this barangay will show &ldquo;No schedule&rdquo;.
          </p>
        ) : null}

        <label className="f">
          Time
          <input
            className="input"
            type="time"
            name="time"
            required
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </label>

        {error ? (
          <div className="err" role="alert">
            {error}
          </div>
        ) : null}

        <div className="row" style={{ marginTop: 20, justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn ghost sm"
            disabled={saving}
            onClick={closeScheduleModal}
          >
            Cancel
          </button>
          <button className="btn sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
