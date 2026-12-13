import React, { useEffect, useRef } from 'react';
import { SherubhaiModel as SherubhaiCore, SherubhaiModelOptions } from '../effects/SherubhaiModel';

export interface SherubhaiModelProps extends SherubhaiModelOptions {
  className?: string;
  style?: React.CSSProperties;
}

export function SherubhaiModel({ className, style, animation = 'Idle', ...options }: SherubhaiModelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const model = useRef<SherubhaiCore | null>(null);
  const animationRef = useRef(animation);
  animationRef.current = animation;

  // Callbacks are read through refs so passing a new function doesn't reload the model
  const { onLoad, onError, ...settings } = options;
  const onLoadRef = useRef(onLoad);
  const onErrorRef = useRef(onError);
  onLoadRef.current = onLoad;
  onErrorRef.current = onError;
  const settingsKey = JSON.stringify(settings);

  // (Re)create when the URL or any setting changes; clip changes are handled below without a reload
  useEffect(() => {
    if (!ref.current) return;
    const instance = new SherubhaiCore(ref.current, {
      ...settings,
      animation: animationRef.current,
      onLoad: (m) => onLoadRef.current?.(m),
      onError: onErrorRef.current ? (e) => onErrorRef.current?.(e) : undefined,
    });
    model.current = instance;
    return () => { instance.destroy(); model.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsKey]);

  // switch clip when the prop changes
  useEffect(() => {
    const m = model.current;
    if (!m) return;
    m.ready.then(() => { if (model.current === m) m.play(animation); });
  }, [animation]);

  return (
    <div
      ref={ref}
      className={className}
      style={{ width: '100%', height: '460px', ...style }}
    />
  );
}
