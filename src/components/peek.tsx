"use client";

import { useEffect, useRef } from "react";

const REACH = 3.2;

/** The eyes of the logo, looking over the address field and following the pointer. */
export function Peek({ className }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const pupils = useRef<SVGGElement>(null);
  useEffect(() => {
    if (!matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const look = (event: PointerEvent) => {
      const box = svg.current?.getBoundingClientRect();
      if (!box?.width || !pupils.current) return;
      const x = event.clientX - (box.left + box.width / 2);
      const y = event.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(x, y) || 1;
      const reach = Math.min(1, distance / 200) * REACH;
      pupils.current.style.transform = `translate(${(x / distance) * reach}px, ${(y / distance) * reach}px)`;
    };
    addEventListener("pointermove", look, { passive: true });
    return () => removeEventListener("pointermove", look);
  }, []);
  return (
    <svg ref={svg} viewBox="0 0 44 14" className={className} aria-hidden="true">
      <path fill="var(--primary)" d="M1 14a10 13 0 0 1 20 0zM23 14a10 13 0 0 1 20 0z" />
      <g ref={pupils} fill="var(--background)" className="transition-transform duration-150 ease-out">
        <circle cx="11" cy="9" r="3.4" />
        <circle cx="33" cy="9" r="3.4" />
      </g>
    </svg>
  );
}
