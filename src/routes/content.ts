import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import type { AppEnv } from "../types";
import { getDb, schema } from "../db";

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
  const db = getDb(c.env.DB);
  const [row] = await db
    .select({ value: schema.siteSettings.value })
    .from(schema.siteSettings)
    .where(eq(schema.siteSettings.key, "help_center"))
    .limit(1);
  return c.json({ help: parseHelpSettings(row?.value) });
});

content.get("/tutorials", async (c) => {
  const db = getDb(c.env.DB);
  const results = await db
    .select({
      id: schema.tutorials.id,
      title: schema.tutorials.title,
      description: schema.tutorials.description,
      youtubeUrl: schema.tutorials.youtubeUrl,
      coverImage: schema.tutorials.coverImage,
      createdAt: schema.tutorials.createdAt,
    })
    .from(schema.tutorials)
    .orderBy(desc(schema.tutorials.id));
  return c.json({ tutorials: results });
});

content.get("/tutorials/:id{[0-9]+}", async (c) => {
  const id = Number.parseInt(c.req.param("id"), 10);
  const db = getDb(c.env.DB);
  const [row] = await db
    .select({
      id: schema.tutorials.id,
      title: schema.tutorials.title,
      description: schema.tutorials.description,
      youtubeUrl: schema.tutorials.youtubeUrl,
      coverImage: schema.tutorials.coverImage,
      createdAt: schema.tutorials.createdAt,
    })
    .from(schema.tutorials)
    .where(eq(schema.tutorials.id, id))
    .limit(1);
  if (!row) return c.json({ error: "Tutorial not found" }, 404);
  return c.json({ tutorial: row });
});

export default content;
