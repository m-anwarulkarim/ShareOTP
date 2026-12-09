import { Hono } from "hono";
import { asc, count, desc, eq, ne, or, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import type { AppEnv, ContentMode } from "../types";
import { CONTENT_MODES, MAIL_CATEGORIES } from "../types";
import { getDb, schema } from "../db";
import { hashPassword } from "../services/auth";
import rawMailRoutes from "./rawMails";
import { parseHelpSettings } from "./content";

const admin = new Hono<AppEnv>();

const safeHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      try {
        const u = new URL(val);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http(s) URL" },
  );

const createUserSchema = z.object({
  username: z.string().trim().min(1, "Username is required").max(80),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["admin", "user"]).optional().default("user"),
  allowApiKeys: z.boolean().optional().default(false),
});

const patchUserSchema = z.object({
  allowApiKeys: z.boolean(),
});

const createGrantSchema = z.object({
  userId: z.number().int().positive(),
  addressPattern: z.string().trim().min(1, "Address pattern is required"),
  allowedCategories: z
    .array(z.enum(MAIL_CATEGORIES))
    .min(1, "Select at least one category"),
  allowSensitive: z.boolean().optional().default(false),
  contentMode: z.enum(CONTENT_MODES).optional().default("otp_and_link"),
  showBody: z.boolean().optional().default(false),
});

const helpSchema = z.object({
  phone: z.string().trim().optional().default(""),
  whatsapp: z.string().trim().optional().default(""),
  whatsappMessage: z.string().trim().optional().default(""),
  messageLink: z.union([z.literal(""), safeHttpUrl]).optional().default(""),
  messageLabel: z.string().trim().optional().default("Direct Message"),
  email: z.string().trim().optional().default(""),
  supportHours: z.string().trim().optional().default(""),
  note: z.string().trim().optional().default(""),
});

const tutorialSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().max(1000).optional().nullable(),
  youtubeUrl: safeHttpUrl,
  coverImage: z.union([z.literal(""), safeHttpUrl]).optional().nullable(),
});

// ---------- Dashboard Stats ----------

admin.get("/stats", async (c) => {
  const db = getDb(c.env.DB);
  const [
    [totalMailsRow],
    [todayMailsRow],
    [totalUsersRow],
    [totalGrantsRow],
    [unprocessedRow],
    recentMails,
  ] = await Promise.all([
    db.select({ n: count() }).from(schema.codeMails),
    db
      .select({ n: count() })
      .from(schema.codeMails)
      .where(sql`${schema.codeMails.createdAt} >= date('now')`),
    db.select({ n: count() }).from(schema.users).where(eq(schema.users.role, "user")),
    db.select({ n: count() }).from(schema.grants),
    db
      .select({ n: count() })
      .from(schema.rawMails)
      .where(or(ne(schema.rawMails.status, "extracted"), isNull(schema.rawMails.status))),
    db
      .select({
        id: schema.codeMails.id,
        fromOrg: schema.codeMails.fromOrg,
        fromAddr: schema.codeMails.fromAddr,
        toAddr: schema.codeMails.toAddr,
        code: schema.codeMails.code,
        codeType: schema.codeMails.codeType,
        category: schema.codeMails.category,
        createdAt: schema.codeMails.createdAt,
      })
      .from(schema.codeMails)
      .orderBy(desc(schema.codeMails.id))
      .limit(6),
  ]);

  return c.json({
    stats: {
      totalMails: totalMailsRow?.n ?? 0,
      todayMails: todayMailsRow?.n ?? 0,
      totalUsers: totalUsersRow?.n ?? 0,
      totalGrants: totalGrantsRow?.n ?? 0,
      unprocessedCount: unprocessedRow?.n ?? 0,
    },
    recentMails,
  });
});

// ---------- Users ----------

admin.get("/users", async (c) => {
  const db = getDb(c.env.DB);
  const results = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      role: schema.users.role,
      allowApiKeys: schema.users.allowApiKeys,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .orderBy(asc(schema.users.id));
  return c.json({ users: results });
});

admin.post("/users", async (c) => {
  const parsed = createUserSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }
  const { username, password, role, allowApiKeys } = parsed.data;
  const passwordHash = await hashPassword(password);
  const allowFlag = role === "admin" || allowApiKeys ? 1 : 0;

  const db = getDb(c.env.DB);
  try {
    const [inserted] = await db
      .insert(schema.users)
      .values({ username, passwordHash, role, allowApiKeys: allowFlag })
      .returning({ id: schema.users.id });
    return c.json({ id: inserted?.id, username, role, allowApiKeys: allowFlag }, 201);
  } catch {
    return c.json({ error: "Username already exists" }, 409);
  }
});

admin.patch("/users/:id{[0-9]+}", async (c) => {
  const targetId = Number.parseInt(c.req.param("id"), 10);
  const parsed = patchUserSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }
  const db = getDb(c.env.DB);
  await db
    .update(schema.users)
    .set({ allowApiKeys: parsed.data.allowApiKeys ? 1 : 0 })
    .where(eq(schema.users.id, targetId));
  return c.json({ ok: true, allowApiKeys: parsed.data.allowApiKeys });
});

admin.delete("/users/:id{[0-9]+}", async (c) => {
  const targetId = Number.parseInt(c.req.param("id"), 10);
  if (targetId === c.get("user").id) {
    return c.json({ error: "Cannot delete yourself" }, 400);
  }
  const db = getDb(c.env.DB);
  await db.delete(schema.users).where(eq(schema.users.id, targetId));
  return c.json({ ok: true });
});

// ---------- Grants ----------

admin.get("/grants", async (c) => {
  const userId = c.req.query("user_id");
  const db = getDb(c.env.DB);
  const baseQuery = db
    .select({
      id: schema.grants.id,
      userId: schema.grants.userId,
      username: schema.users.username,
      addressPattern: schema.grants.addressPattern,
      allowedCategories: schema.grants.allowedCategories,
      allowSensitive: schema.grants.allowSensitive,
      contentMode: schema.grants.contentMode,
      showBody: schema.grants.showBody,
      createdAt: schema.grants.createdAt,
    })
    .from(schema.grants)
    .innerJoin(schema.users, eq(schema.users.id, schema.grants.userId));

  const results = userId
    ? await baseQuery
        .where(eq(schema.grants.userId, Number.parseInt(userId, 10)))
        .orderBy(asc(schema.grants.id))
    : await baseQuery.orderBy(asc(schema.grants.id));

  return c.json({ grants: results });
});

admin.post("/grants", async (c) => {
  const parsed = createGrantSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }
  const { userId, addressPattern, allowedCategories, allowSensitive, contentMode, showBody } =
    parsed.data;

  const db = getDb(c.env.DB);
  const [inserted] = await db
    .insert(schema.grants)
    .values({
      userId,
      addressPattern,
      allowedCategories: JSON.stringify(allowedCategories),
      allowSensitive: allowSensitive ? 1 : 0,
      contentMode: contentMode as ContentMode,
      showBody: showBody ? 1 : 0,
    })
    .returning({ id: schema.grants.id });

  return c.json({ id: inserted?.id }, 201);
});

admin.delete("/grants/:id{[0-9]+}", async (c) => {
  const db = getDb(c.env.DB);
  await db.delete(schema.grants).where(eq(schema.grants.id, Number.parseInt(c.req.param("id"), 10)));
  return c.json({ ok: true });
});

// ---------- Help Center & Tutorials ----------

admin.put("/help", async (c) => {
  const parsed = helpSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }

  const next = parseHelpSettings(JSON.stringify(parsed.data));
  const db = getDb(c.env.DB);
  await db
    .insert(schema.siteSettings)
    .values({
      key: "help_center",
      value: JSON.stringify(next),
    })
    .onConflictDoUpdate({
      target: schema.siteSettings.key,
      set: {
        value: JSON.stringify(next),
        updatedAt: sql`CURRENT_TIMESTAMP`,
      },
    });

  return c.json({ ok: true, help: next });
});

admin.post("/tutorials", async (c) => {
  const parsed = tutorialSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }

  const db = getDb(c.env.DB);
  const [inserted] = await db
    .insert(schema.tutorials)
    .values({
      title: parsed.data.title,
      description: parsed.data.description || null,
      youtubeUrl: parsed.data.youtubeUrl,
      coverImage: parsed.data.coverImage || null,
    })
    .returning({ id: schema.tutorials.id });

  return c.json({ id: inserted?.id }, 201);
});

admin.put("/tutorials/:id{[0-9]+}", async (c) => {
  const id = Number.parseInt(c.req.param("id"), 10);
  const parsed = tutorialSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }

  const db = getDb(c.env.DB);
  await db
    .update(schema.tutorials)
    .set({
      title: parsed.data.title,
      description: parsed.data.description || null,
      youtubeUrl: parsed.data.youtubeUrl,
      coverImage: parsed.data.coverImage || null,
    })
    .where(eq(schema.tutorials.id, id));

  return c.json({ ok: true });
});

admin.delete("/tutorials/:id{[0-9]+}", async (c) => {
  const db = getDb(c.env.DB);
  await db.delete(schema.tutorials).where(eq(schema.tutorials.id, Number.parseInt(c.req.param("id"), 10)));
  return c.json({ ok: true });
});

// ---------- Raw Mails ----------

admin.route("/raw-mails", rawMailRoutes);

export default admin;
