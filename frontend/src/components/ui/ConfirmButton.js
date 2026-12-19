import { useState } from "react";

/**
 * A button for something that cannot be undone. The first press asks; its
 * children, if any, explain what will happen.
 */
export default function ConfirmButton({
  label,
  confirmLabel = "Confirm delete",
  keepLabel = "Keep",
  disabled,
  onConfirm,
  children,
}) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button
        type="button"
        className="text-button danger"
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    );
  return (
    <>
      {children}
      <span className="confirm-actions">
        <button
          type="button"
          className="text-button danger"
          disabled={disabled}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          className="text-button"
          onClick={() => setAsking(false)}
        >
          {keepLabel}
        </button>
      </span>
    </>
  );
}
