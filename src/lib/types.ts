export type CompetitionStatus =
  | "draft"
  | "scheduled"
  | "live"
  | "sold_out"
  | "closed"
  | "drawn"
  | "cancelled";

export type BodyStyle = "coupe" | "hatch" | "saloon" | "suv" | "supercar";

export interface Spec {
  label: string;
  value: string;
}

export interface CompetitionImage {
  url: string;
  alt: string;
}

export interface Competition {
  id: string;
  slug: string;
  title: string;
  make: string;
  model: string;
  year: number;
  specs: Spec[];
  description: string;
  prizeValue: number; // pence
  cashAlternative: number | null;
  entryPrice: number; // pence
  maxEntries: number;
  maxPerPerson: number;
  entriesSold: number;
  opensAt: string;
  closesAt: string;
  status: CompetitionStatus;
  isFeatured: boolean;
  isDemo: boolean;
  question: string | null;
  answerOptions: string[] | null;
  drawMethodSummary: string | null;
  accent: string;
  bodyStyle: BodyStyle;
  images: CompetitionImage[];
}

export type EntryModel = "paid_with_free_route" | "skill_based" | "free_only";

export interface SiteSettings {
  entryModel: EntryModel;
  paidEntriesEnabled: boolean;
  livePaymentsApproved: boolean;
  legalReviewConfirmedAt: string | null;
  legalReviewReference: string | null;
  wrongAnswerPolicy: "entry_ineligible" | "block_purchase";
  allowedRegions: string[];
  minAge: number;
  companyName: string;
  companyNumber: string;
  registeredAddress: string;
  contactEmail: string;
  contactPhone: string | null;
  freeEntryPostalAddress: string;
  promoBannerEnabled: boolean;
  promoBannerText: string | null;
  promoBannerLink: string | null;
}

export interface Winner {
  id: string;
  firstName: string;
  location: string | null;
  prizeTitle: string;
  drawDate: string | null;
  photoUrl: string | null;
  videoUrl: string | null;
  story: string | null;
  isDemo: boolean;
  competitionSlug: string | null;
}

export interface Testimonial {
  id: string;
  name: string;
  location: string | null;
  quote: string;
  rating: number | null;
}

export interface BasketItem {
  competitionId: string;
  slug: string;
  title: string;
  quantity: number;
  unitPrice: number; // pence — display only, server re-prices
  answerIndex: number | null;
}

export type Role = "customer" | "support" | "manager" | "owner";

export interface Profile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  date_of_birth: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  postcode: string | null;
  region: string | null;
  marketing_consent: boolean;
  role: Role;
  referral_code: string | null;
  is_blocked: boolean;
  created_at: string;
}
