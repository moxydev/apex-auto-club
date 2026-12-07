"use client";

import { useState } from "react";

export function NewsletterForm({ source = "homepage" }: { source?: string }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<{ status: "idle" | "loading" | "ok" | "error"; msg?: string }>({ status: "idle" });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const website = (new FormData(e.currentTarget).get("website") as string) || "";
    setState({ status: "loading" });
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, consent, website, source }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setState({ status: "ok", msg: data.message || "You're on the list." });
      setEmail("");
      setConsent(false);
    } else setState({ status: "error", msg: data.error || "Something went wrong. Please try again." });
  }

  if (state.status === "ok") {
    return (
      <p className="border border-gold/40 bg-gold/10 px-5 py-4 text-sm text-gold-light" role="status">
        {state.msg}
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="w-full">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor={`nl-${source}`} className="sr-only">
          Email address
        </label>
        <input
          id={`nl-${source}`}
          type="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input flex-1"
        />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <button className="btn-gold" disabled={state.status === "loading"}>
          {state.status === "loading" ? "Joining…" : "Join the club"}
        </button>
      </div>
      <label className="mt-3 flex items-start gap-3 text-xs text-white/60">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#C9A45C]" />
        <span>
          I&apos;d like to receive emails about new competitions, winners and offers. Unsubscribe any time. See our{" "}
          <a href="/privacy" className="text-gold underline">
            privacy policy
          </a>
          .
        </span>
      </label>
      {state.status === "error" && (
        <p className="field-error" role="alert">
          {state.msg}
        </p>
      )}
    </form>
  );
}
