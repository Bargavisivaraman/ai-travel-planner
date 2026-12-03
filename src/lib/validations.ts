import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const tripSchema = z.object({
  title: z.string().min(2, "Title is required").max(120),
  description: z.string().max(2000).optional().nullable(),
  coverImage: z.string().url().optional().or(z.literal("")).nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
  budget: z.coerce.number().min(0).default(0),
  currency: z.string().min(1).max(8).default("USD"),
  travelers: z.coerce.number().int().min(1).max(50).default(1),
  status: z.enum(["PLANNING", "BOOKED", "COMPLETED"]).default("PLANNING"),
  isPublic: z.boolean().default(false),
});

// Shape of AI-generated itinerary days. Generated content (from the OpenAI
// API or the save action's caller) is untrusted, so unknown fields are
// normalized instead of crashing: bad activity types fall back to OTHER,
// bad costs to 0, and activities without a title are dropped.
const generatedActivitySchema = z.object({
  time: z.string().max(40).catch(""),
  title: z.string().max(300).catch(""),
  description: z.string().max(2000).catch(""),
  location: z.string().max(300).catch(""),
  type: z
    .enum(["SIGHTSEEING", "FOOD", "TRANSPORT", "HOTEL", "FLIGHT", "RELAX", "OTHER"])
    .catch("OTHER"),
  cost: z.coerce.number().min(0).max(1_000_000).catch(0),
});

export const generatedDaySchema = z.object({
  dayNumber: z.coerce.number().int().min(1).catch(1),
  city: z.string().max(200).catch(""),
  summary: z.string().max(2000).catch(""),
  activities: z
    .array(generatedActivitySchema)
    .max(20)
    .catch([])
    .transform((acts) => acts.filter((a) => a.title.trim().length > 0)),
});

export const generatedDaysSchema = z.array(generatedDaySchema).min(1).max(31);

/** Opaque share identifiers: a UUID shareToken or a legacy cuid shareSlug.
 * Empty, short or odd-charactered values are rejected before they reach the
 * database, so a trip whose shareToken is NULL can never be matched. */
export const shareTokenSchema = z
  .string()
  .trim()
  .min(16, "Invalid share token")
  .max(64, "Invalid share token")
  .regex(/^[A-Za-z0-9-]+$/, "Invalid share token");

export const generateSchema = z.object({
  destination: z.string().min(2, "Destination is required").max(120),
  days: z.coerce.number().int().min(1).max(21),
  interests: z.string().max(300).optional().default(""),
  pace: z.enum(["relaxed", "balanced", "packed"]).default("balanced"),
  budgetLevel: z.enum(["budget", "mid", "luxury"]).default("mid"),
});

export type GenerateInput = z.infer<typeof generateSchema>;
