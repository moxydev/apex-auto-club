"use client";

import { useState } from "react";

/** datetime-local input that submits an ISO (UTC) value in a hidden field, so time zones are handled correctly. */
export function LocalDateTime({ name, label, defaultNow = false }: { name: string; label: string; defaultNow?: boolean }) {
  const init = defaultNow ? new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
  const [v, setV] = useState(init);
  return (
    <div>
      <label className="label" htmlFor={`ldt-${name}`}>{label}</label>
      <input id={`ldt-${name}`} type="datetime-local" value={v} onChange={(e) => setV(e.target.value)} className="input" />
      <input type="hidden" name={name} value={v ? new Date(v).toISOString() : ""} />
    </div>
  );
}
