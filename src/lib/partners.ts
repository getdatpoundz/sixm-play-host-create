import { z } from "zod";

// Shared by the public form and the admin list. Safe for the browser.
export const PARTNER_TYPES = {
  server_owner: { label: "Server owner", text: "You run a server or plan to move one to GTA VI." },
  rp_community: { label: "RP community", text: "You organise a roleplay community and its players." },
  developer: { label: "Developer", text: "You build scripts, networking or tools for server owners." },
  content_creator: { label: "Content creator", text: "You make videos or stream and want to follow the project." },
} as const;
export type PartnerType = keyof typeof PARTNER_TYPES;
export const PARTNER_TYPE_IDS = Object.keys(PARTNER_TYPES) as PartnerType[];
export const isPartnerType = (value: unknown): value is PartnerType =>
  typeof value === "string" && Object.hasOwn(PARTNER_TYPES, value);

export const PARTNER_STATUSES = { new: "New", contacted: "Contacted", accepted: "Accepted", declined: "Declined" } as const;
export type PartnerStatus = keyof typeof PARTNER_STATUSES;
export const PARTNER_STATUS_IDS = Object.keys(PARTNER_STATUSES) as PartnerStatus[];
export const isPartnerStatus = (value: unknown): value is PartnerStatus =>
  typeof value === "string" && Object.hasOwn(PARTNER_STATUSES, value);

export const PARTNER_PAGE_SIZE = 25;

const oneLine = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, `Keep this under ${max} characters.`).regex(/^[^\r\n]*$/, message);

/** Only web addresses are kept, so a stored link is always safe to open. */
const link = z
  .string()
  .trim()
  .max(280, "Keep the link under 280 characters.")
  .transform((value) => (value && !/^[a-z][a-z0-9+.-]*:/i.test(value) ? `https://${value}` : value))
  .refine((value) => {
    if (!value) return true;
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) && url.hostname.includes(".");
    } catch {
      return false;
    }
  }, "Enter a web address, such as discord.gg/yourserver.");

export const partnerSchema = z.strictObject({
  name: oneLine(100, "Enter your name."),
  email: z.string().trim().max(254).email("Enter a valid email address."),
  kind: z.enum(PARTNER_TYPE_IDS, { message: "Choose how you want to partner." }),
  community: oneLine(120, "Enter your community, project or channel."),
  link,
  message: z.string().trim().min(20, "Tell us a little more, at least 20 characters.").max(2000, "Keep the message under 2,000 characters."),
});
export type PartnerInput = z.input<typeof partnerSchema>;

export type PartnerInquiry = {
  id: string;
  name: string;
  email: string;
  kind: PartnerType;
  community: string;
  link: string | null;
  message: string;
  status: PartnerStatus;
  createdAt: string;
};
export type PartnerList = { items: PartnerInquiry[]; total: number; page: number };
