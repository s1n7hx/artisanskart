import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export const CRAFT_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

// Shared singleton IntersectionObserver so dozens of ScrollReveal/StaggerGrid blocks
// reuse ONE native browser observer instead of spawning 35+ Framer Motion observers.
type RevealCallback = () => void;
const revealCallbacks = new WeakMap<Element, RevealCallback>();
let sharedRevealObserver: IntersectionObserver | null = null;

function getSharedRevealObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return null;
  if (!sharedRevealObserver) {
    sharedRevealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const cb = revealCallbacks.get(entry.target);
            if (cb) {
              cb();
              revealCallbacks.delete(entry.target);
            }
            sharedRevealObserver?.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '80px 0px', threshold: 0.05 }
    );
  }
  return sharedRevealObserver;
}

/**
 * Lightweight hairline scroll-progress indicator using passive RAF scroll listener
 * and direct transform mutation (zero React re-renders during scroll).
 */
export const ScrollProgressBar: React.FC = () => {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      el.style.transform = `scaleX(${progress})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#C85A32] via-[#E6A373] to-[#8A9A86] z-[70] origin-left pointer-events-none"
      style={{ transform: 'scaleX(0)' }}
    />
  );
};

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  distance?: number;
  duration?: number;
}

/**
 * Clean viewport-triggered scroll reveal using compositor-only CSS transitions
 * driven by a single shared IntersectionObserver.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delay = 0,
  direction = 'up',
  distance = 16,
  duration = 0.42,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 60) {
      setVisible(true);
      return;
    }
    const observer = getSharedRevealObserver();
    if (!observer) {
      setVisible(true);
      return;
    }
    revealCallbacks.set(el, () => setVisible(true));
    observer.observe(el);
    return () => {
      revealCallbacks.delete(el);
      observer.unobserve(el);
    };
  }, []);

  const rx = direction === 'left' ? `${distance}px` : direction === 'right' ? `${-distance}px` : '0px';
  const ry = direction === 'up' ? `${distance}px` : direction === 'down' ? `${-distance}px` : '0px';

  return (
    <div
      ref={ref}
      className={`${visible ? 'reveal-visible' : 'reveal-hidden'} ${className}`.trim()}
      style={
        {
          '--reveal-x': rx,
          '--reveal-y': ry,
          '--reveal-dur': `${Math.round(duration * 1000)}ms`,
          '--reveal-delay': `${Math.round(delay * 1000)}ms`,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
};

interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  immediate?: boolean;
}

/**
 * Lightweight stagger container: renders plain CSS grid wrapper without blocking initial paint.
 */
export const StaggerGrid: React.FC<StaggerGridProps> = ({
  children,
  className = '',
}) => {
  return <div className={className}>{children}</div>;
};

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return <div className={className}>{children}</div>;
};

/**
 * Smooth floating Back-to-Top button revealed after scrolling down 480px.
 */
export const BackToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const check = () => {
      rafId = 0;
      const next = window.scrollY > 480;
      setVisible((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll back to top"
      className="fixed bottom-20 md:bottom-6 left-4 md:left-6 z-40 w-11 h-11 rounded-full bg-white/95 backdrop-blur-md border border-[#e7e0d8] text-[#1E293B] hover:border-[#C85A32] hover:text-[#C85A32] hover:-translate-y-0.5 active:scale-95 shadow-lg flex items-center justify-center cursor-pointer transition-all duration-200"
    >
      <ArrowUp className="w-4 h-4" />
    </button>
  );
};
