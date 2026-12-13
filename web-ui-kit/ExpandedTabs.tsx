'use client';
import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';

export interface TabItem {
  title: string;
  icon: (props: { style?: CSSProperties }) => ReactNode;
  type?: never;
}

export interface TabSeparator {
  type: 'separator';
  title?: never;
  icon?: never;
}

export type ExpandedTabItem = TabItem | TabSeparator;

export interface ExpandedTabsProps {
  tabs: ExpandedTabItem[];
  style?: CSSProperties;
  activeColor?: string;
  onChange?: (index: number | null) => void;
}

/** Makes a translucent version of any CSS colour (hex, named, rgb(), …). */
function withAlpha(color: string) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color)?.[1];
  const full = hex && (hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex);
  return (alpha: number) =>
    full
      ? `#${full}${alpha.toString(16).padStart(2, '0')}`
      : `color-mix(in srgb, ${color} ${Math.round((alpha / 255) * 100)}%, transparent)`;
}

export function ExpandedTabs({
  tabs,
  style,
  activeColor = '#22c55e',
  onChange,
}: ExpandedTabsProps) {
  const firstTab = tabs.findIndex(t => t.type !== 'separator');
  const [selected, setSelected] = useState<number | null>(firstTab >= 0 ? firstTab : null);
  const containerRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  // Clicking outside collapses the labels (listener is added once, not on every render)
  useEffect(() => {
    const handler = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        if (selectedRef.current === null) return;
        selectedRef.current = null;
        setSelected(null);
        onChangeRef.current?.(null);
      }
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, []);

  const tint = withAlpha(activeColor);

  const handleSelect = (index: number) => {
    setSelected(index);
    onChange?.(index);
  };

  return (
    <div
      ref={containerRef}
      role="tablist"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 2,
        borderRadius: 9999,
        border: '1px solid rgba(148,163,184,0.25)',
        backgroundColor: 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(8px)',
        padding: '4px',
        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        ...style,
      }}
    >
      {tabs.map((tab, index) => {
        if (tab.type === 'separator') {
          return (
            <div
              key={`sep-${index}`}
              style={{
                width: 1,
                height: 24,
                backgroundColor: 'rgba(148,163,184,0.35)',
                flexShrink: 0,
                margin: '0 4px',
              }}
            />
          );
        }

        const isActive = selected === index;
        const Icon = tab.icon;

        return (
          <button
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={tab.title}
            key={`${index}-${tab.title}`}
            onClick={() => handleSelect(index)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: isActive ? 6 : 0,
              borderRadius: 9999,
              padding: '8px 14px',
              border: `1px solid ${isActive ? tint(0x55) : 'transparent'}`,
              backgroundColor: isActive ? tint(0x15) : 'transparent',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 600,
              color: isActive ? '#111827' : '#6b7280',
              transition: 'background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, gap 0.2s ease',
              whiteSpace: 'nowrap',
            }}
          >
            <Icon style={{ width: 18, height: 18, display: 'block', flexShrink: 0 }} />
            {/* Label expands via max-width */}
            <span
              style={{
                display: 'inline-block',
                overflow: 'hidden',
                maxWidth: isActive ? 100 : 0,
                opacity: isActive ? 1 : 0,
                transition: 'max-width 0.25s cubic-bezier(0.34,1.56,0.64,1), opacity 0.2s ease',
                verticalAlign: 'middle',
              }}
            >
              {tab.title}
            </span>
          </button>
        );
      })}
    </div>
  );
}
