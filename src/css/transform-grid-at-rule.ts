import type { HoneyCssAstDeclarationNode } from '@react-hive/honey-css';

import type { Nullable } from '../types';

import { devWarn } from '../dev-warn';
import {
  createAtRuleTransformer,
  createDeclarationNode,
  isPositiveIntegerParam,
  splitTopLevelCommas,
  unwrapParams,
} from './utils';

/**
 * Transforms `@honey-grid` into a CSS grid.
 *
 * Fixed number of equal columns, with an optional gap:
 *
 * ```css
 * @honey-grid (3);
 * // → display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));
 *
 * @honey-grid (3, 2);
 * // → … gap: 2;  (resolved by the spacing transformer → 16px with an 8px base)
 * ```
 *
 * Responsive columns that fill the row, each at least `min` wide, with an optional gap:
 *
 * ```css
 * @honey-grid (auto-fill, 200px);
 * // → display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
 *
 * @honey-grid (auto-fit, 12rem, 2);
 * // → display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: 2;
 * ```
 *
 * Without a parameter only `display: grid` is emitted.
 *
 * Columns use `minmax(0, 1fr)` rather than a bare `1fr`, whose implicit `auto` minimum lets
 * long content stretch one column wider than the others.
 *
 * The gap is emitted as written; the spacing transformer, which runs last, multiplies a
 * unitless value by `theme.spacings.base` exactly as it does for `@honey-stack`. An invalid
 * parameter leaves only `display: grid`, with a warning in development. The block form keeps
 * nested nodes after the generated declarations.
 */
export const transformGridAtRule = createAtRuleTransformer('honey-grid', node => {
  const param = unwrapParams(node.params);

  const nodes: HoneyCssAstDeclarationNode[] = [createDeclarationNode('display', 'grid')];

  if (param) {
    const [first, ...rest] = splitTopLevelCommas(param);

    let columns: Nullable<string> = null;
    let gap: string | undefined;

    if (isPositiveIntegerParam(first)) {
      columns = `repeat(${first}, minmax(0, 1fr))`;
      gap = rest[0];

      if (rest.length > 1) {
        devWarn(`@honey-grid (${param}) takes at most a column count and a gap.`);
      }
    } else if (first === 'auto-fill' || first === 'auto-fit') {
      const [min, autoGap] = rest;

      if (min) {
        columns = `repeat(${first}, minmax(${min}, 1fr))`;
        gap = autoGap;
      } else {
        devWarn(`@honey-grid (${first}) needs a minimum column size, e.g. (${first}, 200px).`);
      }
    } else {
      devWarn(`@honey-grid expects a column count or "auto-fill" / "auto-fit", got "${first}".`);
    }

    if (columns) {
      nodes.push(createDeclarationNode('grid-template-columns', columns));

      if (gap) {
        nodes.push(createDeclarationNode('gap', gap));
      }
    }
  }

  return [...nodes, ...(node.body ?? [])];
});
