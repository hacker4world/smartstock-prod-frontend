import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, DragEvent } from "react";
import { AlertCircle, ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const ALLOWED_AI_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);
export const AI_IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";
export const MAX_AI_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_AI_IMAGE_DIMENSION = 1568;

export interface AiDisplayImage {
  id?: number;
  url: string;
  fileName: string;
  previewUrl?: string;
}

export function validateAiImageFile(file: File): string | null {
  if (!ALLOWED_AI_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return "Format non supporté. Utilisez une image PNG, JPEG, WEBP ou GIF.";
  }
  if (file.size === 0) {
    return "Le fichier image est vide.";
  }
  if (file.size > MAX_AI_IMAGE_BYTES) {
    return "L'image dépasse la taille maximale autorisée (10 Mo).";
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function extractClipboardImage(
  event: ClipboardEvent<HTMLElement>,
): File | null {
  const items = event.clipboardData?.items;
  if (!items) return null;
  for (const item of Array.from(items)) {
    if (item.kind === "file" && item.type.startsWith("image/")) {
      return item.getAsFile();
    }
  }
  return null;
}

export function extractDroppedImage(event: DragEvent<HTMLElement>): File | null {
  const files = event.dataTransfer?.files;
  if (!files || files.length === 0) return null;
  for (const file of Array.from(files)) {
    if (file.type.startsWith("image/")) {
      return file;
    }
  }
  return files[0] ?? null;
}

/**
 * Downscales very large photos client-side before upload to reduce payload size
 * and token cost. Falls back to the original file for GIFs or when canvas is
 * unavailable.
 */
export async function downscaleAiImageIfNeeded(
  file: File,
  maxDimension = MAX_AI_IMAGE_DIMENSION,
): Promise<File> {
  if (file.type === "image/gif" || typeof document === "undefined") {
    return file;
  }
  if (typeof createImageBitmap !== "function") {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    const longest = Math.max(width, height);
    if (longest <= maxDimension) return file;

    const scale = maxDimension / longest;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, 0.88),
    );
    if (!blob || blob.size >= file.size) return file;

    return new File([blob], file.name, {
      type: outputType,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    bitmap?.close?.();
  }
}

function isLocalUrl(url: string): boolean {
  return url.startsWith("blob:") || url.startsWith("data:");
}

export function AiAttachmentButton({
  onFileSelected,
  disabled,
  className,
  iconClassName,
}: {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
  className?: string;
  iconClassName?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={AI_IMAGE_ACCEPT}
        className="hidden"
        aria-label="Joindre une image"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFileSelected(file);
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        title="Joindre une image (PNG, JPEG, WEBP, GIF)"
        aria-label="Joindre une image"
        className={cn(
          "inline-flex shrink-0 items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-40",
          className,
        )}
      >
        <ImagePlus className={cn("h-4 w-4", iconClassName)} />
      </button>
    </>
  );
}

export function AiAttachmentPreviewStrip({
  file,
  previewUrl,
  error,
  uploading,
  onRemove,
  compact = false,
}: {
  file: File | null;
  previewUrl: string | null;
  error: string | null;
  uploading?: boolean;
  onRemove: () => void;
  compact?: boolean;
}) {
  if (!file && !error) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-1.5",
        compact ? "px-2.5 pt-2" : "px-4 pt-3 sm:px-5",
      )}
    >
      {file && previewUrl && (
        <div
          className={cn(
            "inline-flex w-fit max-w-full items-center gap-2 rounded-xl border border-border/70 bg-background/80 pr-1.5 shadow-sm",
            compact ? "p-1" : "p-1.5",
          )}
        >
          <div className="relative shrink-0 overflow-hidden rounded-lg border border-border/50">
            <img
              src={previewUrl}
              alt={file.name}
              className={cn(
                "object-cover",
                compact ? "h-9 w-9" : "h-11 w-11",
              )}
            />
            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              </span>
            )}
          </div>
          <div className="min-w-0 max-w-[200px]">
            <p className="truncate text-xs font-medium text-foreground">
              {file.name}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {uploading ? "Envoi…" : formatFileSize(file.size)}
            </p>
          </div>
          <button
            type="button"
            onClick={onRemove}
            disabled={uploading}
            aria-label="Retirer l'image jointe"
            title="Retirer l'image"
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-1 text-[11px] text-destructive"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{error}</span>
          <button
            type="button"
            onClick={onRemove}
            aria-label="Fermer l'erreur"
            className="ml-0.5 rounded p-0.5 hover:bg-destructive/15"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
}

export function AiMessageImages({
  images,
  compact = false,
}: {
  images: AiDisplayImage[];
  compact?: boolean;
}) {
  const [lightboxImage, setLightboxImage] = useState<AiDisplayImage | null>(
    null,
  );

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxImage]);

  if (images.length === 0) return null;

  return (
    <>
      <div className={cn("flex flex-wrap gap-2", compact ? "mb-1.5" : "mb-2")}>
        {images.map((image, idx) => {
          const src = image.previewUrl || image.url;
          const useCredentials = !isLocalUrl(src);
          return (
            <button
              key={`${image.id ?? image.fileName}-${idx}`}
              type="button"
              onClick={() => setLightboxImage(image)}
              aria-label={`Agrandir ${image.fileName}`}
              className="group relative overflow-hidden rounded-xl border border-white/25 bg-black/15 shadow-sm transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <img
                src={src}
                alt={image.fileName}
                crossOrigin={useCredentials ? "use-credentials" : undefined}
                className={cn(
                  "block object-cover",
                  compact
                    ? "max-h-36 max-w-[200px]"
                    : "max-h-56 max-w-[280px]",
                )}
              />
            </button>
          );
        })}
      </div>

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.fileName}
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Fermer l'aperçu"
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImage.previewUrl || lightboxImage.url}
            alt={lightboxImage.fileName}
            crossOrigin={
              !isLocalUrl(lightboxImage.previewUrl || lightboxImage.url)
                ? "use-credentials"
                : undefined
            }
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
}
