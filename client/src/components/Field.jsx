// Wraps any input (passed as children) with a label on top, optional classes for UI and an optional hint below.
function Field({ label, hint, className = "", children }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="hint block">{hint}</span>}
    </label>
  );
}

export default Field;
