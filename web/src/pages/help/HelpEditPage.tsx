import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Save } from 'lucide-react';
import { toast } from 'sonner';
import { getJson, putJson, type HelpSettings } from '@/api';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { helpFormSchema, type HelpFormValues } from '@/lib/schemas';

export function HelpEditPage(): JSX.Element {
	const navigate = useNavigate();
	const [isLoading, setIsLoading] = useState(true);

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<HelpFormValues>({
		resolver: zodResolver(helpFormSchema),
		defaultValues: {
			phone: '',
			whatsapp: '',
			whatsappMessage: '',
			messageLabel: 'Direct Message',
			messageLink: '',
			email: '',
			supportHours: '',
			note: '',
		},
	});

	useEffect(() => {
		setIsLoading(true);
		getJson<{ help: HelpSettings }>('/api/content/help')
			.then((payload) => reset(payload.help))
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load help settings'))
			.finally(() => setIsLoading(false));
	}, [reset]);

	const onSubmit = async (values: HelpFormValues): Promise<void> => {
		try {
			await putJson('/api/admin/help', values);
			toast.success('Help Center settings saved');
			navigate('/admin/help');
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : 'Unable to save settings');
		}
	};

	return (
		<div className="space-y-6">
			<Card className="p-5">
				<div className="flex items-center gap-3">
					<Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate('/admin/help')}>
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

			{isLoading ? (
				<Card className="space-y-4 p-6">
					<Skeleton className="h-5 w-48" />
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-10 w-full" />
				</Card>
			) : (
				<Card className="p-6">
					<CardHeader className="p-0 pb-4">
						<CardTitle>Contact & Support Information</CardTitle>
						<div className="text-xs text-muted-foreground">
							Leave any field blank to hide that contact option from customers.
						</div>
					</CardHeader>

					<form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="help-phone">Phone Number</Label>
							<Input id="help-phone" placeholder="+8801XXXXXXXXX" {...register('phone')} />
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-whatsapp">WhatsApp Number (with country code)</Label>
							<Input id="help-whatsapp" placeholder="8801XXXXXXXXX" {...register('whatsapp')} />
						</div>
						<div className="space-y-1.5 sm:col-span-2">
							<Label htmlFor="help-wa-msg">Default WhatsApp Message</Label>
							<Input
								id="help-wa-msg"
								placeholder="Hello, I need help with my ShareOTP account."
								{...register('whatsappMessage')}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-msg-label">Direct Message Button Label</Label>
							<Input id="help-msg-label" placeholder="e.g. Messenger / Telegram" {...register('messageLabel')} />
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-msg-link">Direct Message URL (Messenger / Telegram)</Label>
							<Input
								id="help-msg-link"
								placeholder="https://m.me/yourpage or https://t.me/yourusername"
								{...register('messageLink')}
							/>
							{errors.messageLink ? <p className="text-xs text-destructive">{errors.messageLink.message}</p> : null}
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-email">Support Email</Label>
							<Input id="help-email" placeholder="support@haqplus.com" {...register('email')} />
							{errors.email ? <p className="text-xs text-destructive">{errors.email.message}</p> : null}
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="help-hours">Support Hours</Label>
							<Input id="help-hours" placeholder="10:00 AM - 11:00 PM (Everyday)" {...register('supportHours')} />
						</div>
						<div className="space-y-1.5 sm:col-span-2">
							<Label htmlFor="help-note">Support Note / Instructions</Label>
							<Textarea
								id="help-note"
								rows={3}
								placeholder="Contact us anytime if you need help getting your OTP."
								{...register('note')}
							/>
						</div>

						<div className="mt-2 flex justify-end gap-2 sm:col-span-2">
							<Button type="button" variant="outline" onClick={() => navigate('/admin/help')}>
								Cancel
							</Button>
							<Button type="submit" disabled={isSubmitting} className="gap-2">
								<Save className="h-4 w-4" />
								{isSubmitting ? 'Saving…' : 'Save Changes'}
							</Button>
						</div>
					</form>
				</Card>
			)}
		</div>
	);
}
