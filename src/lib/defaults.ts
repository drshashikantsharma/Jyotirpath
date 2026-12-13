import type { Settings } from "./types";

export const DEFAULT_SETTINGS: Settings = {
  astrologerName: "Your Astrologer",
  astrologerBio:
    "Vedic astrologer. Consultations cover career, marriage, health timing and remedies, read from your birth chart.",
  astrologerPhotoUrl: "",
  languages: "Hindi, English",
  experienceYears: 10,
  meetingLink: "",
  questionPricePaise: 501_00,
  questionSlaHours: 48,
  slotStepMinutes: 30,
  minNoticeHours: 3,
  bookingHorizonDays: 21,
  bufferMinutes: 10,
  availability: [1, 2, 3, 4, 5, 6].flatMap((day) => [
    { day, start: "10:00", end: "13:00" },
    { day, start: "17:00", end: "20:00" },
  ]),
  blockedDates: [],
  services: [
    { id: "call-15", title: "Quick call (15 min)", minutes: 15, pricePaise: 1100_00, kind: "call", active: true },
    { id: "call-30", title: "Full chart reading (30 min)", minutes: 30, pricePaise: 2100_00, kind: "call", active: true },
    { id: "chat-30", title: "Live chat (30 min)", minutes: 30, pricePaise: 1500_00, kind: "chat", active: true },
  ],
};
