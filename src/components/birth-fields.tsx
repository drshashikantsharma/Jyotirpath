export function BirthFields() {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="h2 mb-3">Birth details</legend>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="name">Full name</label>
        <input className="input" id="name" name="name" required maxLength={80} autoComplete="name" />
      </div>
      <div>
        <label className="label" htmlFor="dob">Date of birth</label>
        <input className="input" id="dob" name="dob" type="date" required />
      </div>
      <div>
        <label className="label" htmlFor="tob">Time of birth</label>
        <input className="input" id="tob" name="tob" type="time" required />
        <p className="mt-1 text-xs text-muted">As exact as you can. Use 12:00 if unknown and say so below.</p>
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="place">Place of birth</label>
        <input className="input" id="place" name="place" required placeholder="City, State, Country" maxLength={120} />
      </div>
    </fieldset>
  );
}
