"use client";

import { useState } from "react";

export function PhotoDropzone({
  multiple = false,
  disabled = false,
  onFilesSelected,
}: {
  multiple?: boolean;
  disabled?: boolean;
  onFilesSelected: (files: File[]) => void;
}) {
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    onFilesSelected(Array.from(fileList));
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (disabled) return;
        handleFiles(e.dataTransfer.files);
      }}
      className={`rounded-lg border-2 border-dashed p-4 text-center transition ${
        isDragging
          ? "border-amber-400 bg-amber-50"
          : "border-amber-200 bg-white"
      } ${disabled ? "opacity-60" : ""}`}
    >
      <p className="text-sm text-amber-800">
        Drag and drop {multiple ? "photos" : "a photo"} here
      </p>
      <p className="mt-1 text-xs text-amber-600">or choose from your device</p>
      <label className="mt-3 inline-block cursor-pointer rounded bg-amber-100 px-3 py-1.5 text-sm text-amber-900 hover:bg-amber-200">
        Select file{multiple ? "s" : ""}
        <input
          type="file"
          className="hidden"
          disabled={disabled}
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          multiple={multiple}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>
    </div>
  );
}
