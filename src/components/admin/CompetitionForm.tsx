"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { saveCompetition, type CompState } from "@/app/admin/competitions/actions";
import { FormMessage } from "@/components/forms/Field";
import { slugify } from "@/lib/format";
import type { Spec } from "@/lib/types";

export interface CompFormValues {
  id?: string;
  title: string;
  slug: string;
  make: string;
  model: string;
  year: number;
  bodyStyle: string;
  accent: string;
  description: string;
  specs: Spec[];
  prizeValue: number; // pounds
  cashAlternative: number | null;
  entryPrice: number;
  maxEntries: number;
  maxPerPerson: number;
  opensAt: string; // ISO
  closesAt: string;
  status: string;
  isFeatured: boolean;
  isDemo: boolean;
  question: string;
  answerOptions: string[];
  correctIndex: number | null;
  drawMethodSummary: string;
}

const toLocal = (iso: string) => {
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
};
const toIso = (local: string) => (local ? new Date(local).toISOString() : "");

export function CompetitionForm({ v }: { v: CompFormValues }) {
  const [state, action, pending] = useActionState(saveCompetition, {} as CompState);
  const [title, setTitle] = useState(v.title);
  const [slug, setSlug] = useState(v.slug);
  const [slugTouched, setSlugTouched] = useState(!!v.id);
  const [specs, setSpecs] = useState<Spec[]>(v.specs.length ? v.specs : [{ label: "Engine", value: "" }, { label: "Power", value: "" }, { label: "0–62 mph", value: "" }]);
  const [answers, setAnswers] = useState<string[]>(v.answerOptions.length ? v.answerOptions : ["", "", ""]);
  const [question, setQuestion] = useState(v.question);
  const [correct, setCorrect] = useState<number | null>(v.correctIndex);
  const [opens, setOpens] = useState(toLocal(v.opensAt));
  const [closes, setCloses] = useState(toLocal(v.closesAt));
  const e = state.errors || {};
  const topRef = useRef<HTMLDivElement>(null);

  // Scroll to the message after every save so success/errors are always seen.
  useEffect(() => {
    if (state.ok || state.errors) topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [state]);

  // Submit without React's automatic form reset, so typed values are never lost.
  function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    startTransition(() => action(fd));
  }

  const LABELS: Record<string, string> = {
    title: "Title", slug: "URL slug", make: "Make", model: "Model", year: "Year", accent: "Accent colour",
    prizeValue: "Prize value", cashAlternative: "Cash alternative", entryPrice: "Entry price",
    maxEntries: "Maximum entries", maxPerPerson: "Max entries per person", opensAt: "Opens", closesAt: "Closes",
    answerOptions: "Answers", question: "Question", description: "Description", drawMethodSummary: "Winner selection method",
  };
  const problems = Object.entries(e).filter(([k]) => k !== "form");

  const text = (name: keyof CompFormValues, label: string, opts: { type?: string; step?: string; def?: string | number | null; hint?: string } = {}) => (
    <div>
      <label className="label" htmlFor={`cf-${name}`}>{label}</label>
      <input id={`cf-${name}`} name={name} type={opts.type || "text"} step={opts.step} defaultValue={(opts.def ?? (v[name] as string | number | null)) ?? ""} className="input" aria-invalid={!!e[name]} />
      {opts.hint && !e[name] && <p className="mt-1 text-xs text-white/40">{opts.hint}</p>}
      {e[name] && <p className="field-error">{e[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-8" noValidate>
      <div ref={topRef} className="scroll-mt-28" />
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <input type="hidden" name="specs" value={JSON.stringify(specs.filter((s) => s.label && s.value))} />
      <input type="hidden" name="answerOptions" value={JSON.stringify(question ? answers.filter(Boolean) : [])} />
      <input type="hidden" name="correctIndex" value={question && correct != null ? correct : ""} />
      <input type="hidden" name="opensAtIso" value={toIso(opens)} />
      <input type="hidden" name="closesAtIso" value={toIso(closes)} />
      <FormMessage state={state.ok ? { ok: true, message: "Saved ✓ — your changes are live in the database." } : state} />
      {problems.length > 0 && (
        <div className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200" role="alert">
          <p className="font-semibold">Not saved — please fix:</p>
          <ul className="mt-1 list-disc pl-5">
            {problems.map(([k, msg]) => (
              <li key={k}>{LABELS[k.split(".")[0]] ?? (k.startsWith("specs") ? "Specifications" : k)}: {msg}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="card space-y-5 p-6">
        <h2 className="text-2xl font-semibold">Vehicle</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="label" htmlFor="cf-title">Title</label>
            <input id="cf-title" name="title" value={title} onChange={(ev) => { setTitle(ev.target.value); if (!slugTouched) setSlug(slugify(ev.target.value)); }} className="input" />
            {e.title && <p className="field-error">{e.title}</p>}
          </div>
          <div>
            <label className="label" htmlFor="cf-slug">URL slug</label>
            <input id="cf-slug" name="slug" value={slug} onChange={(ev) => { setSlug(slugify(ev.target.value)); setSlugTouched(true); }} className="input font-mono" />
            <p className="mt-1 text-xs text-white/40">/competitions/{slug || "…"}</p>
            {e.slug && <p className="field-error">{e.slug}</p>}
          </div>
          {text("make", "Make")}
          {text("model", "Model / variant")}
          {text("year", "Year", { type: "number" })}
          <div>
            <label className="label" htmlFor="cf-bodyStyle">Body style (for placeholder artwork)</label>
            <select id="cf-bodyStyle" name="bodyStyle" defaultValue={v.bodyStyle} className="input">
              {["coupe", "hatch", "saloon", "suv", "supercar"].map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="cf-accent">Accent colour</label>
            <input id="cf-accent" name="accent" type="color" defaultValue={v.accent} className="h-12 w-full border border-white/15 bg-ink" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="cf-description">Description</label>
          <textarea id="cf-description" name="description" rows={5} defaultValue={v.description} className="input" />
        </div>
        <div>
          <p className="label">Specifications</p>
          <div className="space-y-2">
            {specs.map((s, i) => (
              <div key={i} className="flex gap-2">
                <input aria-label="Spec label" value={s.label} onChange={(ev) => setSpecs(specs.map((x, k) => (k === i ? { ...x, label: ev.target.value } : x)))} placeholder="Label" className="input w-1/3" />
                <input aria-label="Spec value" value={s.value} onChange={(ev) => setSpecs(specs.map((x, k) => (k === i ? { ...x, value: ev.target.value } : x)))} placeholder="Value" className="input flex-1" />
                <button type="button" onClick={() => setSpecs(specs.filter((_, k) => k !== i))} className="px-3 text-white/50 hover:text-red-300" aria-label="Remove spec">✕</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setSpecs([...specs, { label: "", value: "" }])} className="mt-2 text-sm text-gold underline">+ Add specification</button>
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="text-2xl font-semibold">Prize, pricing & limits</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {text("prizeValue", "Prize value (£)", { type: "number", step: "1" })}
          {text("cashAlternative", "Cash alternative (£, optional)", { type: "number", step: "1" })}
          {text("entryPrice", "Entry price (£)", { type: "number", step: "0.01", hint: "Set 0 for free-only" })}
          {text("maxEntries", "Maximum entries", { type: "number" })}
          {text("maxPerPerson", "Max entries per person", { type: "number" })}
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="text-2xl font-semibold">Dates & status</h2>
        {v.status === "draft" && (
          <p className="border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
            This competition is a <strong>draft</strong> and is hidden from the public. Set Status to <strong>live</strong> and save to publish it.
          </p>
        )}
        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <label className="label" htmlFor="cf-opens">Opens (your local time)</label>
            <input id="cf-opens" type="datetime-local" value={opens} onChange={(ev) => setOpens(ev.target.value)} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="cf-closes">Latest closing date (closes earlier if sold out)</label>
            <input id="cf-closes" type="datetime-local" value={closes} onChange={(ev) => setCloses(ev.target.value)} className="input" />
            {e.closesAt && <p className="field-error">{e.closesAt}</p>}
          </div>
          <div>
            <label className="label" htmlFor="cf-status">Status</label>
            <select id="cf-status" name="status" defaultValue={v.status} className="input">
              {["draft", "scheduled", "live", "sold_out", "closed", "drawn", "cancelled"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="isFeatured" defaultChecked={v.isFeatured} className="accent-[#C9A45C]" /> Feature on homepage</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="isDemo" defaultChecked={v.isDemo} className="accent-[#C9A45C]" /> Demonstration data (labelled on site, blocked in live mode)</label>
        </div>
        <div>
          <label className="label" htmlFor="cf-drawMethodSummary">Winner selection method (shown publicly)</label>
          <textarea id="cf-drawMethodSummary" name="drawMethodSummary" rows={2} defaultValue={v.drawMethodSummary} className="input" placeholder="e.g. Selected live on Facebook using [approved method], observed by [independent party]." />
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="text-2xl font-semibold">Qualifying question</h2>
        <p className="text-sm text-white/50">Only shown to customers when the entry model in Settings is <em>skill based</em>. A simple multiple-choice question does not by itself make a competition lawful — have it reviewed.</p>
        <div>
          <label className="label" htmlFor="cf-question">Question (leave blank for none)</label>
          <input id="cf-question" name="question" value={question} onChange={(ev) => setQuestion(ev.target.value)} className="input" />
        </div>
        {question && (
          <div className="space-y-2">
            <p className="label">Answers — select the correct one</p>
            {answers.map((a, i) => (
              <div key={i} className="flex items-center gap-3">
                <input type="radio" name="correctRadio" checked={correct === i} onChange={() => setCorrect(i)} aria-label={`Answer ${i + 1} is correct`} className="accent-[#C9A45C]" />
                <input value={a} onChange={(ev) => setAnswers(answers.map((x, k) => (k === i ? ev.target.value : x)))} className="input flex-1" placeholder={`Answer ${i + 1}`} />
                {answers.length > 2 && <button type="button" onClick={() => { setAnswers(answers.filter((_, k) => k !== i)); if (correct === i) setCorrect(null); }} className="px-2 text-white/50" aria-label="Remove answer">✕</button>}
              </div>
            ))}
            {answers.length < 6 && <button type="button" onClick={() => setAnswers([...answers, ""])} className="text-sm text-gold underline">+ Add answer</button>}
            {e.answerOptions && <p className="field-error">{e.answerOptions}</p>}
          </div>
        )}
      </section>

      <button className="btn-gold" disabled={pending}>{pending ? "Saving…" : v.id ? "Save changes" : "Create competition"}</button>
    </form>
  );
}
