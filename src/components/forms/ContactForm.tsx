"use client";

import { useState } from "react";

export function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "loading" | "ok">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setStatus("loading");
    setErrors({});
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setStatus("ok");
    else {
      setErrors(data.fields || { form: data.error || "Something went wrong." });
      setStatus("idle");
    }
  }

  if (status === "ok")
    return (
      <div className="card p-8" role="status">
        <h3 className="text-2xl">Message received</h3>
        <p className="mt-2 text-white/70">Thank you — our team aims to reply within one working day.</p>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="card space-y-5 p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="c-name">Name</label>
          <input id="c-name" name="name" className="input" autoComplete="name" required aria-invalid={!!errors.name} />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>
        <div>
          <label className="label" htmlFor="c-email">Email</label>
          <input id="c-email" name="email" type="email" className="input" autoComplete="email" required aria-invalid={!!errors.email} />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="c-subject">Subject</label>
        <input id="c-subject" name="subject" className="input" required aria-invalid={!!errors.subject} />
        {errors.subject && <p className="field-error">{errors.subject}</p>}
      </div>
      <div>
        <label className="label" htmlFor="c-message">Message</label>
        <textarea id="c-message" name="message" rows={6} className="input" required aria-invalid={!!errors.message} />
        {errors.message && <p className="field-error">{errors.message}</p>}
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
      <button className="btn-gold w-full sm:w-auto" disabled={status === "loading"}>
        {status === "loading" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
