"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { adminCtx } from "@/lib/admin";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Sb = Awaited<ReturnType<typeof adminCtx>>["sb"];



async function log(sb: Sb, draw: any, actor: { id: string; email: string }, action: string, details: Record<string, unknown> = {}) {
  const { error } = await sb.from("draw_audit_log").insert({ draw_id: draw.id, competition_id: draw.competition_id, action, details, actor_id: actor.id, actor_email: actor.email });
  if (error) throw new Error(`Audit log write failed: ${error.message}`);
}

async function load(sb: Sb, competitionId: string) {
  const { data } = await sb.from("draws").select("*").eq("competition_id", competitionId).maybeSingle();
  return data;
}

function go(id: string, q: string): never {
  revalidatePath(`/admin/draws/${id}`);
  redirect(`/admin/draws/${id}?${q}`);
}

function requireStep(draw: any, expected: string, id: string) {
  if (!draw || draw.status !== expected) go(id, `error=${encodeURIComponent(`This step requires the draw to be at "${expected.replace(/_/g, " ")}".`)}`);
}

export async function confirmClosure(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("competitionId"));
  const { data: comp } = await sb.from("competitions").select("*").eq("id", id).single();
  if (!comp) go(id, "error=Competition+not+found");
  const closed = new Date(comp.closes_at) <= new Date() || comp.entries_sold >= comp.max_entries;
  if (!closed) go(id, "error=The+competition+has+not+reached+its+closing+time+or+entry+cap.");
  if (comp.is_demo) go(id, "error=Demonstration+competitions+cannot+be+drawn.");

  let draw = await load(sb, id);
  if (!draw) {
    const { data, error } = await sb.from("draws").insert({ competition_id: id }).select("*").single();
    if (error) go(id, `error=${encodeURIComponent(error.message)}`);
    draw = data;
  }
  requireStep(draw, "pending", id);
  const { count } = await sb.from("entries").select("id", { count: "exact", head: true }).eq("competition_id", id);
  await sb.from("competitions").update({ status: "closed" }).eq("id", id).in("status", ["live", "sold_out", "scheduled"]);
  await sb.from("draws").update({ status: "closure_confirmed", closure_confirmed_at: new Date().toISOString(), total_entries: count ?? 0 }).eq("id", draw.id);
  await log(sb, draw, profile, "closure_confirmed", { total_entries: count ?? 0, closes_at: comp.closes_at, entries_sold: comp.entries_sold });
  go(id, "msg=Closure+confirmed");
}

export async function verifyEligibility(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("competitionId"));
  const draw = await load(sb, id);
  requireStep(draw, "closure_confirmed", id);
  if (fd.get("confirm") !== "on") go(id, "error=Tick+the+confirmation+box.");
  const notes = String(fd.get("notes") || "").slice(0, 3000);
  const { count: eligible } = await sb.from("entries").select("id", { count: "exact", head: true }).eq("competition_id", id).eq("is_eligible", true);
  const { count: total } = await sb.from("entries").select("id", { count: "exact", head: true }).eq("competition_id", id);
  await sb.from("draws").update({ status: "eligibility_verified", eligible_entries: eligible ?? 0, total_entries: total ?? 0, eligibility_notes: notes, eligibility_verified_at: new Date().toISOString() }).eq("id", draw.id);
  await log(sb, draw, profile, "eligibility_verified", { eligible_entries: eligible ?? 0, total_entries: total ?? 0, notes });
  go(id, "msg=Eligibility+verified");
}

export async function recordMethod(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("competitionId"));
  const draw = await load(sb, id);
  requireStep(draw, "eligibility_verified", id);
  const method = String(fd.get("method") || "").trim().slice(0, 200);
  const details = String(fd.get("methodDetails") || "").trim().slice(0, 3000);
  const observer = String(fd.get("observer") || "").trim().slice(0, 200);
  const scheduled = String(fd.get("scheduledIso") || "");
  const stream = String(fd.get("liveStreamUrl") || "").trim().slice(0, 500);
  if (!method || !details) go(id, "error=Method+and+details+are+required.");
  if (stream && !/^https:\/\//.test(stream)) go(id, "error=Live+stream+URL+must+start+with+https://");
  await sb.from("draws").update({ status: "method_recorded", method, method_details: details, independent_observer: observer || null, draw_scheduled_at: scheduled || null, live_stream_url: stream || null }).eq("id", draw.id);
  await log(sb, draw, profile, "method_recorded", { method, details, observer, scheduled, stream });
  go(id, "msg=Method+recorded");
}

export async function recordWinner(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("competitionId"));
  const draw = await load(sb, id);
  requireStep(draw, "method_recorded", id);
  const n = Number(fd.get("entryNumber"));
  const drawnAt = String(fd.get("drawnAtIso") || "");
  const evidence = String(fd.get("evidenceUrl") || "").trim().slice(0, 500);
  if (!Number.isInteger(n) || n < 1) go(id, "error=Enter+the+winning+entry+number.");
  if (!drawnAt) go(id, "error=Enter+the+date+and+time+of+the+draw.");
  if (evidence && !/^https:\/\//.test(evidence)) go(id, "error=Evidence+URL+must+start+with+https://");
  const { data: entry } = await sb.from("entries").select("id, is_eligible, ineligible_reason, user_id").eq("competition_id", id).eq("entry_number", n).maybeSingle();
  if (!entry) go(id, `error=${encodeURIComponent(`Entry #${n} does not exist in this competition.`)}`);
  if (!entry.is_eligible) {
    await log(sb, draw, profile, "selected_entry_ineligible", { entry_number: n, reason: entry.ineligible_reason });
    go(id, `error=${encodeURIComponent(`Entry #${n} is not eligible (${entry.ineligible_reason}). This has been logged. Follow your terms for a redraw.`)}`);
  }
  await sb.from("draws").update({ status: "winner_recorded", winning_entry_number: n, winning_entry_id: entry.id, drawn_at: new Date(drawnAt).toISOString(), evidence_url: evidence || null }).eq("id", draw.id);
  await log(sb, draw, profile, "winner_recorded", { entry_number: n, entry_id: entry.id, drawn_at: drawnAt, evidence });
  go(id, "msg=Winning+entry+recorded.+Verify+the+winner's+eligibility+and+consent+before+publishing.");
}

export async function publishResult(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("competitionId"));
  const draw = await load(sb, id);
  requireStep(draw, "winner_recorded", id);
  if (fd.get("confirm") !== "on") go(id, "error=Tick+the+confirmation+box.");
  const now = new Date().toISOString();
  await sb.from("draws").update({ status: "published", published_at: now }).eq("id", draw.id);
  await sb.from("competitions").update({ status: "drawn" }).eq("id", id);

  // Create an UNPUBLISHED winner record for the admin to complete (consent, photo, story).
  const { data: comp } = await sb.from("competitions").select("title").eq("id", id).single();
  const { data: entry } = await sb.from("entries").select("user_id").eq("id", draw.winning_entry_id).single();
  const { data: p } = entry?.user_id ? await sb.from("profiles").select("first_name, city").eq("id", entry.user_id).maybeSingle() : { data: null };
  await sb.from("winners").insert({
    competition_id: id,
    draw_id: draw.id,
    entry_id: draw.winning_entry_id,
    user_id: entry?.user_id ?? null,
    first_name: p?.first_name || "Winner",
    location: p?.city ?? null,
    prize_title: comp?.title ?? "Prize",
    draw_date: now.slice(0, 10),
    published: false,
  });
  await log(sb, draw, profile, "result_published", { winning_entry_number: draw.winning_entry_number });
  go(id, "msg=Result+published.+Complete+the+winner+announcement+in+Winners+once+consent+is+recorded.");
}

export async function addNote(fd: FormData) {
  const { sb, profile } = await adminCtx("manager");
  const id = String(fd.get("competitionId"));
  const draw = await load(sb, id);
  if (!draw) go(id, "error=Start+the+draw+record+first.");
  const note = String(fd.get("note") || "").trim().slice(0, 2000);
  if (!note) go(id, "error=Note+is+empty.");
  await log(sb, draw, profile, "note_added", { note });
  go(id, "msg=Note+added+to+audit+log");
}

