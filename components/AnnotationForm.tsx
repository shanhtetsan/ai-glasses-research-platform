"use client";

import { useState } from "react";

interface Props {
  turnId: string;
  initialOutcome: string | null;
  initialCategory: string | null;
  initialContributingFactor: string | null;
  initialNotes: string | null;
}

const OUTCOME_OPTIONS = ["success", "partial", "failure", "unclear"];

export function AnnotationForm({
  turnId,
  initialOutcome,
  initialCategory,
  initialContributingFactor,
  initialNotes,
}: Props) {
  const [outcome, setOutcome] = useState(initialOutcome ?? "");
  const [category, setCategory] = useState(initialCategory ?? "");
  const [contributingFactor, setContributingFactor] = useState(
    initialContributingFactor ?? ""
  );
  const [notes, setNotes] = useState(initialNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/turns/${turnId}/annotate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          outcome: outcome || null,
          category: category || null,
          contributing_factor: contributingFactor || null,
          notes: notes || null,
        }),
      });
      if (res.ok) setSavedAt(Date.now());
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded border border-border bg-bg-inset p-3 text-xs">
      <div className="flex gap-2">
        <select
          value={outcome}
          onChange={(e) => setOutcome(e.target.value)}
          className="flex-1"
        >
          <option value="">outcome…</option>
          {OUTCOME_OPTIONS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <input
          placeholder="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="flex-1"
        />
      </div>
      <input
        placeholder="contributing factor"
        value={contributingFactor}
        onChange={(e) => setContributingFactor(e.target.value)}
      />
      <textarea
        placeholder="notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={2}
      />
      <div className="flex items-center gap-2">
        <button
          onClick={save}
          disabled={saving}
          className="self-start rounded bg-accent px-3 py-1 text-xs font-medium text-white hover:bg-accent/90"
        >
          Save annotation
        </button>
        {savedAt && (
          <span className="mono text-fg-dim">
            saved {new Date(savedAt).toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
}
