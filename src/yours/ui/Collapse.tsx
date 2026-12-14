import { type ReactElement, type ReactNode, type Ref, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

type Phase = 'opening' | 'open' | 'closing' | 'closed';

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Opens and closes its content by animating its measured height, so the rows below glide
 * instead of jumping and the content always fills the space as it grows. Content stays mounted
 * while it closes, then unmounts. A second click mid-way starts from wherever it is.
 */
export function Collapse({
  open,
  children,
  className,
  id,
  innerRef,
  appear = true,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
  innerRef?: Ref<HTMLDivElement>;
  /** Animate in on first render if it starts open. Off for things that are simply there on load. */
  appear?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>(open ? (appear ? 'opening' : 'open') : 'closed');
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    setPhase(open ? 'opening' : 'closing');
  }
  const box = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const fresh = useRef(true);
  const settle = () => setPhase((p) => (p === 'opening' ? 'open' : p === 'closing' ? 'closed' : p));

  // Height runs from where the box is now to the content's real height (or to 0).
  useLayoutEffect(() => {
    const el = box.current;
    const inner = wrap.current;
    const mounting = fresh.current;
    fresh.current = phase === 'closed';
    if (!el) return;
    if (phase === 'open') {
      // Settled: let the height follow the content again.
      el.style.height = '';
      return;
    }
    if (!inner || (phase !== 'opening' && phase !== 'closing')) return;
    if (still()) {
      el.style.height = phase === 'opening' ? '' : '0px';
      return;
    }
    const from = mounting ? 0 : el.getBoundingClientRect().height;
    const to = phase === 'opening' ? inner.offsetHeight : 0;
    // From auto to px doesn't animate, so pinning the start is instant; the move to the target
    // is the transition. Mid-way, the start is simply where it is now.
    el.toggleAttribute('data-long', phase === 'closing' && from > 400);
    el.style.height = `${from}px`;
    void el.offsetHeight;
    el.style.height = `${to}px`;
  }, [phase]);

  // Without motion there's no transitionend to wait for; a timer also covers a skipped one.
  const moving = phase === 'opening' || phase === 'closing';
  useEffect(() => {
    if (!moving) return;
    const t = window.setTimeout(settle, still() ? 0 : 450);
    return () => window.clearTimeout(t);
  }, [moving]);

  if (phase === 'closed') return null;
  return (
    <div
      ref={box}
      id={id}
      className="bv-collapse"
      data-open={phase === 'opening' || phase === 'open' ? '' : undefined}
      data-settled={phase === 'open' ? '' : undefined}
      inert={phase === 'closing' || undefined}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && e.propertyName === 'height') settle();
      }}
    >
      <div ref={wrap} className="bv-collapse-inner">
        <div ref={innerRef} className={cn(className)}>
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * A row of keyed items where one that goes away fades out first (120ms) instead of blinking
 * off. New items keep their own entrance.
 */
export function FadeOut({ children }: { children: ReactElement[] }) {
  const keys = children.map((c) => String(c.key));
  const sig = keys.join('|');
  const [prev, setPrev] = useState(children);
  const [prevSig, setPrevSig] = useState(sig);
  const [gone, setGone] = useState<{ key: string; el: ReactElement; at: number }[]>([]);
  if (sig !== prevSig) {
    const leaving = prev.map((el, at) => ({ key: String(el.key), el, at })).filter((x) => !keys.includes(x.key));
    setGone((g) => [...g.filter((x) => !keys.includes(x.key)), ...leaving]);
    setPrevSig(sig);
  }
  if (prev !== children) setPrev(children);
  useEffect(() => {
    if (gone.length === 0) return;
    const t = window.setTimeout(() => setGone([]), 160);
    return () => window.clearTimeout(t);
  }, [gone]);
  const merged = [...children];
  for (const g of gone) if (!keys.includes(g.key)) merged.splice(Math.min(g.at, merged.length), 0, g.el);
  const leavingKeys = new Set(gone.map((g) => g.key));
  return merged.map((el) => {
    const key = String(el.key);
    const leaving = leavingKeys.has(key) && !keys.includes(key);
    return (
      <span key={key} className="contents" data-leaving={leaving ? '' : undefined} aria-hidden={leaving || undefined}>
        {el}
      </span>
    );
  });
}
