'use client';
import { CSSProperties, ReactNode, useRef, useState } from 'react';

export interface DockItem {
  name: string;
  href?: string;
  icon: (props: { style?: CSSProperties }) => ReactNode;
  onClick?: () => void;
}

export interface DockProps {
  items: DockItem[];
  iconSize?: number;
  iconMagnification?: number;
  iconDistance?: number;
  style?: CSSProperties;
}

const linkStyle: CSSProperties = {
  display: 'flex', width: '100%', height: '100%',
  alignItems: 'center', justifyContent: 'center',
  textDecoration: 'none',
};

export function Dock({
  items,
  iconSize       = 36,
  iconMagnification = 60,
  iconDistance   = 140,
  style,
}: DockProps) {
  const [sizes, setSizes] = useState<number[] | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  // Item centres measured at rest, so magnification doesn't feed back into the layout it measures
  const centres = useRef<number[]>([]);

  const sizeFor = (mouseX: number, centre: number) => {
    const dist = Math.abs(mouseX - centre);
    if (dist >= iconDistance) return iconSize;
    return iconSize + (iconMagnification - iconSize) * (1 - dist / iconDistance);
  };

  const onMouseEnter = () => {
    centres.current = itemRefs.current.map(el => {
      if (!el) return Number.NaN;
      const r = el.getBoundingClientRect();
      return r.x + r.width / 2;
    });
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!centres.current.length) onMouseEnter();
    setSizes(centres.current.map(c => (Number.isNaN(c) ? iconSize : sizeFor(e.clientX, c))));
  };

  return (
    <div
      role="toolbar"
      onMouseEnter={onMouseEnter}
      onMouseMove={onMouseMove}
      onMouseLeave={() => { setSizes(null); centres.current = []; }}
      style={{
        display: 'inline-flex',
        height: 58,
        alignItems: 'center',
        gap: 8,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.8)',
        backdropFilter: 'blur(12px)',
        padding: '0 8px',
        border: '1px solid rgba(0,0,0,0.1)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
        ...style,
      }}
    >
      {items.map((item, i) => {
        const size = sizes?.[i] ?? iconSize;
        const Icon = item.icon;
        return (
          <div
            key={item.name}
            ref={el => { itemRefs.current[i] = el; }}
            style={{
              width: size,
              height: size,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
              flexShrink: 0,
              transition: 'width 0.12s cubic-bezier(0.34,1.56,0.64,1), height 0.12s cubic-bezier(0.34,1.56,0.64,1)',
            }}
          >
            {item.href ? (
              <a
                href={item.href}
                aria-label={item.name}
                title={item.name}
                style={linkStyle}
                onClick={item.onClick ? e => { e.preventDefault(); item.onClick?.(); } : undefined}
              >
                <Icon style={{ width: '72%', height: '72%', color: '#52525b' }} />
              </a>
            ) : (
              // No href: a real button, so clicking doesn't jump the page to "#"
              <button
                type="button"
                aria-label={item.name}
                title={item.name}
                style={{ ...linkStyle, background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                onClick={item.onClick}
              >
                <Icon style={{ width: '72%', height: '72%', color: '#52525b' }} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
