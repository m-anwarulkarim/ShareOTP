import { Hono } from "hono";
import type { AppEnv } from "../types";

export interface HelpSettings {
  phone: string;
  whatsapp: string;
  whatsappMessage: string;
  messageLink: string;
  messageLabel: string;
  email: string;
  supportHours: string;
  note: string;
}

export const DEFAULT_HELP_SETTINGS: HelpSettings = {
  phone: "",
  whatsapp: "",
  whatsappMessage: "Hello, I need help with my ShareOTP account.",
  messageLink: "",
  messageLabel: "Direct Message",
  email: "",
  supportHours: "10:00 AM - 11:00 PM (Everyday)",
  note: "Contact us anytime if you need help getting your OTP or login link.",
};

export function parseHelpSettings(raw: string | null | undefined): HelpSettings {
  if (!raw) return { ...DEFAULT_HELP_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<HelpSettings>;
    return {
      phone: typeof parsed.phone === "string" ? parsed.phone : "",
      whatsapp: typeof parsed.whatsapp === "string" ? parsed.whatsapp : "",
      whatsappMessage:
        typeof parsed.whatsappMessage === "string"
          ? parsed.whatsappMessage
          : DEFAULT_HELP_SETTINGS.whatsappMessage,
      messageLink: typeof parsed.messageLink === "string" ? parsed.messageLink : "",
      messageLabel:
        typeof parsed.messageLabel === "string" && parsed.messageLabel.trim()
          ? parsed.messageLabel
          : DEFAULT_HELP_SETTINGS.messageLabel,
      email: typeof parsed.email === "string" ? parsed.email : "",
      supportHours:
        typeof parsed.supportHours === "string"
          ? parsed.supportHours
          : DEFAULT_HELP_SETTINGS.supportHours,
      note: typeof parsed.note === "string" ? parsed.note : DEFAULT_HELP_SETTINGS.note,
    };
  } catch {
    return { ...DEFAULT_HELP_SETTINGS };
  }
}

const content = new Hono<AppEnv>();

content.get("/help", async (c) => {
  const row = await c.env.DB.prepare("SELECT value FROM site_settings WHERE key = 'help_center' LIMIT 1")
    .first<{ value: string }>();
  return c.json({ help: parseHelpSettings(row?.value) });
});

content.get("/tutorials", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, title, description, youtube_url AS youtubeUrl, cover_image AS coverImage, created_at AS createdAt
     FROM tutorials
     ORDER BY id DESC`,
  ).all();
  return c.json({ tutorials: results ?? [] });
});

export default content;
