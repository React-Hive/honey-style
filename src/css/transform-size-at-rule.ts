import type { HoneyCssAstDeclarationNode } from '@react-hive/honey-css';

import { devWarn } from '../dev-warn';
import {
  createAtRuleTransformer,
  createDeclarationNode,
  splitTopLevelCommas,
  unwrapParams,
} from './utils';

/**
 * Bare words a width or height may be, so they are not mistaken for a misspelled keyword.
 */
const WORD_SIZE_VALUES = new Set([
  'auto',
  'min-content',
  'max-content',
  'fit-content',
  'stretch',
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer',
]);

/**
 * Declarations the `circle` keyword adds: round corners, and no shrinking in a flex row, which
 * would squeeze the circle into an ellipse.
 */
const CIRCLE_DECLARATIONS: ReadonlyArray<HoneyCssAstDeclarationNode> = [
  createDeclarationNode('border-radius', '50%'),
  createDeclarationNode('flex-shrink', '0'),
];

/**
 * Transforms `@honey-size` into a width and a height.
 *
 * One size makes a square, two set the width and the height:
 *
 * ```css
 * @honey-size (24px);
 * // → width: 24px; height: 24px;
 *
 * @honey-size (100%);
 * // → width: 100%; height: 100%;
 *
 * @honey-size (320px, auto);
 * // → width: 320px; height: auto;
 * ```
 *
 * The `circle` keyword, anywhere in the list, rounds it and keeps a flex row from squeezing it:
 *
 * ```css
 * @honey-size (32px, circle);
 * // → width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0;
 * ```
 *
 * Sizes are emitted as written: the spacing transformer does not touch `width` or `height`, so
 * a bare number is never multiplied by `theme.spacings.base`. A unitless size other than `0`,
 * which no browser would accept, leaves no size at all, as does a missing size; a bare word
 * that is neither `circle` nor a size keyword (`auto`, `fit-content`, …) and a third size are
 * ignored. Each warns in development. The block form keeps nested nodes after the generated
 * declarations.
 */
export const transformSizeAtRule = createAtRuleTransformer('honey-size', node => {
  const param = unwrapParams(node.params);

  const sizes: string[] = [];
  let isCircle = false;

  for (const part of param ? splitTopLevelCommas(param) : []) {
    if (part === 'circle') {
      isCircle = true;
    } else if (/^[a-z-]+$/i.test(part) && !WORD_SIZE_VALUES.has(part)) {
      devWarn(`@honey-size got an unknown keyword "${part}", expected a size or "circle".`);
    } else if (sizes.length === 2) {
      devWarn(`@honey-size (${param}) takes a width and a height; "${part}" is ignored.`);
    } else if (part) {
      sizes.push(part);
    }
  }

  const [width, height = width] = sizes;

  if (!width) {
    devWarn(`@honey-size needs a size, e.g. (24px) or (320px, auto).`);

    return node.body ?? [];
  }

  const unitless = sizes.find(size => /^-?\d*\.?\d+$/.test(size) && Number(size) !== 0);

  if (unitless) {
    devWarn(`@honey-size needs a unit on "${unitless}", e.g. ${unitless}px.`);

    return node.body ?? [];
  }

  return [
    createDeclarationNode('width', width),
    createDeclarationNode('height', height),
    ...(isCircle ? CIRCLE_DECLARATIONS : []),
    ...(node.body ?? []),
  ];
});
