import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/** A modal that closes on Escape, a click on its backdrop, or navigation. */
export default function Dialog({ open, onClose, children, ...props }) {
  const dialog = useRef(null);
  const latestOnClose = useRef(onClose);
  latestOnClose.current = onClose;
  const { pathname } = useLocation();

  useEffect(() => {
    if (open) dialog.current.showModal();
    else dialog.current.close();
  }, [open]);

  useEffect(() => latestOnClose.current(), [pathname]);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      {...props}
    >
      {children}
    </dialog>
  );
}
