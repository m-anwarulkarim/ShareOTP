import { Hono } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import type { AppEnv } from "../types";
import { getDb, schema } from "../db";
import { hashPassword, signSession, verifyPassword } from "../services/auth";
import { SESSION_COOKIE, sessionAuth } from "../middleware/auth";

const auth = new Hono<AppEnv>();

const setupSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

auth.get("/setup", async (c) => {
  const db = getDb(c.env.DB);
  const [row] = await db.select({ n: count() }).from(schema.users);
  return c.json({ needed: (row?.n ?? 0) === 0 });
});

auth.post("/setup", async (c) => {
  const db = getDb(c.env.DB);
  const [existing] = await db.select({ n: count() }).from(schema.users);
  if ((existing?.n ?? 0) > 0) {
    return c.json({ error: "Setup already completed" }, 403);
  }

  const parsed = setupSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await db.insert(schema.users).values({
    username: parsed.data.username,
    passwordHash,
    role: "admin",
    allowApiKeys: 1,
  });

  return c.json({ ok: true });
});

auth.post("/login", async (c) => {
  const parsed = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, 400);
  }

  const db = getDb(c.env.DB);
  const [row] = await db
    .select({
      id: schema.users.id,
      username: schema.users.username,
      passwordHash: schema.users.passwordHash,
      role: schema.users.role,
      allowApiKeys: schema.users.allowApiKeys,
    })
    .from(schema.users)
    .where(eq(schema.users.username, parsed.data.username))
    .limit(1);

  const ok = row
    ? await verifyPassword(parsed.data.password, row.passwordHash)
    : await verifyPassword(
        parsed.data.password,
        "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
      ).then(() => false);

  if (!row || !ok) {
    return c.json({ error: "Invalid credentials" }, 401);
  }

  const user = { id: row.id, username: row.username, role: row.role };
  const token = await signSession(user, c.env.JWT_SECRET);

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Strict",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return c.json({
    user: {
      ...user,
      allowApiKeys: row.role === "admin" || Boolean(row.allowApiKeys),
    },
  });
});

auth.post("/logout", (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

auth.get("/me", sessionAuth, async (c) => {
  const user = c.get("user");
  const db = getDb(c.env.DB);
  const [row] = await db
    .select({ allowApiKeys: schema.users.allowApiKeys })
    .from(schema.users)
    .where(eq(schema.users.id, user.id))
    .limit(1);

  return c.json({
    user: {
      ...user,
      allowApiKeys: user.role === "admin" || Boolean(row?.allowApiKeys),
    },
  });
});

export default auth;
