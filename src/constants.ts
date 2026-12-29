import type { SVGAttributes, TdHTMLAttributes } from 'react';

import type { HoneyBreakpointName } from './types';

const ENV = process.env.NODE_ENV || 'development';

/**
 * The build replaces `process.env.NODE_ENV` alone, so the development bundle reads any other variable in
 * the page, where there may be no `process`, or one without `env`. Read in the condition itself, it is
 * left out of the production bundles.
 */
export const __DEV__ =
  ENV !== 'production' &&
  typeof window !== 'undefined' &&
  !globalThis.process?.env?.VITEST_WORKER_ID;

if (__DEV__) {
  console.info(
    '[@react-hive/honey-style]: You are running in development mode. ' +
      'This build is not optimized for production and may include extra checks or logs.',
  );
}

export const HONEY_STYLE_REGISTRY_SYMBOL = Symbol.for('honey-style-registry');

export const HONEY_STYLED_COMPONENT_ID_PROP = '$$ComponentId';
export const HONEY_STYLED_COMPOSITION_DEPTH_PROP = '__compositionDepth';

export const HONEY_GLOBAL_STYLE_ATTR = 'data-honey-global-style';
export const HONEY_STYLE_ATTR = 'data-honey-style';
export const HONEY_STYLE_PRIORITY_ATTR = 'data-priority';

export const HONEY_BREAKPOINTS: HoneyBreakpointName[] = ['xs', 'sm', 'md', 'lg', 'xl'];

const VALID_HTML_ATTRS = new Set([
  // Standard Attributes
  'accept',
  'accessKey',
  'autoCapitalize',
  'autoComplete',
  'autoFocus',
  'capture',
  'class',
  'className',
  'contentEditable',
  'contextMenu',
  'dir',
  'draggable',
  'hidden',
  'id',
  'inert',
  'inputMode',
  'is',
  'lang',
  'nonce',
  'part',
  'slot',
  'spellCheck',
  'style',
  'tabIndex',
  'title',
  'translate',
  'unselectable',

  // Form Attributes
  'checked',
  'cols',
  'disabled',
  'form',
  'formAction',
  'formEncType',
  'formMethod',
  'formNoValidate',
  'formTarget',
  'htmlFor',
  'list',
  'max',
  'maxLength',
  'min',
  'minLength',
  'multiple',
  'name',
  'pattern',
  'placeholder',
  'readOnly',
  'required',
  'rows',
  'size',
  'step',
  'type',
  'value',
  'wrap',

  // Media Attributes
  'alt',
  'autoPlay',
  'controls',
  'crossOrigin',
  'disablePictureInPicture',
  'disableRemotePlayback',
  'height',
  'isMap',
  'loop',
  'media',
  'muted',
  'playsInline',
  'poster',
  'preload',
  'role',
  'src',
  'srcSet',
  'useMap',
  'width',

  // Time Attributes
  'dateTime',

  // Anchor & Link Attributes
  'download',
  'href',
  'hrefLang',
  'referrerPolicy',
  'rel',
  'target',

  // React Specific
  'dangerouslySetInnerHTML',
  'key',
  'ref',
  'children',

  // Deprecated/Obscure Attributes (still valid in some contexts)
  'char',
  'charOff',

  // Web Components / Shadow DOM
  'exportparts',
  'popover',
  'popoverTarget',
  'popoverTargetAction',
  'virtualkeyboardpolicy',
  'writingsuggestions',
]);

const VALID_TABLE_ATTRS = new Set<keyof TdHTMLAttributes<unknown>>([
  'colSpan',
  'rowSpan',
  'headers',
  'abbr',
  'scope',
  /**
   * @deprecated https://developer.mozilla.org/en-US/docs/Web/API/HTMLTableCellElement/align
   */
  'align',
  /**
   * @deprecated https://developer.mozilla.org/en-US/docs/Web/API/HTMLTableCellElement/vAlign
   */
  'valign',
]);

const VALID_SVG_ATTRS = new Set<keyof SVGAttributes<unknown>>([
  'viewBox',
  'fill',
  'stroke',
  'strokeWidth',
  'strokeLinecap',
  'strokeLinejoin',
  'strokeDasharray',
  'strokeDashoffset',
  'strokeOpacity',
  'fillOpacity',
  'opacity',
  'pointerEvents',
  'focusable',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'd',
  'points',
  'height',
  'transform',
  'xmlns',
  'preserveAspectRatio',
  'mask',
  'clipPath',
  'pathLength',
  'markerStart',
  'markerMid',
  'markerEnd',
  'refX',
  'refY',
  'dominantBaseline',
  'textAnchor',
]);

const VALID_EVENT_ATTRS = new Set([
  // Clipboard
  'onCopy',
  'onCut',
  'onPaste',

  // Composition
  'onCompositionEnd',
  'onCompositionStart',
  'onCompositionUpdate',

  // Focus
  'onFocus',
  'onBlur',

  // Form
  'onChange',
  'onInput',
  'onInvalid',
  'onReset',
  'onSubmit',

  // Keyboard
  'onKeyDown',
  'onKeyPress',
  'onKeyUp',

  // Mouse
  'onClick',
  'onContextMenu',
  'onDoubleClick',
  'onMouseDown',
  'onMouseEnter',
  'onMouseLeave',
  'onMouseMove',
  'onMouseOut',
  'onMouseOver',
  'onMouseUp',

  // Drag & Drop
  'onDrag',
  'onDragEnd',
  'onDragEnter',
  'onDragExit',
  'onDragLeave',
  'onDragOver',
  'onDragStart',
  'onDrop',

  // Pointer
  'onPointerDown',
  'onPointerMove',
  'onPointerUp',
  'onPointerCancel',
  'onPointerEnter',
  'onPointerLeave',
  'onPointerOver',
  'onPointerOut',
  'onGotPointerCapture',
  'onLostPointerCapture',

  // Selection
  'onSelect',

  // Touch
  'onTouchCancel',
  'onTouchEnd',
  'onTouchMove',
  'onTouchStart',

  // UI
  'onScroll',

  // Wheel
  'onWheel',

  // Media
  'onAbort',
  'onCanPlay',
  'onCanPlayThrough',
  'onDurationChange',
  'onEmptied',
  'onEncrypted',
  'onEnded',
  'onLoadedData',
  'onLoadedMetadata',
  'onLoadStart',
  'onPause',
  'onPlay',
  'onPlaying',
  'onProgress',
  'onRateChange',
  'onSeeked',
  'onSeeking',
  'onStalled',
  'onSuspend',
  'onTimeUpdate',
  'onVolumeChange',
  'onWaiting',

  // Image
  'onLoad',
  'onError',

  // Transition
  'onTransitionEnd',
  'onTransitionStart',
  'onTransitionRun',
  'onTransitionCancel',

  // Animation
  'onAnimationStart',
  'onAnimationEnd',
  'onAnimationIteration',
  'onAnimationCancel',
]);

export const VALID_DOM_ELEMENT_ATTRS = new Set([
  ...VALID_HTML_ATTRS,
  ...VALID_TABLE_ATTRS,
  ...VALID_SVG_ATTRS,
  ...VALID_EVENT_ATTRS,
]);

/**
 * Attributes passed only to the elements they belong to, by tag name. A name common enough as a
 * component's own prop - `loading`, often a boolean saying something is on its way - would otherwise
 * reach every element it is given to, and React warn of it there.
 */
export const VALID_ELEMENT_SPECIFIC_ATTRS: Partial<Record<string, ReadonlySet<string>>> = {
  img: new Set(['loading']),
  iframe: new Set(['loading']),
};
