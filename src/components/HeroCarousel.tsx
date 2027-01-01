import {useCallback, useRef, useState, type KeyboardEvent, type TouchEvent} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';

interface HeroSlide {
  id: string;
  title: string;
  description: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'generate',
    title: 'Generate prompt links',
    description:
      'Turn any prompt into ready-to-use URLs for every AI provider. Star favorites to pin them.',
  },
  {
    id: 'everywhere',
    title: 'Type once, use everywhere',
    description:
      'Draft once and open or copy it across ChatGPT, Perplexity, AI Studio, and custom links.',
  },
  {
    id: 'share',
    title: 'Share with friends, colleagues, clients',
    description:
      'Send a compact #q= link that opens straight in promptix with your prompt prefilled.',
  },
  {
    id: 'organize',
    title: 'Organize frequently used prompts',
    description:
      'Save favorites, revisit history, edit or duplicate in place, and export as CSV or JSON.',
  },
];

const SWIPE_THRESHOLD_PX = 40;

export function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.floor(Math.random() * HERO_SLIDES.length)
  );
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const total = HERO_SLIDES.length;

  const goTo = useCallback(
    (nextIndex: number, dir?: 'next' | 'prev') => {
      const normalized = ((nextIndex % total) + total) % total;
      if (normalized === activeIndex) return;
      setDirection(dir ?? (normalized > activeIndex ? 'next' : 'prev'));
      setActiveIndex(normalized);
    },
    [activeIndex, total]
  );

  const goPrev = useCallback(() => {
    goTo(activeIndex - 1, 'prev');
  }, [activeIndex, goTo]);

  const goNext = useCallback(() => {
    goTo(activeIndex + 1, 'next');
  }, [activeIndex, goTo]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (startX === null || startY === null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;

    // Only treat horizontal gestures as slide navigation
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX || Math.abs(deltaX) <= Math.abs(deltaY)) {
      return;
    }

    if (deltaX < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="What promptix can do"
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="min-w-0 outline-none"
    >
      {/* Stack all slides in the same grid cell so height never jumps between slides */}
      <div className="grid min-w-0 overflow-x-clip">
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === activeIndex;
          const inactiveOffset = direction === 'next' ? '-translate-x-2' : 'translate-x-2';
          const HeadingTag = isActive ? 'h1' : 'div';

          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              aria-roledescription={isActive ? 'slide' : undefined}
              aria-label={isActive ? `${index + 1} of ${total}: ${slide.title}` : undefined}
              className={`col-start-1 row-start-1 flex min-w-0 flex-col justify-start transition-[opacity,transform] duration-200 ease-out ${
                isActive
                  ? 'translate-x-0 opacity-100'
                  : `${inactiveOffset} pointer-events-none select-none opacity-0`
              }`}
            >
              <HeadingTag
                className="text-[clamp(1.375rem,2.4vw,2.25rem)] font-bold leading-[1.2] tracking-tight text-foreground"
                style={{textWrap: 'balance'}}
              >
                {slide.title}
              </HeadingTag>
              <p className="mt-1.5 max-w-[72ch] text-sm leading-normal text-muted-foreground sm:text-[15px]">
                {slide.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Compact single-line controls anchored below the stacked slide grid */}
      <div className="mt-2 flex items-center gap-1">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous hint"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground/45 transition-colors hover:bg-secondary/70 hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <div role="tablist" aria-label="Choose hint slide" className="flex items-center gap-1.5 px-1">
          {HERO_SLIDES.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Slide ${index + 1}: ${slide.title}`}
                onClick={() => goTo(index)}
                className="inline-flex h-7 cursor-pointer items-center justify-center rounded-sm px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                    isActive
                      ? 'w-5 bg-foreground'
                      : 'w-1.5 bg-input hover:bg-muted-foreground/70'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next hint"
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground/45 transition-colors hover:bg-secondary/70 hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
