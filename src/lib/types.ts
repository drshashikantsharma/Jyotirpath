export type BirthDetails = {
  name: string;
  dob: string; // YYYY-MM-DD
  tob: string; // HH:mm, local time at birth place
  place: string;
  lat?: number;
  lon?: number;
  tz?: string; // IANA zone, e.g. Asia/Kolkata
};

export type ServiceKind = "call" | "chat";

export type Service = {
  id: string;
  title: string;
  titleHi?: string;
  minutes: number;
  pricePaise: number;
  kind: ServiceKind;
  active: boolean;
};

/** Weekly availability in astrologer's timezone (IST). day: 0=Sun..6=Sat */
export type AvailabilityWindow = { day: number; start: string; end: string };

export type Settings = {
  astrologerName: string;
  astrologerBio: string;
  astrologerBioHi?: string;
  astrologerPhotoUrl: string;
  languages: string;
  experienceYears: number;
  meetingLink: string; // default link for call slots (e.g. Google Meet)
  questionPricePaise: number;
  questionSlaHours: number;
  slotStepMinutes: number;
  minNoticeHours: number;
  bookingHorizonDays: number;
  bufferMinutes: number;
  availability: AvailabilityWindow[];
  blockedDates: string[]; // YYYY-MM-DD (IST)
  services: Service[];
};

export type PaymentStatus = "pending" | "paid" | "refunded" | "expired";

export type User = {
  id: string;
  phone: string; // E.164-ish, e.g. +919876543210
  name?: string;
  createdAt: string;
};

export type Booking = {
  id: string;
  userId: string;
  serviceId: string;
  serviceTitle: string;
  kind: ServiceKind;
  startUtc: string; // ISO
  endUtc: string; // ISO
  pricePaise: number;
  birth: BirthDetails;
  concern: string;
  status: PaymentStatus | "completed" | "cancelled";
  paymentOrderId?: string;
  paymentId?: string;
  meetingLink?: string;
  astrologerNotes?: string;
  changeRequest?: { kind: "reschedule" | "cancel"; message: string; at: string };
  createdAt: string;
};

export type Question = {
  id: string;
  userId: string;
  birth: BirthDetails;
  question: string;
  pricePaise: number;
  status: PaymentStatus | "answered";
  paymentOrderId?: string;
  paymentId?: string;
  answer?: string;
  answeredAt?: string;
  answeredBy?: string;
  createdAt: string;
};

export type Otp = { phone: string; codeHash: string; expiresAt: string; attempts: number };

export type WeeklyRashifal = { weekOf: string; texts: string[]; updatedAt: string };

export type DB = {
  rashifal?: WeeklyRashifal;
  settings: Settings;
  users: User[];
  bookings: Booking[];
  questions: Question[];
  otps: Otp[];
};
