import { useId } from 'react';

export function Toggle({ label, checked, onChange, disabled = false, hint }) {
  const id = useId();
  return (
    <label className={`toggle ${disabled ? 'is-disabled' : ''}`} htmlFor={id}>
      <span className="toggle__text">
        <span>{label}</span>
        {hint && <kbd>{hint}</kbd>}
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="toggle__track" aria-hidden="true" />
    </label>
  );
}
