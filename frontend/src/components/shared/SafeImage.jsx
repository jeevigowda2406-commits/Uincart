import { useState } from 'react';

const FALLBACK_IMAGES = {
  product: '/images/product-image-placeholder.svg',
  profile: '/images/profile-image-placeholder.svg',
};

export function SafeImage({
  src,
  alt,
  width,
  height,
  purpose = 'product',
  ...imageProps
}) {
  const fallbackSrc = FALLBACK_IMAGES[purpose] || FALLBACK_IMAGES.product;
  const [failedSrc, setFailedSrc] = useState(null);
  const [fallbackUnavailable, setFallbackUnavailable] = useState(false);
  const showingFallback = !src || failedSrc === src;

  function handleError() {
    if (showingFallback) {
      setFallbackUnavailable(true);
    } else {
      setFailedSrc(src);
    }
  }

  return (
    <img
      {...imageProps}
      src={showingFallback ? fallbackSrc : src}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      onError={handleError}
      style={{
        ...imageProps.style,
        ...(showingFallback && fallbackUnavailable ? { visibility: 'hidden' } : {}),
      }}
    />
  );
}
