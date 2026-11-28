export function BarangayChecklist({ schedules, selected, onChange }) {
  const toggle = (id) => {
    onChange(
      selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id]
    );
  };

  return (
    <div>
      <label className="f">Assigned barangays ({selected.length})</label>
      <div className="days">
        {schedules.map((b) => (
          <label key={b.id} className="opt">
            <input
              type="checkbox"
              checked={selected.includes(b.id)}
              onChange={() => toggle(b.id)}
            />
            <span>{b.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
