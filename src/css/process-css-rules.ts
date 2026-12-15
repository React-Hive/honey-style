import type { HoneyCssAstStylesheetNode } from '@react-hive/honey-css';
import { parseCss } from '@react-hive/honey-css';

import type { HoneyTheme } from '../types';
import { createCssRule } from './css';
import { compileCssRules } from './compile-css';
import { transformAbsoluteFillAtRule } from './transform-absolute-fill-at-rule';
import { transformSizeAtRule } from './transform-size-at-rule';
import { transformCenterAtRule } from './transform-center-at-rule';
import { transformStackAtRule } from './transform-stack-at-rule';
import { createSpacingTransformer } from './create-spacing-transformer';
import { transformEllipsisAtRule } from './transform-ellipsis-at-rule';
import { transformInlineAtRule } from './transform-inline-at-rule';
import { createMediaAtRuleTransformer } from './create-media-at-rule-transformer';
import { transformIfAtRule } from './transform-if-at-rule';
import { transformGridAtRule } from './transform-grid-at-rule';
import { transformVisuallyHiddenAtRule } from './transform-visually-hidden-at-rule';

export interface ProcessCssOptions {
  theme?: HoneyTheme;
  selector?: string;
}

/**
 * Processes raw CSS into its final top-level rules, one string each, which is the shape the
 * style mounting inserts them in (`CSSStyleSheet.insertRule` takes one rule at a time).
 *
 * Internal: `src/css/index.ts` does not re-export this file. The public `processCss` joins
 * the result into one string.
 */
type CssTransformer = (ast: HoneyCssAstStylesheetNode) => HoneyCssAstStylesheetNode;

interface CssTransformers {
  /**
   * The `@honey-*` at-rule transformers, in order.
   */
  atRules: CssTransformer[];
  spacing: CssTransformer;
}

const createCssTransformers = (theme: HoneyTheme | undefined): CssTransformers => ({
  atRules: [
    transformIfAtRule,
    transformStackAtRule,
    transformInlineAtRule,
    transformGridAtRule,
    transformCenterAtRule,
    transformAbsoluteFillAtRule,
    transformSizeAtRule,
    transformEllipsisAtRule,
    transformVisuallyHiddenAtRule,
    createMediaAtRuleTransformer({ theme }),
  ],
  // Runs last, so it also resolves the declarations the at-rule transformers emit
  spacing: createSpacingTransformer({ theme }),
});

/**
 * The transformers bound to each theme, built once per theme object rather than on every call.
 */
const cssTransformersByTheme = new WeakMap<HoneyTheme, CssTransformers>();
const themelessCssTransformers = createCssTransformers(undefined);

const getCssTransformers = (theme: HoneyTheme | undefined): CssTransformers => {
  if (!theme) {
    return themelessCssTransformers;
  }

  let cssTransformers = cssTransformersByTheme.get(theme);

  if (!cssTransformers) {
    cssTransformers = createCssTransformers(theme);

    cssTransformersByTheme.set(theme, cssTransformers);
  }

  return cssTransformers;
};

/**
 * Processes raw CSS into its final top-level rules, one string each, which is the shape the
 * style mounting inserts them in (`CSSStyleSheet.insertRule` takes one rule at a time).
 *
 * Internal: `src/css/index.ts` does not re-export this file. The public `processCss` joins
 * the result into one string.
 */
export const processCssRules = (
  rawCss: string,
  { theme, selector }: ProcessCssOptions = {},
): string[] => {
  const scopedCss = selector ? createCssRule(selector, rawCss) : rawCss;

  const { atRules, spacing } = getCssTransformers(theme);

  let ast = parseCss(scopedCss);

  // Only `@honey-*` at-rules give these transformers anything to do, and none of them emits
  // one unless it was given one
  if (rawCss.includes('@honey-')) {
    ast = atRules.reduce((result, transform) => transform(result), ast);
  }

  return compileCssRules(spacing(ast));
};
