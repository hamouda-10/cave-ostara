import { useEffect, useRef, useState, useCallback, ReactNode } from 'react';
import { ShoppingBag } from 'lucide-react';
import { ChromaKeyer, STILLS, VIDEOS } from './lib/assets';
import { Product, ProductVariant } from './data/products';
import { ShopSection } from './components/ShopSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartCheckoutDrawer, CartItem } from './components/CartCheckoutDrawer';
import { ConciergeModal, MenuOverlay } from './components/Overlays';

const SECTION_COUNT = 4; // 0: Ageing, 1: Separation, 2: Board, 3: Cellar Boutique
const DESIGN_HEIGHTS = [885, 848, 813] as const;
const S1_LOOP_CROSSFADE = 0.2;
const S1_LOOP_TRIGGER = 122 / 25 - S1_LOOP_CROSSFADE; // 4.68s
const MIN_STEP_GAP_MS = 1100;
const CART_STORAGE_KEY = 'cave_ostara_cart_v1';

interface WordRevealProps {
  text: string;
  visible: boolean;
  baseDelayMs: number;
  staggerMs: number;
  reducedMotion: boolean;
}

/**
 * Splits Arabic Ruqaa headlines by word (not individual letters!) so cursive
 * Arabic connections and Ruqaa ligatures remain 100% authentic and unbroken.
 */
function WordReveal({
  text,
  visible,
  baseDelayMs,
  staggerMs,
  reducedMotion,
}: WordRevealProps) {
  const words = text.split(' ');
  return (
    <>
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <span
            className="reveal-word"
            style={{
              transitionDelay:
                reducedMotion || !visible ? '0ms' : `${baseDelayMs + i * staggerMs}ms`,
            }}
          >
            {word}
          </span>
          {i < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </>
  );
}

function measureTextWidth(el: HTMLElement): number {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().width;
}

export default function App() {
  const [sectionIdx, setSectionIdx] = useState(0);
  const [reducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  // Reveal states for theatrical word choreography
  const [s1Revealed, setS1Revealed] = useState(reducedMotion);
  const [s2Line1Revealed, setS2Line1Revealed] = useState(reducedMotion);
  const [s2Line2Revealed, setS2Line2Revealed] = useState(reducedMotion);

  // Store & overlay states
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as CartItem[];
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isMobileLayout, setIsMobileLayout] = useState(false);

  // DOM refs
  const pagesRef = useRef<HTMLDivElement | null>(null);
  const frame1Ref = useRef<HTMLDivElement | null>(null);
  const frame2Ref = useRef<HTMLDivElement | null>(null);
  const frame3Ref = useRef<HTMLDivElement | null>(null);
  const shopScrollRef = useRef<HTMLDivElement | null>(null);

  // Headline refs for Range width measurement
  const s1L1Ref = useRef<HTMLDivElement | null>(null);
  const s1L2Ref = useRef<HTMLDivElement | null>(null);
  const s2L1Ref = useRef<HTMLDivElement | null>(null);
  const s2L2Ref = useRef<HTMLDivElement | null>(null);
  const s3TagRef = useRef<HTMLDivElement | null>(null);

  // Mobile dynamic layout element refs
  const s1LabelRef = useRef<HTMLDivElement | null>(null);
  const s1CanvasWrapRef = useRef<HTMLDivElement | null>(null);
  const s1FloorRef = useRef<HTMLDivElement | null>(null);
  const s1CtaRef = useRef<HTMLButtonElement | null>(null);
  const s1ChatRef = useRef<HTMLButtonElement | null>(null);

  const s2LabelRef = useRef<HTMLDivElement | null>(null);
  const s2CanvasWrapRef = useRef<HTMLDivElement | null>(null);
  const s2ShadowRef = useRef<HTMLDivElement | null>(null);
  const s2DotsRef = useRef<HTMLDivElement | null>(null);

  const s3CopyRef = useRef<HTMLDivElement | null>(null);
  const s3VideoRef = useRef<HTMLVideoElement | null>(null);
  const s3DotsRef = useRef<HTMLDivElement | null>(null);

  // WebGL canvases & video refs
  const k1CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const k2CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const v1aRef = useRef<HTMLVideoElement | null>(null);
  const v1bRef = useRef<HTMLVideoElement | null>(null);
  const v2Ref = useRef<HTMLVideoElement | null>(null);

  // Mutable engine refs (avoiding stale closures in rAF & wheel handlers)
  const sectionIdxRef = useRef(0);
  const modalOpenRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const keyer1Ref = useRef<ChromaKeyer | null>(null);
  const keyer2Ref = useRef<ChromaKeyer | null>(null);
  const stillsRef = useRef<{
    p1: HTMLImageElement | null;
    p2: HTMLImageElement | null;
    p2e: HTMLImageElement | null;
  }>({ p1: null, p2: null, p2e: null });

  // S1 dual-player loop state
  const s1LoopRef = useRef({
    active: 0 as 0 | 1,
    fading: false,
    fadeStart: 0,
  });

  // Stepper timing & queue refs
  const stepStateRef = useRef({
    lastStepTime: 0,
    queuedDir: 0 as -1 | 0 | 1,
    queueTimer: 0,
    history: [] as number[],
    lastWheelTime: 0,
    armed: true,
    touchStartY: 0,
    touchActive: false,
  });

  useEffect(() => {
    modalOpenRef.current = Boolean(selectedProduct || cartOpen || menuOpen || conciergeOpen);
  }, [selectedProduct, cartOpen, menuOpen, conciergeOpen]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  // Reload if prefers-reduced-motion media query changes (per §11)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => window.location.reload();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const clearSectionTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const safePlay = (video: HTMLVideoElement | null) => {
    if (!video || reducedMotion) return;
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Autoplay policy fallback handled gracefully by stills
      });
    }
  };

  // Layout engine: exact desktop 1440px contained scaling + mobile/tablet DW 780/1050 + Range headline fit
  const runLayout = useCallback(() => {
    const VW = window.innerWidth;
    const VH = window.innerHeight;
    document.documentElement.style.setProperty('--vh', `${VH}px`);

    const mobile = VW <= 820 || VW / VH < 0.8;
    setIsMobileLayout(mobile);

    const frames = [frame1Ref.current, frame2Ref.current, frame3Ref.current];

    if (!mobile) {
      // Desktop scaling: contained inside viewport with --ox / --oy edge pinning
      frames.forEach((frame, i) => {
        if (!frame) return;
        const H = DESIGN_HEIGHTS[i];
        const k = Math.min(VW / 1440, VH / H);
        const x = (VW - 1440 * k) / 2;
        const y = (VH - H * k) / 2;
        frame.style.height = `${H}px`;
        frame.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${k})`;
        frame.style.setProperty('--ox', `${x / k}px`);
        frame.style.setProperty('--oy', `${y / k}px`);
      });

      // Reset desktop coordinates cleanly
      if (s1LabelRef.current) {
        s1LabelRef.current.style.top = '112px';
        s1LabelRef.current.style.fontSize = '19px';
      }
      if (s1CanvasWrapRef.current) {
        s1CanvasWrapRef.current.style.left = '-66.3px';
        s1CanvasWrapRef.current.style.top = '0px';
        s1CanvasWrapRef.current.style.transform = 'none';
      }
      if (s1FloorRef.current) {
        s1FloorRef.current.style.top = '770px';
      }
      if (s1CtaRef.current) {
        s1CtaRef.current.style.left = '1062px';
        s1CtaRef.current.style.top = '802px';
        s1CtaRef.current.style.fontSize = '18.5px';
      }
      if (s1ChatRef.current) {
        s1ChatRef.current.style.left = '1345px';
        s1ChatRef.current.style.top = '785px';
        s1ChatRef.current.style.width = '62px';
        s1ChatRef.current.style.height = '62px';
      }

      if (s2LabelRef.current) {
        s2LabelRef.current.style.left = '';
        s2LabelRef.current.style.right = '62px';
        s2LabelRef.current.style.top = '84px';
        s2LabelRef.current.style.fontSize = '20px';
      }
      if (s2CanvasWrapRef.current) {
        s2CanvasWrapRef.current.style.top = '0px';
        s2CanvasWrapRef.current.style.transform = 'none';
      }
      if (s2ShadowRef.current) {
        s2ShadowRef.current.style.top = '735px';
        s2ShadowRef.current.style.transform = 'none';
      }
      if (s2DotsRef.current) {
        s2DotsRef.current.style.top = '800px';
      }

      if (s3CopyRef.current) {
        s3CopyRef.current.style.left = '48px';
        s3CopyRef.current.style.top = '265px';
        s3CopyRef.current.style.width = '415px';
      }
      if (s3VideoRef.current) {
        s3VideoRef.current.style.left = '-4px';
        s3VideoRef.current.style.top = '0px';
        s3VideoRef.current.style.transform = 'none';
      }
      if (s3DotsRef.current) {
        s3DotsRef.current.style.top = '644px';
      }
      if (s3TagRef.current) {
        s3TagRef.current.style.top = '678px';
      }

      // Range-based desktop headline auto-fit
      fitHeadlinePair(s1L1Ref.current, s1L2Ref.current, 152, 1330, 146, 0.86);
      fitHeadlinePair(s2L1Ref.current, s2L2Ref.current, 166, 1360, 118, 0.88);
      fitSingleHeadline(s3TagRef.current, 82, 1330);
    } else {
      // Mobile & Tablet scaling (§10)
      const DW = VW < 600 ? 780 : 1050;
      const k = VW / DW;
      const Hd = VH / k;
      const x = VW / 2 - 720 * k; // centered on design x = 720

      frames.forEach((frame) => {
        if (!frame) return;
        frame.style.height = `${Hd}px`;
        frame.style.transform = `translate3d(${x}px, 0px, 0) scale(${k})`;
        frame.style.setProperty('--ox', '0px');
        frame.style.setProperty('--oy', '0px');
      });

      const leftEdge = 720 - DW / 2;
      const rightEdge = 720 + DW / 2;

      // S1 Mobile
      const s1Size = fitHeadlinePair(s1L1Ref.current, s1L2Ref.current, 128, DW - 110, 0, 0.85);
      const s1BlockH = 740;
      const s1Top = Math.max(150, (Hd - s1BlockH) / 2 + 10);
      if (s1LabelRef.current) {
        s1LabelRef.current.style.top = `${s1Top}px`;
        s1LabelRef.current.style.fontSize = '27px';
      }
      const s1HeadTop = s1Top + 56;
      if (s1L1Ref.current && s1L2Ref.current) {
        s1L1Ref.current.style.top = `${s1HeadTop}px`;
        s1L2Ref.current.style.top = `${s1HeadTop + s1Size * 0.85}px`;
      }
      // Align canvas y=150 with headline top
      const s1CanvasTop = s1HeadTop - 150;
      if (s1CanvasWrapRef.current) {
        s1CanvasWrapRef.current.style.left = '-66.3px';
        s1CanvasWrapRef.current.style.top = `${s1CanvasTop}px`;
        s1CanvasWrapRef.current.style.transform = 'none';
      }
      if (s1FloorRef.current) {
        s1FloorRef.current.style.top = `${s1CanvasTop + 770}px`;
      }
      if (s1CtaRef.current) {
        s1CtaRef.current.style.left = `${leftEdge + 40}px`;
        s1CtaRef.current.style.top = `${Hd - 118}px`;
        s1CtaRef.current.style.fontSize = '25px';
      }
      if (s1ChatRef.current) {
        s1ChatRef.current.style.left = `${rightEdge - 40 - 74}px`;
        s1ChatRef.current.style.top = `${Hd - 134}px`;
        s1ChatRef.current.style.width = '74px';
        s1ChatRef.current.style.height = '74px';
      }

      // S2 Mobile
      const s2Size = fitHeadlinePair(s2L1Ref.current, s2L2Ref.current, 134, DW - 100, 0, 0.86);
      const s2CanvasScale = Math.min(1, (DW + 180) / 1150);
      const s2BlockH = s2Size * 1.8 + 848 * s2CanvasScale - 160;
      const s2Top = Math.max(140, (Hd - s2BlockH) / 2 + 20);
      if (s2LabelRef.current) {
        s2LabelRef.current.style.right = `${1440 - rightEdge + 40}px`;
        s2LabelRef.current.style.top = `${s2Top}px`;
        s2LabelRef.current.style.fontSize = '26px';
      }
      const s2HeadTop = s2Top + 52;
      if (s2L1Ref.current && s2L2Ref.current) {
        s2L1Ref.current.style.top = `${s2HeadTop}px`;
        s2L2Ref.current.style.top = `${s2HeadTop + s2Size * 0.86}px`;
      }
      const s2CanvasTop = s2HeadTop + 1.7 * s2Size - 190;
      if (s2CanvasWrapRef.current) {
        s2CanvasWrapRef.current.style.top = `${s2CanvasTop}px`;
        s2CanvasWrapRef.current.style.transformOrigin = '50% 0';
        s2CanvasWrapRef.current.style.transform = `scale(${s2CanvasScale})`;
      }
      if (s2ShadowRef.current) {
        s2ShadowRef.current.style.top = `${s2CanvasTop + 735 * s2CanvasScale}px`;
        s2ShadowRef.current.style.transformOrigin = '50% 0';
        s2ShadowRef.current.style.transform = `scale(${s2CanvasScale})`;
      }
      if (s2DotsRef.current) {
        s2DotsRef.current.style.top = `${Math.min(Hd - 70, s2CanvasTop + 790 * s2CanvasScale)}px`;
      }

      // S3 Mobile
      const s3VideoScale = Math.min(1.05, (DW + 160) / 980);
      const s3BlockH = 380 + 680 * s3VideoScale;
      const s3Top = Math.max(130, (Hd - s3BlockH) / 2 + 10);
      if (s3CopyRef.current) {
        s3CopyRef.current.style.left = `${leftEdge + 40}px`;
        s3CopyRef.current.style.top = `${s3Top}px`;
        s3CopyRef.current.style.width = `${DW - 80}px`;
      }
      const s3VideoTop = s3Top + 310;
      if (s3VideoRef.current) {
        // Shift video so board center (x=915) sits at frame center (x=720)
        const boardShift = 720 - 915 * s3VideoScale;
        s3VideoRef.current.style.left = `${boardShift}px`;
        s3VideoRef.current.style.top = `${s3VideoTop}px`;
        s3VideoRef.current.style.transformOrigin = '0 0';
        s3VideoRef.current.style.transform = `scale(${s3VideoScale})`;
      }
      const s3DotsTop = Math.min(Hd - 150, s3VideoTop + 650 * s3VideoScale);
      if (s3DotsRef.current) {
        s3DotsRef.current.style.top = `${s3DotsTop}px`;
      }
      if (s3TagRef.current) {
        fitSingleHeadline(s3TagRef.current, 68, DW - 50);
        s3TagRef.current.style.top = `${Math.min(Hd - 92, s3DotsTop + 34)}px`;
      }
    }

    // Keep #pages aligned to current section after resize
    if (pagesRef.current) {
      pagesRef.current.style.transform = `translate3d(0, ${-sectionIdxRef.current * VH}px, 0)`;
    }

    // Resize WebGL canvases cleanly to displayed size * DPR (max 2)
    keyer1Ref.current?.resizeToDisplay();
    keyer2Ref.current?.resizeToDisplay();
  }, []);

  function fitHeadlinePair(
    l1: HTMLElement | null,
    l2: HTMLElement | null,
    baseSize: number,
    maxWidth: number,
    top1: number,
    line2Factor: number
  ): number {
    if (!l1 || !l2) return baseSize;
    l1.style.fontSize = `${baseSize}px`;
    l2.style.fontSize = `${baseSize}px`;
    const frameScale =
      l1.parentElement && l1.parentElement.getBoundingClientRect().width > 0
        ? l1.parentElement.getBoundingClientRect().width / 1440
        : 1;
    const w1 = measureTextWidth(l1) / (frameScale || 1);
    const w2 = measureTextWidth(l2) / (frameScale || 1);
    const widest = Math.max(w1, w2);
    const size = widest > maxWidth ? Math.floor((baseSize * maxWidth) / widest) : baseSize;
    l1.style.fontSize = `${size}px`;
    l2.style.fontSize = `${size}px`;
    if (top1 > 0) {
      l1.style.top = `${top1}px`;
      l2.style.top = `${Math.round(top1 + size * line2Factor)}px`;
    }
    return size;
  }

  function fitSingleHeadline(el: HTMLElement | null, baseSize: number, maxWidth: number): number {
    if (!el) return baseSize;
    el.style.fontSize = `${baseSize}px`;
    const frameScale =
      el.parentElement && el.parentElement.getBoundingClientRect().width > 0
        ? el.parentElement.getBoundingClientRect().width / 1440
        : 1;
    const w = measureTextWidth(el) / (frameScale || 1);
    const size = w > maxWidth ? Math.floor((baseSize * maxWidth) / w) : baseSize;
    el.style.fontSize = `${size}px`;
    return size;
  }

  // Navigate to a specific section (0..3) with exact section entrance replay choreography
  const goToSection = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(SECTION_COUNT - 1, target));
      const prev = sectionIdxRef.current;
      sectionIdxRef.current = clamped;
      setSectionIdx(clamped);

      const VH = window.innerHeight;
      if (pagesRef.current) {
        pagesRef.current.style.transform = `translate3d(0, ${-clamped * VH}px, 0)`;
      }

      clearSectionTimers();

      // Pause S1 loop videos when leaving S1; resume when returning
      const v1a = v1aRef.current;
      const v1b = v1bRef.current;
      const v2 = v2Ref.current;
      const v3 = s3VideoRef.current;

      if (clamped === 0) {
        if (!reducedMotion) {
          const activeVid = s1LoopRef.current.active === 0 ? v1a : v1b;
          safePlay(activeVid);
          if (prev !== 0) {
            setS1Revealed(false);
            scheduleTimer(() => setS1Revealed(true), 60);
          }
        }
      } else {
        v1a?.pause();
        v1b?.pause();
      }

      // Entering S2: reset headlines, pause v2 at 0 (whole wheel), play at 450ms, reveal L1 at 495ms, L2 at 780ms
      if (clamped === 1) {
        if (reducedMotion) {
          setS2Line1Revealed(true);
          setS2Line2Revealed(true);
        } else {
          setS2Line1Revealed(false);
          setS2Line2Revealed(false);
          if (v2) {
            v2.pause();
            try {
              v2.currentTime = 0;
            } catch {
              // ignore seek before metadata
            }
          }
          scheduleTimer(() => {
            if (v2) {
              try {
                v2.currentTime = 0;
              } catch {
                // ignore
              }
              safePlay(v2);
            }
          }, 450);
          scheduleTimer(() => setS2Line1Revealed(true), 495);
          scheduleTimer(() => setS2Line2Revealed(true), 780);
        }
      } else if (v2) {
        v2.pause();
      }

      // Entering S3: restart v3 at 0 with playbackRate = 1.35 immediately at start of slide
      if (clamped === 2) {
        if (!reducedMotion && v3) {
          v3.playbackRate = 1.35;
          try {
            v3.currentTime = 0;
          } catch {
            // ignore
          }
          safePlay(v3);
        }
      } else if (v3) {
        v3.pause();
      }

      // Entering S4 (Boutique): ensure scroll starts cleanly at top
      if (clamped === 3 && shopScrollRef.current && prev !== 3) {
        shopScrollRef.current.scrollTop = 0;
      }
    },
    [clearSectionTimers, reducedMotion, scheduleTimer]
  );

  // Step request with exact 1100ms debounce & 1-deep direction queue (§9)
  const requestStep = useCallback(
    (dir: -1 | 1) => {
      const st = stepStateRef.current;
      const now = performance.now();
      const elapsed = now - st.lastStepTime;

      if (elapsed >= MIN_STEP_GAP_MS) {
        st.lastStepTime = now;
        st.queuedDir = 0;
        if (st.queueTimer) {
          window.clearTimeout(st.queueTimer);
          st.queueTimer = 0;
        }
        const next = sectionIdxRef.current + dir;
        if (next >= 0 && next < SECTION_COUNT) {
          goToSection(next);
        }
      } else {
        // Queue 1-deep (latest direction wins)
        st.queuedDir = dir;
        if (!st.queueTimer) {
          const wait = MIN_STEP_GAP_MS - elapsed;
          st.queueTimer = window.setTimeout(() => {
            st.queueTimer = 0;
            const d = st.queuedDir;
            st.queuedDir = 0;
            if (d !== 0) {
              st.lastStepTime = performance.now();
              const next = sectionIdxRef.current + d;
              if (next >= 0 && next < SECTION_COUNT) {
                goToSection(next);
              }
            }
          }, wait);
        }
      }
    },
    [goToSection]
  );

  // Initialize WebGL keyers, preload stills, wait for fonts (2.5s timeout), failsafe (3.5s), and start single rAF loop
  useEffect(() => {
    // Load stills for chroma-key fallback & reduced motion
    const loadStill = (src: string) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = src;
      return img;
    };
    stillsRef.current.p1 = loadStill(STILLS.p1);
    stillsRef.current.p2 = loadStill(STILLS.p2);
    stillsRef.current.p2e = loadStill(STILLS.p2e);

    if (k1CanvasRef.current) {
      keyer1Ref.current = new ChromaKeyer(k1CanvasRef.current);
    }
    if (k2CanvasRef.current) {
      keyer2Ref.current = new ChromaKeyer(k2CanvasRef.current);
    }

    let cancelled = false;
    let readyTriggered = false;

    const triggerReady = () => {
      if (cancelled || readyTriggered) return;
      readyTriggered = true;
      runLayout();
      document.body.classList.add('ready');
      setS1Revealed(true);
      if (!reducedMotion) {
        safePlay(v1aRef.current);
      }
    };

    // Wait for document.fonts.ready with 2.5s timeout
    const fontTimeout = window.setTimeout(triggerReady, 2500);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        window.clearTimeout(fontTimeout);
        triggerReady();
      });
    } else {
      triggerReady();
    }

    // 3.5s failsafe: force everything visible
    const failsafeTimer = window.setTimeout(() => {
      if (cancelled) return;
      document.body.classList.add('ready');
      setS1Revealed(true);
      runLayout();
    }, 3500);

    // Debounced 60ms resize listener
    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(runLayout, 60);
    };
    window.addEventListener('resize', onResize);

    // Single requestAnimationFrame render loop (§9)
    let rafId = 0;
    const tick = (now: number) => {
      if (cancelled) return;

      const VH = window.innerHeight || 1;
      let liveY = -sectionIdxRef.current * VH;
      if (pagesRef.current) {
        const mat = window.getComputedStyle(pagesRef.current).transform;
        if (mat && mat !== 'none') {
          const m = mat.match(/matrix\(([^)]+)\)/);
          if (m) {
            const parts = m[1].split(',');
            const ty = parseFloat(parts[5]);
            if (!Number.isNaN(ty)) liveY = ty;
          }
        }
      }

      const s1Visible = liveY > -VH * 1.05 && liveY < VH * 0.5;
      const s2Visible = liveY > -VH * 2.05 && liveY < -VH * 0.02;

      // S1 Seamless Dual-Player Loop + Keyer 1
      if (s1Visible && keyer1Ref.current) {
        if (reducedMotion) {
          keyer1Ref.current.draw(stillsRef.current.p1, null, 0);
        } else {
          const vA = s1LoopRef.current.active === 0 ? v1aRef.current : v1bRef.current;
          const vB = s1LoopRef.current.active === 0 ? v1bRef.current : v1aRef.current;
          const loop = s1LoopRef.current;

          if (!loop.fading && vA && !vA.paused && vA.currentTime >= S1_LOOP_TRIGGER) {
            loop.fading = true;
            loop.fadeStart = now;
            if (vB) {
              try {
                vB.currentTime = 0;
              } catch {
                // ignore
              }
              safePlay(vB);
            }
          }

          let mix = 0;
          if (loop.fading) {
            const elapsedSec = (now - loop.fadeStart) / 1000;
            mix = Math.min(1, Math.max(0, elapsedSec / S1_LOOP_CROSSFADE));
            if (elapsedSec >= S1_LOOP_CROSSFADE) {
              vA?.pause();
              loop.active = loop.active === 0 ? 1 : 0;
              loop.fading = false;
              mix = 0;
            }
          }

          const curA = loop.active === 0 ? v1aRef.current : v1bRef.current;
          const curB = loop.active === 0 ? v1bRef.current : v1aRef.current;
          const srcA = curA && curA.readyState >= 2 ? curA : stillsRef.current.p1;
          const srcB = loop.fading && curB && curB.readyState >= 2 ? curB : null;
          keyer1Ref.current.draw(srcA, srcB, mix);
        }
      }

      // S2 Keyer 2
      if (s2Visible && keyer2Ref.current) {
        if (reducedMotion) {
          keyer2Ref.current.draw(stillsRef.current.p2e, null, 0);
        } else {
          const v2 = v2Ref.current;
          const src = v2 && v2.readyState >= 2 ? v2 : stillsRef.current.p2;
          keyer2Ref.current.draw(src, null, 0);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.clearTimeout(fontTimeout);
      window.clearTimeout(failsafeTimer);
      window.clearTimeout(resizeTimer);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      clearSectionTimers();
      keyer1Ref.current?.destroy();
      keyer2Ref.current?.destroy();
    };
  }, [clearSectionTimers, reducedMotion, runLayout]);

  // Exact Wheel, Touch & Keyboard stepping listeners (§9)
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (modalOpenRef.current) return;

      // Normalize delta
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 33;
      else if (e.deltaMode === 2) d *= window.innerHeight;

      // In Section 4 (Boutique), allow native inner scrolling unless scrolling UP at very top
      if (sectionIdxRef.current === 3) {
        const scroller = shopScrollRef.current;
        if (scroller) {
          const atTop = scroller.scrollTop <= 1;
          if (!(atTop && d < -1)) {
            return;
          }
        }
      }

      e.preventDefault();

      const a = Math.abs(d);
      if (a < 1) return;

      const st = stepStateRef.current;
      const now = performance.now();

      if (now - st.lastWheelTime > 180) {
        st.history = [];
        st.armed = true;
      }
      st.lastWheelTime = now;

      const prevMag = st.history.length > 0 ? st.history[st.history.length - 1] : 0;
      const prev4 = st.history.slice(-4);
      const avg = prev4.length > 0 ? prev4.reduce((s, v) => s + v, 0) / prev4.length : 0;

      if (prevMag > 0 && a < prevMag * 0.97) {
        st.armed = true;
      }

      const dir: -1 | 1 = d > 0 ? 1 : -1;
      const isImpulse = st.armed && (st.history.length === 0 || a > avg * 1.35 + 2);
      const isSustained =
        st.history.length >= 2 &&
        a >= avg * 0.98 &&
        a >= 8 &&
        now - st.lastStepTime >= MIN_STEP_GAP_MS;

      st.history.push(a);
      if (st.history.length > 8) st.history.shift();

      if (isImpulse) {
        st.armed = false;
        requestStep(dir);
      } else if (isSustained) {
        requestStep(dir);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpenRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        if (sectionIdxRef.current === 3) return; // let boutique scroll naturally
        e.preventDefault();
        requestStep(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        if (sectionIdxRef.current === 3 && (shopScrollRef.current?.scrollTop ?? 0) > 2) {
          return;
        }
        e.preventDefault();
        requestStep(-1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSection(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSection(SECTION_COUNT - 1);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (modalOpenRef.current || e.touches.length !== 1) return;
      stepStateRef.current.touchStartY = e.touches[0].clientY;
      stepStateRef.current.touchActive = true;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (modalOpenRef.current || !stepStateRef.current.touchActive) return;
      const dy = stepStateRef.current.touchStartY - e.touches[0].clientY;

      if (sectionIdxRef.current === 3) {
        const atTop = (shopScrollRef.current?.scrollTop ?? 0) <= 1;
        if (!(atTop && dy < -40)) return;
      }

      e.preventDefault();
      if (Math.abs(dy) >= 40) {
        stepStateRef.current.touchActive = false;
        requestStep(dy > 0 ? 1 : -1);
      }
    };

    const onTouchEnd = () => {
      stepStateRef.current.touchActive = false;
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [goToSection, requestStep]);

  // Cart handlers
  const handleAddToCart = useCallback((product: Product, variant: ProductVariant, qty = 1) => {
    const key = `${product.id}::${variant.id}`;
    setCart((prev) => {
      const existing = prev.find((it) => it.key === key);
      if (existing) {
        return prev.map((it) => (it.key === key ? { ...it, qty: it.qty + qty } : it));
      }
      return [...prev, { key, product, variant, qty }];
    });
    setToastMsg(`أُضيف «${product.name}» (${variant.weight}) إلى السلة`);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur?.includes(product.name) ? null : cur));
    }, 2600);
  }, []);

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => (it.key === key ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((it) => it.key !== key));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.variant.priceEGP * item.qty, 0);

  // Reusable Top Nav for Sections 1 & 3 (RTL Arabic brand right, links + Reserve/Shop + Burger left, matching exact pinning)
  const renderSectionNav = (showCenterMonogram = false): ReactNode => (
    <nav
      aria-label="التنقل الرئيسي"
      className="fade"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '1440px',
        height: '96px',
        zIndex: 30,
      }}
    >
      {/* Left side on desktop (Actions in RTL): Burger + Reserve/Shop Pill + Links */}
      {!isMobileLayout ? (
        <>
          {/* Burger icon (30x18) pinned top-left */}
          <button
            type="button"
            role="button"
            aria-label="القائمة"
            onClick={() => setMenuOpen(true)}
            className="pin-tl"
            style={{
              position: 'absolute',
              left: '58px',
              top: '39px',
              width: '30px',
              height: '20px',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: '30px',
                height: '2px',
                background: 'var(--cream)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: '8px',
                width: '30px',
                height: '2px',
                background: 'var(--cream)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: '16px',
                width: '30px',
                height: '2px',
                background: 'var(--cream)',
              }}
            />
          </button>

          {/* Primary Pill: Shop / Cart */}
          <button
            type="button"
            onClick={() => (cartCount > 0 ? setCartOpen(true) : goToSection(3))}
            className="ostara-pill pin-tl font-ui"
            style={{
              position: 'absolute',
              left: '112px',
              top: '29px',
              minWidth: '132px',
              height: '38px',
              padding: '0 18px',
              border: '1px solid rgba(243,237,224,0.85)',
              borderRadius: '19px',
              fontSize: '13.5px',
              fontWeight: 500,
              gap: '7px',
              direction: 'rtl',
            }}
          >
            <ShoppingBag size={14} aria-hidden="true" />
            <span>
              {cartCount > 0 ? `السلة (${cartCount.toLocaleString('ar-EG')})` : 'تسوّق الآن'}
            </span>
          </button>

          {/* Nav Links */}
          <div
            className="pin-tl font-ui frame-rtl-text"
            style={{
              position: 'absolute',
              left: '274px',
              top: '38px',
              display: 'flex',
              alignItems: 'center',
              gap: '34px',
              fontSize: '14px',
              fontWeight: 500,
            }}
          >
            <button
              type="button"
              onClick={() => goToSection(0)}
              className="ostara-nav-link"
              style={{ background: 'none', border: 'none', padding: 0, font: 'inherit' }}
            >
              الكهوف
            </button>
            <button
              type="button"
              onClick={() => goToSection(1)}
              className="ostara-nav-link"
              style={{ background: 'none', border: 'none', padding: 0, font: 'inherit' }}
            >
              التعتيق
            </button>
            <button
              type="button"
              onClick={() => goToSection(2)}
              className="ostara-nav-link"
              style={{ background: 'none', border: 'none', padding: 0, font: 'inherit' }}
            >
              اللوح
            </button>
            <button
              type="button"
              onClick={() => goToSection(3)}
              className="ostara-nav-link"
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                font: 'inherit',
                color: 'var(--gold)',
              }}
            >
              المتجر
            </button>
          </div>

          {/* Center gold monogram in S3 */}
          {showCenterMonogram && (
            <button
              type="button"
              onClick={() => goToSection(0)}
              aria-label="كهف أوستارا"
              className="pin-tc font-ruqaa"
              style={{
                position: 'absolute',
                left: '674px',
                top: '18px',
                fontSize: '46px',
                fontWeight: 700,
                color: 'var(--gold)',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                lineHeight: 1.1,
              }}
            >
              أوستارا
            </button>
          )}

          {/* Right side (RTL Brand Anchor): Brand text + divider + Calligraphic Ruqaa Logo */}
          <div
            className="pin-tr"
            style={{
              position: 'absolute',
              right: '58px',
              top: '22px',
              display: 'flex',
              alignItems: 'center',
              gap: '18px',
              direction: 'rtl',
            }}
          >
            <button
              type="button"
              onClick={() => goToSection(0)}
              className="font-ruqaa"
              style={{
                fontSize: '42px',
                fontWeight: 700,
                color: 'var(--gold)',
                lineHeight: 1,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
              }}
            >
              كَـأ
            </button>
            <span
              aria-hidden="true"
              style={{
                width: '1px',
                height: '22px',
                background: 'rgba(243,237,224,0.55)',
              }}
            />
            <span
              className="font-ui"
              style={{
                fontSize: '13.5px',
                fontWeight: 500,
                color: 'var(--cream)',
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
              }}
            >
              كهف أوستارا | مُعتّق الأجبان
            </span>
          </div>
        </>
      ) : (
        /* Mobile / Tablet Nav (§10): Logo + Cart icon + Burger */
        <>
          <button
            type="button"
            onClick={() => goToSection(0)}
            className="font-ruqaa"
            style={{
              position: 'absolute',
              right: `${720 - (window.innerWidth < 600 ? 780 : 1050) / 2 + 40}px`,
              top: '28px',
              fontSize: '56px',
              fontWeight: 700,
              color: 'var(--gold)',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              lineHeight: 1,
            }}
          >
            كَـأ
          </button>

          <button
            type="button"
            role="button"
            aria-label="القائمة"
            onClick={() => setMenuOpen(true)}
            style={{
              position: 'absolute',
              left: `${720 - (window.innerWidth < 600 ? 780 : 1050) / 2 + 40}px`,
              top: '48px',
              width: '40px',
              height: '28px',
              transform: 'scale(1.2)',
              transformOrigin: '0 0',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: '30px',
                height: '2px',
                background: 'var(--cream)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: '8px',
                width: '30px',
                height: '2px',
                background: 'var(--cream)',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: '16px',
                width: '30px',
                height: '2px',
                background: 'var(--cream)',
              }}
            />
          </button>

          <button
            type="button"
            aria-label="سلة المشتريات"
            onClick={() => (cartCount > 0 ? setCartOpen(true) : goToSection(3))}
            style={{
              position: 'absolute',
              left: `${720 - (window.innerWidth < 600 ? 780 : 1050) / 2 + 104}px`,
              top: '38px',
              height: '44px',
              padding: '0 18px',
              borderRadius: '22px',
              border: '1px solid rgba(243,237,224,0.8)',
              background: 'rgba(11,8,3,0.5)',
              color: 'var(--cream)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '18px',
              cursor: 'pointer',
              direction: 'rtl',
            }}
          >
            <ShoppingBag size={18} aria-hidden="true" />
            <span>{cartCount > 0 ? cartCount.toLocaleString('ar-EG') : 'المتجر'}</span>
          </button>
        </>
      )}
    </nav>
  );

  // Interactive 4-dot section pagination (matching S2 & S3 specs: 12px rings, 1.4px border, gap 15px)
  const renderDots = (activeIndex: number, tone: 'dark' | 'light') => {
    const color = tone === 'dark' ? 'var(--ink)' : 'var(--cream)';
    const labels = ['التعتيق', 'الانفصال', 'اللوح', 'المتجر'];
    return (
      <div
        role="tablist"
        aria-label="التنقل بين الأقسام"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '15px',
          direction: 'rtl',
        }}
      >
        {[0, 1, 2, 3].map((dotIdx) => {
          const filled = dotIdx === activeIndex;
          return (
            <button
              key={dotIdx}
              type="button"
              role="tab"
              aria-selected={filled}
              aria-label={`الانتقال إلى قسم ${labels[dotIdx]}`}
              onClick={() => goToSection(dotIdx)}
              style={{
                width: '12px',
                height: '12px',
                padding: 0,
                borderRadius: '50%',
                border: `1.4px solid ${color}`,
                background: filled ? color : 'transparent',
                cursor: 'pointer',
                transition: 'transform 0.2s ease, background-color 0.2s ease',
              }}
            />
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Hidden preloaded video sources for WebGL Chroma Keyer (S1 dual players + S2 player) */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          width: '1px',
          height: '1px',
          opacity: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <video
          ref={v1aRef}
          src={VIDEOS.v1}
          crossOrigin="anonymous"
          muted
          playsInline
          preload="auto"
        />
        <video
          ref={v1bRef}
          src={VIDEOS.v1}
          crossOrigin="anonymous"
          muted
          playsInline
          preload="auto"
        />
        <video
          ref={v2Ref}
          src={VIDEOS.v2}
          crossOrigin="anonymous"
          muted
          playsInline
          preload="auto"
        />
      </div>

      {/* Main Stepped Full-Screen Container */}
      <div id="pages" ref={pagesRef}>
        {/* ============================================================
            SECTION 1: THE AGEING (القسم ٠١ — التعتيق) — Near-Black Cave
            ============================================================ */}
        <section className="sec sec-1" aria-label="التعتيق — The ageing">
          <div className="frame" ref={frame1Ref} style={{ height: '885px' }}>
            {/* 1. Floor */}
            <div ref={s1FloorRef} className="s1-floor" style={{ zIndex: 1 }} />

            {/* 2. Giant Muted Bronze Ruqaa Headline (sits behind cheese wheel) */}
            <div
              ref={s1L1Ref}
              className={`headline-line ${s1Revealed ? 'reveal-line-visible' : ''}`}
              style={{
                left: 0,
                width: '1440px',
                top: '146px',
                textAlign: 'center',
                color: 'var(--s1-headline)',
                fontSize: '152px',
                zIndex: 5,
              }}
            >
              <WordReveal
                text="مُعتّق في العتمة"
                visible={s1Revealed}
                baseDelayMs={150}
                staggerMs={95}
                reducedMotion={reducedMotion}
              />
            </div>

            <div
              ref={s1L2Ref}
              className={`headline-line ${s1Revealed ? 'reveal-line-visible' : ''}`}
              style={{
                left: 0,
                width: '1440px',
                top: '278px',
                textAlign: 'center',
                color: 'var(--s1-headline)',
                fontSize: '152px',
                zIndex: 5,
              }}
            >
              <WordReveal
                text="والسكون."
                visible={s1Revealed}
                baseDelayMs={450}
                staggerMs={95}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* 3. Keyed WebGL Canvas (#k1) */}
            <div
              ref={s1CanvasWrapRef}
              style={{
                position: 'absolute',
                left: '-66.3px',
                top: '0px',
                width: '1572.6px',
                height: '885px',
                zIndex: 10,
                pointerEvents: 'none',
              }}
            >
              <canvas
                id="k1"
                ref={k1CanvasRef}
                style={{ width: '100%', height: '100%', display: 'block' }}
              />
            </div>

            {/* 4. Top Section Label */}
            <div
              ref={s1LabelRef}
              className="fade font-ui frame-rtl-text"
              style={{
                position: 'absolute',
                left: 0,
                width: '1440px',
                top: '112px',
                textAlign: 'center',
                fontSize: '19px',
                fontWeight: 500,
                letterSpacing: '0.06em',
                color: 'var(--cream)',
                zIndex: 20,
              }}
            >
              القسم ٠١ — التعتيق
            </div>

            {/* 5. Bottom CTA ("ادخل القبو" → goes to S2) */}
            <button
              ref={s1CtaRef}
              type="button"
              onClick={() => goToSection(1)}
              className="fade pin-br font-ui frame-rtl-text"
              style={{
                position: 'absolute',
                left: '1062px',
                top: '802px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '14px',
                background: 'transparent',
                border: 'none',
                borderBottom: '1.5px solid var(--gold)',
                padding: '0 0 9px 0',
                fontSize: '18.5px',
                fontWeight: 500,
                color: 'var(--cream)',
                cursor: 'pointer',
                zIndex: 22,
                whiteSpace: 'nowrap',
              }}
            >
              <span>ادخل القبو</span>
              <svg
                width="9"
                height="15"
                viewBox="0 0 9 15"
                fill="none"
                aria-hidden="true"
                style={{ transform: 'rotate(180deg)' }}
              >
                <path
                  d="M1.5 1.5l6 6-6 6"
                  stroke="var(--cream)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {/* 6. Floating Gold Concierge Chat Button */}
            <button
              ref={s1ChatRef}
              type="button"
              aria-label="مستشار التعتيق — محادثة"
              onClick={() => setConciergeOpen(true)}
              className="fade pin-br ostara-chat-btn"
              style={{
                position: 'absolute',
                left: '1345px',
                top: '785px',
                zIndex: 24,
              }}
            >
              <svg width="27" height="24" viewBox="0 0 27 24" fill="none" aria-hidden="true">
                <path
                  d="M3.5 19.5V5.5C3.5 3.84 4.84 2.5 6.5 2.5H20.5C22.16 2.5 23.5 3.84 23.5 5.5V15.5C23.5 17.16 22.16 18.5 20.5 18.5H8.5L3.5 21.8V19.5Z"
                  stroke="#2a2114"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle cx="9.5" cy="10.5" r="1.25" fill="#2a2114" />
                <circle cx="13.5" cy="10.5" r="1.25" fill="#2a2114" />
                <circle cx="17.5" cy="10.5" r="1.25" fill="#2a2114" />
              </svg>
            </button>

            {/* 7. Nav */}
            {renderSectionNav(false)}
          </div>
        </section>

        {/* ============================================================
            SECTION 2: THE SEPARATION (القسم ٠٢ — الانفصال) — Warm Ivory
            ============================================================ */}
        <section className="sec sec-2" aria-label="الانفصال — The separation">
          <div className="frame" ref={frame2Ref} style={{ height: '848px' }}>
            {/* 1. Giant Deep Ink Ruqaa Headline (reveals with the split behind the wedges) */}
            <div
              ref={s2L1Ref}
              className={`headline-line pin-mr ${s2Line1Revealed ? 'reveal-line-visible' : ''}`}
              style={{
                right: '54px',
                top: '118px',
                textAlign: 'right',
                color: 'var(--ink-deep)',
                fontSize: '166px',
                zIndex: 4,
              }}
            >
              <WordReveal
                text="يُشقّ القرص"
                visible={s2Line1Revealed}
                baseDelayMs={0}
                staggerMs={100}
                reducedMotion={reducedMotion}
              />
            </div>

            <div
              ref={s2L2Ref}
              className={`headline-line pin-mr ${s2Line2Revealed ? 'reveal-line-visible' : ''}`}
              style={{
                right: '54px',
                top: '264px',
                textAlign: 'right',
                color: 'var(--ink-deep)',
                fontSize: '166px',
                zIndex: 4,
              }}
            >
              <WordReveal
                text="في ذروة نضجه"
                visible={s2Line2Revealed}
                baseDelayMs={0}
                staggerMs={100}
                reducedMotion={reducedMotion}
              />
            </div>

            {/* 2. Floor Shadow */}
            <div ref={s2ShadowRef} className="s2-shadow" style={{ zIndex: 6 }} />

            {/* 3. Keyed WebGL Canvas (#k2) */}
            <div
              ref={s2CanvasWrapRef}
              style={{
                position: 'absolute',
                left: '-34px',
                top: '0px',
                width: '1508px',
                height: '848px',
                zIndex: 10,
                pointerEvents: 'none',
              }}
            >
              <canvas
                id="k2"
                ref={k2CanvasRef}
                style={{ width: '100%', height: '100%', display: 'block' }}
              />
            </div>

            {/* 4. Ink Logo "كَـأ" (minimal S2 nav) */}
            <button
              type="button"
              onClick={() => goToSection(0)}
              aria-label="العودة للأعلى — كهف أوستارا"
              className="pin-tr font-ruqaa"
              style={{
                position: 'absolute',
                right: isMobileLayout
                  ? `${720 - (window.innerWidth < 600 ? 780 : 1050) / 2 + 40}px`
                  : '58px',
                top: '24px',
                fontSize: isMobileLayout ? '56px' : '44px',
                fontWeight: 700,
                color: 'var(--ink)',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                lineHeight: 1,
                zIndex: 25,
              }}
            >
              كَـأ
            </button>

            {/* 5. Section Label */}
            <div
              ref={s2LabelRef}
              className="pin-mr font-ui frame-rtl-text"
              style={{
                position: 'absolute',
                right: '62px',
                top: '84px',
                fontSize: '20px',
                fontWeight: 500,
                letterSpacing: '0.05em',
                color: 'var(--ink)',
                zIndex: 20,
              }}
            >
              القسم ٠٢ — الانفصال
            </div>

            {/* 6. Pagination Dots */}
            <div
              ref={s2DotsRef}
              style={{
                position: 'absolute',
                left: '673px',
                top: '800px',
                zIndex: 25,
              }}
            >
              {renderDots(1, 'dark')}
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 3: THE BOARD (القسم ٠٣ — اللوح) — Dark Stage
            ============================================================ */}
        <section className="sec sec-3" aria-label="اللوح — The board">
          <div className="frame" ref={frame3Ref} style={{ height: '813px' }}>
            {/* 1. Video v3 (no keying; matches #100d02 stage directly) */}
            <video
              ref={s3VideoRef}
              src={reducedMotion ? undefined : VIDEOS.v3}
              poster={reducedMotion ? STILLS.p3e : STILLS.p3}
              crossOrigin="anonymous"
              muted
              playsInline
              preload="auto"
              style={{
                position: 'absolute',
                left: '-4px',
                top: '0px',
                width: '1448px',
                height: '814px',
                objectFit: 'fill',
                zIndex: 2,
                pointerEvents: 'none',
              }}
            />

            {/* 2. Top Nav with Centered Gold Monogram */}
            {renderSectionNav(true)}

            {/* 3. Copy Block on Left Dark Stage (keeps clear of stone board on right) */}
            <div
              ref={s3CopyRef}
              className="pin-ml frame-rtl-text"
              style={{
                position: 'absolute',
                left: '48px',
                top: '265px',
                width: '415px',
                textAlign: 'right',
                zIndex: 20,
              }}
            >
              <div
                className="font-ui"
                style={{
                  fontSize: isMobileLayout ? '26px' : '19px',
                  fontWeight: 500,
                  letterSpacing: '0.04em',
                  color: 'var(--cream)',
                }}
              >
                القسم ٠٣ — اللوح
              </div>

              <h2
                className="font-ruqaa"
                style={{
                  margin: '12px 0 0 0',
                  fontSize: isMobileLayout ? '94px' : '74px',
                  fontWeight: 700,
                  lineHeight: 1.08,
                  color: 'var(--s3-title)',
                }}
              >
                اللوح الفاخر.
              </h2>

              <p
                className="font-ui"
                style={{
                  margin: '18px 0 0 0',
                  fontSize: isMobileLayout ? '28px' : '20px',
                  lineHeight: isMobileLayout ? '42px' : '32px',
                  color: 'var(--s3-body)',
                }}
              >
                ثلاثة أعمار من التعتيق، شمع عسل بري
                <br />
                وانسكاب بطيء من العسل الذهبي.
              </p>

              <button
                type="button"
                onClick={() => goToSection(3)}
                className="ostara-pill font-ui"
                style={{
                  marginTop: '30px',
                  width: isMobileLayout ? '250px' : '196px',
                  height: isMobileLayout ? '64px' : '48px',
                  border: '1.5px solid rgba(243,237,224,0.9)',
                  borderRadius: '24px',
                  fontSize: isMobileLayout ? '21px' : '16px',
                  fontWeight: 500,
                }}
              >
                تصفّح المتجر
              </button>
            </div>

            {/* 4. Pagination Dots (Cream) */}
            <div
              ref={s3DotsRef}
              style={{
                position: 'absolute',
                left: '673px',
                top: '644px',
                zIndex: 22,
              }}
            >
              {renderDots(2, 'light')}
            </div>

            {/* 5. Bottom Gold Gradient Ruqaa Tagline */}
            <div
              ref={s3TagRef}
              className="pin-bc font-ruqaa s3-tagline-text frame-rtl-text"
              style={{
                position: 'absolute',
                left: 0,
                width: '1440px',
                top: '678px',
                textAlign: 'center',
                fontSize: '82px',
                fontWeight: 700,
                lineHeight: 1.15,
                whiteSpace: 'nowrap',
                zIndex: 20,
                pointerEvents: 'none',
              }}
            >
              تذوّق ما يصنعه الزمن
            </div>
          </div>
        </section>

        {/* ============================================================
            SECTION 4: CELLAR BOUTIQUE (القسم ٠٤ — المتجر الإلكتروني)
            ============================================================ */}
        <section className="sec sec-4" aria-label="متجر كهف أوستارا">
          <ShopSection
            scrollRef={shopScrollRef}
            cartCount={cartCount}
            cartSubtotal={cartSubtotal}
            onAddToCart={handleAddToCart}
            onSelectProduct={setSelectedProduct}
            onOpenCart={() => setCartOpen(true)}
            onNavigateSection={goToSection}
          />
        </section>
      </div>

      {/* Subtle Add-to-Cart Feedback Toast */}
      {toastMsg && (
        <div
          dir="rtl"
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-6 z-50 flex items-center gap-3 rounded-xl border border-[#c2a670]/45 bg-[#141008]/95 px-4 py-3 text-sm text-[#f3ede0] shadow-2xl backdrop-blur-md"
        >
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => {
              setToastMsg(null);
              setCartOpen(true);
            }}
            className="border-0 bg-transparent p-0 text-xs font-bold text-[#c2a670] underline underline-offset-4 cursor-pointer"
          >
            عرض السلة
          </button>
        </div>
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* Cart & Egyptian Local Payment Checkout Drawer */}
      <CartCheckoutDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onGoToShop={() => goToSection(3)}
      />

      {/* Full-Screen Ruqaa Navigation Overlay */}
      <MenuOverlay
        open={menuOpen}
        currentSection={sectionIdx}
        cartCount={cartCount}
        onClose={() => setMenuOpen(false)}
        onNavigate={goToSection}
        onOpenCart={() => setCartOpen(true)}
        onOpenConcierge={() => setConciergeOpen(true)}
      />

      {/* Affineur Concierge Chat Modal */}
      <ConciergeModal
        open={conciergeOpen}
        onClose={() => setConciergeOpen(false)}
        onGoToShop={() => goToSection(3)}
      />
    </>
  );
}
