import { useMemo, useState } from 'react';
import type { ProductType } from '../../types/marketplace';
import {
  COVER_SAFE_CROP_TEMPLATES,
  generateProductCoverDataUri,
} from '../../utils/coverGenerator';

interface ProductThumbnailProps {
  src: string;
  alt: string;
  type: ProductType;
  className?: string;
}

export function ProductThumbnail({ src, alt, type, className = '' }: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);

  const cropSpec = COVER_SAFE_CROP_TEMPLATES[type] ?? COVER_SAFE_CROP_TEMPLATES.course;

  const fallbackCoverUri = useMemo(
    () =>
      generateProductCoverDataUri({
        title: alt || 'Digital Wealth Creators',
        type,
      }),
    [alt, type]
  );

  if (failed || !src) {
    return (
      <img
        src={fallbackCoverUri}
        alt={alt}
        width={800}
        height={450}
        loading="lazy"
        decoding="async"
        className={`object-cover ${cropSpec.objectPositionClass} ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={800}
      height={450}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${cropSpec.objectPositionClass} ${className}`}
    />
  );
}
