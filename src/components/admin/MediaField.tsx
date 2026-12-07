"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Uploads one image to Supabase Storage and stores its public URL in a hidden form field. */
export function MediaField({ name, label, defaultValue, folder }: { name: string; label: string; defaultValue?: string | null; folder: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > 8 * 1024 * 1024) return setErr("Image files up to 8 MB only.");
    setBusy(true);
    setErr(null);
    const sb = createClient();
    const path = `${folder}/${crypto.randomUUID()}.${f.name.split(".").pop()?.toLowerCase() || "jpg"}`;
    const { error } = await sb.storage.from("media").upload(path, f, { contentType: f.type });
    if (error) setErr(error.message);
    else setUrl(sb.storage.from("media").getPublicUrl(path).data.publicUrl);
    setBusy(false);
  }

  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img src={url} alt="" className="h-16 w-24 border border-white/10 object-cover" />}
        <label className="btn-outline cursor-pointer px-4 py-2 text-xs">
          {busy ? "Uploading…" : url ? "Replace" : "Upload"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {url && <button type="button" onClick={() => setUrl("")} className="text-xs text-white/50 hover:text-red-300">Remove</button>}
      </div>
      {err && <p className="field-error">{err}</p>}
    </div>
  );
}
