import type {
  HoneyCssAstAtRuleNode,
  HoneyCssAstDeclarationNode,
  HoneyCssAstNode,
} from '@react-hive/honey-css';

import { devWarn } from '../dev-warn';
import {
  createAtRuleTransformer,
  createDeclarationNode,
  isPositiveIntegerParam,
  unwrapParams,
} from './utils';

/**
 * Single-line truncation: the text stays on one line and overflows into an ellipsis.
 */
const createSingleLineDeclarations = (): HoneyCssAstDeclarationNode[] => [
  createDeclarationNode('white-space', 'nowrap'),
  createDeclarationNode('overflow', 'hidden'),
  createDeclarationNode('text-overflow', 'ellipsis'),
];

/**
 * Multi-line truncation: the text wraps normally and is cut off with an ellipsis after
 * `lines` lines.
 *
 * Line clamping only works on a `-webkit-box` laid out vertically; every current browser
 * supports this prefixed form, while the unprefixed `line-clamp` is not yet usable.
 */
const createLineClampDeclarations = (lines: number): HoneyCssAstDeclarationNode[] => [
  createDeclarationNode('display', '-webkit-box'),
  createDeclarationNode('-webkit-box-orient', 'vertical'),
  createDeclarationNode('-webkit-line-clamp', String(lines)),
  createDeclarationNode('overflow', 'hidden'),
];

/**
 * Transforms `@honey-ellipsis` into text truncation styles.
 *
 * Without a parameter the text is truncated to a single line:
 *
 * ```css
 * @honey-ellipsis;
 * // → white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
 * ```
 *
 * A positive whole number clamps the text to that many lines instead:
 *
 * ```css
 * @honey-ellipsis (3);
 * // → display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3;
 * //   overflow: hidden;
 * ```
 *
 * Any other parameter falls back to single-line truncation, with a warning in development.
 * The block form keeps nested nodes after the generated declarations.
 */
export const transformEllipsisAtRule = createAtRuleTransformer(
  'honey-ellipsis',
  (node: HoneyCssAstAtRuleNode): HoneyCssAstNode[] => {
    const param = unwrapParams(node.params);

    let nodes = createSingleLineDeclarations();

    if (param) {
      if (isPositiveIntegerParam(param)) {
        nodes = createLineClampDeclarations(Number(param));
      } else {
        devWarn(
          `@honey-ellipsis expects a positive whole number of lines, got "${param}". Falling back to a single line.`,
        );
      }
    }

    // Preserve any nested children inside the block
    return [...nodes, ...(node.body ?? [])];
  },
);
