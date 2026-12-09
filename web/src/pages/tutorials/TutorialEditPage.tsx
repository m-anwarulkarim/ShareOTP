import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Play, PlayCircle, Save } from 'lucide-react';
import { toast } from 'sonner';
import { getJson, putJson, type TutorialItem } from '@/api';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { tutorialFormSchema, type TutorialFormValues } from '@/lib/schemas';
import { getThumbnailFromValues } from './youtube';

export function TutorialEditPage(): JSX.Element {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [isLoading, setIsLoading] = useState(true);

	const {
		register,
		handleSubmit,
		reset,
		watch,
		formState: { errors, isSubmitting },
	} = useForm<TutorialFormValues>({
		resolver: zodResolver(tutorialFormSchema),
		defaultValues: {
			title: '',
			youtubeUrl: '',
			coverImage: '',
			description: '',
		},
	});

	useEffect(() => {
		if (!id) {
			navigate('/admin/tutorials');
			return;
		}
		setIsLoading(true);
		getJson<{ tutorial: TutorialItem }>(`/api/content/tutorials/${id}`)
			.then((payload) => {
				reset({
					title: payload.tutorial.title,
					youtubeUrl: payload.tutorial.youtubeUrl,
					coverImage: payload.tutorial.coverImage ?? '',
					description: payload.tutorial.description ?? '',
				});
			})
			.catch((error: unknown) => {
				toast.error(error instanceof Error ? error.message : 'Tutorial not found');
				navigate('/admin/tutorials');
			})
			.finally(() => setIsLoading(false));
	}, [id, navigate, reset]);

	const title = watch('title');
	const youtubeUrl = watch('youtubeUrl');
	const coverImage = watch('coverImage');
	const description = watch('description');
	const previewThumb = getThumbnailFromValues(youtubeUrl, coverImage);

	const onSubmit = async (values: TutorialFormValues): Promise<void> => {
		if (!id) return;
		try {
			await putJson(`/api/admin/tutorials/${id}`, {
				title: values.title,
				youtubeUrl: values.youtubeUrl,
				coverImage: values.coverImage || undefined,
				description: values.description || undefined,
			});
			toast.success('Tutorial updated');
			navigate('/admin/tutorials');
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : 'Unable to update tutorial');
		}
	};

	return (
		<div className="space-y-6">
			<Card className="p-5">
				<div className="flex items-center gap-3">
					<Button variant="outline" size="sm" className="gap-1.5" onClick={() => navigate('/admin/tutorials')}>
						<ArrowLeft className="h-4 w-4" />
						Back to Tutorials
					</Button>
					<div>
						<h2 className="text-lg font-bold text-foreground">Edit Tutorial</h2>
						<p className="text-xs text-muted-foreground">Update the video title, YouTube URL, or cover image.</p>
					</div>
				</div>
			</Card>

			{isLoading ? (
				<Card className="space-y-4 p-6">
					<Skeleton className="h-5 w-40" />
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-24 w-full" />
				</Card>
			) : (
				<div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr] [&>*]:min-w-0">
					<Card className="p-6">
						<CardHeader className="p-0 pb-4">
							<CardTitle>Tutorial Details</CardTitle>
						</CardHeader>

						<form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
							<div className="space-y-1.5">
								<Label htmlFor="tut-title">Title</Label>
								<Input id="tut-title" {...register('title')} />
								{errors.title ? <p className="text-xs text-destructive">{errors.title.message}</p> : null}
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="tut-url">YouTube Video URL</Label>
								<Input id="tut-url" {...register('youtubeUrl')} />
								{errors.youtubeUrl ? <p className="text-xs text-destructive">{errors.youtubeUrl.message}</p> : null}
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="tut-cover">Cover Image URL (optional)</Label>
								<Input id="tut-cover" placeholder="Leave blank for YouTube thumbnail" {...register('coverImage')} />
								{errors.coverImage ? <p className="text-xs text-destructive">{errors.coverImage.message}</p> : null}
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="tut-desc">Description (optional)</Label>
								<Textarea id="tut-desc" rows={4} {...register('description')} />
								{errors.description ? <p className="text-xs text-destructive">{errors.description.message}</p> : null}
							</div>

							<div className="flex justify-end gap-2 pt-2">
								<Button type="button" variant="outline" onClick={() => navigate('/admin/tutorials')}>
									Cancel
								</Button>
								<Button type="submit" disabled={isSubmitting} className="gap-2">
									<Save className="h-4 w-4" />
									{isSubmitting ? 'Saving…' : 'Save Changes'}
								</Button>
							</div>
						</form>
					</Card>

					<Card className="h-fit p-6">
						<CardHeader className="p-0 pb-4">
							<CardTitle>Live Preview</CardTitle>
							<div className="text-xs text-muted-foreground">How this card will look to customers.</div>
						</CardHeader>

						<div className="overflow-hidden rounded-xl border border-border bg-background">
							<div className="relative aspect-video w-full overflow-hidden bg-muted">
								{previewThumb ? (
									<img src={previewThumb} alt="Cover preview" className="h-full w-full object-cover" />
								) : (
									<div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
										<PlayCircle className="h-12 w-12" />
									</div>
								)}
								<div className="absolute inset-0 flex items-center justify-center bg-black/25">
									<span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md">
										<Play className="ml-0.5 h-5 w-5 fill-current" />
									</span>
								</div>
							</div>
							<div className="p-4">
								<div className="text-sm font-bold text-foreground">{title?.trim() || 'Tutorial Title'}</div>
								<p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
									{description?.trim() || 'Optional description will appear here.'}
								</p>
							</div>
						</div>
					</Card>
				</div>
			)}
		</div>
	);
}
