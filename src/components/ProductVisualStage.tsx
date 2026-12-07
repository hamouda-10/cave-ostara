import { useEffect, useState } from 'react';
import { ProductVisual } from '../data/products';
import { getKeyedStillDataUrl } from '../lib/assets';

interface ProductVisualStageProps {
  visual: ProductVisual;
  alt: string;
  className?: string;
}

const BACKDROP_STYLES: Record<ProductVisual['backdrop'], string> = {
  obsidian:
    'bg-[radial-gradient(ellipse_at_50%_42%,#241b0f_0%,#110d06_56%,#090703_100%)]',
  ivory:
    'bg-[radial-gradient(ellipse_at_50%_45%,#f7f1e3_0%,#ede4cf_68%,#e2d6bc_100%)]',
  bronze:
    'bg-[radial-gradient(ellipse_at_50%_42%,#2d2111_0%,#161007_58%,#0b0803_100%)]',
  slate:
    'bg-[radial-gradient(ellipse_at_55%_48%,#1d180e_0%,#100d06_65%,#090703_100%)]',
};

export function ProductVisualStage({ visual, alt, className = '' }: ProductVisualStageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(
    visual.kind === 'photo' ? visual.src : ''
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);

    if (visual.kind === 'photo') {
      setResolvedSrc(visual.src);
      return;
    }

    setResolvedSrc('');
    getKeyedStillDataUrl(visual.src).then((dataUrl) => {
      if (!active) return;
      if (dataUrl) {
        setResolvedSrc(dataUrl);
      } else {
        setFailed(true);
      }
    });

    return () => {
      active = false;
    };
  }, [visual.kind, visual.src]);

  const isIvory = visual.backdrop === 'ivory';

  return (
    <div
      className={`relative overflow-hidden select-none ${BACKDROP_STYLES[visual.backdrop]} ${className}`}
    >
      {/* Subtle studio floor vignette for keyed cutouts */}
      {visual.kind === 'keyed' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-[10%] mx-auto h-8 w-[64%] rounded-full blur-md"
          style={{
            background: isIvory
              ? 'radial-gradient(ellipse, rgba(70,55,30,0.28) 0%, rgba(70,55,30,0) 72%)'
              : 'radial-gradient(ellipse, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 74%)',
          }}
        />
      )}

      {!failed && resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
            visual.kind === 'keyed' ? 'object-contain p-2' : 'object-cover'
          }`}
          style={{
            transform: visual.scale && visual.scale !== 1 ? `scale(${visual.scale})` : undefined,
            objectPosition: visual.position || 'center',
          }}
        />
      ) : (
        /* Graceful fallback studio plate (Zero-Broken-Image Policy) */
        <div
          className={`flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center ${
            isIvory ? 'text-[#1b170a]/70' : 'text-[#c2a670]/75'
          }`}
        >
          <svg
            width="44"
            height="44"
            viewBox="0 0 44 44"
            fill="none"
            aria-hidden="true"
            className="opacity-70"
          >
            <circle cx="22" cy="22" r="19" stroke="currentColor" strokeWidth="1.2" />
            <path
              d="M22 8L35 28H9L22 8Z"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-ruqaa text-xl">{alt}</span>
        </div>
      )}
    </div>
  );
}
