import { z } from 'zod';
import { CATEGORIES, CONTENT_MODES } from '@/api';

const safeHttpUrl = z
	.string()
	.trim()
	.refine(
		(val) => {
			try {
				const u = new URL(val);
				return u.protocol === 'http:' || u.protocol === 'https:';
			} catch {
				return false;
			}
		},
		{ message: 'Please enter a valid http:// or https:// URL' },
	);

export const loginFormSchema = z.object({
	username: z.string().trim().min(1, 'Username is required'),
	password: z.string().min(1, 'Password is required'),
});

export const setupFormSchema = z.object({
	username: z.string().trim().min(1, 'Username is required'),
	password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const createUserFormSchema = z.object({
	username: z.string().trim().min(1, 'Username is required').max(80, 'Max 80 characters'),
	password: z.string().min(8, 'Password must be at least 8 characters'),
	role: z.enum(['user', 'admin']),
	allowApiKeys: z.boolean(),
});

export const createGrantFormSchema = z.object({
	userId: z.string().min(1, 'Please select a customer'),
	addressPattern: z.string().trim().min(1, 'Address pattern is required'),
	allowedCategories: z.array(z.enum(CATEGORIES)).min(1, 'Select at least one category'),
	contentMode: z.enum(CONTENT_MODES as unknown as [string, ...string[]]),
	showBody: z.boolean(),
	allowSensitive: z.boolean(),
});

export const tutorialFormSchema = z.object({
	title: z.string().trim().min(1, 'Title is required').max(160, 'Max 160 characters'),
	youtubeUrl: safeHttpUrl,
	coverImage: z.union([z.literal(''), safeHttpUrl]),
	description: z.string().trim().max(1000, 'Max 1000 characters'),
});

export const helpFormSchema = z.object({
	phone: z.string().trim(),
	whatsapp: z.string().trim(),
	whatsappMessage: z.string().trim(),
	messageLabel: z.string().trim(),
	messageLink: z.union([z.literal(''), safeHttpUrl]),
	email: z.union([z.literal(''), z.string().trim().email('Enter a valid email address')]),
	supportHours: z.string().trim(),
	note: z.string().trim(),
});

export const createApiKeyFormSchema = z.object({
	name: z.string().trim().max(60, 'Max 60 characters'),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type CreateUserFormValues = z.infer<typeof createUserFormSchema>;
export type CreateGrantFormValues = z.infer<typeof createGrantFormSchema>;
export type TutorialFormValues = z.infer<typeof tutorialFormSchema>;
export type HelpFormValues = z.infer<typeof helpFormSchema>;
export type CreateApiKeyFormValues = z.infer<typeof createApiKeyFormSchema>;
