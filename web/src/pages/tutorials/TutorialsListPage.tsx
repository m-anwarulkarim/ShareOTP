import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, Pencil, Play, PlayCircle, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { deleteJson, getJson, type TutorialItem, type User } from '@/api';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { extractYouTubeId, getThumbnailFromValues } from './youtube';

export function TutorialsListPage({ user }: { user: User }): JSX.Element {
	const isAdmin = user.role === 'admin';
	const base = isAdmin ? '/admin/tutorials' : '/dashboard/tutorials';
	const navigate = useNavigate();
	const [tutorials, setTutorials] = useState<TutorialItem[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [activeVideo, setActiveVideo] = useState<TutorialItem | null>(null);

	const load = (): void => {
		setIsLoading(true);
		getJson<{ tutorials: TutorialItem[] }>('/api/content/tutorials')
			.then((payload) => setTutorials(payload.tutorials))
			.catch((error: unknown) => toast.error(error instanceof Error ? error.message : 'Unable to load tutorials'))
			.finally(() => setIsLoading(false));
	};

	useEffect(load, []);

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
						<Button size="sm" className="gap-1.5" onClick={() => navigate(`${base}/new`)}>
							<Plus className="h-4 w-4" />
							Add Tutorial
						</Button>
					) : null}
				</div>
			</Card>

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

			{isLoading ? (
				<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
					{[1, 2, 3].map((i) => (
						<Card key={i} className="overflow-hidden p-0">
							<Skeleton className="aspect-video w-full rounded-none" />
							<div className="space-y-2 p-4">
								<Skeleton className="h-4 w-3/4" />
								<Skeleton className="h-3 w-1/2" />
							</div>
						</Card>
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
													onClick={() => navigate(`${base}/${item.id}/edit`)}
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
