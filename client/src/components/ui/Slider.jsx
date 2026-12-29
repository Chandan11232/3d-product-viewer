import { useId } from 'react';

export function Slider({ label, value, onChange, min = 0, max = 1, step = 0.01, disabled = false }) {
  const id = useId();
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <div className={`field slider ${disabled ? 'is-disabled' : ''}`}>
      <label htmlFor={id} className="field__label">
        {label}
        <output htmlFor={id}>{value.toFixed(2)}</output>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ '--fill': `${percent}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
