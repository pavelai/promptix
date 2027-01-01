import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {createPortal} from 'react-dom';
import {cn} from '@/src/lib/utils';

interface MenuPosition {
  top: number;
  left: number;
  maxWidth: number;
}

export function ActionMenu({
  trigger,
  children,
  align = 'end',
  menuClassName,
  ariaLabel,
}: {
  trigger: (props: {
    open: boolean;
    toggle: () => void;
    ref: React.RefObject<HTMLButtonElement | null>;
  }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  menuClassName?: string;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition>({top: 0, left: 0, maxWidth: 240});
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((prev) => !prev), []);

  const updatePosition = useCallback(() => {
    const anchor = triggerRef.current;
    const menu = menuRef.current;
    if (!anchor) return;

    const rect = anchor.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const menuW = menu?.offsetWidth ?? 210;
    const menuH = menu?.offsetHeight ?? 160;
    const gap = 6;
    const pad = 12;

    let left = align === 'end' ? rect.right - menuW : rect.left;
    left = Math.max(pad, Math.min(left, viewportW - menuW - pad));

    let top = rect.bottom + gap;
    if (top + menuH > viewportH - pad && rect.top - menuH - gap > pad) {
      top = rect.top - menuH - gap;
    }

    setPosition({
      top,
      left,
      maxWidth: Math.max(160, viewportW - pad * 2),
    });
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const raf = window.requestAnimationFrame(updatePosition);
    return () => window.cancelAnimationFrame(raf);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      close();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
        triggerRef.current?.focus();
      }
    };

    const onViewportChange = () => updatePosition();

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, close, updatePosition]);

  return (
    <>
      {trigger({open, toggle, ref: triggerRef})}
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={ariaLabel}
            style={{
              top: position.top,
              left: position.left,
              maxWidth: position.maxWidth,
            }}
            className={cn(
              'fixed z-50 min-w-[180px] rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg',
              menuClassName
            )}
          >
            {children(close)}
          </div>,
          document.body
        )}
    </>
  );
}
