import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Copy, ImageIcon, Link2, Replace, Search, Trash2, Upload, Crop as CropIcon,
} from "lucide-react";
import {
  Badge, Button, Drawer, EmptyState, ErrorState, Field, Input, LoadingSkeleton, Modal, PageHeader,
  RoleGate, Select, Tabs, Textarea, useToast,
} from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { CropSelection, MediaAsset, MediaKind } from "@ratvic/types";
import { useAuth } from "@/lib/auth";

const kinds: MediaKind[] = ["BANNER", "PRODUCT", "PROFILE", "THUMBNAIL", "SLICE", "GENERIC"];

const formatBytes = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);

/** Drag a rectangle over the image; the selection is sent to the API in source pixels. */
function CropSelector({ file, value, onChange }: { file: File; value: CropSelection | null; onChange: (crop: CropSelection | null) => void }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreview(url);
    setBox(null);
    onChange(null);
    return () => URL.revokeObjectURL(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const toPixels = (rect: { x: number; y: number; w: number; h: number }): CropSelection | null => {
    const img = imgRef.current;
    if (!img) return null;
    const scaleX = img.naturalWidth / img.clientWidth;
    const scaleY = img.naturalHeight / img.clientHeight;
    return {
      x: Math.round(rect.x * scaleX),
      y: Math.round(rect.y * scaleY),
      width: Math.round(rect.w * scaleX),
      height: Math.round(rect.h * scaleY),
    };
  };

  const relative = (event: React.PointerEvent) => {
    const rect = frameRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(event.clientX - rect.left, rect.width)),
      y: Math.max(0, Math.min(event.clientY - rect.top, rect.height)),
    };
  };

  return (
    <div className="space-y-2">
      <div
        ref={frameRef}
        className="relative cursor-crosshair overflow-hidden rounded-sm border border-line bg-bg"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          const point = relative(event);
          setDrag(point);
          setBox({ x: point.x, y: point.y, w: 0, h: 0 });
        }}
        onPointerMove={(event) => {
          if (!drag) return;
          const point = relative(event);
          setBox({
            x: Math.min(drag.x, point.x),
            y: Math.min(drag.y, point.y),
            w: Math.abs(point.x - drag.x),
            h: Math.abs(point.y - drag.y),
          });
        }}
        onPointerUp={() => {
          if (box && box.w > 8 && box.h > 8) onChange(toPixels(box));
          setDrag(null);
        }}
      >
        {preview ? <img ref={imgRef} src={preview} alt="Selected upload preview" className="block w-full select-none" draggable={false} /> : null}
        {box && box.w > 2 ? (
          <div
            className="pointer-events-none absolute border border-accent bg-accent/20"
            style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
          />
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <CropIcon className="size-3" aria-hidden /> Drag to crop. No selection keeps the full image.
        </span>
        {value ? (
          <span className="font-mono">
            {value.width}×{value.height} at {value.x},{value.y}
            <button type="button" className="ml-2 text-accent hover:underline" onClick={() => onChange(null)}>
              clear
            </button>
          </span>
        ) : (
          <span className="font-mono">full image</span>
        )}
      </div>
    </div>
  );
}

export default function MediaLibrary() {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<MediaKind | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [altDraft, setAltDraft] = useState("");

  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState({ kind: "GENERIC" as MediaKind, title: "", altText: "", folder: "library" });
  const [crop, setCrop] = useState<CropSelection | null>(null);

  const capabilities = useQuery({ queryKey: ["media", "capabilities"], queryFn: () => api.mediaCapabilities() });
  const media = useQuery({
    queryKey: ["media", kind, query, page],
    queryFn: () => api.listMedia({ page, size: 12, kind: kind === "ALL" ? undefined : kind, q: query || undefined }),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["media"] });
  };

  const upload = useMutation({
    mutationFn: () => api.uploadMedia({ file: file!, kind: meta.kind, title: meta.title, altText: meta.altText, folder: meta.folder, crop: crop ?? undefined }),
    onSuccess: (asset) => {
      invalidate();
      push({ tone: "success", title: "Image uploaded", description: `${asset.title} · ${asset.variants.length} variants generated` });
      setUploadOpen(false);
      setFile(null);
      setCrop(null);
      setMeta({ kind: "GENERIC", title: "", altText: "", folder: "library" });
    },
    onError: (error) => push({ tone: "error", title: "Upload failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  const replace = useMutation({
    mutationFn: ({ id, replacement }: { id: string; replacement: File }) => api.replaceMedia({ id, file: replacement, crop: crop ?? undefined }),
    onSuccess: (asset) => {
      invalidate();
      setSelected(asset);
      push({ tone: "success", title: "Image replaced", description: `Media id unchanged, now version ${asset.version}.` });
      setCrop(null);
    },
    onError: (error) => push({ tone: "error", title: "Replace failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  const saveAlt = useMutation({
    mutationFn: () => api.updateMedia(selected!.id, { altText: altDraft }),
    onSuccess: (asset) => {
      invalidate();
      setSelected(asset);
      push({ tone: "success", title: "Metadata saved" });
    },
    onError: (error) => push({ tone: "error", title: "Could not save", description: error instanceof Error ? error.message : "Try again." }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteMedia(id),
    onSuccess: () => {
      invalidate();
      setDeleteTarget(null);
      setSelected(null);
      push({ tone: "success", title: "Image deleted", description: "Objects removed from storage; the row is soft-deleted." });
    },
    onError: (error) => push({ tone: "error", title: "Delete failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      push({ tone: "success", title: "URL copied" });
    } catch {
      push({ tone: "error", title: "Copy blocked by the browser", description: "Select the URL and copy it manually." });
    }
  };

  // Mirrors the server rule: the API rejects deletion below ADMIN, so the control is not
  // offered to other roles instead of failing after the click.
  const canDelete = user?.role === "OWNER" || user?.role === "ADMIN";
  const items = media.data?.items ?? [];
  const preview = useMemo(() => selected?.variants.find((v) => !v.thumbnail && v.width >= 640) ?? selected?.variants[0], [selected]);

  useEffect(() => {
    if (selected) setAltDraft(selected.altText);
  }, [selected]);

  return (
    <div>
      <PageHeader
        eyebrow="Media library"
        title="Images and assets"
        description="One library for banners, product shots, profile pictures and slices. Binaries live in Cloudflare R2; this screen only ever handles metadata and signed URLs."
        actions={
          <>
            {capabilities.data ? (
              <Badge tone={capabilities.data.storageProvider.startsWith("mock") ? "warning" : "success"}>
                {capabilities.data.storageProvider}
              </Badge>
            ) : null}
            <Button size="sm" onClick={() => setUploadOpen(true)} icon={<Upload className="size-3.5" aria-hidden />}>
              Upload image
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={[{ id: "ALL", label: "All" }, ...kinds.map((k) => ({ id: k, label: k }))]}
          value={kind}
          onChange={(id) => {
            setKind(id as MediaKind | "ALL");
            setPage(0);
          }}
        />
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" aria-hidden />
          <Input
            aria-label="Search media by title"
            placeholder="Search by title"
            className="pl-9"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(0);
            }}
          />
        </div>
      </div>

      {media.isLoading ? (
        <LoadingSkeleton rows={3} label="Loading media" />
      ) : media.isError ? (
        <ErrorState description="The media library could not be loaded." onRetry={() => media.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={query ? "No images match that search" : "No images yet"}
          description={query ? "Try a different title, or clear the search." : "Upload a banner, product shot or profile picture to start the library."}
          action={<Button size="sm" variant="secondary" onClick={() => setUploadOpen(true)}>Upload the first image</Button>}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((asset) => {
            const thumb = asset.variants.find((v) => v.thumbnail) ?? asset.variants[0];
            return (
              <li key={asset.id}>
                <button
                  type="button"
                  onClick={() => setSelected(asset)}
                  className="group w-full overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-accent/40"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-bg">
                    {thumb ? <img src={thumb.url} alt={asset.altText} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : null}
                    <span className="absolute left-2 top-2">
                      <Badge tone="accent">{asset.kind}</Badge>
                    </span>
                    {asset.version > 1 ? (
                      <span className="absolute right-2 top-2 font-mono text-[10px] text-ink-muted">v{asset.version}</span>
                    ) : null}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-[13px] text-ink">{asset.title}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                      {asset.width}×{asset.height} · {formatBytes(asset.sizeBytes)} · {asset.variants.length} variants
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {media.data && media.data.totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Page {media.data.page + 1} of {media.data.totalPages} · {media.data.total} assets
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button size="sm" variant="secondary" disabled={!media.data.hasNext} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      ) : null}

      {/* ------------------------------------------------------------ detail */}
      <Drawer open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.title ?? "Asset"}>
        {selected ? (
          <div className="space-y-5">
            {preview ? <img src={preview.url} alt={selected.altText} className="w-full rounded-sm border border-line" /> : null}

            <dl className="grid grid-cols-2 gap-3">
              {[
                { k: "Media id", v: selected.id.slice(0, 8) },
                { k: "Version", v: String(selected.version) },
                { k: "Dimensions", v: `${selected.width}×${selected.height}` },
                { k: "Size", v: formatBytes(selected.sizeBytes) },
                { k: "Type", v: selected.mimeType },
                { k: "Folder", v: selected.folder },
              ].map((row) => (
                <div key={row.k} className="rounded-sm border border-line bg-bg/50 p-2.5">
                  <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-muted">{row.k}</dt>
                  <dd className="mt-0.5 truncate text-[12px] text-ink">{row.v}</dd>
                </div>
              ))}
            </dl>

            <Field label="Alt text" htmlFor="media-alt" hint="Required for accessibility. Saved with the asset, not the file.">
              <Textarea id="media-alt" value={altDraft} onChange={(event) => setAltDraft(event.target.value)} />
            </Field>
            <Button size="sm" loading={saveAlt.isPending} onClick={() => saveAlt.mutate()}>Save metadata</Button>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">Generated variants</p>
              <ul className="mt-2 divide-y divide-line rounded-sm border border-line">
                {selected.variants.map((variant) => (
                  <li key={variant.objectKey} className="flex items-center justify-between gap-2 px-3 py-2">
                    <span className="font-mono text-[11px] text-ink-secondary">
                      {variant.format} · {variant.width}×{variant.height}{variant.thumbnail ? " · thumb" : ""}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[10px] text-ink-muted">{formatBytes(variant.sizeBytes)}</span>
                      <button type="button" aria-label={`Copy URL for ${variant.width}px ${variant.format}`} className="text-ink-muted hover:text-accent" onClick={() => copy(variant.url)}>
                        <Copy className="size-3.5" aria-hidden />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 rounded-sm border border-line bg-bg/50 p-3">
              <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                <Link2 className="size-3" aria-hidden /> Stable reference
              </p>
              <p className="text-[11px] leading-relaxed text-ink-secondary">
                Content references the media id <span className="font-mono text-ink">{selected.id}</span>. Replacing the
                file keeps this id and bumps the version, so nothing breaks while cached URLs change.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-line pt-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-line-strong px-3 py-2 text-[13px] text-ink hover:border-accent/60">
                <Replace className="size-3.5" aria-hidden />
                Replace file
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => {
                    const replacement = event.target.files?.[0];
                    if (replacement) replace.mutate({ id: selected.id, replacement });
                    event.target.value = "";
                  }}
                />
              </label>
              {canDelete ? (
                <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(selected)} icon={<Trash2 className="size-3.5" aria-hidden />}>
                  Delete
                </Button>
              ) : (
                <span className="self-center text-[11px] text-ink-muted">Deleting requires the ADMIN role</span>
              )}
            </div>
          </div>
        ) : null}
      </Drawer>

      {/* ------------------------------------------------------------ upload */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload image"
        description="Variants are generated server-side. The original is kept so a re-crop never re-encodes a lossy derivative."
        size="lg"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button size="sm" loading={upload.isPending} disabled={!file} onClick={() => upload.mutate()}>
              Upload and generate variants
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Image file" htmlFor="media-file" required hint={`Up to ${capabilities.data ? formatBytes(capabilities.data.maxUploadBytes) : "20 MB"} · JPEG, PNG, WebP, AVIF or GIF`}>
            <input
              id="media-file"
              type="file"
              accept="image/*"
              className="w-full rounded-sm border border-line bg-bg px-3 py-2 text-[13px] text-ink-secondary file:mr-3 file:rounded-sm file:border-0 file:bg-surface-elevated file:px-2.5 file:py-1 file:text-xs file:text-ink"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </Field>

          {file ? <CropSelector file={file} value={crop} onChange={setCrop} /> : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Usage" htmlFor="media-kind" required>
              <Select id="media-kind" value={meta.kind} onChange={(event) => setMeta({ ...meta, kind: event.target.value as MediaKind })}>
                {kinds.map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </Select>
            </Field>
            <Field label="Folder" htmlFor="media-folder">
              <Input id="media-folder" value={meta.folder} onChange={(event) => setMeta({ ...meta, folder: event.target.value })} placeholder="website" />
            </Field>
            <Field label="Title" htmlFor="media-title">
              <Input id="media-title" value={meta.title} onChange={(event) => setMeta({ ...meta, title: event.target.value })} placeholder="Homepage hero" />
            </Field>
            <Field label="Alt text" htmlFor="media-alt-new" hint="Describe the image for screen readers.">
              <Input id="media-alt-new" value={meta.altText} onChange={(event) => setMeta({ ...meta, altText: event.target.value })} placeholder="Operations dashboard on a dark background" />
            </Field>
          </div>
        </div>
      </Modal>

      {/* ------------------------------------------------------------ delete */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this image"
        description={deleteTarget?.title}
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" size="sm" disabled={!canDelete} loading={remove.isPending} onClick={() => deleteTarget && remove.mutate(deleteTarget.id)}>
              Delete image
            </Button>
          </>
        }
      >
        <RoleGate allowed={["OWNER", "ADMIN"]} role={user?.role ?? "VIEWER"}>
          <p className="text-[13px] leading-relaxed text-ink-secondary">
            The metadata row is soft-deleted and every generated variant is removed from storage. Any content still
            pointing at this media id will show a broken image, so check usage before deleting.
          </p>
        </RoleGate>
      </Modal>
    </div>
  );
}
