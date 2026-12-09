import type { HoneyCssAstDeclarationNode } from '@react-hive/honey-css';

import type { FlexLayoutKeywords } from './utils';

import {
  createAtRuleTransformer,
  createDeclarationNode,
  parseFlexLayoutParams,
  unwrapParams,
} from './utils';

/**
 * Keywords of `@honey-inline`. `start`, `center` and `end` place the children horizontally -
 * along the row, so on `justify-content` - and `top`, `middle` and `bottom` place them
 * vertically - across the row, so on `align-items` - as they do in `@honey-stack`, where the axes
 * are swapped.
 */
const INLINE_KEYWORDS: FlexLayoutKeywords = {
  start: ['justify-content', 'flex-start'],
  center: ['justify-content', 'center'],
  end: ['justify-content', 'flex-end'],
  between: ['justify-content', 'space-between'],
  around: ['justify-content', 'space-around'],
  evenly: ['justify-content', 'space-evenly'],
  top: ['align-items', 'flex-start'],
  middle: ['align-items', 'center'],
  bottom: ['align-items', 'flex-end'],
  stretch: ['align-items', 'stretch'],
  baseline: ['align-items', 'baseline'],
  wrap: ['flex-wrap', 'wrap'],
};

/**
 * Transforms `@honey-inline` into a row of vertically centred children.
 *
 * ```css
 * @honey-inline;
 * // → display: flex; align-items: center;
 *
 * @honey-inline (2);
 * // → … gap: 2;  (resolved by the spacing transformer → 16px with an 8px base)
 * ```
 *
 * Keywords, separated by commas and in any order with the gap, place the children:
 *
 * | Keyword | Declaration |
 * | --- | --- |
 * | `start`, `center`, `end` | `justify-content: flex-start` / `center` / `flex-end` |
 * | `between`, `around`, `evenly` | `justify-content: space-between` / `space-around` / `space-evenly` |
 * | `top`, `middle`, `bottom` | `align-items: flex-start` / `center` / `flex-end` |
 * | `stretch` | `align-items: stretch` - the children fill the row's height |
 * | `baseline` | `align-items: baseline` - for text of different sizes |
 * | `wrap` | `flex-wrap: wrap` |
 *
 * ```css
 * @honey-inline (1, between, wrap);
 * // → display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1;
 *
 * @honey-inline (between);
 * // → display: flex; align-items: center; justify-content: space-between;
 *
 * @honey-inline (1, top);
 * // → display: flex; align-items: flex-start; gap: 1;
 * ```
 *
 * `top`, `middle`, `bottom`, `stretch` and `baseline` all set `align-items`, in place of the
 * default `center`, so only one of them takes effect.
 *
 * An unknown keyword is ignored, with a warning in development (see
 * {@link parseFlexLayoutParams}). The block form keeps nested nodes after the generated
 * declarations.
 */
export const transformInlineAtRule = createAtRuleTransformer('honey-inline', node => {
  const { gap, declarations } = parseFlexLayoutParams(
    'honey-inline',
    unwrapParams(node.params),
    INLINE_KEYWORDS,
  );

  const nodes: HoneyCssAstDeclarationNode[] = [
    createDeclarationNode('display', 'flex'),
    createDeclarationNode('align-items', declarations.get('align-items') ?? 'center'),
  ];

  for (const property of ['justify-content', 'flex-wrap']) {
    const value = declarations.get(property);

    if (value) {
      nodes.push(createDeclarationNode(property, value));
    }
  }

  if (gap) {
    nodes.push(createDeclarationNode('gap', gap));
  }

  return [...nodes, ...(node.body ?? [])];
});
