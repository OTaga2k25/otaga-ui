import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { RippleEffect as RippleEffectCore, RippleEffectOptions } from '../effects/RippleEffect';

export interface RippleEffectProps extends RippleEffectOptions {
  className?: string;
  style?: React.CSSProperties;
}

export interface RippleEffectHandle {
  trigger: () => void;
}

export const RippleEffect = forwardRef<RippleEffectHandle, RippleEffectProps>(
  function RippleEffect({ className, style, ...options }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const optionsKey = JSON.stringify(options);
    const instanceRef = useRef<RippleEffectCore | null>(null);

    useEffect(() => {
      if (!containerRef.current) return;
      instanceRef.current = new RippleEffectCore(containerRef.current, options);
      return () => instanceRef.current?.destroy();
    // Rebuild when an option changes (options are plain values, so compare them as JSON)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [optionsKey]);

    useImperativeHandle(ref, () => ({
      trigger: () => instanceRef.current?.trigger(),
    }));

    return (
      <div
        ref={containerRef}
        className={className}
        style={{ width: '100%', height: '300px', cursor: 'pointer', ...style }}
      />
    );
  }
);
