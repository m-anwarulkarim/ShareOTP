import { Hono } from "hono";
import type { AppEnv, ContentMode } from "../types";
import { CONTENT_MODES, MAIL_CATEGORIES } from "../types";
import { hashPassword } from "../services/auth";
import rawMailRoutes from "./rawMails";
import { parseHelpSettings, type HelpSettings } from "./content";

const admin = new Hono<AppEnv>();

// ---------- 用户管理 ----------

admin.get("/users", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, username, role, allow_api_keys AS allowApiKeys, created_at AS createdAt FROM users ORDER BY id",
  ).all();
  return c.json({ users: results ?? [] });
});

admin.post("/users", async (c) => {
  const body = await c.req
    .json<{ username?: string; password?: string; role?: string; allowApiKeys?: boolean }>()
    .catch(() => null);
  if (!body?.username || !body?.password || body.password.length < 8) {
    return c.json({ error: "username and password (min 8 chars) required" }, 400);
  }
  const role = body.role === "admin" ? "admin" : "user";
  const allowApiKeys = role === "admin" || body.allowApiKeys ? 1 : 0;

  const passwordHash = await hashPassword(body.password);
  try {
    const result = await c.env.DB.prepare(
      "INSERT INTO users (username, password_hash, role, allow_api_keys) VALUES (?, ?, ?, ?)",
    )
      .bind(body.username, passwordHash, role, allowApiKeys)
      .run();
    return c.json(
      { id: result.meta.last_row_id, username: body.username, role, allowApiKeys },
      201,
    );
  } catch {
    return c.json({ error: "Username already exists" }, 409);
  }
});

admin.patch("/users/:id{[0-9]+}", async (c) => {
  const targetId = Number.parseInt(c.req.param("id"), 10);
  const body = await c.req.json<{ allowApiKeys?: boolean }>().catch(() => null);
  if (typeof body?.allowApiKeys !== "boolean") {
    return c.json({ error: "allowApiKeys (boolean) required" }, 400);
  }
  await c.env.DB.prepare("UPDATE users SET allow_api_keys = ? WHERE id = ?")
    .bind(body.allowApiKeys ? 1 : 0, targetId)
    .run();
  return c.json({ ok: true, allowApiKeys: body.allowApiKeys });
});

admin.delete("/users/:id{[0-9]+}", async (c) => {
  const targetId = Number.parseInt(c.req.param("id"), 10);
  if (targetId === c.get("user").id) {
    return c.json({ error: "Cannot delete yourself" }, 400);
  }
  await c.env.DB.prepare("DELETE FROM users WHERE id = ?").bind(targetId).run();
  return c.json({ ok: true });
});

// ---------- Grants 管理 ----------

admin.get("/grants", async (c) => {
  const userId = c.req.query("user_id");
  const stmt = userId
    ? c.env.DB.prepare(
        `SELECT g.id, g.user_id AS userId, u.username, g.address_pattern AS addressPattern,
                g.allowed_categories AS allowedCategories, g.allow_sensitive AS allowSensitive,
                g.content_mode AS contentMode, g.show_body AS showBody,
                g.created_at AS createdAt
         FROM grants g JOIN users u ON u.id = g.user_id
         WHERE g.user_id = ? ORDER BY g.id`,
      ).bind(Number.parseInt(userId, 10))
    : c.env.DB.prepare(
        `SELECT g.id, g.user_id AS userId, u.username, g.address_pattern AS addressPattern,
                g.allowed_categories AS allowedCategories, g.allow_sensitive AS allowSensitive,
                g.content_mode AS contentMode, g.show_body AS showBody,
                g.created_at AS createdAt
         FROM grants g JOIN users u ON u.id = g.user_id ORDER BY g.id`,
      );
  const { results } = await stmt.all();
  return c.json({ grants: results ?? [] });
});

admin.post("/grants", async (c) => {
  const body = await c.req
    .json<{
      userId?: number;
      addressPattern?: string;
      allowedCategories?: string[];
      allowSensitive?: boolean;
      contentMode?: string;
      showBody?: boolean;
    }>()
    .catch(() => null);

  if (!body?.userId || !body?.addressPattern || !Array.isArray(body.allowedCategories)) {
    return c.json({ error: "userId, addressPattern, allowedCategories required" }, 400);
  }

  // 分类白名单校验, 不接受未知分类
  const invalid = body.allowedCategories.filter(
    (cat) => !(MAIL_CATEGORIES as readonly string[]).includes(cat),
  );
  if (invalid.length > 0) {
    return c.json({ error: `Unknown categories: ${invalid.join(", ")}` }, 400);
  }

  const contentMode: ContentMode =
    body.contentMode && (CONTENT_MODES as readonly string[]).includes(body.contentMode)
      ? (body.contentMode as ContentMode)
      : "otp_and_link";

  const result = await c.env.DB.prepare(
    `INSERT INTO grants (user_id, address_pattern, allowed_categories, allow_sensitive, content_mode, show_body)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      body.userId,
      body.addressPattern,
      JSON.stringify(body.allowedCategories),
      body.allowSensitive ? 1 : 0,
      contentMode,
      body.showBody ? 1 : 0,
    )
    .run();

  return c.json({ id: result.meta.last_row_id }, 201);
});

admin.delete("/grants/:id{[0-9]+}", async (c) => {
  await c.env.DB.prepare("DELETE FROM grants WHERE id = ?")
    .bind(Number.parseInt(c.req.param("id"), 10))
    .run();
  return c.json({ ok: true });
});

// ---------- Help Center & Tutorials (Admin only) ----------

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

admin.put("/help", async (c) => {
  const body = await c.req.json<Partial<HelpSettings>>().catch(() => null);
  if (!body) {
    return c.json({ error: "Invalid JSON body" }, 400);
  }
  const messageLink = (body.messageLink ?? "").trim();
  if (messageLink && !isSafeHttpUrl(messageLink)) {
    return c.json({ error: "Direct message link must start with http:// or https://" }, 400);
  }

  const next = parseHelpSettings(
    JSON.stringify({
      phone: (body.phone ?? "").trim(),
      whatsapp: (body.whatsapp ?? "").trim(),
      whatsappMessage: (body.whatsappMessage ?? "").trim(),
      messageLink,
      messageLabel: (body.messageLabel ?? "").trim() || "Direct Message",
      email: (body.email ?? "").trim(),
      supportHours: (body.supportHours ?? "").trim(),
      note: (body.note ?? "").trim(),
    }),
  );

  await c.env.DB.prepare(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('help_center', ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP`,
  )
    .bind(JSON.stringify(next))
    .run();

  return c.json({ ok: true, help: next });
});

admin.post("/tutorials", async (c) => {
  const body = await c.req
    .json<{
      title?: string;
      description?: string;
      youtubeUrl?: string;
      coverImage?: string;
    }>()
    .catch(() => null);

  const title = body?.title?.trim() ?? "";
  const youtubeUrl = body?.youtubeUrl?.trim() ?? "";
  const coverImage = body?.coverImage?.trim() || null;
  const description = body?.description?.trim() || null;

  if (!title || !youtubeUrl) {
    return c.json({ error: "title and youtubeUrl are required" }, 400);
  }
  if (!isSafeHttpUrl(youtubeUrl)) {
    return c.json({ error: "youtubeUrl must be a valid http(s) URL" }, 400);
  }
  if (coverImage && !isSafeHttpUrl(coverImage)) {
    return c.json({ error: "coverImage must be a valid http(s) URL" }, 400);
  }

  const result = await c.env.DB.prepare(
    `INSERT INTO tutorials (title, description, youtube_url, cover_image)
     VALUES (?, ?, ?, ?)`,
  )
    .bind(title, description, youtubeUrl, coverImage)
    .run();

  return c.json({ id: result.meta.last_row_id }, 201);
});

admin.put("/tutorials/:id{[0-9]+}", async (c) => {
  const id = Number.parseInt(c.req.param("id"), 10);
  const body = await c.req
    .json<{
      title?: string;
      description?: string;
      youtubeUrl?: string;
      coverImage?: string;
    }>()
    .catch(() => null);

  const title = body?.title?.trim() ?? "";
  const youtubeUrl = body?.youtubeUrl?.trim() ?? "";
  const coverImage = body?.coverImage?.trim() || null;
  const description = body?.description?.trim() || null;

  if (!title || !youtubeUrl) {
    return c.json({ error: "title and youtubeUrl are required" }, 400);
  }
  if (!isSafeHttpUrl(youtubeUrl)) {
    return c.json({ error: "youtubeUrl must be a valid http(s) URL" }, 400);
  }
  if (coverImage && !isSafeHttpUrl(coverImage)) {
    return c.json({ error: "coverImage must be a valid http(s) URL" }, 400);
  }

  await c.env.DB.prepare(
    `UPDATE tutorials
     SET title = ?, description = ?, youtube_url = ?, cover_image = ?
     WHERE id = ?`,
  )
    .bind(title, description, youtubeUrl, coverImage, id)
    .run();

  return c.json({ ok: true });
});

admin.delete("/tutorials/:id{[0-9]+}", async (c) => {
  await c.env.DB.prepare("DELETE FROM tutorials WHERE id = ?")
    .bind(Number.parseInt(c.req.param("id"), 10))
    .run();
  return c.json({ ok: true });
});

// ---------- 原始邮件 (含被过滤 / LLM 失败的) ----------

admin.route("/raw-mails", rawMailRoutes);

export default admin;
