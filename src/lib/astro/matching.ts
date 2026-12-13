import { NAKSHATRAS, SIGN_LORD, nakOf, norm, signOf, type Planet } from "./constants";

/**
 * Ashtakoota (36-point) matching from the Moon positions of bride and groom.
 * Tables follow the commonly used North Indian scheme. Regional schools vary in Vashya,
 * Gana and Yoni scoring; adjust the tables below if the astrologer follows another.
 */

// Varna by moon sign: 3 Brahmin (water), 2 Kshatriya (fire), 1 Vaishya (earth), 0 Shudra (air)
const VARNA_RANK = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
const VARNA_NAMES = ["Shudra", "Vaishya", "Kshatriya", "Brahmin"];

// Vashya: 0 Chatushpada, 1 Manava, 2 Jalachara, 3 Vanachara, 4 Keeta
function vashyaOf(lon: number): number {
  const s = signOf(lon);
  const firstHalf = norm(lon) % 30 < 15;
  switch (s) {
    case 0: case 1: return 0;
    case 2: case 5: case 6: case 10: return 1;
    case 3: case 11: return 2;
    case 4: return 3;
    case 7: return 4;
    case 8: return firstHalf ? 1 : 0;
    case 9: return firstHalf ? 0 : 2;
  }
  return 1;
}
const VASHYA_NAMES = ["Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"];
const VASHYA_TABLE = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0.5, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

// Yoni animals by nakshatra
const YONI_NAMES = ["Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat", "Cow", "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion"];
const NAK_YONI = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
export const YONI_TABLE = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

// Natural planetary friendship: 2 friend, 1 neutral, 0 enemy
const REL: Record<string, Record<string, number>> = {
  Sun: { Moon: 2, Mars: 2, Jupiter: 2, Mercury: 1, Venus: 0, Saturn: 0 },
  Moon: { Sun: 2, Mercury: 2, Mars: 1, Jupiter: 1, Venus: 1, Saturn: 1 },
  Mars: { Sun: 2, Moon: 2, Jupiter: 2, Venus: 1, Saturn: 1, Mercury: 0 },
  Mercury: { Sun: 2, Venus: 2, Mars: 1, Jupiter: 1, Saturn: 1, Moon: 0 },
  Jupiter: { Sun: 2, Moon: 2, Mars: 2, Saturn: 1, Mercury: 0, Venus: 0 },
  Venus: { Mercury: 2, Saturn: 2, Mars: 1, Jupiter: 1, Sun: 0, Moon: 0 },
  Saturn: { Mercury: 2, Venus: 2, Jupiter: 1, Sun: 0, Moon: 0, Mars: 0 },
};
function maitriScore(a: Planet, b: Planet): number {
  if (a === b) return 5;
  const x = REL[a][b];
  const y = REL[b][a];
  const pair = [x, y].sort().join("");
  return ({ "22": 5, "12": 4, "11": 3, "02": 1, "01": 0.5, "00": 0 } as Record<string, number>)[pair];
}

// Gana: 0 Deva, 1 Manushya, 2 Rakshasa
export const NAK_GANA = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];
const GANA_NAMES = ["Deva", "Manushya", "Rakshasa"];
// rows = groom, cols = bride
const GANA_TABLE = [
  [6, 5, 1],
  [6, 6, 0],
  [1, 0, 6],
];

// Nadi: 0 Adi, 1 Madhya, 2 Antya — repeats every 6 nakshatras
export const nadiOf = (nak: number) => [0, 1, 2, 2, 1, 0][nak % 6];
const NADI_NAMES = ["Adi", "Madhya", "Antya"];

export type Koota = { name: string; max: number; score: number; bride: string; groom: string; note: string };

export function ashtakoota(brideMoon: number, groomMoon: number): { kootas: Koota[]; total: number } {
  const bs = signOf(brideMoon), gs = signOf(groomMoon);
  const bn = nakOf(brideMoon), gn = nakOf(groomMoon);

  const varna = VARNA_RANK[gs] >= VARNA_RANK[bs] ? 1 : 0;
  const vashya = VASHYA_TABLE[vashyaOf(groomMoon)][vashyaOf(brideMoon)];

  const taraOk = (from: number, to: number) => ![3, 5, 7].includes(((to - from + 27) % 27 + 1) % 9 || 9);
  const tara = (taraOk(bn, gn) ? 1.5 : 0) + (taraOk(gn, bn) ? 1.5 : 0);

  const yoni = YONI_TABLE[NAK_YONI[gn]][NAK_YONI[bn]];
  const maitri = maitriScore(SIGN_LORD[gs], SIGN_LORD[bs]);
  const gana = GANA_TABLE[NAK_GANA[gn]][NAK_GANA[bn]];

  const dist = ((gs - bs + 12) % 12) + 1; // groom's sign counted from bride's
  const badBhakoot = [2, 12, 6, 8, 5, 9].includes(dist);
  const bhakoot = badBhakoot ? 0 : 7;
  const nadi = nadiOf(bn) === nadiOf(gn) ? 0 : 8;

  const kootas: Koota[] = [
    { name: "Varna", max: 1, score: varna, bride: VARNA_NAMES[VARNA_RANK[bs]], groom: VARNA_NAMES[VARNA_RANK[gs]], note: "Temperament and work attitude" },
    { name: "Vashya", max: 2, score: vashya, bride: VASHYA_NAMES[vashyaOf(brideMoon)], groom: VASHYA_NAMES[vashyaOf(groomMoon)], note: "Mutual attraction and influence" },
    { name: "Tara", max: 3, score: tara, bride: NAKSHATRAS[bn], groom: NAKSHATRAS[gn], note: "Birth-star compatibility, wellbeing" },
    { name: "Yoni", max: 4, score: yoni, bride: YONI_NAMES[NAK_YONI[bn]], groom: YONI_NAMES[NAK_YONI[gn]], note: "Physical compatibility" },
    { name: "Graha Maitri", max: 5, score: maitri, bride: SIGN_LORD[bs], groom: SIGN_LORD[gs], note: "Friendship of Moon-sign lords" },
    { name: "Gana", max: 6, score: gana, bride: GANA_NAMES[NAK_GANA[bn]], groom: GANA_NAMES[NAK_GANA[gn]], note: "Nature and temperament" },
    { name: "Bhakoot", max: 7, score: bhakoot, bride: `Moon sign ${bs + 1}`, groom: `Moon sign ${gs + 1}`, note: badBhakoot ? `Signs are ${dist}/${14 - dist} apart (dosha)` : "Family welfare and prosperity" },
    { name: "Nadi", max: 8, score: nadi, bride: NADI_NAMES[nadiOf(bn)], groom: NADI_NAMES[nadiOf(gn)], note: nadi === 0 ? "Same Nadi (Nadi dosha)" : "Health and progeny" },
  ];
  return { kootas, total: kootas.reduce((s, k) => s + k.score, 0) };
}

export function verdict(total: number): string {
  if (total < 18) return "Below the traditional minimum of 18. Consult the astrologer before deciding.";
  if (total < 25) return "Acceptable match. Review doshas and the full charts.";
  if (total < 33) return "Good match.";
  return "Excellent match.";
}
