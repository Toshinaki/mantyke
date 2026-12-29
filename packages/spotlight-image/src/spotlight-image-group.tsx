import React, { useCallback, useImperativeHandle, useRef, useState } from 'react';
import { ImageCarousel } from './image-carousel';
import { ViewerModal, type SpotlightImageModalProps } from './spotlight-image-modal';

export interface SpotlightImageItem {
  imageKey?: string | number;
  src: string;
  alt?: string;
  fallbackSrc?: string;
}

type GroupSettings = Omit<
  SpotlightImageModalProps,
  keyof SpotlightImageItem | 'opened' | 'onClose' | 'onPrevious' | 'onNext'
> & {
  /** Images in browsing order. Each item has src and optional imageKey, alt and fallbackSrc. */
  images: readonly SpotlightImageItem[];
  /** Load the previous and next images for swiping. Defaults to true. */
  preloadAdjacent?: boolean;
};

interface GroupActions {
  open: (index: number) => void;
}

export type SpotlightImageGroupProps = GroupSettings & {
  /** Render your triggers. Call open(index) with a zero-based index into images. */
  children: (actions: GroupActions) => React.ReactNode;
};

export function SpotlightImageGroup({ children, ...settings }: SpotlightImageGroupProps) {
  const controller = useRef<GroupActions>(null);
  const open = useCallback((index: number) => controller.current?.open(index), []);
  return (
    <>
      {children({ open })}
      <GroupModal {...settings} ref={controller} />
    </>
  );
}

// 索引与开关只属于弹窗，翻页时不重新执行缩略图列表的渲染函数。
function GroupModal({
  images,
  preloadAdjacent = true,
  ref,
  ...settings
}: GroupSettings & { ref: React.Ref<GroupActions> }) {
  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState(false);
  useImperativeHandle(
    ref,
    () => ({
      open(target) {
        if (Number.isInteger(target) && images[target]) {
          setIndex(target);
          setOpened(true);
        }
      },
    }),
    [images]
  );
  const image = images[index];
  if (!image) {
    if (opened) {
      setOpened(false);
    }
    return null;
  }
  return (
    <ViewerModal
      {...settings}
      renderSlides={
        images.length > 1
          ? (renderImage, fitPadding) => (
              <ImageCarousel
                images={images}
                index={index}
                select={setIndex}
                preloadAdjacent={preloadAdjacent}
                fitPadding={fitPadding}
              >
                {renderImage}
              </ImageCarousel>
            )
          : undefined
      }
      index={index}
      imageKey={image.imageKey}
      src={image.src}
      alt={image.alt}
      fallbackSrc={image.fallbackSrc}
      opened={opened}
      onClose={() => setOpened(false)}
      onPrevious={index > 0 ? () => setIndex(index - 1) : undefined}
      onNext={index < images.length - 1 ? () => setIndex(index + 1) : undefined}
    />
  );
}
