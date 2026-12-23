"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** A project over the scene. Its address is real, so Back closes it. */
export default function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const leaving = useRef(false);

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

  // Next leaves the tab's title alone when only a slot of the page changes.
  useEffect(() => {
    const was = document.title;
    document.title = title;
    return () => {
      document.title = was;
    };
  }, [title]);

  // A double click must not go back twice and leave the journey.
  const shut = () => {
    if (leaving.current) return;
    leaving.current = true;
    router.back();
  };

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
