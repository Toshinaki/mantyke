import React, { useState } from 'react';
import {
  factory,
  Image,
  useProps,
  useStyles,
  type ElementProps,
  type Factory,
  type ImageProps,
  type ModalProps,
  type StylesApiProps,
} from '@mantine/core';
import { SpotlightImageModal } from './spotlight-image-modal';
import classes from './spotlight-image.module.css';

export type SpotlightImageStylesNames = 'root';
export type SpotlightImageCssVariables = {};

/** Texts of the spotlight viewer: accessible names of the buttons and of the loading indicator, and the fullscreen hint */
export interface SpotlightImageLabels {
  previous?: string;
  next?: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  close: string;
  enterFullscreen: string;
  exitFullscreen: string;
  /** Hint shown when the fullscreen button is pressed on a device without the Fullscreen API */
  fullscreenUnsupported: string;
  /** Accessible name of the indicator shown while the image is loading */
  loading: string;
}

export interface SpotlightImageContext {
  /** Requested viewer URL, unchanged when the fallback is shown. */
  src: string;
  alt?: string;
  imageKey?: string | number;
  /** Zero-based position in a group. */
  index?: number;
}

interface PreviewResource extends SpotlightImageContext {
  /** URL of the resource that fired the event. */
  currentSrc: string;
  isFallback: boolean;
}

export interface SpotlightImageLoadEvent extends PreviewResource {
  naturalWidth: number;
  naturalHeight: number;
}

export interface SpotlightImageErrorEvent extends PreviewResource {
  /** True when the viewer will try fallbackSrc next. */
  willFallback: boolean;
}

export interface SpotlightImageProps
  extends
    Omit<ImageProps, 'onClick' | keyof StylesApiProps<SpotlightImageFactory>>,
    StylesApiProps<SpotlightImageFactory>,
    ElementProps<'img', keyof ImageProps | 'onClick'> {
  /** Additional controls before the fullscreen and close buttons. */
  renderActions?: (context: SpotlightImageContext) => React.ReactNode;
  /** Called when the current viewer image or its fallback loads. */
  onPreviewLoad?: (event: SpotlightImageLoadEvent) => void;
  /** Called for each failed request for the current viewer image, including its fallback. */
  onPreviewError?: (event: SpotlightImageErrorEvent) => void;

  /** Full-size image loaded when opened. Defaults to src. */
  previewSrc?: string;

  /** How the thumbnail fits its box. Defaults to 'cover'. */
  fit?: 'contain' | 'cover' | 'fill' | 'scale-down' | 'none';

  /** Zoom speed multiplier, 1.2 by default */
  zoomSpeed?: number;

  /** Maximum zoom level, 5 by default */
  maxZoom?: number;

  /** Minimum zoom level, 0.25 by default. If the fit-to-screen zoom is lower, it is used as the minimum instead */
  minZoom?: number;

  /** Keep the zoomed image covering the viewport while dragging, so it cannot be dragged out of view, `false` by default */
  keepImageInView?: boolean;

  /** Modal props for spotlight overlay. Set `closeOnClickOutside` to close the spotlight when the empty area around the image is clicked (`false` by default) */
  modalProps?: Omit<ModalProps, 'opened' | 'onClose' | 'fullScreen' | 'withCloseButton'>;

  /** Texts of the spotlight viewer, English by default. Pass only the ones to replace */
  labels?: Partial<SpotlightImageLabels>;
}

export type SpotlightImageFactory = Factory<{
  staticComponents: {
    Image: typeof SpotlightImageTrigger;
    Modal: typeof SpotlightImageModal;
  };
  props: SpotlightImageProps;
  ref: HTMLImageElement;
  stylesNames: SpotlightImageStylesNames;
  vars: SpotlightImageCssVariables;
}>;

const defaultProps: Partial<SpotlightImageProps> = {
  fit: 'cover',
  zoomSpeed: 1.2,
  maxZoom: 5,
  minZoom: 0.25,
  keepImageInView: false,
};

export type SpotlightImageTriggerProps = Omit<
  SpotlightImageProps,
  | 'renderActions'
  | 'onPreviewLoad'
  | 'onPreviewError'
  | 'previewSrc'
  | 'zoomSpeed'
  | 'maxZoom'
  | 'minZoom'
  | 'keepImageInView'
  | 'modalProps'
  | 'labels'
> & {
  onClick: React.MouseEventHandler<HTMLImageElement>;
  ref?: React.Ref<HTMLImageElement>;
};

function SpotlightImageTrigger(props: SpotlightImageTriggerProps) {
  return <Thumbnail {...props} styleProps={props} />;
}

function Thumbnail({
  styleProps,
  ...props
}: SpotlightImageTriggerProps & {
  styleProps: SpotlightImageProps;
}) {
  const {
    classNames,
    className,
    style,
    styles,
    unstyled,
    attributes,
    vars,
    onKeyDown,
    role = 'button',
    tabIndex = 0,
    fit = 'cover',
    ...imageProps
  } = props;
  const getStyles = useStyles<SpotlightImageFactory>({
    name: 'SpotlightImage',
    classes,
    props: styleProps,
    classNames,
    className,
    style,
    styles,
    unstyled,
    attributes,
    vars,
  });

  return (
    <Image
      {...imageProps}
      {...getStyles('root')}
      fit={fit}
      role={role}
      tabIndex={tabIndex}
      onKeyDown={
        onKeyDown ??
        ((event: React.KeyboardEvent<HTMLImageElement>) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            event.currentTarget.click();
          }
        })
      }
    />
  );
}

export const SpotlightImage = factory<SpotlightImageFactory>((_props) => {
  const props = useProps('SpotlightImage', defaultProps, _props);
  const {
    ref,
    previewSrc,
    renderActions,
    onPreviewLoad,
    onPreviewError,
    zoomSpeed,
    maxZoom,
    minZoom,
    keepImageInView,
    modalProps,
    labels,
    ...image
  } = props;
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Thumbnail
        {...image}
        styleProps={props}
        ref={ref}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpened(true);
        }}
      />
      <SpotlightImageModal
        opened={opened}
        onClose={() => setOpened(false)}
        src={previewSrc ?? image.src}
        alt={image.alt}
        fallbackSrc={image.fallbackSrc}
        {...{
          renderActions,
          onPreviewLoad,
          onPreviewError,
          zoomSpeed,
          maxZoom,
          minZoom,
          keepImageInView,
          modalProps,
          labels,
        }}
      />
    </>
  );
});

SpotlightImage.displayName = 'SpotlightImage';
SpotlightImage.classes = classes;
SpotlightImage.Image = SpotlightImageTrigger;
SpotlightImage.Modal = SpotlightImageModal;
