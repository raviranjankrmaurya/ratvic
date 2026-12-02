import { z } from "zod";

/**
 * Shared validation schemas. The website, customer app, console and CRM all
 * validate with the same rules, and the Spring Boot API re-validates every
 * payload server-side — client validation is a convenience, never a control.
 */

const email = z.string().trim().min(1, "Work email is required").email("Enter a valid work email address");
const name = z
  .string()
  .trim()
  .min(2, "Please enter your full name")
  .max(120, "Name is too long");

export const contactSchema = z.object({
  name,
  email,
  company: z.string().trim().min(2, "Company name is required").max(160),
  role: z.string().trim().max(120).optional().or(z.literal("")),
  interest: z.enum(["ai-agents", "automation", "integration", "documents", "reconciliation", "governance", "other"], {
    errorMap: () => ({ message: "Select what you would like to discuss" }),
  }),
  message: z.string().trim().min(20, "Please add at least a sentence of context (20 characters)").max(2000, "Please keep this under 2000 characters"),
  consent: z.literal(true, { errorMap: () => ({ message: "We need your consent to respond to this enquiry" }) }),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const consultationSchema = z.object({
  name,
  email,
  company: z.string().trim().min(2, "Company name is required").max(160),
  role: z.string().trim().max(120).optional().or(z.literal("")),
  teamSize: z.enum(["1-50", "51-200", "201-1000", "1000+"], { errorMap: () => ({ message: "Select your organisation size" }) }),
  focus: z.enum(["invoice-reconciliation", "document-intelligence", "process-automation", "ai-agents", "integration", "governance"], {
    errorMap: () => ({ message: "Select the primary topic for the session" }),
  }),
  preferredDate: z.string().min(1, "Choose a preferred date"),
  preferredTime: z.enum(["09:30", "11:00", "14:00", "16:00"], { errorMap: () => ({ message: "Choose a preferred time (IST)" }) }),
  context: z.string().trim().min(20, "Tell us a little about the process you want to improve").max(2000),
  consent: z.literal(true, { errorMap: () => ({ message: "We need your consent to contact you" }) }),
});
export type ConsultationInput = z.infer<typeof consultationSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(8, "Password must be at least 8 characters"),
  remember: z.boolean().optional(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: name,
  email,
  organisationName: z.string().trim().min(2, "Organisation name is required").max(160),
  password: z
    .string()
    .min(10, "Use at least 10 characters")
    .regex(/[A-Z]/, "Include an uppercase letter")
    .regex(/[a-z]/, "Include a lowercase letter")
    .regex(/[0-9]/, "Include a number"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const inviteSchema = z.object({
  email,
  role: z.enum(["OWNER", "ADMIN", "APPROVER", "ANALYST", "VIEWER"]),
});
export type InviteInput = z.infer<typeof inviteSchema>;

export const leadSchema = z.object({
  companyName: z.string().trim().min(2, "Company is required").max(160),
  contactName: name,
  email,
  phone: z.string().trim().max(24).optional().or(z.literal("")),
  source: z.enum(["INBOUND", "OUTBOUND", "REFERRAL", "EVENT", "WEBSITE"]),
  estimatedValue: z.coerce.number().min(0).max(1_000_000_000).optional(),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});
export type LeadInput = z.infer<typeof leadSchema>;

export const campaignSchema = z.object({
  name: z.string().trim().min(3, "Campaign name is required").max(160),
  subject: z.string().trim().min(3, "Subject line is required").max(200),
  preheader: z.string().trim().max(200).optional().or(z.literal("")),
  segmentId: z.string().min(1, "Choose an audience segment"),
  templateId: z.string().min(1, "Choose a template"),
  scheduleAt: z.string().optional(),
});
export type CampaignInput = z.infer<typeof campaignSchema>;

export const approvalDecisionSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  comment: z.string().trim().max(1000).optional(),
});
export type ApprovalDecisionInput = z.infer<typeof approvalDecisionSchema>;

export const toleranceSchema = z.object({
  priceTolerancePct: z.coerce.number().min(0).max(25),
  quantityToleranceUnits: z.coerce.number().int().min(0).max(1000),
  requireReceipt: z.boolean(),
  requireSecondApproverAbove: z.coerce.number().min(0),
});
export type ToleranceInput = z.infer<typeof toleranceSchema>;
