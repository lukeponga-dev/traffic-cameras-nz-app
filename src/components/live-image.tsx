"use client";

import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { Skeleton } from './ui/skeleton';
import { cn } from '@/lib/utils';

interface LiveImageProps {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
  refreshInterval?: number;
}

export default function LiveImage({
  src, alt, priority = false, sizes = '100vw', className, refreshInterval = 60000,
}: LiveImageProps) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(priority);
  const [imageUrl, setImageUrl] = useState('');
  const lastRequest = useRef('');
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading');

  // Avoid hundreds of network requests from offscreen catalogue cards.
  useEffect(() => {
    if (!container.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '100px' });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    lastRequest.current = '';
    setImageUrl('');
    setState('loading');
  }, [src]);

  useEffect(() => {
    if (!src || !visible) return;
    const refresh = () => {
      if (document.visibilityState === 'hidden') return;
      const url = new URL(src);
      url.searchParams.set('t', String(Math.floor(Date.now() / 60000)));
      // The same minute can be revisited on scroll or tab focus.
      const next = url.toString();
      if (lastRequest.current === next) return;
      lastRequest.current = next;
      setState('loading');
      setImageUrl(next);
    };
    refresh();
    const timer = window.setInterval(refresh, Math.max(refreshInterval, 60000));
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [src, visible, refreshInterval]);

  return (
    <div ref={container} className="absolute inset-0">
      {!src || state === 'error' ? (
        <div role="status" className="absolute inset-0 flex items-center justify-center bg-muted px-3 text-center text-sm text-muted-foreground">
          Camera image unavailable
        </div>
      ) : (
        <>
          {state === 'loading' && <Skeleton className="absolute inset-0" />}
          {imageUrl && <Image key={imageUrl} src={imageUrl} alt={alt} fill
            className={cn('object-cover transition-opacity duration-300', state === 'loaded' ? 'opacity-100' : 'opacity-0', className)}
            sizes={sizes} priority={priority} unoptimized
            onLoad={() => setState('loaded')} onError={() => setState('error')} />}
        </>
      )}
    </div>
  );
}
