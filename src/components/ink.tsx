/** Worn edges of the ink, used by `blood.css` as `filter: url(#ink-…)`. */
const INKS = [
  { id: "ink-poster", frequency: "0.025 0.0325", seed: 3, scale: 2.4 },
  { id: "ink-1", frequency: "0.055 0.085", seed: 7, scale: 3.6 },
  { id: "ink-2", frequency: "0.055 0.085", seed: 19, scale: 3.6 },
];

export function InkFilters() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      {INKS.map(({ id, frequency, seed, scale }) => (
        <filter key={id} id={id} x="-8%" y="-25%" width="116%" height="150%" colorInterpolationFilters="sRGB">
          <feTurbulence
            type="fractalNoise"
            baseFrequency={frequency}
            numOctaves={2}
            seed={seed}
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale={scale}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      ))}
    </svg>
  );
}
