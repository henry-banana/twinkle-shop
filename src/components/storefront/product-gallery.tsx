"use client";

import Image from "next/image";
import { useState } from "react";

export function ProductGallery({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl: string | null;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative aspect-square overflow-hidden rounded-[2.5rem] border border-pink-100 bg-pink-50">
      {imageUrl && !failed ? (
        <Image
          src={imageUrl}
          alt={name}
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
  );
}
