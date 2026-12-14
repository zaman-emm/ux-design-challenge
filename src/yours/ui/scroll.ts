// Scrolls only the chat's own scroller, never the page around it. scrollIntoView moves every
// scrolling ancestor, which nudged the whole app up when a row was brought into view.
export function bringIntoView(el: Element | null, gap = 16) {
  const scroller = el?.closest('.overflow-y-auto');
  if (!el || !scroller) return;
  const target = () => {
    // A card that is still sliding in reports where it is mid-slide; aim for where it lands.
    const sliding = el.closest('.bv-enter');
    const shift = sliding ? new DOMMatrix(getComputedStyle(sliding).transform).m42 : 0;
    return el.getBoundingClientRect().top - shift - scroller.getBoundingClientRect().top + scroller.scrollTop - gap;
  };
  scrollToward(scroller, el, target);
}

// Scrolls just enough to show an element that sits below the fold, leaving what the person
// was looking at (the row they just pressed) in place when both fit.
export function reveal(el: Element | null, gap = 16) {
  const scroller = el?.closest('.overflow-y-auto');
  if (!el || !scroller) return;
  const target = () => {
    const box = el.getBoundingClientRect();
    const view = scroller.getBoundingClientRect();
    if (box.top >= view.top + gap && box.bottom <= view.bottom - gap) return scroller.scrollTop;
    const by = box.bottom > view.bottom - gap ? Math.min(box.bottom - view.bottom + gap, box.top - view.top - gap) : box.top - view.top - gap;
    return scroller.scrollTop + by;
  };
  if (Math.abs(target() - scroller.scrollTop) < 1 && !moving()) return;
  scrollToward(scroller, el, target);
}

/** Something in the review is still opening or closing, so positions are still changing. */
const moving = () => document.querySelector('.bv-collapse:not([data-settled])') !== null;
/**
 * Something above the element is still visibly folding away, so the element is still sliding
 * up. The last 2px of a fold don't count: the curve's long tail would only hold the scroll back.
 */
const folding = (el: Element) => {
  const top = el.getBoundingClientRect().top + 1;
  return [...document.querySelectorAll('.bv-collapse:not([data-settled]):not([data-open])')].some((c) => {
    const box = c.getBoundingClientRect();
    return !c.contains(el) && box.bottom <= top && box.height > 2;
  });
};

// The iOS sheet curve the details open on, cubic-bezier(0.32, 0.72, 0, 1), so the scroll and the
// height move as one.
function sheet(x: number) {
  const bez = (t: number, a: number, b: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (bez(mid, 0.32, 0) < x) lo = mid;
    else hi = mid;
  }
  return bez((lo + hi) / 2, 0.72, 1);
}

let current = 0;

// Glides the chat to a target over 300ms on the same curve as the details.
// - While something opens, the target is re-read every frame, so the scroll grows with it
//   and never stops short.
// - While something above it folds away, the scroll waits for it to finish first. Chasing a target that
//   is still sliding up made the chat lurch past it and back.
// - The browser's own scroll anchoring is off for the glide, so it can't add a jump of its own.
// - Scrolling by hand, or a newer glide, takes over at once.
function scrollToward(scroller: Element, el: Element, target: () => number) {
  const s = scroller as HTMLElement;
  const max = () => s.scrollHeight - s.clientHeight;
  const goal = () => Math.round(Math.max(0, Math.min(target(), max())));
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    s.scrollTop = goal();
    return;
  }
  const run = ++current;
  s.style.overflowAnchor = 'none';
  let stopped = false;
  const stop = () => {
    stopped = true;
  };
  s.addEventListener('wheel', stop, { once: true, passive: true });
  s.addEventListener('touchstart', stop, { once: true, passive: true });
  const finish = () => {
    s.removeEventListener('wheel', stop);
    s.removeEventListener('touchstart', stop);
    if (run === current) s.style.overflowAnchor = '';
  };
  const called = performance.now();
  let start = -1;
  let from = 0;
  const step = (now: number) => {
    if (stopped || run !== current) return finish();
    if (start < 0) {
      if (folding(el) && now - called < 600) return void requestAnimationFrame(step);
      start = now;
      from = s.scrollTop;
    }
    const p = Math.min(1, (now - start) / 300);
    s.scrollTop = Math.round(from + (goal() - from) * sheet(p));
    if ((p < 1 || moving()) && now - start < 1000) requestAnimationFrame(step);
    else finish();
  };
  requestAnimationFrame(step);
}
