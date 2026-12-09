export interface User {
	id: number;
	username: string;
	role: 'admin' | 'user';
	allowApiKeys?: boolean;
}

export type CodeType = 'otp' | 'link' | 'both' | 'none';
export type ContentMode = 'otp_only' | 'link_only' | 'otp_and_link' | 'all';

export interface MailListItem {
	id: number;
	messageId: string | null;
	fromOrg: string | null;
	fromAddr: string | null;
	toAddr: string | null;
	topic: string | null;
	code: string | null;
	codeType?: CodeType;
	category: string;
	messagePreview?: string | null;
	createdAt: string | null;
	subject: string | null;
}

export interface MailListResponse {
	page: number;
	pageSize: number;
	total: number;
	items: MailListItem[];
}

// raw / textBody / htmlBody 只有 admin 的响应里才有
export interface MailDetail extends MailListItem {
	raw?: string | null;
	textBody?: string | null;
	htmlBody?: string | null;
}

// /api/admin/raw-mails (admin only): 所有进来的原始邮件及其处理状态
export type RawMailStatus = 'pending' | 'promotional' | 'no_code' | 'ai_failed' | 'error' | 'extracted' | 'unknown';

export type RawMailFilter = 'unextracted' | 'all' | RawMailStatus;

export interface RawMailListItem {
	id: number;
	messageId: string | null;
	fromAddr: string | null;
	toAddr: string | null;
	subject: string | null;
	createdAt: string | null;
	status: RawMailStatus;
	statusDetail: string | null;
	codeMailId: number | null;
}

export interface RawMailListResponse {
	page: number;
	pageSize: number;
	status: RawMailFilter;
	total: number;
	// 以 status 值为键 (不是筛选名); 缺失的键表示 0
	statusCounts: Partial<Record<RawMailStatus, number>>;
	items: RawMailListItem[];
}

export interface RawMailDetail extends RawMailListItem {
	raw: string | null;
	textBody: string | null;
	htmlBody: string | null;
}

export interface ReprocessResult {
	status: RawMailStatus;
	detail: string | null;
	codeMailId?: number;
}

export interface ApiKeyItem {
	id: number;
	name: string;
	createdAt: string | null;
	lastUsedAt: string | null;
}

export interface GrantItem {
	id: number;
	userId: number;
	username: string;
	addressPattern: string;
	allowedCategories: string; // JSON string from backend
	allowSensitive: number;
	contentMode?: ContentMode;
	showBody?: number;
	createdAt: string | null;
}

export const CONTENT_MODES: readonly ContentMode[] = ['otp_only', 'link_only', 'otp_and_link', 'all'];

export const CONTENT_MODE_LABELS: Record<ContentMode, string> = {
	otp_only: 'OTP Only',
	link_only: 'Link Only',
	otp_and_link: 'OTP & Link',
	all: 'All Messages',
};

export interface UserItem {
	id: number;
	username: string;
	role: 'admin' | 'user';
	allowApiKeys?: number;
	createdAt: string | null;
}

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

export interface TutorialItem {
	id: number;
	title: string;
	description: string | null;
	youtubeUrl: string;
	coverImage: string | null;
	createdAt: string | null;
}

export interface AdminStatsResponse {
	stats: {
		totalMails: number;
		todayMails: number;
		totalUsers: number;
		totalGrants: number;
		unprocessedCount: number;
	};
	recentMails: {
		id: number;
		fromOrg: string | null;
		fromAddr: string | null;
		toAddr: string | null;
		code: string | null;
		codeType: string;
		category: string;
		createdAt: string | null;
	}[];
}

// 与后端 MAIL_CATEGORIES 保持一致
export const CATEGORIES = [
	'login_code',
	'registration',
	'password_reset',
	'account_security',
	'payment',
	'other',
] as const;

export const SENSITIVE_CATEGORIES = ['password_reset', 'account_security', 'legacy'];

export const CATEGORY_LABELS: Record<string, string> = {
	login_code: 'Login code',
	registration: 'Registration',
	password_reset: 'Password reset',
	account_security: 'Account security',
	payment: 'Payment',
	other: 'Other',
	legacy: 'Legacy',
};

export class ApiError extends Error {
	status: number;

	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
	const response = await fetch(url, {
		...init,
		headers: {
			Accept: 'application/json',
			...(init?.body ? { 'Content-Type': 'application/json' } : {}),
			...init?.headers,
		},
	});

	if (!response.ok) {
		let message = `Request failed (${response.status})`;
		try {
			const body = (await response.json()) as { error?: string };
			if (body.error) message = body.error;
		} catch {
			// keep default message
		}
		throw new ApiError(response.status, message);
	}
	return (await response.json()) as T;
}

export function getJson<T>(url: string): Promise<T> {
	return request<T>(url);
}

export function postJson<T>(url: string, body?: unknown): Promise<T> {
	return request<T>(url, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
}

export function patchJson<T>(url: string, body?: unknown): Promise<T> {
	return request<T>(url, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) });
}

export function putJson<T>(url: string, body?: unknown): Promise<T> {
	return request<T>(url, { method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) });
}

export function deleteJson<T>(url: string): Promise<T> {
	return request<T>(url, { method: 'DELETE' });
}
