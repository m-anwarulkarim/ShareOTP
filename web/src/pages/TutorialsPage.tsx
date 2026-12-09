import { useEffect, useState } from 'react';
import { ExternalLink, Play, PlayCircle, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { deleteJson, getJson, postJson, type TutorialItem, type User } from '@/api';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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

function getThumbnail(item: TutorialItem): string | null {
	if (item.coverImage) return item.coverImage;
	const id = extractYouTubeId(item.youtubeUrl);
	return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

export function TutorialsPage({ user }: { user: User }): JSX.Element {
	const isAdmin = user.role === 'admin';
	const [tutorials, setTutorials] = useState<TutorialItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [activeVideo, setActiveVideo] = useState<TutorialItem | null>(null);

	// Admin add form
	const [showForm, setShowForm] = useState(false);
	const [title, setTitle] = useState('');
	const [youtubeUrl, setYoutubeUrl] = useState('');
	const [coverImage, setCoverImage] = useState('');
	const [description, setDescription] = useState('');
	const [isCreating, setIsCreating] = useState(false);

	const load = (): void => {
		setIsLoading(true);
		getJson<{ tutorials: TutorialItem[] }>('/api/content/tutorials')
			.then((payload) => setTutorials(payload.tutorials))
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load tutorials'))
			.finally(() => setIsLoading(false));
	};

	useEffect(load, []);

	const createTutorial = (): void => {
		if (!title.trim() || !youtubeUrl.trim()) {
			toast.error('Video title and YouTube URL are required');
			return;
		}
		setIsCreating(true);
		postJson('/api/admin/tutorials', {
			title: title.trim(),
			youtubeUrl: youtubeUrl.trim(),
			coverImage: coverImage.trim() || undefined,
			description: description.trim() || undefined,
		})
			.then(() => {
				toast.success('Tutorial added');
				setTitle('');
				setYoutubeUrl('');
				setCoverImage('');
				setDescription('');
				setShowForm(false);
				load();
			})
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to add tutorial'))
			.finally(() => setIsCreating(false));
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
						<Button size="sm" variant={showForm ? 'outline' : 'default'} className="gap-1.5" onClick={() => setShowForm((v) => !v)}>
							{showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
							{showForm ? 'Cancel' : 'Add Tutorial'}
						</Button>
					) : null}
				</div>
			</Card>

			{/* Admin Add Tutorial Form */}
			{isAdmin && showForm ? (
				<Card className="p-6">
					<CardHeader className="p-0 pb-4">
						<CardTitle>Add YouTube Tutorial</CardTitle>
						<div className="text-xs text-muted-foreground">
							Paste any YouTube link (watch, youtu.be, shorts). Cover image is optional—YouTube thumbnail is used automatically.
						</div>
					</CardHeader>

					<div className="grid gap-4 sm:grid-cols-2">
						<div className="space-y-1.5">
							<Label htmlFor="tut-title">Title</Label>
							<Input
								id="tut-title"
								placeholder="e.g. How to get your Netflix login code"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="tut-url">YouTube Video URL</Label>
							<Input
								id="tut-url"
								placeholder="https://www.youtube.com/watch?v=..."
								value={youtubeUrl}
								onChange={(e) => setYoutubeUrl(e.target.value)}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="tut-cover">Cover Image URL (optional)</Label>
							<Input
								id="tut-cover"
								placeholder="https://example.com/cover.jpg (leave blank for YouTube thumbnail)"
								value={coverImage}
								onChange={(e) => setCoverImage(e.target.value)}
							/>
						</div>
						<div className="space-y-1.5">
							<Label htmlFor="tut-desc">Short Description (optional)</Label>
							<Input
								id="tut-desc"
								placeholder="Quick walkthrough for new customers"
								value={description}
								onChange={(e) => setDescription(e.target.value)}
							/>
						</div>
					</div>

					<div className="mt-5 flex justify-end gap-2">
						<Button variant="outline" onClick={() => setShowForm(false)}>
							Cancel
						</Button>
						<Button onClick={createTutorial} disabled={isCreating} className="gap-2">
							<Plus className="h-4 w-4" />
							{isCreating ? 'Adding…' : 'Publish Tutorial'}
						</Button>
					</div>
				</Card>
			) : null}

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
						const thumb = getThumbnail(item);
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
											<Button
												variant="ghost"
												size="icon"
												className="h-8 w-8 text-muted-foreground hover:text-destructive"
												onClick={() => removeTutorial(item)}
												title="Delete tutorial"
											>
												<Trash2 className="h-4 w-4" />
											</Button>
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
