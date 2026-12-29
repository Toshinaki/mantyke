import React, { useLayoutEffect, useRef, useState } from 'react';
import type { EmblaCarouselType } from 'embla-carousel';
import { Carousel } from '@mantine/carousel';
import { Image } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import type { SpotlightImageItem } from './spotlight-image-group';
import classes from './spotlight-image.module.css';

interface CarouselProps {
  images: readonly SpotlightImageItem[];
  index: number;
  select: (index: number) => void;
  preloadAdjacent: boolean;
  fitPadding: number;
  children: (
    controls: HTMLDivElement | null,
    canSwipe: React.RefObject<(() => boolean) | null>
  ) => React.ReactNode;
}

export function ImageCarousel({
  images,
  index,
  select,
  preloadAdjacent,
  fitPadding,
  children,
}: CarouselProps) {
  const [initialSlide] = useState(index);
  const [carousel, setCarousel] = useState<EmblaCarouselType>();
  const canSwipe = useRef<(() => boolean) | null>(null);
  const [controls, setControls] = useState<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  useLayoutEffect(() => {
    if (!carousel) {
      return undefined;
    }

    const visible = () => carousel.rootNode().offsetWidth > 0;
    const syncIndex = (instant: boolean) => {
      if (visible() && carousel.selectedScrollSnap() !== index) {
        carousel.scrollTo(index, instant);
      }
    };
    // 保持挂载的弹窗可能先以零宽度初始化。显示后按外部索引重新定位。
    const onReInit = () => syncIndex(true);
    const onSelect = () => {
      if (visible()) {
        select(carousel.selectedScrollSnap());
      }
    };
    syncIndex(Boolean(reducedMotion));
    carousel.on('reInit', onReInit).on('select', onSelect);
    return () => {
      carousel.off('reInit', onReInit).off('select', onSelect);
    };
  }, [carousel, index, reducedMotion, select]);

  return (
    <>
      <Carousel
        unstyled
        dir="ltr"
        role="group"
        aria-roledescription=""
        classNames={{
          root: classes.carousel,
          viewport: classes.viewport,
          container: classes.track,
        }}
        style={{ '--fit-padding': `${fitPadding}px` } as React.CSSProperties}
        withControls={false}
        withIndicators={false}
        withKeyboardEvents={false}
        initialSlide={initialSlide}
        getEmblaApi={setCarousel}
        emblaOptions={{
          direction: 'ltr',
          watchFocus: false,
          watchSlides: false,
          watchDrag: (instance, event) => {
            if ('touches' in event && event.touches.length > 1) {
              // 第二根手指落下后取消尚未完成的滑动，双指操作只缩放当前图。
              instance.reInit();
              return false;
            }
            return canSwipe.current?.() ?? false;
          },
        }}
      >
        {images.map((image, position) => (
          <Carousel.Slide
            key={position}
            className={classes.slide}
            aria-label={image.alt || ''}
            aria-roledescription=""
            aria-hidden={position !== index}
          >
            {position === index && children(controls, canSwipe)}
            {preloadAdjacent && Math.abs(position - index) === 1 && (
              <Image
                className={classes.adjacent}
                src={image.src}
                fallbackSrc={image.fallbackSrc}
                alt=""
                fit="scale-down"
              />
            )}
          </Carousel.Slide>
        ))}
      </Carousel>
      <div className={classes.galleryControls} ref={setControls}>
        <div className={classes.counter} aria-live="polite" aria-atomic="true" dir="ltr">
          {index + 1} / {images.length}
        </div>
      </div>
    </>
  );
}
