import { eq } from "drizzle-orm";
import type { CodeType, Env, MailCategory } from "../types";
import { getDb, schema } from "../db";
import { extractMailInfo } from "../services/classify";
import { decodeMimeHeader, isPromotionalEmail } from "../services/mime";
import { detectCodeType, extractPreviewText, extractWithRegex } from "../services/regexExtract";
import { RPCEmailMessage } from "./rpcEmail";

/*
 * 架构边界 (沿袭旧版, 不可违反):
 * 1. isPromotionalEmail() 必须先于任何 LLM 调用
 * 2. 每封进件必写 raw_mails, 只有 AI 提取结果写 code_mails
 * 每封 raw_mail 的处理结果记在 raw_mails.status (见 migrations/0003), admin 前端据此排查。
 */

async function pushBark(env: Env, title: string, code: string): Promise<void> {
  const barkTokens = env.barkTokens
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((token) => token.trim());

  const encodedTitle = encodeURIComponent(title);
  const encodedCode = encodeURIComponent(code);

  for (const token of barkTokens) {
    const barkRequestUrl = `${env.barkUrl}/${token}/${encodedTitle}/${encodedCode}`;
    try {
      const res = await fetch(barkRequestUrl, { method: "GET" });
      if (!res.ok) {
        console.error(`Bark push failed for token ${token}: ${res.status} ${res.statusText}`);
      }
    } catch (err) {
      console.error(`Bark push error for token ${token}:`, err);
    }
  }
}

export type RawMailStatus =
  | "pending"
  | "promotional"
  | "no_code"
  | "ai_failed"
  | "error"
  | "extracted";

// 状态写失败不能影响收信主流程 (例如迁移还没跑), 只记日志
async function setRawStatus(
  env: Env,
  rawId: number | null,
  status: RawMailStatus,
  detail: string | null = null,
): Promise<void> {
  if (!rawId) return;
  try {
    const db = getDb(env.DB);
    await db
      .update(schema.rawMails)
      .set({ status, statusDetail: detail ? detail.slice(0, 2000) : null })
      .where(eq(schema.rawMails.id, rawId));
  } catch (e) {
    console.error(`Failed to update raw_mails status for id ${rawId}:`, e);
  }
}

const SAVE_FAILED_DETAIL = "Failed to save extracted code to code_mails";

export interface ExtractionInput {
  rawId: number | null;
  fromAddr: string | null;
  toAddr: string | null;
  messageId: string | null;
  rawEmail: string;
}

export interface ExtractionResult {
  status: RawMailStatus;
  detail: string | null;
  codeMailId?: number;
}

/*
 * LLM 提取 + 写 code_mails + 记录 raw_mails.status。
 * handleEmail 在 isPromotionalEmail() 之后调用; admin 手动重跑 (/api/admin/raw-mails/:id/reprocess)
 * 也走这里, 那是管理员对单封邮件的显式操作, 有意不再做推广过滤。
 */
export async function runExtraction(
  env: Env,
  input: ExtractionInput,
  options: { bark?: boolean } = {},
): Promise<ExtractionResult> {
  const finish = async (result: ExtractionResult): Promise<ExtractionResult> => {
    await setRawStatus(env, input.rawId, result.status, result.detail);
    return result;
  };

  try {
    const hasAiConfig = Boolean(env.AI_API_KEY?.trim() && env.AI_BASE_URL?.trim() && env.AI_MODEL?.trim());
    let title: string | null = null;
    let code: string | null = null;
    let topic: string | null = null;
    let category: MailCategory = "other";
    let codeType: CodeType = "none";
    const messagePreview = extractPreviewText(input.rawEmail);

    if (hasAiConfig) {
      const errors: string[] = [];
      const extracted = await extractMailInfo(env, input.rawEmail, errors);
      if (extracted && extracted.codeExist === 1 && extracted.code) {
        title = extracted.title ?? null;
        code = extracted.code;
        topic = extracted.topic ?? null;
        category = extracted.category ?? "other";
        codeType = detectCodeType(extracted.code);
      }
    }

    // Free No-AI mode or AI fallback: extract OTP/link via Regex and keep all non-promotional notifications
    if (!title) {
      const fallback = extractWithRegex(input.rawEmail, input.fromAddr);
      title = fallback.title;
      code = fallback.code;
      topic = fallback.topic;
      category = fallback.category;
      codeType = fallback.codeType;
    }

    const db = getDb(env.DB);
    const [insertedCode] = await db
      .insert(schema.codeMails)
      .values({
        fromAddr: input.fromAddr,
        fromOrg: title,
        toAddr: input.toAddr,
        code,
        codeType,
        topic,
        category,
        messagePreview,
        messageId: input.messageId,
      })
      .returning({ id: schema.codeMails.id });

    if (!insertedCode?.id) {
      return finish({ status: "error", detail: SAVE_FAILED_DETAIL });
    }

    if (options.bark && title && code) {
      await pushBark(env, title, code);
    }

    return finish({
      status: "extracted",
      detail: null,
      codeMailId: insertedCode.id,
    });
  } catch (e) {
    console.error("Error extracting or saving to database:", e);
    return finish({ status: "error", detail: e instanceof Error ? e.message : String(e) });
  }
}

export async function handleEmail(message: ForwardableEmailMessage, env: Env): Promise<void> {
  const useBark = env.UseBark.toLowerCase() === "true";

  const rawEmail =
    message instanceof RPCEmailMessage
      ? String((message as RPCEmailMessage).rawEmail)
      : await new Response(message.raw).text();
  const messageId = message.headers.get("Message-ID");
  const rawSubject = decodeMimeHeader(message.headers.get("Subject"));

  // 边界 2: 进件必写 raw_mails
  const db = getDb(env.DB);
  let rawId: number | null = null;
  try {
    const [inserted] = await db
      .insert(schema.rawMails)
      .values({
        fromAddr: message.from,
        toAddr: message.to,
        subject: rawSubject,
        raw: rawEmail,
        messageId,
      })
      .returning({ id: schema.rawMails.id });
    rawId = inserted?.id ?? null;
  } catch (e) {
    console.error(`Failed to save message from ${message.from} to ${message.to}:`, e);
  }

  if (!rawId) {
    message.setReject(`Failed to save message from ${message.from} to ${message.to}`);
    console.log(`Failed to save message from ${message.from} to ${message.to}`);
    return;
  }

  await setRawStatus(env, rawId, "pending");

  // 边界 1: 推广邮件在 LLM 之前拦截
  if (isPromotionalEmail(message.headers, rawEmail)) {
    console.log(`Skipping promotional email from ${message.from}: ${rawSubject}`);
    await setRawStatus(env, rawId, "promotional");
    return;
  }

  const result = await runExtraction(
    env,
    { rawId, fromAddr: message.from, toAddr: message.to, messageId, rawEmail },
    { bark: useBark },
  );

  if (result.detail === SAVE_FAILED_DETAIL) {
    message.setReject(
      `Failed to save extracted code for message from ${message.from} to ${message.to}`,
    );
  }
}
