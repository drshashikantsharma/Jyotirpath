import { PlaceInput } from "./place-input";
import { dicts, type Locale } from "@/lib/i18n";

type Defaults = Partial<Record<"name" | "dob" | "tob" | "place" | "lat" | "lon" | "tz", string>>;

/** Plain (non-async) so it renders inside both server pages and client forms. */
export function BirthFields({ prefix = "", legend, defaults = {}, locale = "en" }: { prefix?: string; legend?: string; defaults?: Defaults; locale?: Locale }) {
  const t = dicts[locale].birth;
  const f = (n: string) => `${prefix}${n}`;
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="h2 mb-3">{legend ?? t.legend}</legend>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={f("name")}>{t.name}</label>
        <input className="input" id={f("name")} name={f("name")} required maxLength={80} defaultValue={defaults.name} />
      </div>
      <div>
        <label className="label" htmlFor={f("dob")}>{t.dob}</label>
        <input className="input" id={f("dob")} name={f("dob")} type="date" min="1900-01-01" max="2100-12-31" required defaultValue={defaults.dob} />
      </div>
      <div>
        <label className="label" htmlFor={f("tob")}>{t.tob}</label>
        <input className="input" id={f("tob")} name={f("tob")} type="time" required defaultValue={defaults.tob} />
        <p className="mt-1 text-xs text-muted">{t.tobHint}</p>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={f("place")}>{t.place}</label>
        <PlaceInput
          prefix={prefix}
          locale={locale}
          defaultValue={defaults.place ? { place: defaults.place, lat: defaults.lat ?? "", lon: defaults.lon ?? "", tz: defaults.tz ?? "" } : undefined}
        />
      </div>
    </fieldset>
  );
}
