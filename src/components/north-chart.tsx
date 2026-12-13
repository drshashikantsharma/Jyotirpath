import type { Planet } from "@/lib/astro/constants";
import { dicts, type Locale } from "@/lib/i18n";

/** North Indian (diamond) chart. Houses are fixed; signs rotate so the lagna sign sits in house 1 at the top. */
const ANCHORS: [number, number][] = [
  [200, 100], [100, 48], [48, 100], [100, 200], [48, 300], [100, 352],
  [200, 300], [300, 352], [352, 300], [300, 200], [352, 100], [300, 48],
];
const SIGN_POS: [number, number][] = [
  [200, 182], [100, 18], [18, 100], [182, 200], [18, 300], [100, 384],
  [200, 222], [300, 384], [382, 300], [218, 200], [382, 100], [300, 18],
];

export function NorthChart({ lagnaSign, placements, title, locale = "en" }: { lagnaSign: number; placements: { planet: Planet; sign: number; retro?: boolean }[]; title: string; locale?: Locale }) {
  const t = dicts[locale];
  return (
    <figure className="w-full max-w-sm">
      <svg lang={locale} viewBox="0 0 400 400" className="w-full" role="img" aria-label={title}>
        <rect x="1" y="1" width="398" height="398" fill="#fffdf8" stroke="#2e2a5c" strokeWidth="2" />
        <path d="M0 0 L400 400 M400 0 L0 400 M200 0 L400 200 L200 400 L0 200 Z" fill="none" stroke="#2e2a5c" strokeWidth="1.5" />
        {ANCHORS.map(([x, y], i) => {
          const sign = (lagnaSign + i) % 12;
          const here = placements.filter((p) => p.sign === sign);
          const [sx, sy] = SIGN_POS[i];
          return (
            <g key={i}>
              <text x={sx} y={sy} textAnchor="middle" dominantBaseline="middle" fontSize="13" fill="#c8661c">{sign + 1}</text>
              {i === 0 && <text x={x} y={y - 34} textAnchor="middle" fontSize="11" fill="#6b6478">{t.kundli.lagna}</text>}
              {here.map((p, j) => (
                <text
                  key={p.planet}
                  x={x + (here.length > 2 ? (j % 2 ? 20 : -20) : 0)}
                  y={y + (here.length > 2 ? Math.floor(j / 2) * 18 - 9 : j * 18 - (here.length - 1) * 9)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="15"
                  fontWeight="600"
                  fill="#1f1a2e"
                >
                  {t.planetAbbr[p.planet]}
                  {p.retro ? (locale === "hi" ? "(व)" : "ᴿ") : ""}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-center text-sm text-muted">{title}</figcaption>
    </figure>
  );
}
