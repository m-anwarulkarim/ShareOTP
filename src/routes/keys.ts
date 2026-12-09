import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { AppEnv } from "../types";
import { getDb, schema } from "../db";
import { generateApiKey, sha256Hex } from "../services/auth";

const keys = new Hono<AppEnv>();

const createKeySchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
});

keys.use("*", async (c, next) => {
  const user = c.get("user");
  if (user.role !== "admin") {
    const db = getDb(c.env.DB);
    const [row] = await db
      .select({ allowApiKeys: schema.users.allowApiKeys })
      .from(schema.users)
      .where(eq(schema.users.id, user.id))
      .limit(1);
    if (!row?.allowApiKeys) {
      return c.json({ error: "API keys are disabled for your account" }, 403);
    }
  }
  await next();
});

keys.get("/", async (c) => {
  const db = getDb(c.env.DB);
  const results = await db
    .select({
      id: schema.apiKeys.id,
      name: schema.apiKeys.name,
      createdAt: schema.apiKeys.createdAt,
      lastUsedAt: schema.apiKeys.lastUsedAt,
    })
    .from(schema.apiKeys)
    .where(eq(schema.apiKeys.userId, c.get("user").id))
    .orderBy(desc(schema.apiKeys.id));
  return c.json({ keys: results });
});

keys.post("/", async (c) => {
  const parsed = createKeySchema.safeParse(await c.req.json().catch(() => ({})));
  const name = parsed.success && parsed.data.name ? parsed.data.name : "default";
  const rawKey = generateApiKey();
  const keyHash = await sha256Hex(rawKey);

  const db = getDb(c.env.DB);
  const [inserted] = await db
    .insert(schema.apiKeys)
    .values({
      userId: c.get("user").id,
      keyHash,
      name,
    })
    .returning({ id: schema.apiKeys.id });

  return c.json({ id: inserted?.id, key: rawKey }, 201);
});

keys.delete("/:id{[0-9]+}", async (c) => {
  const db = getDb(c.env.DB);
  await db
    .delete(schema.apiKeys)
    .where(
      and(
        eq(schema.apiKeys.id, Number.parseInt(c.req.param("id"), 10)),
        eq(schema.apiKeys.userId, c.get("user").id),
      ),
    );
  return c.json({ ok: true });
});

export default keys;
