import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Pencil, Play, PlayCircle, Plus, Save, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { deleteJson, getJson, postJson, putJson, type TutorialItem, type User } from '@/api';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type PageMode = { type: 'list' } | { type: 'create' } | { type: 'edit'; item: TutorialItem };

function extractYouTubeId(url: string): string | null {
	try {
		const parsed = new URL(url);
		if (parsed.hostname.includes('youtu.be')) {
			const id = parsed.pathname.replace(/^\//, '').split('/')[0];
			return id || null;
		}
		if (parsed.hostname.includes('youtube.com')) {
			if (parsed.pathname === '/watch') return parsed.searchParams.get('v');
			const match = parsed.pathname.match(/^\/(embed|shorts|live)\/([^/?]+)/);
			if (match?.[2]) return match[2];
		}
	} catch {
		// ignore invalid URL
	}
	return null;
}

function getThumbnailFromValues(youtubeUrl: string, coverImage: string | null | undefined): string | null {
	if (coverImage?.trim()) return coverImage.trim();
	const id = extractYouTubeId(youtubeUrl);
	return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

export function TutorialsPage({ user }: { user: User }): JSX.Element {
	const isAdmin = user.role === 'admin';
	const [tutorials, setTutorials] = useState<TutorialItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [activeVideo, setActiveVideo] = useState<TutorialItem | null>(null);
	const [mode, setMode] = useState<PageMode>({ type: 'list' });

	// Form state (shared by Create & Edit pages)
	const [title, setTitle] = useState('');
	const [youtubeUrl, setYoutubeUrl] = useState('');
	const [coverImage, setCoverImage] = useState('');
	const [description, setDescription] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);

	const load = (): void => {
		setIsLoading(true);
		getJson<{ tutorials: TutorialItem[] }>('/api/content/tutorials')
			.then((payload) => setTutorials(payload.tutorials))
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load tutorials'))
			.finally(() => setIsLoading(false));
	};

	useEffect(load, []);

	const openCreatePage = (): void => {
		setTitle('');
		setYoutubeUrl('');
		setCoverImage('');
		setDescription('');
		setActiveVideo(null);
		setMode({ type: 'create' });
		window.scrollTo({ top: 0 });
	};

	const openEditPage = (item: TutorialItem): void => {
		setTitle(item.title);
		setYoutubeUrl(item.youtubeUrl);
		setCoverImage(item.coverImage ?? '');
		setDescription(item.description ?? '');
		setActiveVideo(null);
		setMode({ type: 'edit', item });
		window.scrollTo({ top: 0 });
	};

	const backToList = (): void => {
		setMode({ type: 'list' });
	};

	const submitForm = (): void => {
		if (!title.trim() || !youtubeUrl.trim()) {
			toast.error('Video title and YouTube URL are required');
			return;
		}
		setIsSubmitting(true);
		const payload = {
			title: title.trim(),
			youtubeUrl: youtubeUrl.trim(),
			coverImage: coverImage.trim() || undefined,
			description: description.trim() || undefined,
		};

		const req =
			mode.type === 'edit'
				? putJson(`/api/admin/tutorials/${mode.item.id}`, payload)
				: postJson('/api/admin/tutorials', payload);

		req
			.then(() => {
				toast.success(mode.type === 'edit' ? 'Tutorial updated' : 'Tutorial published');
				setMode({ type: 'list' });
				load();
			})
			.catch((error: unknown) =>
				toast.error(error instanceof Error ? error.message : 'Unable to save tutorial'),
			)
			.finally(() => setIsSubmitting(false));
	};

	const removeTutorial = (item: TutorialItem): void => {
		if (!window.confirm(`Delete tutorial "${item.title}"?`)) return;
		deleteJson(`/api/admin/tutorials/${item.id}`)
			.then(() => {
				toast.success('Tutorial deleted');
				if (activeVideo?.id === item.id) setActiveVideo(null);
				load();
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to delete tutorial'));
	};

	// Dedicated Create / Edit Page
	if (isAdmin && (mode.type === 'create' || mode.type === 'edit')) {
		const isEdit = mode.type === 'edit';
		const previewThumb = getThumbnailFromValues(youtubeUrl, coverImage);

		return (
			<div className="space-y-6">
				<Card className="p-5">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex items-center gap-3">
							<Button variant="outline" size="sm" className="gap-1.5" onClick={backToList}>
								<ArrowLeft className="h-4 w-4" />
								Back to Tutorials
							</Button>
							<div>
								<h2 className="text-lg font-bold text-foreground">
									{isEdit ? 'Edit Tutorial' : 'Create New Tutorial'}
								</h2>
								<p className="text-xs text-muted-foreground">
									{isEdit
										? 'Update the video details, YouTube URL, or cover image.'
										: 'Publish a new YouTube guide for your customers.'}
								</p>
							</div>
						</div>
					</div>
				</Card>

				<div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
					<Card className="p-6">
						<CardHeader className="p-0 pb-4">
							<CardTitle>Tutorial Details</CardTitle>
						</CardHeader>

						<div className="space-y-4">
							<div className="space-y-1.5">
								<Label htmlFor="tut-title">Title</Label>
								<Input
									id="tut-title"
									placeholder="e.g. How to get your login code"
									value={title}
									onChange={(e) => setTitle(e.target.value)}
								/>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="tut-url">YouTube Video URL</Label>
								<Input
									id="tut-url"
									placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
									value={youtubeUrl}
									onChange={(e) => setYoutubeUrl(e.target.value)}
								/>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="tut-cover">Cover Image URL (optional)</Label>
								<Input
									id="tut-cover"
									placeholder="https://example.com/cover.jpg (leave blank to auto-use YouTube thumbnail)"
									value={coverImage}
									onChange={(e) => setCoverImage(e.target.value)}
								/>
							</div>

							<div className="space-y-1.5">
								<Label htmlFor="tut-desc">Description (optional)</Label>
								<textarea
									id="tut-desc"
									rows={4}
									placeholder="Short walkthrough or notes for customers..."
									value={description}
									onChange={(e) => setDescription(e.target.value)}
									className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
								/>
							</div>

							<div className="flex justify-end gap-2 pt-2">
								<Button variant="outline" onClick={backToList}>
									Cancel
								</Button>
								<Button onClick={submitForm} disabled={isSubmitting} className="gap-2">
									{isEdit ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
									{isSubmitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Publish Tutorial'}
								</Button>
							</div>
						</div>
					</Card>

					{/* Live Card Preview */}
					<Card className="h-fit p-6">
						<CardHeader className="p-0 pb-4">
							<CardTitle>Live Preview</CardTitle>
							<div className="text-xs text-muted-foreground">How this tutorial card will look to customers.</div>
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
								<div className="text-sm font-bold text-foreground">{title.trim() || 'Tutorial Title'}</div>
								<p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
									{description.trim() || 'Optional description will appear here.'}
								</p>
							</div>
						</div>
					</Card>
				</div>
			</div>
		);
	}

	const activeEmbedId = activeVideo ? extractYouTubeId(activeVideo.youtubeUrl) : null;

	return (
		<div className="space-y-6">
			{/* Top Bar */}
			<Card className="p-6">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div className="flex items-center gap-3.5">
						<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
							<PlayCircle className="h-5 w-5" />
						</div>
						<div>
							<h2 className="text-lg font-bold text-foreground">Video Tutorials</h2>
							<p className="text-sm text-muted-foreground">Step-by-step guides to help you use your account smoothly.</p>
						</div>
					</div>

					{isAdmin ? (
						<Button size="sm" className="gap-1.5" onClick={openCreatePage}>
							<Plus className="h-4 w-4" />
							Add Tutorial
						</Button>
					) : null}
				</div>
			</Card>

			{/* Active Video Player */}
			{activeVideo ? (
				<Card className="overflow-hidden p-4 sm:p-6">
					<div className="mb-3 flex items-start justify-between gap-3">
						<div>
							<h3 className="text-base font-bold text-foreground">{activeVideo.title}</h3>
							{activeVideo.description ? <p className="mt-0.5 text-xs text-muted-foreground">{activeVideo.description}</p> : null}
						</div>
						<div className="flex items-center gap-2">
							<a
								href={activeVideo.youtubeUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-input px-2.5 text-xs font-medium text-foreground hover:bg-accent"
							>
								<ExternalLink className="h-3.5 w-3.5" />
								YouTube
							</a>
							<Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setActiveVideo(null)} title="Close player">
								<X className="h-4 w-4" />
							</Button>
						</div>
					</div>

					{activeEmbedId ? (
						<div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-black">
							<iframe
								title={activeVideo.title}
								src={`https://www.youtube.com/embed/${activeEmbedId}?autoplay=1`}
								className="h-full w-full"
								allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
								allowFullScreen
							/>
						</div>
					) : (
						<div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
							Unable to embed this link directly.{' '}
							<a href={activeVideo.youtubeUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
								Open video on YouTube
							</a>
						</div>
					)}
				</Card>
			) : null}

			{/* Video Grid */}
			{isLoading ? (
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{[1, 2, 3].map((i) => (
						<Card key={i} className="h-64 animate-pulse overflow-hidden" />
					))}
				</div>
			) : tutorials.length === 0 ? (
				<Card className="p-8 text-center text-sm text-muted-foreground">
					{isAdmin
						? 'No tutorials published yet. Click "Add Tutorial" above to post your first YouTube video.'
						: 'No tutorials available yet.'}
				</Card>
			) : (
				<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
					{tutorials.map((item) => {
						const thumb = getThumbnailFromValues(item.youtubeUrl, item.coverImage);
						return (
							<Card key={item.id} className="group flex flex-col overflow-hidden transition-shadow hover:shadow-md">
								<button
									type="button"
									onClick={() => setActiveVideo(item)}
									className="relative aspect-video w-full overflow-hidden bg-muted text-left"
								>
									{thumb ? (
										<img
											src={thumb}
											alt={item.title}
											className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
											loading="lazy"
										/>
									) : (
										<div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary">
											<PlayCircle className="h-12 w-12" />
										</div>
									)}
									<div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/35">
										<span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform group-hover:scale-110">
											<Play className="ml-0.5 h-5 w-5 fill-current" />
										</span>
									</div>
								</button>

								<div className="flex flex-1 flex-col justify-between p-4">
									<div>
										<h3 className="line-clamp-2 text-sm font-bold text-foreground">{item.title}</h3>
										{item.description ? (
											<p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>
										) : null}
									</div>

									<div className="mt-4 flex items-center justify-between gap-2">
										<Button size="sm" variant="secondary" className="h-8 gap-1.5 text-xs" onClick={() => setActiveVideo(item)}>
											<Play className="h-3.5 w-3.5" />
											Watch Video
										</Button>

										{isAdmin ? (
											<div className="flex items-center gap-1">
												<Button
													variant="ghost"
													size="icon"
													className="h-8 w-8 text-muted-foreground hover:text-primary"
													onClick={() => openEditPage(item)}
													title="Edit tutorial"
												>
													<Pencil className="h-4 w-4" />
												</Button>
												<Button
													variant="ghost"
													size="icon"
													className="h-8 w-8 text-muted-foreground hover:text-destructive"
													onClick={() => removeTutorial(item)}
													title="Delete tutorial"
												>
													<Trash2 className="h-4 w-4" />
												</Button>
											</div>
										) : null}
									</div>
								</div>
							</Card>
						);
					})}
				</div>
			)}
		</div>
	);
}
