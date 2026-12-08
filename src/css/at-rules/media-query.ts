import { compact } from '@react-hive/honey-utils';

import type { Nullable } from '../../types';
import type { HoneyCssDimensionValue } from '../types';

/**
 * Represents CSS resolution units typically used in media queries.
 *
 * - `dpi` — dots per inch
 * - `dpcm` — dots per centimeter
 * - `dppx` — dots per pixel (e.g., 2dppx for Retina displays)
 * - `x` — alias for `dppx`
 */
type MediaQueryRuleResolutionUnit = 'dpi' | 'dpcm' | 'dppx' | 'x';

/**
 * Represents a CSS resolution value, such as `'300dpi'`, `'2x'`, or `'1.5dppx'`.
 */
type MediaQueryRuleResolutionValue = `${number}${MediaQueryRuleResolutionUnit}`;

/**
 * Properties for dimension-based media queries
 */
interface MediaQueryRuleDimensionProperties {
  width?: HoneyCssDimensionValue;
  minWidth?: HoneyCssDimensionValue;
  maxWidth?: HoneyCssDimensionValue;
  height?: HoneyCssDimensionValue;
  minHeight?: HoneyCssDimensionValue;
  maxHeight?: HoneyCssDimensionValue;
}

/**
 * Properties for resolution-based media queries
 */
interface MediaQueryRuleResolutionProperties {
  resolution?: MediaQueryRuleResolutionValue;
  minResolution?: MediaQueryRuleResolutionValue;
  maxResolution?: MediaQueryRuleResolutionValue;
}

type MediaQueryRuleOperator = 'not' | 'only';

export type MediaQueryRuleType = 'all' | 'print' | 'screen' | 'speech';

/**
 * Represents the possible values for media query orientation.
 *
 * Used in responsive styles to target specific device orientations.
 *
 * - `'landscape'` – Width is greater than height.
 * - `'portrait'` – Height is greater than width.
 */
export type MediaQueryRuleOrientation = 'landscape' | 'portrait';

type MediaQueryRuleUpdate = 'none' | 'slow' | 'fast';

/**
 * Values of the `prefers-color-scheme` media feature: the color scheme the user asked for.
 */
export type MediaQueryRulePrefersColorScheme = 'light' | 'dark';

/**
 * Values of the `prefers-reduced-motion` media feature.
 *
 * - `'reduce'` – The user asked the system to minimize non-essential motion.
 * - `'no-preference'` – No such request.
 */
export type MediaQueryRulePrefersReducedMotion = 'reduce' | 'no-preference';

/**
 * Values of the `hover` media feature: whether the primary input can hover over elements.
 */
export type MediaQueryRuleHover = 'hover' | 'none';

/**
 * Values of the `pointer` media feature: how accurate the primary pointing device is.
 *
 * - `'fine'` – A mouse or trackpad.
 * - `'coarse'` – A finger on a touchscreen.
 * - `'none'` – No pointing device.
 */
export type MediaQueryRulePointer = 'fine' | 'coarse' | 'none';

/**
 * Options for CSS @media at-rule.
 */
export interface HoneyMediaQueryRule
  extends MediaQueryRuleDimensionProperties, MediaQueryRuleResolutionProperties {
  operator?: MediaQueryRuleOperator;
  /**
   * @default screen
   */
  mediaType?: Nullable<MediaQueryRuleType>;
  orientation?: Nullable<MediaQueryRuleOrientation>;
  update?: MediaQueryRuleUpdate;
  /**
   * Emits `(prefers-color-scheme: …)`.
   */
  prefersColorScheme?: MediaQueryRulePrefersColorScheme;
  /**
   * Emits `(prefers-reduced-motion: …)`.
   */
  prefersReducedMotion?: MediaQueryRulePrefersReducedMotion;
  /**
   * Emits `(hover: …)`.
   */
  hover?: MediaQueryRuleHover;
  /**
   * Emits `(pointer: …)`.
   */
  pointer?: MediaQueryRulePointer;
}

type HoneyMediaQueryRuleConfig = [string, string | number];

/**
 * Constructs a complete `@media` query string from an array of media rule objects.
 * Each rule defines conditions such as screen size, orientation, or resolution,
 * which are converted into standard CSS media query syntax.
 *
 * @param rules - An array of media rule objects used to generate individual media queries.
 *
 * @returns A string containing a full `@media` query that can be used in CSS or injected into a stylesheet.
 *
 * @example
 * ```ts
 * mediaQuery([
 *   { minWidth: '768px', orientation: 'landscape' },
 *   { mediaType: 'print' }
 * ]);
 * // Returns: "@media screen and (min-width: 768px) and (orientation: landscape), print"
 *
 * mediaQuery([{ prefersColorScheme: 'dark' }]);
 * // Returns: "@media screen and (prefers-color-scheme: dark)"
 * ```
 */
export const mediaQuery = (rules: HoneyMediaQueryRule[]): string => {
  const mediaRules = rules.map(rule => {
    const rulesConfig: Nullable<HoneyMediaQueryRuleConfig | undefined>[] = [
      rule.width && ['width', rule.width],
      rule.minWidth && ['min-width', rule.minWidth],
      rule.maxWidth && ['max-width', rule.maxWidth],
      rule.height && ['height', rule.height],
      rule.minHeight && ['min-height', rule.minHeight],
      rule.maxHeight && ['max-height', rule.maxHeight],
      rule.orientation && ['orientation', rule.orientation],
      rule.minResolution && ['min-resolution', rule.minResolution],
      rule.maxResolution && ['max-resolution', rule.maxResolution],
      rule.resolution && ['resolution', rule.resolution],
      rule.update && ['update', rule.update],
      rule.prefersColorScheme && ['prefers-color-scheme', rule.prefersColorScheme],
      rule.prefersReducedMotion && ['prefers-reduced-motion', rule.prefersReducedMotion],
      rule.hover && ['hover', rule.hover],
      rule.pointer && ['pointer', rule.pointer],
    ];

    const conditions = compact(rulesConfig)
      .map(([prop, value]) => `(${prop}: ${value})`)
      .join(' and ');

    const operatorPart = rule.operator ? `${rule.operator} ` : '';
    const conditionsPart = conditions ? ` and ${conditions}` : '';

    return `${operatorPart}${rule.mediaType ?? 'screen'}${conditionsPart}`;
  });

  return `@media ${mediaRules.join(', ')}`;
};
