"use client";

import { useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FileUploader({
  accept = "image/*",
  maxFiles = 1,
  onChange,
  className,
}: {
  accept?: string;
  maxFiles?: number;
  onChange?: (files: File[]) => void;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);

  function update(next: File[]) {
    const clipped = next.slice(0, maxFiles);
    setFiles(clipped);
    onChange?.(clipped);
  }

  return (
    <div className={cn("space-y-3", className)}>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-sm text-muted-foreground transition-colors hover:border-blue-500 hover:bg-blue-100/30"
      >
        <Upload className="h-5 w-5 text-blue-600" />
        <span>Tap to upload</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={maxFiles > 1}
        className="hidden"
        onChange={(e) => update(Array.from(e.target.files ?? []))}
      />
      {files.length ? (
        <ul className="space-y-2">
          {files.map((f) => (
            <li
              key={`${f.name}-${f.size}`}
              className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-surface px-3 text-sm"
            >
              <span className="truncate">{f.name}</span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-9 w-9"
                aria-label={`Remove ${f.name}`}
                onClick={() => update(files.filter((x) => x !== f))}
              >
                <X className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
