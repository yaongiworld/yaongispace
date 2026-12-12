"use client";

import { useFormStatus } from "react-dom";

/**
 * The button that finishes a Letter — 봉하기 or 고쳐 봉하기.
 *
 * It goes quiet while the seal is in flight. Before this it stayed live, and
 * on a slow phone a second and third tap each sealed another copy: one
 * anniversary letter arrived five times. The server refuses a repeat too
 * (`sealLetter`); this is the half you can see, so the tap that did nothing
 * visible is not tried again.
 */
export function SealButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="flex items-center justify-center px-6 py-4 text-base text-clay-ink transition-transform active:scale-[0.98] disabled:opacity-60 disabled:active:scale-100"
      style={{
        background: "var(--color-clay-rose)",
        borderRadius: "var(--radius-clay-pill)",
        boxShadow: "var(--shadow-clay-lift)",
      }}
    >
      {pending ? "봉하는 중…" : label}
    </button>
  );
}
