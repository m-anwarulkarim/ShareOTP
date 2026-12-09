import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const rawMails = sqliteTable(
  "raw_mails",
  {
    id: integer("id").primaryKey(),
    messageId: text("message_id").unique(),
    fromAddr: text("from_addr"),
    toAddr: text("to_addr"),
    subject: text("subject"),
    raw: text("raw"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
    processed: integer("processed").default(0),
    status: text("status"),
    statusDetail: text("status_detail"),
  },
  (table) => [
    index("idx_raw_message_id").on(table.messageId),
    index("idx_raw_status_created").on(table.status, table.createdAt),
    index("idx_raw_created").on(table.createdAt),
  ],
);

export const codeMails = sqliteTable(
  "code_mails",
  {
    id: integer("id").primaryKey(),
    messageId: text("message_id")
      .unique()
      .references(() => rawMails.messageId),
    fromAddr: text("from_addr"),
    fromOrg: text("from_org"),
    toAddr: text("to_addr"),
    topic: text("topic"),
    code: text("code"),
    codeType: text("code_type").notNull().default("otp"),
    category: text("category").notNull().default("legacy"),
    messagePreview: text("message_preview"),
    expiresAt: text("expires_at"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_code_message_id").on(table.messageId),
    index("idx_code_mails_to_cat").on(table.toAddr, table.category),
    index("idx_code_mails_created").on(table.createdAt),
    index("idx_code_mails_type").on(table.codeType),
  ],
);

export const users = sqliteTable("users", {
  id: integer("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "user"] })
    .notNull()
    .default("user"),
  allowApiKeys: integer("allow_api_keys").notNull().default(0),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const apiKeys = sqliteTable(
  "api_keys",
  {
    id: integer("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    keyHash: text("key_hash").notNull().unique(),
    name: text("name").notNull().default("default"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
    lastUsedAt: text("last_used_at"),
  },
  (table) => [index("idx_api_keys_hash").on(table.keyHash)],
);

export const grants = sqliteTable(
  "grants",
  {
    id: integer("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    addressPattern: text("address_pattern").notNull(),
    allowedCategories: text("allowed_categories").notNull().default('["login_code","registration"]'),
    allowSensitive: integer("allow_sensitive").notNull().default(0),
    contentMode: text("content_mode").notNull().default("otp_and_link"),
    showBody: integer("show_body").notNull().default(0),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_grants_user").on(table.userId)],
);

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

export const tutorials = sqliteTable("tutorials", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description"),
  youtubeUrl: text("youtube_url").notNull(),
  coverImage: text("cover_image"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});
