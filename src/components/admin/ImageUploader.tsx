"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { addImage } from "@/app/admin/competitions/actions";

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export function ImageUploader({ competitionId, folder = "competitions" }: { competitionId: string; folder?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [alt, setAlt] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const sb = createClient();
    for (const file of Array.from(files)) {
      if (!TYPES.includes(file.type)) { setError(`${file.name}: use JPG, PNG, WebP or AVIF.`); continue; }
      if (file.size > MAX_BYTES) { setError(`${file.name}: max 8 MB.`); continue; }
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${folder}/${competitionId}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await sb.storage.from("media").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (upErr) { setError(upErr.message); continue; }
      const { data } = sb.storage.from("media").getPublicUrl(path);
      const r = await addImage(competitionId, data.publicUrl, alt || file.name.replace(/\.[^.]+$/, ""));
      if (r?.error) setError(r.error);
    }
    setBusy(false);
    setAlt("");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="label" htmlFor="img-alt">Alt text (describe the photo for screen readers)</label>
        <input id="img-alt" value={alt} onChange={(e) => setAlt(e.target.value)} className="input" placeholder="e.g. Front three-quarter view in Portimao Blue" />
      </div>
      <label className={`flex cursor-pointer flex-col items-center justify-center border border-dashed border-white/25 px-6 py-10 text-center text-sm text-white/60 hover:border-gold ${busy ? "opacity-50" : ""}`}>
        <span className="font-display text-lg uppercase tracking-wider text-white">{busy ? "Uploading…" : "Upload vehicle photographs"}</span>
        <span className="mt-1 text-xs">JPG, PNG, WebP · up to 8 MB each · multiple allowed</span>
        <input type="file" accept={TYPES.join(",")} multiple className="sr-only" disabled={busy} onChange={(e) => onFiles(e.target.files)} />
      </label>
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}
