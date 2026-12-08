import type {
  HoneyCssAstAtRuleNode,
  HoneyCssAstDeclarationNode,
  HoneyCssAstNode,
} from '@react-hive/honey-css';

import { devWarn } from '../dev-warn';
import { createAtRuleTransformer, createDeclarationNode, unwrapParams } from './utils';

/**
 * Transforms `@honey-center` into centring styles.
 *
 * Without a parameter both axes are centred on a flex container:
 *
 * ```css
 * @honey-center;
 * // → display: flex; align-items: center; justify-content: center;
 * ```
 *
 * A parameter centres one axis, or switches the display:
 *
 * ```css
 * @honey-center (horizontal);  // or (x) → display: flex; justify-content: center;
 * @honey-center (vertical);    // or (y) → display: flex; align-items: center;
 * @honey-center (inline);      // → display: inline-flex; align-items: center; justify-content: center;
 * @honey-center (block);       // → display: block; text-align: center;
 * ```
 *
 * Any other parameter - a typo such as `(horizantal)` - centres both axes, as no parameter
 * does, with a warning in development. The block form keeps nested nodes after the generated
 * declarations.
 */
export const transformCenterAtRule = createAtRuleTransformer(
  'honey-center',
  (node: HoneyCssAstAtRuleNode): HoneyCssAstNode[] => {
    const params = unwrapParams(node.params);

    const nodes: HoneyCssAstDeclarationNode[] = [];

    switch (params) {
      case 'horizontal':
      case 'x':
        nodes.push(
          createDeclarationNode('display', 'flex'),
          createDeclarationNode('justify-content', 'center'),
        );
        break;

      case 'vertical':
      case 'y':
        nodes.push(
          createDeclarationNode('display', 'flex'),
          createDeclarationNode('align-items', 'center'),
        );
        break;

      case 'block':
        nodes.push(
          createDeclarationNode('display', 'block'),
          createDeclarationNode('text-align', 'center'),
        );
        break;

      case 'inline':
        nodes.push(
          createDeclarationNode('display', 'inline-flex'),
          createDeclarationNode('align-items', 'center'),
          createDeclarationNode('justify-content', 'center'),
        );
        break;

      default:
        if (params) {
          devWarn(
            `@honey-center expects "horizontal", "x", "vertical", "y", "inline" or "block", got "${params}". Centring both axes.`,
          );
        }

        nodes.push(
          createDeclarationNode('display', 'flex'),
          createDeclarationNode('align-items', 'center'),
          createDeclarationNode('justify-content', 'center'),
        );
        break;
    }

    return [...nodes, ...(node.body ?? [])];
  },
);
