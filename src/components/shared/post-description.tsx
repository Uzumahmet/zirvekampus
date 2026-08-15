'use client';

import React, { useState } from 'react';
import Link from 'next/link';

interface PostDescriptionProps {
  description: string;
  maxChars?: number;
}

export default function PostDescription({ description, maxChars = 140 }: PostDescriptionProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!description) return null;

  const isLong = description.length > maxChars;
  const shouldTruncate = isLong && !isExpanded;
  const displayText = shouldTruncate ? description.slice(0, maxChars) : description;

  // Function to format mentions and hashtags
  const formatText = (text: string) => {
    const regex = /(#[a-zA-Z0-9çıüğöşÇİÜĞÖŞ_]+|@[a-zA-Z0-9_.-]+)/g;
    const parts = text.split(regex);

    return parts.map((part, index) => {
      if (part.startsWith('#')) {
        const tag = part.slice(1);
        return (
          <Link
            key={index}
            href={`/kesfet?q=${encodeURIComponent(part)}`}
            className="text-blue-500 hover:text-blue-600 hover:underline font-semibold"
            onClick={(e) => e.stopPropagation()}
          >
            {part}
          </Link>
        );
      } else if (part.startsWith('@')) {
        const username = part.slice(1);
        return (
          <Link
            key={index}
            href={`/${username}`}
            className="text-blue-500 hover:text-blue-600 hover:underline font-semibold"
            onClick={(e) => e.stopPropagation()}
          >
            {part}
          </Link>
        );
      }
      return part;
    });
  };

  return (
    <div className="px-4 pb-3 text-sm text-foreground/90 whitespace-pre-wrap break-words leading-relaxed mt-2.5">
      <span>{formatText(displayText)}</span>
      {isLong && (
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-muted-foreground hover:text-foreground font-semibold ml-1.5 text-xs transition-colors focus:outline-none"
        >
          {shouldTruncate ? '... daha fazla' : ' daha az'}
        </button>
      )}
    </div>
  );
}
