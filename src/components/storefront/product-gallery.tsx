"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductGallery({
  name,
  images,
}: {
  name: string;
  images: Array<{ id: string; url: string; altText: string | null }>;
}) {
  const [selectedId, setSelectedId] = useState(images[0]?.id);
  const [failed, setFailed] = useState(false);
  const [failedThumbnails, setFailedThumbnails] = useState<Set<string>>(
    new Set(),
  );
  const selected = images.find((image) => image.id === selectedId) ?? images[0];
  return (
    <div className="space-y-3">
      <div className="relative aspect-square overflow-hidden rounded-[2.5rem] border border-pink-100 bg-pink-50">
        {selected && !failed ? (
          <Image
            src={selected.url}
            alt={selected.altText || name}
            fill
            priority
            unoptimized
            className="object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          <div
            role="img"
            aria-label={`Chưa có ảnh cho ${name}`}
            className="flex h-full items-center justify-center text-7xl"
          >
            🧶
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2" aria-label="Ảnh sản phẩm">
          {images.map((image) => (
            <button
              className={`relative aspect-square overflow-hidden rounded-xl border-2 ${image.id === selected?.id ? "border-[var(--pink-dark)]" : "border-transparent"}`}
              key={image.id}
              type="button"
              onClick={() => {
                setSelectedId(image.id);
                setFailed(false);
              }}
            >
              {failedThumbnails.has(image.id) ? (
                <span
                  className="flex h-full items-center justify-center text-2xl"
                  aria-label={`Không tải được ${image.altText || `${name} - ảnh phụ`}`}
                >
                  🧶
                </span>
              ) : (
                <Image
                  src={image.url}
                  alt={image.altText || `${name} - ảnh phụ`}
                  fill
                  unoptimized
                  className="object-cover"
                  onError={() =>
                    setFailedThumbnails((current) =>
                      new Set(current).add(image.id),
                    )
                  }
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
