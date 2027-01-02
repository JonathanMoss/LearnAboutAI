import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupHiDpiCanvas } from '../utils/canvasSetup';
import { usePageVisible, useReducedMotion } from './useAnimationControl';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useReducedMotion & usePageVisible', () => {
  it('tracks prefers-reduced-motion media query changes', () => {
    let listener: ((event: MediaQueryListEvent) => void) | null = null;
    const origMatchMedia = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
          listener = cb;
        },
        removeEventListener: vi.fn(),
      })),
    });

    try {
      const { result } = renderHook(() => useReducedMotion());
      expect(result.current).toBe(true);
      act(() => {
        listener?.({ matches: false } as MediaQueryListEvent);
      });
      expect(result.current).toBe(false);
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: origMatchMedia,
      });
    }
  });

  it('tracks document visibilitychange events', () => {
    const { result } = renderHook(() => usePageVisible());
    expect(result.current).toBe(true);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe(false);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe(true);
  });
});

describe('setupHiDpiCanvas', () => {
  it('scales backing store by clamped devicePixelRatio and calls setTransform', () => {
    const canvas = document.createElement('canvas');
    const setTransform = vi.fn();
    vi.spyOn(canvas, 'getContext').mockReturnValue({
      setTransform,
    } as unknown as CanvasRenderingContext2D);

    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 2 });
    const ctx = setupHiDpiCanvas(canvas, 400, 300);
    expect(ctx).not.toBeNull();
    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(600);
    expect(setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);

    // Clamps extreme DPR > 3 to 3
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 5 });
    setupHiDpiCanvas(canvas, 200, 100);
    expect(canvas.width).toBe(600);
    expect(canvas.height).toBe(300);
    expect(setTransform).toHaveBeenCalledWith(3, 0, 0, 3, 0, 0);

    // Returns null safely when context is unavailable
    vi.spyOn(canvas, 'getContext').mockReturnValue(null);
    expect(setupHiDpiCanvas(canvas, 200, 100)).toBeNull();
  });
});
