import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IconChevronLeft,
  IconChevronRight,
  IconMaximize,
  IconMinimize,
  IconZoomIn,
  IconZoomOut,
  IconZoomReset,
} from '@tabler/icons-react';
import clsx from 'clsx';
import { createPortal } from 'react-dom';
import {
  ActionIcon,
  CloseButton,
  Group,
  Image,
  Loader,
  Modal,
  Tooltip,
  useProps,
  type ActionIconProps,
  type ElementProps,
  type ModalProps,
} from '@mantine/core';
import { useFocusReturn, useFullscreenElement, useMergedRef, useTimeout } from '@mantine/hooks';
import type { SpotlightImageLabels, SpotlightImageProps } from './spotlight-image';
import classes from './spotlight-image.module.css';

export type SpotlightImageModalProps = Pick<
  SpotlightImageProps,
  | 'renderActions'
  | 'onPreviewLoad'
  | 'onPreviewError'
  | 'src'
  | 'alt'
  | 'fallbackSrc'
  | 'zoomSpeed'
  | 'minZoom'
  | 'maxZoom'
  | 'keepImageInView'
  | 'modalProps'
  | 'labels'
> & {
  /** Set to true to display the viewer. */
  opened: boolean;
  /** Distinguishes entries that share the same image URL. */
  imageKey?: string | number;
  /** Called when the viewer requests a close. Set opened to false in this callback. */
  onClose: () => void;
  /** Show the previous button and handle ArrowLeft. Update the image in this callback. */
  onPrevious?: () => void;
  /** Show the next button and handle ArrowRight. Update the image in this callback. */
  onNext?: () => void;
};

interface Point {
  x: number;
  y: number;
}

interface ViewState {
  zoom: number;
  initialZoom: number;
  position: Point;
}

const INITIAL_VIEW: ViewState = { zoom: 1, initialZoom: 1, position: { x: 0, y: 0 } };

/** 适配屏幕时图片四周保留的留白（两侧合计） */
const FIT_PADDING = 80;
/** 鼠标滚轮滚动一格的 deltaY（像素模式）。滚动一格等同于点击一次放大或缩小按钮 */
const WHEEL_NOTCH_PX = 100;
/** Firefox 以「行」为单位上报滚轮，一格为 3 行 */
const WHEEL_LINE_PX = WHEEL_NOTCH_PX / 3;
/**
 * 触控板捏合（浏览器以带 ctrlKey 的 wheel 事件上报）的灵敏度。
 * 缩放倍数为 e^(-deltaY × 灵敏度)，使缩放幅度与手指动作成比例。
 */
const PINCH_SENSITIVITY = 0.01;
/** 按下与点击之间移动超过该距离时视为拖动，不触发「点击空白处关闭」 */
const CLICK_MOVE_TOLERANCE = 5;
/** 不支持全屏时，点击按钮后提示的显示时长 */
const FULLSCREEN_HINT_DURATION = 2000;
const DEFAULT_LABELS: SpotlightImageLabels = {
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  resetZoom: 'Reset zoom',
  close: 'Close spotlight',
  enterFullscreen: 'Enter fullscreen',
  exitFullscreen: 'Exit fullscreen',
  fullscreenUnsupported: 'Fullscreen is not supported on this device',
  loading: 'Loading image',
};
/**
 * 遮罩背景色的不透明度。通过 `backgroundOpacity` 设置，而不是元素的 `opacity`：
 * Mantine 靠元素的 `opacity` 实现遮罩的淡入淡出，把它固定成某个值会让遮罩直接出现和消失。
 */
const OVERLAY_BACKGROUND_OPACITY = 0.55;
const OVERLAY_BLUR = 2;

/**
 * Calculate the initial zoom level to fit image within viewport
 * Ensures large images are scaled down while small images aren't upscaled
 */
function calculateInitialZoom(img: HTMLImageElement) {
  const availableWidth = window.innerWidth - FIT_PADDING;
  const availableHeight = window.innerHeight - FIT_PADDING;
  const scaleX = availableWidth / img.naturalWidth;
  const scaleY = availableHeight / img.naturalHeight;
  // Use the smaller scale to ensure image fits entirely
  // Don't upscale images smaller than screen
  return Math.min(scaleX, scaleY, 1);
}

/** 把不同 deltaMode 的滚轮距离统一换算为像素 */
function getWheelDeltaPx(e: WheelEvent) {
  if (e.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    return e.deltaY * WHEEL_LINE_PX;
  }
  if (e.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    return e.deltaY * window.innerHeight;
  }
  return e.deltaY;
}

/**
 * 把使用者通过 `modalProps.classNames` 传入的 class 与组件自身的 class 合并。
 * Mantine 的 `classNames` 既可以是对象，也可以是根据主题与 props 返回对象的函数，两种形式都要支持。
 */
function mergeModalClassNames(userClassNames: ModalProps['classNames']): ModalProps['classNames'] {
  return (theme, props, ctx) => {
    const resolved =
      typeof userClassNames === 'function'
        ? userClassNames(theme, props, ctx)
        : (userClassNames ?? {});
    return {
      ...resolved,
      root: clsx(classes.modalRoot, resolved.root),
      content: clsx(classes.modalContent, resolved.content),
      body: clsx(classes.modalBody, resolved.body),
    };
  };
}

/** iPhone Safari 等浏览器不支持对普通元素调用全屏 API */
function isFullscreenSupported() {
  if (typeof document === 'undefined') {
    return false;
  }
  const doc = document as Document & { webkitFullscreenEnabled?: boolean };
  return Boolean(doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled);
}

export function SpotlightImageModal(props: SpotlightImageModalProps) {
  return <ViewerModal {...props} />;
}

type ViewerProps = SpotlightImageModalProps & {
  index?: number;
  renderSlides?: (
    renderImage: (
      controls: HTMLDivElement | null,
      canSwipe: React.RefObject<(() => boolean) | null>
    ) => React.ReactNode,
    fitPadding: number
  ) => React.ReactNode;
};

export function ViewerModal(props: ViewerProps) {
  const [active, setActive] = useState(false);
  const { returnFocus, trapFocus, keepMounted } = useProps<ModalProps>(
    'Modal',
    { returnFocus: true, trapFocus: true, keepMounted: false },
    { ...props.modalProps, opened: props.opened, onClose: props.onClose }
  );
  // 退出动画结束后再恢复焦点，此时浏览器已解除全屏区域的焦点限制。
  useFocusReturn({ opened: active, shouldReturnFocus: returnFocus && trapFocus });
  if (!props.opened && !active && !keepMounted) {
    return null;
  }
  return <MountedModal {...props} active={active} setActive={setActive} />;
}

function MountedModal(
  props: ViewerProps & {
    active: boolean;
    setActive: (active: boolean) => void;
  }
) {
  const { opened, modalProps, alt, onClose, onPrevious, onNext, labels } = props;
  const { active, setActive } = props;
  const { ref, toggle, fullscreen } = useFullscreenElement();
  const container = useRef<HTMLDivElement>(null);
  const containerRef = useMergedRef(ref, container);
  const focused = useRef<HTMLElement>(null);
  const viewKey = JSON.stringify([props.index, props.imageKey, props.src, props.fallbackSrc]);
  const previous = labels?.previous ?? 'Previous image';
  const next = labels?.next ?? 'Next image';

  // Mantine 在 opened 从 false 变为 true 时记录触发器焦点并启动入场动画。
  useEffect(() => {
    if (opened) {
      setActive(true);
    }
  }, [opened, setActive]);

  // 翻页可能替换工具栏或移除末页的下一张按钮。只在原控件消失时接回焦点。
  useEffect(() => {
    const last = focused.current;
    if (opened && last && !last.isConnected && document.activeElement === document.body) {
      const buttons = Array.from(container.current?.querySelectorAll('button') ?? []);
      const replacement = buttons.find((button) => button.ariaLabel === last.ariaLabel);
      (replacement ?? container.current)?.focus({ preventScroll: true });
    }
  }, [opened, viewKey, onPrevious, onNext]);

  const renderImage = (
    controls?: HTMLDivElement | null,
    canSwipe?: React.RefObject<(() => boolean) | null>
  ) => (
    <ImageView
      key={viewKey}
      {...props}
      controls={controls}
      canSwipe={canSwipe}
      fullscreen={fullscreen}
      toggleFullscreen={toggle}
    />
  );

  return (
    <Modal
      {...modalProps}
      returnFocus={false}
      opened={opened && active}
      onExitTransitionEnd={() => {
        setActive(false);
        modalProps?.onExitTransitionEnd?.();
      }}
      onClose={onClose}
      fullScreen
      withCloseButton={false}
      overlayProps={{
        backgroundOpacity: OVERLAY_BACKGROUND_OPACITY,
        blur: OVERLAY_BLUR,
        ...modalProps?.overlayProps,
      }}
      padding={0}
      attributes={{
        ...modalProps?.attributes,
        // 弹窗没有标题，用图片的替代文字作为可访问名称，屏幕阅读器可以读出正在查看的图片
        content: { 'aria-label': alt || undefined, ...modalProps?.attributes?.content },
      }}
      classNames={mergeModalClassNames(modalProps?.classNames)}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        onFocusCapture={(event) => {
          focused.current = event.target;
        }}
      >
        {active &&
          (props.renderSlides ? props.renderSlides(renderImage, FIT_PADDING) : renderImage())}
        {onPrevious && (
          <ControlButton
            className={clsx(classes.controls, classes.previous)}
            onClick={onPrevious}
            aria-label={previous}
          >
            <IconChevronLeft size={20} />
          </ControlButton>
        )}
        {onNext && (
          <ControlButton
            className={clsx(classes.controls, classes.next)}
            onClick={onNext}
            aria-label={next}
          >
            <IconChevronRight size={20} />
          </ControlButton>
        )}
      </div>
    </Modal>
  );
}

function ImageView({
  index,
  imageKey,
  renderActions,
  onPreviewLoad,
  onPreviewError,
  src,
  alt,
  fallbackSrc,
  zoomSpeed = 1.2,
  minZoom = 0.25,
  maxZoom = 5,
  keepImageInView = false,
  labels: labelsProp,
  modalProps,
  opened: isOpen,
  onClose: handleClose,
  onPrevious,
  onNext,
  fullscreen,
  toggleFullscreen,
  controls,
  canSwipe,
}: SpotlightImageModalProps & {
  index?: number;
  fullscreen: boolean;
  toggleFullscreen: () => void;
  controls?: HTMLDivElement | null;
  canSwipe?: React.RefObject<(() => boolean) | null>;
}) {
  const context = useMemo(
    () => ({ src: src ?? '', alt, imageKey, index }),
    [src, alt, imageKey, index]
  );
  const actions = useMemo(() => renderActions?.(context), [renderActions, context]);
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const closeOnClickOutside = modalProps?.closeOnClickOutside ?? false;
  const [zoom, setZoom] = useState(INITIAL_VIEW.zoom);
  const [position, setPosition] = useState(INITIAL_VIEW.position);
  const [initialZoom, setInitialZoom] = useState(INITIAL_VIEW.initialZoom);
  /** 大图的加载是否已经结束，成功与失败都算。结束之前显示加载指示 */
  const [isImageSettled, setIsImageSettled] = useState(!src && !fallbackSrc);
  /** 缩放与平移的过渡动画是否启用，见下方对应的 effect */
  const [isTransformAnimated, setIsTransformAnimated] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  /** 手指是否在查看区域内，触摸期间关闭位移过渡，让图片直接跟随手指 */
  const [isTouching, setIsTouching] = useState(false);
  const [isFullscreenHintOpen, setIsFullscreenHintOpen] = useState(false);
  const { start: startFullscreenHintTimer, clear: clearFullscreenHintTimer } = useTimeout(
    () => setIsFullscreenHintOpen(false),
    FULLSCREEN_HINT_DURATION
  );

  // ── Refs ───────────────────────────────────────────────────────────────────

  /**
   * The spotlight container node is stored in state (not a ref) so that
   * when the Modal finishes its enter transition and the div mounts, the state update
   * triggers a re-render and the wheel `useEffect` re-runs with the actual DOM node.
   *
   * A plain `useRef` would silently update `.current` without triggering the effect,
   * causing the wheel listener to never be attached.
   */
  const [spotlightNode, setSpotlightNode] = useState<HTMLDivElement | null>(null);
  /**
   * Drag state stored in a ref to avoid triggering a React re-render on every
   * mousemove frame. DOM transform is updated directly during drag; state is synced on
   * pointer-up so React stays consistent.
   */
  const dragRef = useRef({ isDragging: false, startX: 0, startY: 0, posX: 0, posY: 0 });
  /**
   * Ref to the modal <img> element for direct DOM transform updates during drag.
   */
  const imageTransformRef = useRef<HTMLImageElement>(null);
  /** Tracks distance between two touch points for pinch-to-zoom */
  const touchRef = useRef({ lastDistance: 0 });
  /** 最近一次按下的位置，用于区分点击与拖动 */
  const pressRef = useRef<Point | null>(null);
  /**
   * 交互过程中的缩放与位置以 ref 为准：滚轮、拖动等高频操作直接修改 ref 和 DOM，
   * 再通过 `setView` 或防抖同步到 React state。不在每次渲染时用 state 覆盖 ref，
   * 否则防抖期间发生的重新渲染会把 ref 改回旧值。
   */
  const stateRef = useRef<ViewState>({ ...INITIAL_VIEW });
  // 缩放状态通过防抖同步，手势开始时读取即时比例。
  React.useImperativeHandle(
    canSwipe,
    () => () => stateRef.current.zoom <= stateRef.current.initialZoom,
    []
  );
  /** Timer ID for debounced sync of stateRef back to React state after zoom */
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // ── View state helpers ─────────────────────────────────────────────────────

  const cancelPendingSync = useCallback(() => {
    if (syncTimerRef.current !== null) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
  }, []);

  /** 立即更新 ref 与 React state，并取消尚未执行的防抖同步 */
  const setView = useCallback(
    (next: Partial<ViewState>) => {
      Object.assign(stateRef.current, next);
      cancelPendingSync();
      setZoom(stateRef.current.zoom);
      setInitialZoom(stateRef.current.initialZoom);
      setPosition(stateRef.current.position);
    },
    [cancelPendingSync]
  );

  useEffect(() => cancelPendingSync, [cancelPendingSync]);

  /**
   * Flush stateRef values back to React state after zoom interaction settles.
   * Debounced: resets the timer on every call so rapid wheel/pinch events
   * produce only a single React re-render once the user pauses.
   */
  const syncStateFromRef = useCallback(() => {
    cancelPendingSync();
    syncTimerRef.current = setTimeout(() => {
      syncTimerRef.current = null;
      const { zoom: z, position: pos } = stateRef.current;
      setZoom(z);
      setPosition({ x: pos.x, y: pos.y });
    }, 150);
  }, [cancelPendingSync]);

  /**
   * Directly mutate the image's CSS transform during drag for smooth
   * movement, bypassing React's reconciliation. State is synced on pointer-up.
   */
  const updateTransform = (x: number, y: number, z: number) => {
    const el = imageTransformRef.current;
    if (el) {
      el.style.transform = `scale(${z}) translate(${x / z}px, ${y / z}px)`;
    }
  };

  /**
   * 开启 `keepImageInView` 时限制平移范围：图片比可视区域大的方向上，边缘不能移进可视区域；
   * 图片比可视区域小的方向上保持居中。
   */
  const constrainPosition = (pos: Point, z: number): Point => {
    const img = imageTransformRef.current;
    if (!keepImageInView || !img || !spotlightNode) {
      return pos;
    }
    const bounds = spotlightNode.getBoundingClientRect();
    const maxX = Math.max(0, (img.naturalWidth * z - bounds.width) / 2);
    const maxY = Math.max(0, (img.naturalHeight * z - bounds.height) / 2);
    return {
      x: Math.min(Math.max(pos.x, -maxX), maxX),
      y: Math.min(Math.max(pos.y, -maxY), maxY),
    };
  };

  /** 视口坐标相对于查看区域中心的偏移 */
  const getOffsetFromCenter = (clientX: number, clientY: number): Point => {
    if (!spotlightNode) {
      return { x: 0, y: 0 };
    }
    const bounds = spotlightNode.getBoundingClientRect();
    return {
      x: clientX - (bounds.left + bounds.width / 2),
      y: clientY - (bounds.top + bounds.height / 2),
    };
  };

  // ── Zoom helpers ───────────────────────────────────────────────────────────

  function resource(image: HTMLImageElement) {
    const url = image.getAttribute('src') ?? '';
    return {
      ...context,
      currentSrc: image.currentSrc || image.src || url,
      isFallback: Boolean(fallbackSrc && url === fallbackSrc && fallbackSrc !== src),
    };
  }

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (e.currentTarget !== imageTransformRef.current) {
      return;
    }
    // Prefer `currentTarget` over `target` — guaranteed to be the element the handler is on
    const fitZoom = calculateInitialZoom(e.currentTarget);
    setView({ initialZoom: fitZoom, zoom: fitZoom, position: { x: 0, y: 0 } });
    setIsImageSettled(true);
    // 退出动画中重开可能复用同一图片节点。继续更新内部状态，只暂停对外通知。
    if (isOpen) {
      const { naturalWidth, naturalHeight } = e.currentTarget;
      onPreviewLoad?.({ ...resource(e.currentTarget), naturalWidth, naturalHeight });
    }
  };

  /**
   * 原图加载失败时，Mantine 的 Image 会改用 `fallbackSrc` 再加载一次，此时加载尚未结束。
   * 没有备用图片，或者备用图片也加载失败，才算结束：停止加载指示，由浏览器显示替代文字。
   */
  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (e.currentTarget !== imageTransformRef.current) {
      return;
    }
    const request = resource(e.currentTarget);
    const willFallback = Boolean(fallbackSrc && fallbackSrc !== src && !request.isFallback);
    if (!willFallback) {
      setIsImageSettled(true);
    }
    if (isOpen) {
      onPreviewError?.({ ...request, willFallback });
    }
  };

  /**
   * 缩小的下限。图片打开时的适配缩放可能已经低于 `minZoom`（大图、窄屏），
   * 此时以适配缩放为下限，保证缩小操作不会反而把图片放大。
   */
  const getMinZoom = () => Math.min(minZoom, stateRef.current.initialZoom);

  /**
   * 缩放到 targetZoom，并保持 anchor（相对查看区域中心的偏移）下方的图片内容不动。
   * 不传 anchor 时以查看区域中心为缩放中心。缩小到适配大小或更小时图片回到中间。
   */
  const zoomTo = (targetZoom: number, anchor: Point = { x: 0, y: 0 }) => {
    const { zoom: currentZoom, initialZoom: fitZoom, position: pos } = stateRef.current;
    const newZoom = Math.min(Math.max(targetZoom, getMinZoom()), maxZoom);
    const ratio = newZoom / currentZoom;
    const nextPosition =
      newZoom <= fitZoom
        ? { x: 0, y: 0 }
        : {
            x: anchor.x * (1 - ratio) + pos.x * ratio,
            y: anchor.y * (1 - ratio) + pos.y * ratio,
          };
    stateRef.current.zoom = newZoom;
    stateRef.current.position = constrainPosition(nextPosition, newZoom);
    updateTransform(stateRef.current.position.x, stateRef.current.position.y, newZoom);
    syncStateFromRef();
  };

  const handleZoomIn = () => zoomTo(stateRef.current.zoom * zoomSpeed);
  const handleZoomOut = () => zoomTo(stateRef.current.zoom / zoomSpeed);
  const handleZoomReset = () => zoomTo(stateRef.current.initialZoom);

  /**
   * 事件监听只在打开或关闭时注册一次，回调通过 ref 取到最新的处理函数，
   * 避免因处理函数每次渲染都重新创建而反复解绑与绑定监听。
   */
  const handlersRef = useRef({ zoomTo, handleZoomIn, handleZoomOut, handleZoomReset });
  handlersRef.current = { zoomTo, handleZoomIn, handleZoomOut, handleZoomReset };

  // ── Wheel handling ─────────────────────────────────────────────────────────

  /**
   * React registers wheel listeners as passive by default (React 17+),
   * which means `e.preventDefault()` inside a React `onWheel` handler is silently
   * ignored and the page behind the modal will still scroll.
   *
   * We attach a native listener with `{ passive: false }` instead.
   */
  useEffect(() => {
    if (!spotlightNode || !isOpen) {
      return;
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const deltaPx = getWheelDeltaPx(e);
      // 缩放倍数与滚动距离成比例：鼠标滚轮一格对应一次 zoomSpeed，触控板捏合按手指动作缩放
      const factor = e.ctrlKey
        ? Math.exp(-deltaPx * PINCH_SENSITIVITY)
        : zoomSpeed ** (-deltaPx / WHEEL_NOTCH_PX);
      const bounds = spotlightNode.getBoundingClientRect();
      handlersRef.current.zoomTo(stateRef.current.zoom * factor, {
        x: e.clientX - (bounds.left + bounds.width / 2),
        y: e.clientY - (bounds.top + bounds.height / 2),
      });
    };

    spotlightNode.addEventListener('wheel', onWheel, { passive: false });
    return () => spotlightNode.removeEventListener('wheel', onWheel);
  }, [isOpen, spotlightNode, zoomSpeed]);

  // ── Native gesture blocking ────────────────────────────────────────────────

  /**
   * 阻止浏览器自身的双指缩放与滚动。否则 iOS Safari 会在组件缩放图片的同时缩放整个页面，
   * 触点坐标随页面缩放变化，两者相互干扰，图片高速抖动。
   * React 的触摸事件监听是 passive 的，无法 preventDefault，这里注册原生监听；
   * gesturestart / gesturechange 是 WebKit 专有的双指手势事件。
   */
  useEffect(() => {
    if (!spotlightNode || !isOpen) {
      return;
    }

    const preventNativeGesture = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
      }
    };
    const nativeGestureEvents = ['touchmove', 'gesturestart', 'gesturechange'];

    nativeGestureEvents.forEach((type) =>
      spotlightNode.addEventListener(type, preventNativeGesture, { passive: false })
    );
    return () =>
      nativeGestureEvents.forEach((type) =>
        spotlightNode.removeEventListener(type, preventNativeGesture)
      );
  }, [isOpen, spotlightNode]);

  // ── Resize handling ────────────────────────────────────────────────────────

  /**
   * 窗口尺寸变化（包括进入或退出全屏、旋转手机）时重新计算适配缩放。
   * 未放大时图片跟随重新适配；已放大时保留当前缩放，只更新下限与重置目标。
   */
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const onResize = () => {
      const img = imageTransformRef.current;
      if (!img || !img.naturalWidth) {
        return;
      }
      const fitZoom = calculateInitialZoom(img);
      const isZoomedIn = stateRef.current.zoom > stateRef.current.initialZoom;
      setView(
        isZoomedIn
          ? { initialZoom: fitZoom }
          : { initialZoom: fitZoom, zoom: fitZoom, position: { x: 0, y: 0 } }
      );
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isOpen, setView]);

  // ── Open / Close ───────────────────────────────────────────────────────────

  /**
   * 图片以适配大小显示出来之后，才启用缩放与平移的过渡动画。
   * 如果在加载完成的同一帧就启用，图片会带着过渡从原始尺寸缩小到适配大小，用户能看到这个过程。
   * 等两帧：第一帧让浏览器先按适配大小完成一次样式计算，第二帧再加上过渡。
   */
  useEffect(() => {
    if (!isImageSettled) {
      return;
    }
    let secondFrame = 0;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => setIsTransformAnimated(true));
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, [isImageSettled]);

  // ── Modal keyboard shortcuts ───────────────────────────────────────────────

  /**
   * Keyboard zoom while the modal is open:
   *   +/=  → zoom in
   *   -    → zoom out
   *   0    → reset zoom
   *
   * Modifier keys (Ctrl / Meta / Alt) are excluded to avoid intercepting
   * browser shortcuts like Ctrl+- (browser zoom) or Cmd+0 (browser reset).
   */
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (e.defaultPrevented) {
        return;
      }
      if (e.key === 'ArrowLeft' && onPrevious) {
        e.preventDefault();
        onPrevious();
      } else if (e.key === 'ArrowRight' && onNext) {
        e.preventDefault();
        onNext();
      } else if (e.key === '+' || e.key === '=') {
        handlersRef.current.handleZoomIn();
      } else if (e.key === '-') {
        handlersRef.current.handleZoomOut();
      } else if (e.key === '0') {
        handlersRef.current.handleZoomReset();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onPrevious, onNext]);

  // ── Drag / Pan ─────────────────────────────────────────────────────────────

  /**
   * Start drag interaction
   * Only allow dragging when zoomed beyond fit-to-screen level
   */
  const handlePointerDown = (x: number, y: number) => {
    const { zoom: z, initialZoom: iz, position: pos } = stateRef.current;
    if (z > iz) {
      dragRef.current = {
        isDragging: true,
        startX: x - pos.x,
        startY: y - pos.y,
        posX: pos.x,
        posY: pos.y,
      };
      setIsDragging(true);
    }
  };

  /** Move drag — update DOM directly, no `setState` */
  const handlePointerMove = (x: number, y: number) => {
    const drag = dragRef.current;
    if (!drag.isDragging) {
      return;
    }
    const next = constrainPosition(
      { x: x - drag.startX, y: y - drag.startY },
      stateRef.current.zoom
    );
    drag.posX = next.x;
    drag.posY = next.y;
    // Update DOM directly for performance (#9)
    updateTransform(next.x, next.y, stateRef.current.zoom);
  };

  /** End drag — sync final position back to React state */
  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (drag.isDragging) {
      drag.isDragging = false;
      // Sync final position to state
      setView({ position: { x: drag.posX, y: drag.posY } });
      setIsDragging(false);
    }
  };

  /** 在控制按钮上按下时不开始拖动，否则点击按钮时的轻微移动会带动图片 */
  const isFromControls = (target: EventTarget) =>
    target instanceof Element && target.closest(`.${classes.controls}`) !== null;

  // Mouse events delegate to the pointer-agnostic helpers above
  const handleMouseDown = (e: React.MouseEvent) => {
    if (isFromControls(e.target)) {
      return;
    }
    e.preventDefault();
    pressRef.current = { x: e.clientX, y: e.clientY };
    handlePointerDown(e.clientX, e.clientY);
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (dragRef.current.isDragging) {
      e.preventDefault();
      handlePointerMove(e.clientX, e.clientY);
    }
  };
  const handleMouseUp = () => handlePointerUp();

  /** 开启 `closeOnClickOutside` 时，点击图片以外的区域关闭查看器；拖动后松开不算点击 */
  const handleBackdropClick = (e: React.MouseEvent) => {
    const press = pressRef.current;
    const img = imageTransformRef.current;
    if (!closeOnClickOutside || !press || !img || isFromControls(e.target)) {
      return;
    }
    const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    const bounds = img.getBoundingClientRect();
    const isOnImage =
      e.clientX >= bounds.left &&
      e.clientX <= bounds.right &&
      e.clientY >= bounds.top &&
      e.clientY <= bounds.bottom;
    if (moved <= CLICK_MOVE_TOLERANCE && !isOnImage) {
      handleClose();
    }
  };

  // ── Touch events ───────────────────────────────────────────────────────────

  /**
   * Touch support — single-finger drag and two-finger pinch-to-zoom.
   * The CSS `.spotlight` class has `touch-action: none`, and native listeners above
   * block the browser's own pinch zoom, so the two do not interfere.
   */
  const getTouchDistance = (touches: React.TouchList) => {
    const [a, b] = [touches[0], touches[1]];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isFromControls(e.target)) {
      return;
    }
    setIsTouching(true);
    if (e.touches.length === 1) {
      handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
    } else if (e.touches.length === 2) {
      // Begin pinch — record initial distance between fingers
      touchRef.current.lastDistance = getTouchDistance(e.touches);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && dragRef.current.isDragging) {
      handlePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    } else if (e.touches.length === 2) {
      // Pinch zoom — scale proportional to finger distance change
      const newDist = getTouchDistance(e.touches);
      const prevDist = touchRef.current.lastDistance;
      if (prevDist > 0) {
        const [a, b] = [e.touches[0], e.touches[1]];
        // 以两指中点为缩放中心
        const anchor = getOffsetFromCenter(
          (a.clientX + b.clientX) / 2,
          (a.clientY + b.clientY) / 2
        );
        zoomTo(stateRef.current.zoom * (newDist / prevDist), anchor);
      }
      touchRef.current.lastDistance = newDist;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    handlePointerUp();
    touchRef.current.lastDistance = 0;
    if (e.touches.length === 0) {
      setIsTouching(false);
    }
  };

  // ── Fullscreen ─────────────────────────────────────────────────────────────

  const handleUnsupportedFullscreenClick = () => {
    clearFullscreenHintTimer();
    setIsFullscreenHintOpen(true);
    startFullscreenHintTimer();
  };

  const fullscreenButton = isFullscreenSupported() ? (
    <ControlButton
      onClick={() => toggleFullscreen()}
      aria-label={fullscreen ? labels.exitFullscreen : labels.enterFullscreen}
    >
      {fullscreen ? <IconMinimize size={18} /> : <IconMaximize size={18} />}
    </ControlButton>
  ) : (
    <Tooltip label={labels.fullscreenUnsupported} opened={isFullscreenHintOpen} position="bottom">
      <ControlButton
        data-disabled
        aria-disabled
        onClick={handleUnsupportedFullscreenClick}
        aria-label={labels.enterFullscreen}
      >
        <IconMaximize size={18} />
      </ControlButton>
    </Tooltip>
  );

  // 工具栏通过 Portal 固定在轮播轨道之外，不随图片移动。
  const toolbar = (
    <>
      <Group className={clsx(classes.controls, classes.topControls)}>
        {actions && <div className={classes.actions}>{actions}</div>}
        {fullscreenButton}
        <CloseButton
          size="lg"
          variant="filled"
          onClick={handleClose}
          aria-label={labels.close}
          className={classes.controlButton}
        />
      </Group>

      <Group className={clsx(classes.controls, classes.bottomControls)}>
        <ControlButton onClick={handleZoomOut} aria-label={labels.zoomOut}>
          <IconZoomOut size={18} />
        </ControlButton>
        <ControlButton onClick={handleZoomReset} aria-label={labels.resetZoom}>
          <IconZoomReset size={18} />
        </ControlButton>
        <ControlButton onClick={handleZoomIn} aria-label={labels.zoomIn}>
          <IconZoomIn size={18} />
        </ControlButton>
      </Group>
    </>
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events -- 键盘用户可以按 Esc 或使用关闭按钮
    <div
      ref={setSpotlightNode}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onClick={handleBackdropClick}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={clsx(classes.spotlight, {
        [classes.grab]: zoom > initialZoom && !isDragging,
        [classes.grabbing]: zoom > initialZoom && isDragging,
        [classes.touching]: isTouching,
      })}
    >
      {controls ? createPortal(toolbar, controls) : toolbar}

      {!isImageSettled && (
        <div role="status" aria-label={labels.loading} className={classes.loader}>
          <Loader className={classes.loaderIcon} />
        </div>
      )}

      <div className={classes.imageWrapper}>
        <Image
          ref={imageTransformRef}
          src={src}
          alt={alt}
          fit={canSwipe && !isImageSettled ? 'scale-down' : 'contain'}
          fallbackSrc={fallbackSrc === src ? undefined : fallbackSrc}
          onLoad={handleImageLoad}
          onError={handleImageError}
          className={clsx(classes.modalImage, {
            [classes.imageSettled]: isImageSettled,
            [classes.transformAnimated]: isTransformAnimated,
          })}
          style={{
            transform: `scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px)`,
          }}
        />
      </div>
    </div>
  );
}

type ControlButtonProps = ElementProps<'button', keyof ActionIconProps> & ActionIconProps;

// 需要转发 ref：不支持全屏时按钮被 Tooltip 包裹，Tooltip 依赖子元素的 ref 定位
const ControlButton = React.forwardRef<HTMLButtonElement, ControlButtonProps>((props, ref) => (
  <ActionIcon
    ref={ref}
    size="lg"
    variant="filled"
    {...props}
    className={clsx(classes.controlButton, props.className)}
  />
));

ControlButton.displayName = 'ControlButton';
