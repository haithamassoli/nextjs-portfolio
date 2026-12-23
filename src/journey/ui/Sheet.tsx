"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** A project over the scene. Its address is real, so Back closes it. */
export default function Sheet({
  close,
  children,
}: {
  close: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    // React removes the dialog without closing it, so hand focus back here.
    const from = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    return () => {
      d.close();
      from?.focus({ preventScroll: true });
    };
  }, []);

  const shut = () => router.back();

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="detail-title"
      onCancel={(e) => {
        e.preventDefault();
        shut();
      }}
      onClick={(e) => e.target === e.currentTarget && shut()}
    >
      <div className="sheet-in">
        <button type="button" className="sheet-close" onClick={shut}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
          {close}
        </button>
        {children}
      </div>
    </dialog>
  );
}
