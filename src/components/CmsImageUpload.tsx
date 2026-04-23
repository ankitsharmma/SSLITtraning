import { useRef, useState, useCallback } from "react";
import { uploadsApi } from "@/lib/api";
import { Upload, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  disabled?: boolean;
  /** Square preview size in px */
  previewSize?: number;
  /** Larger dashed drop zone + drag-and-drop */
  dropzone?: boolean;
};

export function CmsImageUpload({ label, value, onChange, disabled, previewSize = 96, dropzone = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const uploadFile = useCallback(
    async (f: File) => {
      if (!f.type.startsWith("image/")) {
        setError("Please drop an image file.");
        return;
      }
      setError(null);
      setUploading(true);
      try {
        const { url } = await uploadsApi.uploadImage(f);
        onChange(url);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      }
      setUploading(false);
    },
    [onChange]
  );

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    await uploadFile(f);
    e.target.value = "";
  }

  function onDragOver(e: React.DragEvent) {
    if (!dropzone || disabled || uploading) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }

  function onDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }

  async function onDrop(e: React.DragEvent) {
    if (!dropzone || disabled || uploading) return;
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) await uploadFile(f);
  }

  return (
    <div>
      <label className="text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">{label}</label>
      <div className="flex flex-wrap items-start gap-3">
        {value ? (
          <div
            className="relative rounded-lg border border-border overflow-hidden bg-muted shrink-0"
            style={{ width: previewSize, height: previewSize }}
          >
            <img src={value} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              title="Remove image"
              disabled={disabled || uploading}
              onClick={() => onChange("")}
              className="absolute top-1 right-1 p-1 rounded-md bg-background/90 text-muted-foreground hover:text-destructive shadow-sm"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}
        <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/x-icon,.ico"
            className="hidden"
            onChange={onFile}
          />
          {dropzone ? (
            <div
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => !disabled && !uploading && inputRef.current?.click()}
              className={cn(
                "rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors cursor-pointer",
                dragOver ? "border-primary bg-primary/5" : "border-border bg-muted/30 hover:border-primary/40",
                (disabled || uploading) && "opacity-50 pointer-events-none cursor-not-allowed"
              )}
            >
              {uploading ? (
                <Loader2 size={24} className="animate-spin mx-auto text-primary" />
              ) : (
                <>
                  <Upload size={22} className="mx-auto text-muted-foreground mb-2" />
                  <p className="font-sans text-sm text-foreground">Drop image here or click to upload</p>
                  <p className="text-[11px] text-muted-foreground mt-1">JPEG, PNG, WebP, GIF, SVG — max 8 MB</p>
                </>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => inputRef.current?.click()}
                className="btn-outline text-sm inline-flex items-center gap-2 px-3 py-2 disabled:opacity-50"
              >
                {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
              </button>
              <p className="text-[11px] text-muted-foreground max-w-xs">JPEG, PNG, WebP, GIF, or SVG — max 8 MB.</p>
            </>
          )}
        </div>
      </div>
      {error ? <p className="text-xs text-destructive mt-1">{error}</p> : null}
    </div>
  );
}
