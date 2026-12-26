import { useEffect, useState } from 'react';

/**
 * Keeps modals positioned inside the visible parent viewport when TOC is rendered
 * inside an auto-resized iframe (DIrectory-ServicesV2).
 */
export function useEmbeddedModalStyle(baseZIndex: string = 'z-50') {
  const isEmbedded =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('embedded') === '1';
  const [viewportTop, setViewportTop] = useState<number | null>(null);

  useEffect(() => {
    if (!isEmbedded) return;
    const onMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'toc:viewport' && typeof e.data.top === 'number') {
        const docH = document.documentElement.scrollHeight || 1200;
        const nextTop = Math.max(24, Math.min(Math.round(e.data.top) + 32, Math.max(24, docH - 640)));
        setViewportTop(nextTop);
      }
    };
    window.addEventListener('message', onMessage);
    window.parent?.postMessage({ type: 'toc:requestViewport' }, '*');
    return () => window.removeEventListener('message', onMessage);
  }, [isEmbedded]);

  const overlayClass = isEmbedded
    ? `fixed inset-0 ${baseZIndex} bg-[#003764]/45 backdrop-blur-[1px] flex items-start justify-center p-4 overflow-y-auto`
    : `fixed inset-0 ${baseZIndex} bg-[#003764]/45 backdrop-blur-[1px] flex items-center justify-center p-4`;

  const overlayStyle =
    isEmbedded && viewportTop !== null ? { paddingTop: `${viewportTop}px` } : undefined;

  return { isEmbedded, overlayClass, overlayStyle };
}
