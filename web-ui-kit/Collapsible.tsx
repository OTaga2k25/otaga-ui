'use client';
import { CSSProperties, PropsWithChildren, useId, useState } from 'react';
import { Icon } from './Icon';
import { ThemedText } from './ThemedText';
import { useColorScheme } from './use-color-scheme';
import { Colors } from './theme';

export function Collapsible({ title, children }: PropsWithChildren<{ title: string }>) {
  const [open, setOpen] = useState(false);
  const scheme = useColorScheme();
  const iconColor = Colors[scheme].icon;
  const contentId = useId();

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
          width: '100%',
          textAlign: 'left',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            transition: 'transform 0.2s ease',
            transform: open ? 'rotate(90deg)' : 'rotate(0deg)',
          }}
        >
          <Icon name="chevron.right" size={18} color={iconColor} />
        </span>
        <ThemedText type="defaultSemiBold">{title}</ThemedText>
      </button>

      {/* grid-template-rows 0fr → 1fr animates to the real content height, with no max-height cap */}
      <div
        id={contentId}
        aria-hidden={!open}
        ref={(el) => { if (el) el.inert = !open; }}
        style={{
          display: 'grid',
          gridTemplateRows: open ? '1fr' : '0fr',
          transition: 'grid-template-rows 0.3s ease, margin-top 0.3s ease',
          marginTop: open ? 6 : 0,
          marginLeft: 24,
        } as CSSProperties}
      >
        <div style={{ overflow: 'hidden', minHeight: 0 }}>{children}</div>
      </div>
    </div>
  );
}
