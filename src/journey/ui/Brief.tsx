"use client";

import { useState } from "react";

type Labels = Record<
  "name" | "what" | "hint" | "budget" | "send" | "note" | "subject" | "sent",
  string
>;

/** Writes the first email with the reader. Nothing is sent from this page. */
export default function Brief({ email, labels: l }: { email: string; labels: Labels }) {
  const [sent, setSent] = useState(false);

  return (
    <form
      className="brief"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        const body = [
          get("what"),
          get("budget") && `${l.budget}: ${get("budget")}`,
          get("name"),
        ]
          .filter(Boolean)
          .join("\r\n\r\n");
        window.location.href = `mailto:${email}?subject=${encodeURIComponent(l.subject)}&body=${encodeURIComponent(body)}`;
        setSent(true);
      }}
    >
      <label>
        {l.what}
        <textarea name="what" rows={4} required placeholder={l.hint} />
      </label>
      <div className="pair">
        <label>
          {l.name}
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          {l.budget}
          <input name="budget" autoComplete="off" />
        </label>
      </div>
      <button type="submit" className="btn">
        {l.send}
      </button>
      <p role="status">{sent ? l.sent : l.note}</p>
    </form>
  );
}
