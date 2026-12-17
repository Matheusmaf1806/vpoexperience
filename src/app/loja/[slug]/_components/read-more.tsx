"use client";

import { useId, useState, type ReactNode } from "react";

/** Mostra o começo do texto, com "Ver mais" e "Ver menos". */
export function ReadMore({ children, height = 220 }: { children: ReactNode; height?: number }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <div id={id} className={`relative ${open ? "" : "overflow-hidden"}`} style={open ? undefined : { maxHeight: height }}>
        {children}
        {!open && <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#f6f4f1] to-transparent" />}
      </div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={id} className="vpo-link mt-4 text-[15px] font-medium text-ink">
        {open ? "Ver menos" : "Ver mais"}
      </button>
    </div>
  );
}
