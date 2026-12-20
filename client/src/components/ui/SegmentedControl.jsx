// A row of buttons where one is selected (used for status, health and chart range).
//   <SegmentedControl value={x} options={['Open','Resolved']} onChange={setX} variant="status" />
// "options" can be plain strings or { value, label }.
export default function SegmentedControl({ value, options, onChange, variant = '', disabled = false, label }) {
  return (
    <div className={`segmented ${variant}`} role="group" aria-label={label}>
      {options.map((opt) => {
        const v = typeof opt === 'string' ? opt : opt.value;
        const text = typeof opt === 'string' ? opt : opt.label;
        return (
          <button key={v} type="button" data-v={v} aria-pressed={value === v} disabled={disabled} onClick={() => value !== v && onChange(v)}>
            {text}
          </button>
        );
      })}
    </div>
  );
}
