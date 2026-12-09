import { useEffect, useState } from 'react';
import { ArrowLeft, Clock, Copy, Headphones, Mail, MessageCircle, Pencil, Phone, Save, Send } from 'lucide-react';
import { toast } from 'sonner';
import { getJson, putJson, type HelpSettings, type User } from '@/api';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const EMPTY_HELP: HelpSettings = {
	phone: '',
	whatsapp: '',
	whatsappMessage: 'Hello, I need help with my ShareOTP account.',
	messageLink: '',
	messageLabel: 'Direct Message',
	email: '',
	supportHours: '10:00 AM - 11:00 PM (Everyday)',
	note: 'Contact us anytime if you need help getting your OTP or login link.',
};

function whatsappHref(number: string, text: string): string {
	const digits = number.replace(/[^0-9]/g, '');
	const q = text.trim() ? `?text=${encodeURIComponent(text.trim())}` : '';
	return `https://wa.me/${digits}${q}`;
}

export function HelpPage({ user }: { user: User }): JSX.Element {
	const isAdmin = user.role === 'admin';
	const [help, setHelp] = useState<HelpSettings>(EMPTY_HELP);
	const [form, setForm] = useState<HelpSettings>(EMPTY_HELP);
	const [isLoading, setIsLoading] = useState(true);
	const [isEditing, setIsEditing] = useState(false);
	const [isSaving, setIsSaving] = useState(false);

	const load = (): void => {
		setIsLoading(true);
		getJson<{ help: HelpSettings }>('/api/content/help')
			.then((payload) => {
				setHelp(payload.help);
				setForm(payload.help);
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load help center'))
			.finally(() => setIsLoading(false));
	};

	useEffect(load, []);

	const save = (): void => {
		setIsSaving(true);
		putJson<{ ok: boolean; help: HelpSettings }>('/api/admin/help', form)
			.then((payload) => {
				setHelp(payload.help);
				setForm(payload.help);
				setIsEditing(false);
				toast.success('Help Center settings saved');
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to save settings'))
			.finally(() => setIsSaving(false));
	};

	const copy = (value: string, label: string): void => {
		navigator.clipboard.writeText(value);
		toast.success(`${label} copied`);
	};

	const hasAnyContact = Boolean(help.phone || help.whatsapp || help.messageLink || help.email);

	// Dedicated Edit Help Page
	if (isAdmin && isEditing) {
		return (
			<div className="space-y-6">
				<Card className="p-5">
					<div className="flex items-center gap-3">
						<Button variant="outline" size="sm" className="gap-1.5" onClick={() => setIsEditing(false)}>
							<ArrowLeft className="h-4 w-4" />
							Back to Help Center
						</Button>
						<div>
							<h2 className="text-lg font-bold text-foreground">Edit Help Center</h2>
							<p className="text-xs text-muted-foreground">
								Update support phone, WhatsApp, direct message link, and support hours.
							</p>
						</div>
					</div>
				</Card>

				<Card className="p-6">
					<CardHeader className="p-0 pb-4">
						<CardTitle>Contact & Support Information</CardTitle>
						<div className="text-xs text-muted-foreground">
							Leave any field blank to hide that contact option from customers.
						</div>
					</CardHeader>

					<div className="grid gap-4 sm:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="help-phone">Phone Number</Label>
							<Input
								id="help-phone"
								placeholder="+8801XXXXXXXXX"
								value={form.phone}
								onChange={(e) => setForm({ ...form, phone: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-whatsapp">WhatsApp Number (with country code)</Label>
							<Input
								id="help-whatsapp"
								placeholder="8801XXXXXXXXX"
								value={form.whatsapp}
								onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5 sm:col-span-2">
							<Label htmlFor="help-wa-msg">Default WhatsApp Message</Label>
							<Input
								id="help-wa-msg"
								placeholder="Hello, I need help with my ShareOTP account."
								value={form.whatsappMessage}
								onChange={(e) => setForm({ ...form, whatsappMessage: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-msg-label">Direct Message Button Label</Label>
							<Input
								id="help-msg-label"
								placeholder="e.g. Messenger / Telegram"
								value={form.messageLabel}
								onChange={(e) => setForm({ ...form, messageLabel: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-msg-link">Direct Message URL (Messenger / Telegram)</Label>
							<Input
								id="help-msg-link"
								placeholder="https://m.me/yourpage or https://t.me/yourusername"
								value={form.messageLink}
								onChange={(e) => setForm({ ...form, messageLink: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-email">Support Email</Label>
							<Input
								id="help-email"
								placeholder="support@haqplus.com"
								value={form.email}
								onChange={(e) => setForm({ ...form, email: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-hours">Support Hours</Label>
							<Input
								id="help-hours"
								placeholder="10:00 AM - 11:00 PM (Everyday)"
								value={form.supportHours}
								onChange={(e) => setForm({ ...form, supportHours: e.target.value })}
							/>
						</div>
						<div className="space-y-1.5 sm:col-span-2">
							<Label htmlFor="help-note">Support Note / Instructions</Label>
							<Input
								id="help-note"
								placeholder="Contact us anytime if you need help getting your OTP."
								value={form.note}
								onChange={(e) => setForm({ ...form, note: e.target.value })}
							/>
						</div>
					</div>

					<div className="mt-5 flex justify-end gap-2">
						<Button variant="outline" onClick={() => setIsEditing(false)}>
							Cancel
						</Button>
						<Button onClick={save} disabled={isSaving} className="gap-2">
							<Save className="h-4 w-4" />
							{isSaving ? 'Saving…' : 'Save Changes'}
						</Button>
					</div>
				</Card>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* Top Hero Card */}
			<Card className="p-6">
				<div className="flex flex-wrap items-start justify-between gap-4">
					<div className="flex items-start gap-3.5">
						<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
							<Headphones className="h-5 w-5" />
						</div>
						<div>
							<h2 className="text-lg font-bold text-foreground">Help Center & Support</h2>
							<p className="mt-1 text-sm text-muted-foreground">
								{help.note || 'Need assistance with your OTP or account? Reach out directly using any option below.'}
							</p>
							{help.supportHours ? (
								<div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
									<Clock className="h-3.5 w-3.5" />
									{help.supportHours}
								</div>
							) : null}
						</div>
					</div>

					{isAdmin ? (
						<Button
							size="sm"
							className="gap-1.5"
							onClick={() => {
								setForm(help);
								setIsEditing(true);
								window.scrollTo({ top: 0 });
							}}
						>
							<Pencil className="h-4 w-4" />
							Edit Help Info
						</Button>
					) : null}
				</div>
			</Card>

			{/* Customer Contact Cards */}
			{isLoading ? (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{[1, 2, 3].map((i) => (
						<Card key={i} className="h-36 animate-pulse p-6" />
					))}
				</div>
			) : !hasAnyContact ? (
				<Card className="p-8 text-center text-sm text-muted-foreground">
					{isAdmin
						? 'No contact methods configured yet. Click "Edit Help Info" above to add your phone number, WhatsApp, or direct message link.'
						: 'Support contact details have not been added yet.'}
				</Card>
			) : (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{help.whatsapp ? (
						<Card className="flex flex-col justify-between p-6">
							<div>
								<div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
									<MessageCircle className="h-5 w-5" />
								</div>
								<h3 className="text-base font-bold text-foreground">WhatsApp Support</h3>
								<p className="mt-1 font-mono text-sm text-muted-foreground">{help.whatsapp}</p>
							</div>
							<div className="mt-4 flex gap-2">
								<a
									href={whatsappHref(help.whatsapp, help.whatsappMessage)}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700"
								>
									<MessageCircle className="h-4 w-4" />
									Message on WhatsApp
								</a>
								<Button variant="outline" size="icon" className="h-9 w-9" onClick={() => copy(help.whatsapp, 'WhatsApp number')}>
									<Copy className="h-4 w-4" />
								</Button>
							</div>
						</Card>
					) : null}

					{help.phone ? (
						<Card className="flex flex-col justify-between p-6">
							<div>
								<div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
									<Phone className="h-5 w-5" />
								</div>
								<h3 className="text-base font-bold text-foreground">Call Support</h3>
								<p className="mt-1 font-mono text-sm text-muted-foreground">{help.phone}</p>
							</div>
							<div className="mt-4 flex gap-2">
								<a
									href={`tel:${help.phone.replace(/\s+/g, '')}`}
									className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
								>
									<Phone className="h-4 w-4" />
									Call Now
								</a>
								<Button variant="outline" size="icon" className="h-9 w-9" onClick={() => copy(help.phone, 'Phone number')}>
									<Copy className="h-4 w-4" />
								</Button>
							</div>
						</Card>
					) : null}

					{help.messageLink ? (
						<Card className="flex flex-col justify-between p-6">
							<div>
								<div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
									<Send className="h-5 w-5" />
								</div>
								<h3 className="text-base font-bold text-foreground">{help.messageLabel || 'Direct Message'}</h3>
								<p className="mt-1 truncate text-xs text-muted-foreground">{help.messageLink}</p>
							</div>
							<div className="mt-4">
								<a
									href={help.messageLink}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
								>
									<Send className="h-4 w-4" />
									Send Direct Message
								</a>
							</div>
						</Card>
					) : null}

					{help.email ? (
						<Card className="flex flex-col justify-between p-6">
							<div>
								<div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
									<Mail className="h-5 w-5" />
								</div>
								<h3 className="text-base font-bold text-foreground">Email Support</h3>
								<p className="mt-1 truncate font-mono text-sm text-muted-foreground">{help.email}</p>
							</div>
							<div className="mt-4 flex gap-2">
								<a
									href={`mailto:${help.email}`}
									className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-input bg-background px-4 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
								>
									<Mail className="h-4 w-4" />
									Send Email
								</a>
								<Button variant="outline" size="icon" className="h-9 w-9" onClick={() => copy(help.email, 'Email')}>
									<Copy className="h-4 w-4" />
								</Button>
							</div>
						</Card>
					) : null}
				</div>
			)}
		</div>
	);
}
