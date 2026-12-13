import { PlaceInput } from "./place-input";

type Defaults = Partial<Record<"name" | "dob" | "tob" | "place" | "lat" | "lon" | "tz", string>>;

export function BirthFields({ prefix = "", legend = "Birth details", defaults = {} }: { prefix?: string; legend?: string; defaults?: Defaults }) {
  const f = (n: string) => `${prefix}${n}`;
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="h2 mb-3">{legend}</legend>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={f("name")}>Full name</label>
        <input className="input" id={f("name")} name={f("name")} required maxLength={80} defaultValue={defaults.name} />
      </div>
      <div>
        <label className="label" htmlFor={f("dob")}>Date of birth</label>
        <input className="input" id={f("dob")} name={f("dob")} type="date" min="1900-01-01" max="2100-12-31" required defaultValue={defaults.dob} />
      </div>
      <div>
        <label className="label" htmlFor={f("tob")}>Time of birth</label>
        <input className="input" id={f("tob")} name={f("tob")} type="time" required defaultValue={defaults.tob} />
        <p className="mt-1 text-xs text-muted">Local time at the place of birth. Use 12:00 if unknown.</p>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor={f("place")}>Place of birth</label>
        <PlaceInput
          prefix={prefix}
          defaultValue={defaults.place ? { place: defaults.place, lat: defaults.lat ?? "", lon: defaults.lon ?? "", tz: defaults.tz ?? "" } : undefined}
        />
      </div>
    </fieldset>
  );
}
