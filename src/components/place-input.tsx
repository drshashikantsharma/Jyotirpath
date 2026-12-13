"use client";
import { useEffect, useRef, useState } from "react";
import { dicts, type Locale } from "@/lib/i18n";

type Place = { id: number; label: string; lat: number; lon: number; tz: string };

/** Birth-place autocomplete. Writes the chosen place's coordinates and timezone into hidden inputs. */
export function PlaceInput({ prefix = "", required = true, defaultValue, locale = "en" }: { prefix?: string; required?: boolean; defaultValue?: { place: string; lat: string; lon: string; tz: string }; locale?: Locale }) {
  const t = dicts[locale].birth;
  const [text, setText] = useState(defaultValue?.place ?? "");
  const [picked, setPicked] = useState<Place | null>(
    defaultValue?.lat ? { id: 0, label: defaultValue.place, lat: Number(defaultValue.lat), lon: Number(defaultValue.lon), tz: defaultValue.tz } : null,
  );
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (picked && picked.label === text) return;
    if (text.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/places?q=${encodeURIComponent(text)}`, { signal: ctl.signal });
        setResults(await r.json());
        setOpen(true);
      } catch {}
    }, 200);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [text, picked]);

  useEffect(() => {
    input.current?.setCustomValidity(required && !picked ? t.pickPlace : "");
  }, [picked, required, t.pickPlace]);

  return (
    <div className="relative">
      <input
        ref={input}
        className="input"
        id={`${prefix}place`}
        name={`${prefix}place`}
        value={text}
        autoComplete="off"
        placeholder={t.placeHint}
        required={required}
        onChange={(e) => {
          setText(e.target.value);
          setPicked(null);
        }}
        onFocus={() => results.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      <input type="hidden" name={`${prefix}lat`} value={picked?.lat ?? ""} />
      <input type="hidden" name={`${prefix}lon`} value={picked?.lon ?? ""} />
      <input type="hidden" name={`${prefix}tz`} value={picked?.tz ?? ""} />
      {open && results.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-line bg-card shadow-lg">
          {results.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-paper"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setPicked(p);
                  setText(p.label);
                  setOpen(false);
                }}
              >
                {p.label} <span className="text-xs text-muted">{p.lat.toFixed(2)}, {p.lon.toFixed(2)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {picked && <p className="mt-1 text-xs text-muted">{picked.lat.toFixed(3)}, {picked.lon.toFixed(3)} · {picked.tz}</p>}
    </div>
  );
}
