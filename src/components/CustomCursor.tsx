import { useEffect, useRef, useState } from 'react';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="tab"], [role="link"], label, summary, .cursor-pointer';
const TEXT_INPUT_SELECTOR = 'input, textarea, select, [contenteditable="true"]';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [overInput, setOverInput] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const targetPos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const hasMoved = useRef(false);
  const rippleId = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pointerQuery = window.matchMedia('(pointer: fine) and (hover: hover)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const update = () => setEnabled(pointerQuery.matches && !motionQuery.matches);
    update();
    pointerQuery.addEventListener('change', update);
    motionQuery.addEventListener('change', update);
    return () => {
      pointerQuery.removeEventListener('change', update);
      motionQuery.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove('smb-custom-cursor');
      return;
    }

    document.documentElement.classList.add('smb-custom-cursor');
    let rafId = 0;

    const animate = () => {
      const { x: tx, y: ty } = targetPos.current;
      ringPos.current.x += (tx - ringPos.current.x) * 0.22;
      ringPos.current.y += (ty - ringPos.current.y) * 0.22;

      if (handRef.current) {
        handRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0)`;
      }
      rafId = window.requestAnimationFrame(animate);
    };
    rafId = window.requestAnimationFrame(animate);

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      targetPos.current = { x: e.clientX, y: e.clientY };
      if (!hasMoved.current) {
        hasMoved.current = true;
        ringPos.current = { x: e.clientX, y: e.clientY };
      }
      setVisible(true);

      const target = e.target as Element | null;
      if (target) {
        const isInput = Boolean(target.closest(TEXT_INPUT_SELECTOR));
        setOverInput(isInput);
        setHovering(!isInput && Boolean(target.closest(INTERACTIVE_SELECTOR)));
      }
    };

    const handleDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      setPressing(true);
      const id = ++rippleId.current;
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 550);
    };

    const handleUp = () => setPressing(false);
    const handleLeave = () => {
      setVisible(false);
      setPressing(false);
    };
    const handleEnter = () => {
      if (hasMoved.current) setVisible(true);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    document.addEventListener('mouseenter', handleEnter);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.documentElement.classList.remove('smb-custom-cursor');
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
      document.removeEventListener('mouseenter', handleEnter);
    };
  }, [enabled]);

  if (!enabled) return null;

  const showCursor = visible && !overInput;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden" aria-hidden="true">
      {/* Click Ripple Effects */}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="smb-cursor-ripple"
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
        />
      ))}

      {/* Smooth trailing fingertip ring */}
      <div
        ref={ringRef}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-150 ${
          showCursor ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className={`-translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0B112B] bg-[#FFE7E0]/75 transition-all duration-200 ease-out ${
            pressing
              ? 'w-5 h-5 scale-75 border-[#1B3E7A] bg-[#EAB308]/40'
              : hovering
                ? 'w-9 h-9 scale-110 border-[#0B112B] bg-[#FFE7E0]/85 smb-cursor-ring-pulse'
                : 'w-6 h-6 scale-100'
          }`}
        />
      </div>

      {/* Pointing hand SVG matching the uploaded cursor style (tip at 0,0) */}
      <div
        ref={handRef}
        className={`fixed top-0 left-0 will-change-transform transition-opacity duration-150 ${
          showCursor ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className={`origin-top-left transition-transform duration-150 ease-out ${
            pressing
              ? 'scale-[0.88] -rotate-6 translate-x-[1px] translate-y-[1px]'
              : hovering
                ? 'scale-[1.08] -rotate-3'
                : 'scale-100 rotate-0'
          }`}
          style={{ marginLeft: '-9px', marginTop: '-5px' }}
        >
          <svg
            width="38"
            height="38"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_2px_4px_rgba(11,17,43,0.28)]"
          >
            {/* Palm & fingers */}
            <path
              d="M14.5 14.5C12.2 12.2 12.2 8.4 14.5 6.1C16.8 3.8 20.6 3.8 22.9 6.1L31 14.2C32.2 12.8 34.4 12.6 35.9 13.8C37.2 12.2 39.6 11.9 41.3 13.2C43 11.8 45.6 11.9 47.2 13.5L52.8 19.1C56.6 22.9 56.6 29.1 52.8 32.9L41.5 44.2C37.3 48.4 30.6 48.6 26.2 44.7L18.4 37.8C16.2 35.9 16 32.5 17.9 30.4C19.8 28.2 23.1 28 25.3 29.9L27.1 31.5L14.5 14.5Z"
              fill="#FFD5C2"
              stroke="#0B0B0D"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Soft warm inner shading */}
            <path
              d="M27.1 31.5L17.4 18.2C16 16.3 16.5 13.6 18.3 12.3"
              stroke="#F4B69F"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Finger crease lines */}
            <path
              d="M31 14.2L36.8 20"
              stroke="#0B0B0D"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M35.9 13.8L41.8 19.7"
              stroke="#0B0B0D"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M41.3 13.2L47 18.9"
              stroke="#0B0B0D"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Blue cuff / sleeve */}
            <path
              d="M36.5 47.2L49.2 34.5C50.9 32.8 53.7 32.8 55.4 34.5L59.4 38.5C61.1 40.2 61.1 43 59.4 44.7L46.7 57.4C45 59.1 42.2 59.1 40.5 57.4L36.5 53.4C34.8 51.7 34.8 48.9 36.5 47.2Z"
              fill="#4A80F0"
              stroke="#0B0B0D"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Cuff highlight */}
            <path
              d="M40.8 46.8L50.8 36.8"
              stroke="#7EA6FF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
