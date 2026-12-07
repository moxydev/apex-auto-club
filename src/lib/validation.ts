import { z } from "zod";

const regions = ["england", "wales", "scotland", "northern_ireland", "other"] as const;

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name").max(60),
  lastName: z.string().trim().min(1, "Enter your last name").max(60),
  email: emailSchema,
  password: z
    .string()
    .min(10, "Use at least 10 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Include a letter")
    .regex(/[0-9]/, "Include a number"),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth"),
  region: z.enum(regions, { error: "Select where you live" }),
  marketingConsent: z.boolean().default(false),
  acceptTerms: z.literal(true, { error: "You must accept the terms and privacy policy" }),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password").max(128),
});

export const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone: z.string().trim().max(20).regex(/^[0-9 +()-]*$/, "Enter a valid phone number").optional().or(z.literal("")),
  addressLine1: z.string().trim().max(120).optional().or(z.literal("")),
  addressLine2: z.string().trim().max(120).optional().or(z.literal("")),
  city: z.string().trim().max(60).optional().or(z.literal("")),
  postcode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^([A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})?$/, "Enter a valid UK postcode")
    .optional()
    .or(z.literal("")),
  region: z.enum(regions),
  marketingConsent: z.boolean(),
});

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        competitionId: z.string().uuid(),
        quantity: z.number().int().min(1).max(500),
        answerIndex: z.number().int().min(0).max(10).nullable(),
      }),
    )
    .min(1, "Your basket is empty")
    .max(20),
  billing: z.object({
    fullName: z.string().trim().min(2, "Enter your full name").max(120),
    addressLine1: z.string().trim().min(2, "Enter your address").max(120),
    addressLine2: z.string().trim().max(120).optional().or(z.literal("")),
    city: z.string().trim().min(2, "Enter your town or city").max(60),
    postcode: z.string().trim().toUpperCase().regex(/^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/, "Enter a valid UK postcode"),
    phone: z.string().trim().max(20).optional().or(z.literal("")),
  }),
  discountCode: z.string().trim().toUpperCase().max(32).optional().or(z.literal("")),
  acceptTerms: z.literal(true, { error: "You must accept the competition terms" }),
  confirmAge: z.literal(true, { error: "You must confirm you meet the age requirement" }),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: emailSchema,
  subject: z.string().trim().min(2, "Enter a subject").max(150),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
  website: z.string().max(0).optional(), // honeypot
});

export const newsletterSchema = z.object({
  email: emailSchema,
  consent: z.literal(true, { error: "Please tick to confirm you want to receive emails" }),
  website: z.string().max(0).optional(),
});

const specSchema = z.object({ label: z.string().trim().min(1).max(40), value: z.string().trim().min(1).max(80) });

export const competitionSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    slug: z.string().trim().regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and hyphens only").max(80),
    make: z.string().trim().min(1).max(60),
    model: z.string().trim().min(1).max(80),
    year: z.coerce.number().int().min(1900).max(2100),
    bodyStyle: z.enum(["coupe", "hatch", "saloon", "suv", "supercar"]),
    accent: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Hex colour, e.g. #C9A45C"),
    description: z.string().trim().max(5000),
    specs: z.array(specSchema).max(16),
    prizeValue: z.coerce.number().min(0),
    cashAlternative: z.coerce.number().min(0).optional().nullable(),
    entryPrice: z.coerce.number().min(0).max(1000),
    maxEntries: z.coerce.number().int().min(1).max(10_000_000),
    maxPerPerson: z.coerce.number().int().min(1).max(100_000),
    opensAt: z.string().min(1),
    closesAt: z.string().min(1),
    status: z.enum(["draft", "scheduled", "live", "sold_out", "closed", "drawn", "cancelled"]),
    isFeatured: z.boolean(),
    isDemo: z.boolean(),
    question: z.string().trim().max(300).optional().or(z.literal("")),
    answerOptions: z.array(z.string().trim().min(1).max(120)).max(6),
    correctIndex: z.coerce.number().int().min(0).max(5).optional().nullable(),
    drawMethodSummary: z.string().trim().max(1000).optional().or(z.literal("")),
  })
  .refine((v) => new Date(v.closesAt) > new Date(v.opensAt), { message: "Closing date must be after the opening date", path: ["closesAt"] })
  .refine((v) => v.status === "draft" || v.prizeValue > 0, { message: "Enter the prize value before making the competition public", path: ["prizeValue"] })
  .refine((v) => !v.question || (v.answerOptions.length >= 2 && v.correctIndex != null && v.correctIndex < v.answerOptions.length), {
    message: "A question needs at least two answers and a correct answer",
    path: ["answerOptions"],
  });

export function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const k = issue.path.join(".") || "form";
    if (!out[k]) out[k] = issue.message;
  }
  return out;
}
