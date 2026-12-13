import "server-only";
import { signOf } from "./constants";
import { siderealPositions } from "./ephemeris";

/** Classical results of the Moon's transit counted from one's natal Moon sign (house 1..12). */
export const MOON_TRANSIT: { tone: "good" | "mixed" | "careful"; text: string }[] = [
  { tone: "good", text: "Comfortable, emotionally open day. Good for family time and rest." },
  { tone: "careful", text: "Watch spending and choose words carefully with family." },
  { tone: "good", text: "Effort pays off. A good day to start tasks and take initiative." },
  { tone: "careful", text: "Restless mood at home. Avoid arguments and long travel." },
  { tone: "mixed", text: "Mind is busy with plans or children. Avoid speculation." },
  { tone: "good", text: "Obstacles give way. Good for clearing debts, health routines and competition." },
  { tone: "good", text: "Harmony with partner and friends. Good for meetings and agreements." },
  { tone: "careful", text: "Chandrashtama: keep the day light. Avoid new ventures and risky decisions." },
  { tone: "mixed", text: "Progress may be slow. Favourable for prayer, study and elders' advice." },
  { tone: "good", text: "Work moves forward and effort is noticed." },
  { tone: "good", text: "Gains and good news. Wishes are more likely to come through." },
  { tone: "careful", text: "Expenses and tiredness. Rest well and postpone major purchases." },
];

/** Moon's sidereal sign now, and when it next changes (scan in 30-min steps, then bisect). */
export function moonSignNow(now: Date): { sign: number; until: Date } {
  const sign = signOf(siderealPositions(now).Moon.lon);
  let lo = now.getTime();
  let hi = lo;
  for (let i = 0; i < 6 * 24 * 2; i++) {
    hi = lo + 30 * 60_000;
    if (signOf(siderealPositions(new Date(hi)).Moon.lon) !== sign) break;
    lo = hi;
  }
  while (hi - lo > 60_000) {
    const mid = (lo + hi) / 2;
    if (signOf(siderealPositions(new Date(mid)).Moon.lon) === sign) lo = mid;
    else hi = mid;
  }
  return { sign, until: new Date(hi) };
}

export const transitHouse = (natalMoonSign: number, transitSign: number) => ((transitSign - natalMoonSign + 12) % 12) + 1;
