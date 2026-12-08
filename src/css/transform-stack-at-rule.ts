import type { HoneyCssAstDeclarationNode } from '@react-hive/honey-css';

import type { FlexLayoutKeywords } from './utils';

import {
  createAtRuleTransformer,
  createDeclarationNode,
  parseFlexLayoutParams,
  unwrapParams,
} from './utils';

/**
 * Keywords of `@honey-stack`. `start`, `center` and `end` place the children horizontally -
 * across the column, so on `align-items` - as they do in `@honey-inline`, where the row is the
 * main axis.
 */
const STACK_KEYWORDS: FlexLayoutKeywords = {
  start: ['align-items', 'flex-start'],
  center: ['align-items', 'center'],
  end: ['align-items', 'flex-end'],
  between: ['justify-content', 'space-between'],
  around: ['justify-content', 'space-around'],
  evenly: ['justify-content', 'space-evenly'],
  wrap: ['flex-wrap', 'wrap'],
};

/**
 * Transforms `@honey-stack` into a column of children.
 *
 * ```css
 * @honey-stack;
 * // → display: flex; flex-direction: column;
 *
 * @honey-stack (2);
 * // → … gap: 2;  (resolved by the spacing transformer → 16px with an 8px base)
 * ```
 *
 * Keywords, separated by commas and in any order with the gap, place the children:
 *
 * | Keyword | Declaration |
 * | --- | --- |
 * | `start`, `center`, `end` | `align-items: flex-start` / `center` / `flex-end` |
 * | `between`, `around`, `evenly` | `justify-content: space-between` / `space-around` / `space-evenly` |
 * | `wrap` | `flex-wrap: wrap` |
 *
 * ```css
 * @honey-stack (2, center);
 * // → display: flex; flex-direction: column; align-items: center; gap: 2;
 *
 * @honey-stack (between);
 * // → display: flex; flex-direction: column; justify-content: space-between;
 * ```
 *
 * Without `start`, `center` or `end` the children stretch across the column, as flex items do
 * by default. An unknown keyword is ignored, with a warning in development (see
 * {@link parseFlexLayoutParams}). The block form keeps nested nodes after the generated
 * declarations.
 */
export const transformStackAtRule = createAtRuleTransformer('honey-stack', node => {
  const { gap, declarations } = parseFlexLayoutParams(
    'honey-stack',
    unwrapParams(node.params),
    STACK_KEYWORDS,
  );

  const nodes: HoneyCssAstDeclarationNode[] = [
    createDeclarationNode('display', 'flex'),
    createDeclarationNode('flex-direction', 'column'),
  ];

  for (const property of ['align-items', 'justify-content', 'flex-wrap']) {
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
