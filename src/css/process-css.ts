import { parseCss } from '@react-hive/honey-css';

import type { HoneyTheme } from '../types';
import { createCssRule } from './css';
import { compileCss } from './compile-css';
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

interface ProcessCssOptions {
  theme?: HoneyTheme;
  selector?: string;
}

export const processCss = (rawCss: string, { theme, selector }: ProcessCssOptions = {}): string => {
  const scopedCss = selector ? createCssRule(selector, rawCss) : rawCss;

  const ast = parseCss(scopedCss);

  const transformers = [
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
    createSpacingTransformer({ theme }),
  ];

  const transformedAst = transformers.reduce((result, node) => node(result), ast);

  return compileCss(transformedAst);
};
