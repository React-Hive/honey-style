import type { HoneyCssAstDeclarationNode } from '@react-hive/honey-css';

import { createAtRuleTransformer, createDeclarationNode } from './utils';

/**
 * Declarations that remove an element from the visual layout while keeping it in the
 * accessibility tree.
 *
 * `display: none` and `visibility: hidden` would hide the content from screen readers too;
 * collapsing the box to 1×1px and clipping it away keeps it readable. `white-space: nowrap`
 * stops the text from wrapping into a column of single words, which some screen readers
 * announce one word at a time.
 *
 * Built once and shared by every stylesheet that uses the at-rule. That is safe because no
 * stage of the pipeline mutates a node: transformers, `flattenCssRules` and `stringifyCss`
 * all copy what they change.
 */
const VISUALLY_HIDDEN_DECLARATIONS: ReadonlyArray<HoneyCssAstDeclarationNode> = [
  createDeclarationNode('position', 'absolute'),
  createDeclarationNode('width', '1px'),
  createDeclarationNode('height', '1px'),
  createDeclarationNode('margin', '-1px'),
  createDeclarationNode('padding', '0'),
  createDeclarationNode('overflow', 'hidden'),
  createDeclarationNode('clip-path', 'inset(50%)'),
  createDeclarationNode('white-space', 'nowrap'),
  createDeclarationNode('border', '0'),
];

/**
 * Transforms `@honey-visually-hidden` into styles that hide an element visually while keeping
 * it available to screen readers - for skip links, icon-button labels, and form labels that
 * the design leaves out.
 *
 * ```css
 * @honey-visually-hidden;
 * ```
 *
 * →
 *
 * ```css
 * position: absolute;
 * width: 1px;
 * height: 1px;
 * margin: -1px;
 * padding: 0;
 * overflow: hidden;
 * clip-path: inset(50%);
 * white-space: nowrap;
 * border: 0;
 * ```
 *
 * The block form keeps any nested nodes after the generated declarations. A skip link that
 * appears on keyboard focus has to undo every one of them, not just `position`:
 *
 * ```css
 * @honey-visually-hidden {
 *   &:focus-visible {
 *     position: static;
 *     width: auto;
 *     height: auto;
 *     margin: 0;
 *     overflow: visible;
 *     clip-path: none;
 *     white-space: normal;
 *   }
 * }
 * ```
 */
export const transformVisuallyHiddenAtRule = createAtRuleTransformer(
  'honey-visually-hidden',
  node => [...VISUALLY_HIDDEN_DECLARATIONS, ...(node.body ?? [])],
);
