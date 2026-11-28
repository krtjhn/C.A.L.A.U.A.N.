export function StatusChip({ status }) {
  const variant =
    status === 'Fixed' ? 'ok' : status === 'Being checked' ? 'warn' : '';
  return <span className={`chip${variant ? ` ${variant}` : ''}`}>{status}</span>;
}
