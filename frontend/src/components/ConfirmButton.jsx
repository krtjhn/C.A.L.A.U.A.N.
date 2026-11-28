import { useEffect, useState } from 'react';

export function ConfirmButton({
  label,
  confirmLabel = 'Confirm?',
  className = 'btn danger sm',
  disabled = false,
  onConfirm,
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 3500);
    return () => clearTimeout(timer);
  }, [confirming]);

  if (!confirming) {
    return (
      <button
        type="button"
        className={className}
        disabled={disabled || busy}
        onClick={() => setConfirming(true)}
      >
        {label}
      </button>
    );
  }

  return (
    <span className="btn-group">
      <button
        type="button"
        className="btn danger sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onConfirm();
          } finally {
            setBusy(false);
            setConfirming(false);
          }
        }}
      >
        {busy ? 'Wait...' : confirmLabel}
      </button>
      <button
        type="button"
        className="btn ghost sm"
        disabled={busy}
        onClick={() => setConfirming(false)}
      >
        No
      </button>
    </span>
  );
}
