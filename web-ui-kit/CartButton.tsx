'use client';
import { CSSProperties, useRef, useState, useEffect } from 'react';
import { Icon } from './Icon';

export type CartButtonProps = {
  label?: string;
  color?: string;
  iconColor?: string;
  height?: number;
  width?: number | string;
  onAddToCart?: () => void;
  onBagPress?: () => void;
};

export function CartButton({
  label = 'Add to cart',
  color = '#000',
  iconColor = '#fff',
  height: containerH = 66,
  width = '100%',
  onAddToCart,
  onBagPress,
}: CartButtonProps) {
  const [isAdded, setIsAdded]       = useState(false);
  const [translateX, setTranslateX] = useState(0);
  const [transitioning, setTransitioning] = useState(false);
  const [containerW, setContainerW] = useState<number>(
    typeof width === 'number' ? (width as number) : 320
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const startX       = useRef(0);
  const dragging     = useRef(false);
  const resetTimer   = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (resetTimer.current) clearTimeout(resetTimer.current); }, []);

  // Track real container width via ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(entries => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setContainerW(w);
    });
    ro.observe(containerRef.current);
    // read immediately
    setContainerW(containerRef.current.clientWidth || containerW);
    return () => ro.disconnect();
  }, []);

  const padding    = containerH * 0.1;
  const innerH     = containerH - padding * 2;
  const circleSize = innerH;
  const fontSize   = Math.max(11, innerH * 0.28);
  const iconSize   = innerH * 0.4;
  const swipeLimit = containerW - circleSize - padding * 2;

  const onPointerDown = (e: React.PointerEvent) => {
    if (isAdded) return;
    dragging.current = true;
    startX.current   = e.clientX - translateX;
    setTransitioning(false);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    setTranslateX(Math.max(0, Math.min(swipeLimit, e.clientX - startX.current)));
  };

  const complete = () => {
    setTransitioning(true);
    setTranslateX(swipeLimit);
    setIsAdded(true);
    onAddToCart?.();
    resetTimer.current = setTimeout(() => { setIsAdded(false); setTranslateX(0); }, 2000);
  };

  const onPointerUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (translateX > swipeLimit * 0.7) {
      complete();
    } else {
      setTransitioning(true);
      setTranslateX(0);
    }
  };

  const onPointerCancel = () => {
    if (!dragging.current) return;
    dragging.current = false;
    setTransitioning(true);
    setTranslateX(0);
  };

  // Keyboard users can't swipe: Enter or Space completes the action
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (isAdded) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); complete(); }
  };

  const progress = translateX / (swipeLimit || 1);

  // pixel-based button width (avoids % formula fallback issues)
  const initialW  = containerW * 0.55;
  const buttonW   = initialW - progress * (initialW - circleSize);
  const textOpacity = Math.max(0, 1 - progress * 2.5);
  const bagOpacity  = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.3) : 1;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F0F0F0',
        borderRadius: containerH / 2,
        height: containerH,
        width,
        padding,
        boxSizing: 'border-box',
        overflow: 'hidden',
        userSelect: 'none',
      } as CSSProperties}
    >
      {/* Decorative chevrons */}
      <div style={{ position: 'absolute', left: '50%', display: 'flex', gap: 4, pointerEvents: 'none' }}>
        <Icon name="chevron.right" size={iconSize * 0.75} color="rgba(0,0,0,0.12)" />
        <Icon name="chevron.right" size={iconSize * 0.75} color="rgba(0,0,0,0.25)" />
      </div>

      {/* Sliding button */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onKeyDown={onKeyDown}
        role="button"
        tabIndex={isAdded ? -1 : 0}
        aria-label={isAdded ? 'Added to cart' : `${label} (swipe right, or press Enter)`}
        aria-disabled={isAdded}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: color,
          height: innerH,
          width: buttonW,
          minWidth: circleSize,
          borderRadius: innerH / 2,
          transform: `translateX(${translateX}px)`,
          transition: transitioning ? 'transform 0.35s cubic-bezier(0.32,0.72,0,1), width 0.35s' : 'none',
          zIndex: 10,
          cursor: isAdded ? 'default' : 'grab',
          overflow: 'hidden',
          flexShrink: 0,
          touchAction: 'none',
        } as CSSProperties}
      >
        {isAdded ? (
          <Icon name="checkmark" size={iconSize * 1.4} color={iconColor} />
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '0 12px', opacity: textOpacity, overflow: 'hidden' }}>
            <span style={{
              color: iconColor, fontSize, fontWeight: 700,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>{label}</span>
            <Icon name="chevron.right" size={iconSize * 0.85} color={iconColor} style={{ flexShrink: 0 }} />
          </div>
        )}
      </div>

      {/* Bag button */}
      <button
        type="button"
        aria-label="Open bag"
        onClick={onBagPress}
        style={{
          marginLeft: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: color,
          width: circleSize,
          height: circleSize,
          borderRadius: '50%',
          border: 'none',
          cursor: 'pointer',
          opacity: isAdded ? 0 : bagOpacity,
          transition: 'opacity 0.2s',
          flexShrink: 0,
        }}
      >
        <Icon name="bag" size={iconSize} color={iconColor} />
      </button>
    </div>
  );
}
