import type { CodeType, MailCategory } from "../types";
import { decodeMimeHeader, extractMailBodies } from "./mime";

export interface RegexExtractedMail {
  title: string;
  code: string | null;
  otp: string | null;
  link: string | null;
  codeType: CodeType;
  topic: string;
  category: MailCategory;
  messagePreview: string | null;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<head[\s\S]*?<\/head>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getHeader(rawEmail: string, name: string): string {
  const headerPart = rawEmail.split(/\r?\n\r?\n/, 1)[0] ?? "";
  const unfolded = headerPart.replace(/\r?\n[ \t]+/g, " ");
  const re = new RegExp(`^${name}:\\s*(.*)$`, "im");
  const m = unfolded.match(re);
  return m ? (decodeMimeHeader(m[1].trim()) ?? "") : "";
}

function extractOrgName(fromHeader: string, fromAddr: string | null): string {
  const display = fromHeader.replace(/<[^>]+>/g, "").replace(/["']/g, "").trim();
  if (display && !display.includes("@") && display.length <= 60) {
    return display;
  }
  const addr = fromAddr || (fromHeader.match(/<([^>]+)>/)?.[1] ?? fromHeader);
  const domain = addr.split("@")[1]?.toLowerCase() ?? "";
  if (domain) {
    const parts = domain.split(".").filter((p) => !["mail", "email", "mg", "em", "mailer", "notify", "noreply", "www"].includes(p));
    const core = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
    if (core) return core.charAt(0).toUpperCase() + core.slice(1);
  }
  return "Unknown";
}

function isLikelyFalsePositiveOtp(candidate: string): boolean {
  const digits = candidate.replace(/[-\s]/g, "");
  if (digits.length < 4 || digits.length > 8) return true;
  // Common years
  if (/^(19\d{2}|20[0-3]\d)$/.test(digits)) return true;
  // Repeated single digit like 0000 or 999999
  if (/^(\d)\1+$/.test(digits)) return true;
  return false;
}

function extractOtp(subject: string, text: string): string | null {
  const combined = `${subject}\n${text}`;
  // Strip URLs before searching for numeric OTPs so query params / IDs inside links aren't matched
  const noUrls = combined.replace(/https?:\/\/\S+/gi, " ");

  // 1. High-confidence: code within ~45 chars after an explicit keyword (e.g. "verification code to continue: 352249")
  const keywordPatterns = [
    /(?:verification|verify|security|login|sign[\s-]?in|one[\s-]?time|access|confirmation|auth(?:entication)?|passcode|otp|pin|code|验证码|校验码|动态码|কোড)[^\n]{0,45}?(?:is|[:：#\-]|\s)\s*\b([0-9]{4,8}|[0-9]{3}[-\s][0-9]{3})\b/i,
    /\b([0-9]{4,8}|[0-9]{3}-[0-9]{3})\b\s*(?:is your|is the)\s*(?:verification|security|login|one[\s-]?time|confirmation|otp|passcode|code)/i,
  ];

  for (const re of keywordPatterns) {
    const m = noUrls.match(re);
    if (m?.[1]) {
      const cleaned = m[1].replace(/\s+/g, "");
      if (!isLikelyFalsePositiveOtp(cleaned)) return cleaned;
    }
  }

  // 2. Standalone 4-8 digit line in body (very common in HTML OTP emails)
  const standaloneLine = text.replace(/https?:\/\/\S+/gi, " ").match(/^\s*([0-9]{4,8}|[0-9]{3}[-\s][0-9]{3})\s*$/m);
  if (standaloneLine?.[1]) {
    const cleaned = standaloneLine[1].replace(/\s+/g, "");
    if (!isLikelyFalsePositiveOtp(cleaned)) return cleaned;
  }

  // 3. Subject contains a 4-8 digit code
  const subjectCode = subject.match(/\b([0-9]{4,8}|[0-9]{3}-[0-9]{3})\b/);
  if (subjectCode?.[1] && !isLikelyFalsePositiveOtp(subjectCode[1])) {
    return subjectCode[1];
  }

  // 4. If email clearly mentions OTP/verification/login code, pick the first valid 6-digit (or 4-8 digit) number in body
  if (/(?:verification|verify|login|sign[\s-]?in|one[\s-]?time|otp|passcode|security\s*code|验证码)/i.test(noUrls)) {
    const allNums = noUrls.matchAll(/\b([0-9]{6}|[0-9]{4,8})\b/g);
    for (const m of allNums) {
      if (m[1] && !isLikelyFalsePositiveOtp(m[1])) return m[1];
    }
  }

  return null;
}

const EXCLUDED_LINK_PATTERNS = [
  /unsubscribe/i,
  /optout|opt-out/i,
  /privacy|terms|legal|policy|cookie/i,
  /facebook\.com|twitter\.com|x\.com|instagram\.com|linkedin\.com|youtube\.com|tiktok\.com/i,
  /play\.google\.com|apps\.apple\.com/i,
  /\.(png|jpg|jpeg|gif|svg|webp|ico|css|js)(\?|$)/i,
  /mailto:/i,
];

const ACTION_LINK_KEYWORDS =
  /verify|confirm|activate|login|log-in|signin|sign-in|magic|auth|token|otp|code|reset|recover|password|approve|accept|invite|household|travel|update-primary-location|temporary|access/i;

function extractActionLink(text: string, html: string | null): string | null {
  const candidates: string[] = [];

  if (html) {
    const hrefMatches = html.matchAll(/href=["'](https?:\/\/[^"'\s<>]+)["']/gi);
    for (const m of hrefMatches) {
      if (m[1]) candidates.push(m[1].replace(/&amp;/g, "&"));
    }
  }

  const textMatches = text.matchAll(/https?:\/\/[^\s<>)"']+/gi);
  for (const m of textMatches) {
    if (m[0]) candidates.push(m[0].replace(/[.,;:!?]+$/, ""));
  }

  const filtered = candidates.filter(
    (url) => url.length <= 1000 && !EXCLUDED_LINK_PATTERNS.some((re) => re.test(url)),
  );

  // Prefer links containing explicit verification/login/action keywords
  const actionLink = filtered.find((url) => ACTION_LINK_KEYWORDS.test(url));
  if (actionLink) return actionLink;

  return null;
}

function classifyCategory(subject: string, text: string, hasOtpOrLink: boolean): MailCategory {
  const hay = `${subject}\n${text.slice(0, 1500)}`.toLowerCase();

  // Fail-safe: check sensitive categories FIRST
  if (
    /password\s*reset|reset\s*(your\s*)?password|forgot\s*(your\s*)?password|change\s*(your\s*)?password|recover\s*(your\s*)?account|重置密码|找回密码/.test(
      hay,
    )
  ) {
    return "password_reset";
  }

  if (
    /security\s*alert|suspicious|unrecognized|new\s*(device|sign[\s-]?in|login)\s*(from|detected|alert)|two[\s-]?factor|2fa\s*(disabled|enabled|changed)|email\s*(address\s*)?changed|account\s*security|异地登录|安全警告/.test(
      hay,
    )
  ) {
    return "account_security";
  }

  if (
    /receipt|invoice|payment|billing|charged|subscription\s*(renewed|canceled|cancelled|payment)|order\s*confirm|refund|账单|付款|扣款/.test(
      hay,
    )
  ) {
    return "payment";
  }

  if (
    /welcome|confirm\s*(your\s*)?email|verify\s*(your\s*)?email|activate\s*(your\s*)?account|complete\s*(your\s*)?registration|sign[\s-]?up|注册/.test(
      hay,
    )
  ) {
    return "registration";
  }

  if (
    hasOtpOrLink ||
    /verification\s*code|login\s*code|sign[\s-]?in\s*code|one[\s-]?time|otp|passcode|temporary\s*access|household|验证码/.test(
      hay,
    )
  ) {
    return "login_code";
  }

  return "other";
}

export function detectCodeType(codeStr: string | null): CodeType {
  if (!codeStr || !codeStr.trim()) return "none";
  const urlMatch = codeStr.match(/https?:\/\/\S+/);
  if (urlMatch) {
    const before = codeStr.slice(0, urlMatch.index).replace(/,\s*$/, "").trim();
    const after = codeStr.slice((urlMatch.index ?? 0) + urlMatch[0].length).replace(/^,\s*/, "").trim();
    return before || after ? "both" : "link";
  }
  return "otp";
}

export function extractPreviewText(rawEmail: string): string | null {
  const { textBody, htmlBody } = extractMailBodies(rawEmail);
  const plain = textBody?.trim() ? textBody.trim() : htmlBody ? stripHtml(htmlBody) : "";
  if (!plain) return null;
  return plain.slice(0, 1500);
}

export function extractWithRegex(rawEmail: string, fromAddr: string | null): RegexExtractedMail {
  const subject = getHeader(rawEmail, "Subject") || "Notification";
  const fromHeader = getHeader(rawEmail, "From");
  const { textBody, htmlBody } = extractMailBodies(rawEmail);

  const plainText = textBody?.trim() ? textBody.trim() : htmlBody ? stripHtml(htmlBody) : "";
  const title = extractOrgName(fromHeader, fromAddr);

  const otp = extractOtp(subject, plainText);
  const link = extractActionLink(plainText, htmlBody);

  let codeType: CodeType = "none";
  let code: string | null = null;
  if (otp && link) {
    codeType = "both";
    code = `${otp}, ${link}`;
  } else if (otp) {
    codeType = "otp";
    code = otp;
  } else if (link) {
    codeType = "link";
    code = link;
  }

  const category = classifyCategory(subject, plainText, codeType !== "none");
  const topic = subject.slice(0, 140);
  const messagePreview = plainText ? plainText.slice(0, 1500) : null;

  return {
    title,
    code,
    otp,
    link,
    codeType,
    topic,
    category,
    messagePreview,
  };
}
