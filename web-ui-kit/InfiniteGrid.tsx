'use client';
import React, {
  useState, useEffect, useRef, useCallback, useMemo, CSSProperties, ReactNode,
} from 'react';

// ── Types ────────────────────────────────────────────────────────────────────

export interface InfiniteGridItem {
  id?: number;
  thumb_src: string;
  title?: string;
  full_src?: string;
}

export interface InfiniteDraggableGridProps {
  gallery: InfiniteGridItem[];
  /** Optional text or element shown in the middle of the grid (e.g. "drag me"). */
  label?: ReactNode;
  style?: CSSProperties;
}

export interface InfiniteGridProps {
  /** URL of a JSON file shaped like `{ images: InfiniteGridItem[] }`. Loaded once, then replaces `fallbackGallery`. */
  galleryUrl?: string;
  /** Images to show straight away (and if `galleryUrl` fails). */
  fallbackGallery?: InfiniteGridItem[];
  label?: ReactNode;
  style?: CSSProperties;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const CARD_W = 256;
const CARD_H = 171;

const NEIGHBOURS: [number, number][] = [
  [0, -1], [0, 1], [1, 0], [-1, 0],
  [1, 1], [-1, 1], [-1, -1], [1, -1],
];

/** Shown when an image fails to load; inline so it never depends on another site. */
const PLACEHOLDER_SRC =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}"><rect width="100%" height="100%" fill="#1a1a1a"/><text x="50%" y="50%" fill="#666" font-family="sans-serif" font-size="14" text-anchor="middle" dominant-baseline="middle">No image</text></svg>`
  );

// ── Helpers ───────────────────────────────────────────────────────────────────

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

const applyDamping = (velocity: number, dt: number) =>
  velocity * Math.exp(-0.0028 * dt);

const smoothStep = (cur: number, target: number, dt: number, speed = 0.15) =>
  cur + (target - cur) * (1 - Math.exp(-speed * dt));

type Point = { clientX: number; clientY: number };

/** Works for mouse and touch events without touching the TouchEvent global (missing in desktop Firefox). */
function pointOf(e: MouseEvent | TouchEvent | React.MouseEvent | React.TouchEvent): Point | null {
  if ('touches' in e) return e.touches[0] ?? null;
  return e;
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

/** Size of the grid's own box, so it works in any container, not just full-window. */
function useElementSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

// ── Card ──────────────────────────────────────────────────────────────────────

interface CardProps { descriptor: InfiniteGridItem; x: number; y: number; }

const Card = React.memo<CardProps>(({ descriptor, x, y }) => {
  // Tracks which src finished loading, so a recycled card fades in again for its new image
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loaded = loadedSrc === descriptor.thumb_src;

  return (
    <div style={{
      position: 'absolute',
      overflow: 'hidden',
      transform: `translate3d(${x}px,${y}px,0)`,
      willChange: 'transform',
      width: CARD_W,
      height: CARD_H,
      contain: 'layout style paint' as CSSProperties['contain'],
    }}>
      <img
        src={descriptor.thumb_src}
        alt={descriptor.title ?? 'Gallery image'}
        draggable={false}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoadedSrc(descriptor.thumb_src)}
        style={{
          position: 'absolute',
          top: 0, left: 0,
          width: '100%', height: '100%',
          objectFit: 'cover',
          pointerEvents: 'none',
          userSelect: 'none',
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.3s ease-out',
          backfaceVisibility: 'hidden',
          transform: 'translateZ(0)',
        }}
        onError={e => {
          const t = e.currentTarget;
          t.onerror = null;
          t.src = PLACEHOLDER_SRC;
        }}
      />
    </div>
  );
}, (p, n) => p.descriptor === n.descriptor && p.x === n.x && p.y === n.y);
Card.displayName = 'Card';

// ── InfiniteDraggableGrid ─────────────────────────────────────────────────────

export function InfiniteDraggableGrid({ gallery, label, style }: InfiniteDraggableGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const size = useElementSize(containerRef);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  // Animation state lives in refs; React only re-renders when the offset actually moves
  const offsetRef   = useRef({ x: 0, y: 0 });
  const target      = useRef({ x: 0, y: 0 });
  const velocity    = useRef({ x: 0, y: 0 });
  const momentum    = useRef({ x: 0, y: 0 });
  const dragging    = useRef(false);
  const lastPos     = useRef({ x: 0, y: 0 });
  const lastTime    = useRef(0);
  const rafId       = useRef<number | null>(null);
  const prevFrame   = useRef<number | null>(null);
  const picks       = useRef<Record<string, InfiniteGridItem>>({});

  // Forget earlier picks when the gallery itself changes
  useEffect(() => { picks.current = {}; }, [gallery]);

  const tick = useCallback((t: number) => {
    const dt = prevFrame.current === null ? 16 : Math.min(t - prevFrame.current, 64);
    prevFrame.current = t;

    if (!dragging.current) {
      momentum.current.x = applyDamping(momentum.current.x, dt);
      momentum.current.y = applyDamping(momentum.current.y, dt);
      if (Math.abs(momentum.current.x) < 0.01) momentum.current.x = 0;
      if (Math.abs(momentum.current.y) < 0.01) momentum.current.y = 0;
      target.current.x += momentum.current.x;
      target.current.y += momentum.current.y;
    }

    const speed = dragging.current ? 0.4 : 0.18;
    const o = offsetRef.current;
    o.x = smoothStep(o.x, target.current.x, dt, speed);
    o.y = smoothStep(o.y, target.current.y, dt, speed);

    const settled =
      !dragging.current &&
      momentum.current.x === 0 && momentum.current.y === 0 &&
      Math.abs(target.current.x - o.x) < 0.1 && Math.abs(target.current.y - o.y) < 0.1;

    if (settled) {
      o.x = target.current.x;
      o.y = target.current.y;
    }
    setOffset({ x: o.x, y: o.y });

    if (settled) {
      // Nothing is moving: stop the loop until the next drag
      rafId.current = null;
      prevFrame.current = null;
    } else {
      rafId.current = requestAnimationFrame(tick);
    }
  }, []);

  const startLoop = useCallback(() => {
    if (rafId.current === null) rafId.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => () => { if (rafId.current !== null) cancelAnimationFrame(rafId.current); }, []);

  const onDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const pt = pointOf(e);
    if (!pt) return;
    dragging.current = true;
    momentum.current = { x: 0, y: 0 };
    velocity.current = { x: 0, y: 0 };
    lastPos.current  = { x: pt.clientX, y: pt.clientY };
    lastTime.current = performance.now();
    if (containerRef.current) containerRef.current.style.cursor = 'grabbing';
    startLoop();
  }, [startLoop]);

  useEffect(() => {
    const move = (e: MouseEvent | TouchEvent) => {
      if (!dragging.current) return;
      const pt = pointOf(e);
      if (!pt) return;
      if (e.cancelable) e.preventDefault();
      const now = performance.now();
      const dt  = now - lastTime.current;
      const dx  = pt.clientX - lastPos.current.x;
      const dy  = pt.clientY - lastPos.current.y;
      if (dt > 0) {
        const vx = (dx / dt) * 16;
        const vy = (dy / dt) * 16;
        velocity.current = {
          x: velocity.current.x * 0.5 + vx * 0.5,
          y: velocity.current.y * 0.5 + vy * 0.5,
        };
      }
      lastPos.current  = { x: pt.clientX, y: pt.clientY };
      lastTime.current = now;
      target.current = { x: target.current.x + dx, y: target.current.y + dy };
    };
    const end = () => {
      if (!dragging.current) return;
      dragging.current = false;
      momentum.current = {
        x: clamp(velocity.current.x, -30, 30),
        y: clamp(velocity.current.y, -30, 30),
      };
      velocity.current = { x: 0, y: 0 };
      if (containerRef.current) containerRef.current.style.cursor = 'grab';
      startLoop();
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('mouseup',   end);
    window.addEventListener('touchend',  end);
    window.addEventListener('touchcancel', end);
    return () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('mouseup',   end);
      window.removeEventListener('touchend',  end);
      window.removeEventListener('touchcancel', end);
    };
  }, [startLoop]);

  const visible = useMemo(() => {
    if (!gallery.length || size.width === 0) return [];

    const getRandom = (col: number, row: number): InfiniteGridItem => {
      let pick: InfiniteGridItem | undefined;
      let tries = 0;
      while (!pick) {
        const item = gallery[Math.floor(Math.random() * gallery.length)];
        let safe = true;
        for (const [ox, oy] of NEIGHBOURS) {
          if (picks.current[`${col + ox}:${row + oy}`] === item) { safe = false; break; }
        }
        if (tries++ > 20 || safe) pick = item;
      }
      return pick;
    };

    const getDesc = (col: number, row: number) => {
      const key = `${col}:${row}`;
      if (!picks.current[key]) picks.current[key] = getRandom(col, row);
      return picks.current[key];
    };

    const colOff  = Math.floor(offset.x / CARD_W) * -1;
    const rowOff  = Math.floor(offset.y / CARD_H) * -1;
    const viewCols = Math.ceil(size.width  / CARD_W) + 4;
    const viewRows = Math.ceil(size.height / CARD_H) + 4;
    const buf = 100;
    const cards: { key: string; descriptor: InfiniteGridItem; x: number; y: number }[] = [];

    for (let row = -2; row < viewRows; row++) {
      for (let col = -2; col < viewCols; col++) {
        const x = col * CARD_W + (Math.round(offset.x) % CARD_W) - CARD_W;
        const y = row * CARD_H + (Math.round(offset.y) % CARD_H) - CARD_H;
        if (x + CARD_W > -buf && y + CARD_H > -buf && x < size.width + buf && y < size.height + buf) {
          cards.push({ key: `${colOff + col}:${rowOff + row}`, descriptor: getDesc(colOff + col, rowOff + row), x, y });
        }
      }
    }
    return cards;
  }, [gallery, offset, size]);

  return (
    <div
      ref={containerRef}
      onMouseDown={onDragStart}
      onTouchStart={onDragStart}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 400,
        overflow: 'hidden',
        cursor: 'grab',
        userSelect: 'none',
        touchAction: 'none',
        background: 'radial-gradient(ellipse at center, #1a1a1a 0%, #000 100%)',
        ...style,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', transform: 'translateZ(0)', backfaceVisibility: 'hidden' }}>
        {visible.map(c => <Card key={c.key} descriptor={c.descriptor} x={c.x} y={c.y} />)}
      </div>

      {label != null && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          pointerEvents: 'none', zIndex: 10,
        }}>
          <div style={{
            color: 'white', fontSize: '3.75rem', fontWeight: 700,
            letterSpacing: '0.1em', opacity: 0.8, userSelect: 'none',
            textShadow: '0 25px 50px rgba(0,0,0,0.5)',
            margin: 0,
          }}>
            {label}
          </div>
        </div>
      )}
    </div>
  );
}

// ── InfiniteGrid (with optional fetch) ────────────────────────────────────────

export function InfiniteGrid({
  galleryUrl,
  fallbackGallery = [],
  label,
  style,
}: InfiniteGridProps) {
  const [gallery, setGallery] = useState<InfiniteGridItem[]>(fallbackGallery);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!galleryUrl) return;
    const controller = new AbortController();
    (async () => {
      try {
        setLoading(true);
        const res = await fetch(galleryUrl, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: { images?: InfiniteGridItem[] } = await res.json();
        if (data.images?.length) {
          setGallery(data.images.map((img, i) => ({ ...img, title: img.title ?? `Gallery Image ${img.id ?? i}` })));
        }
      } catch {
        // keep fallbackGallery
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [galleryUrl]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 400, backgroundColor: '#000', overflow: 'hidden', margin: 0, ...style }}>
      <InfiniteDraggableGrid gallery={gallery} label={label} />
      {loading && (
        <div style={{ position: 'absolute', top: 8, right: 8, color: 'white', fontSize: 12, opacity: 0.5 }}>
          Updating...
        </div>
      )}
    </div>
  );
}
