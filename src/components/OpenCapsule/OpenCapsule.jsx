import { createPortal } from "react-dom";
import "./OpenCapsule.css";

export default function OpenCapsule({ capsule, children }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <span ref={capsule} className="neue-postcard-capsule" aria-hidden="true">
      <svg viewBox="0 0 12 12">
        <path d="M6 1.5v9M1.5 6h9" />
      </svg>
      {children}
    </span>,
    document.body
  );
}
