import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

export function AnnouncementForm({ editingAnnouncement = null, onDone = null }) {
  const { schedules, createAnnouncement, editAnnouncement } = useApp();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetBrgy, setTargetBrgy] = useState('all');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError('');
    if (editingAnnouncement) {
      setTitle(editingAnnouncement.title);
      setMessage(editingAnnouncement.message);
      setTargetBrgy(editingAnnouncement.targetBrgy || 'all');
    } else {
      setTitle('');
      setMessage('');
      setTargetBrgy('all');
    }
  }, [editingAnnouncement]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = editingAnnouncement
        ? await editAnnouncement(editingAnnouncement.id, { title, message, targetBrgy })
        : await createAnnouncement({ title, message, targetBrgy });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      if (editingAnnouncement) {
        if (onDone) onDone();
      } else {
        setTitle('');
        setMessage('');
        setTargetBrgy('all');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <label className="f" style={{ marginTop: 0 }}>
        Target Barangay
        <select
          className="input"
          name="targetBrgy"
          value={targetBrgy}
          onChange={(e) => setTargetBrgy(e.target.value)}
        >
          <option value="all">All Barangays</option>
          {schedules.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>

      <label className="f">
        Title
        <input
          className="input"
          name="title"
          required
          maxLength={60}
          placeholder="Title (e.g. No collection tomorrow)"
          value={title}
          onChange={(e) => {
            setError('');
            setTitle(e.target.value);
          }}
        />
      </label>

      <label className="f">
        Message
        <textarea
          className="input"
          name="message"
          required
          maxLength={300}
          placeholder="Type your announcement..."
          style={{ minHeight: 80 }}
          value={message}
          onChange={(e) => {
            setError('');
            setMessage(e.target.value);
          }}
        />
      </label>

      {error ? (
        <div className="err" role="alert">
          {error}
        </div>
      ) : null}

      <div className="btn-group" style={{ marginTop: 12 }}>
        {editingAnnouncement && onDone ? (
          <button
            type="button"
            className="btn ghost sm"
            disabled={submitting}
            onClick={onDone}
          >
            Cancel
          </button>
        ) : null}
        <button
          className="btn sm"
          disabled={submitting}
          style={{ padding: '10px 22px', fontSize: 14 }}
        >
          {submitting
            ? 'Saving...'
            : editingAnnouncement
              ? 'Save changes'
              : 'Post'}
        </button>
      </div>
    </form>
  );
}
