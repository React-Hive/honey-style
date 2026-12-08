import type {
  HoneyCssAstAtRuleNode,
  HoneyCssAstDeclarationNode,
  HoneyCssAstNode,
} from '@react-hive/honey-css';

import { createAtRuleTransformer, createDeclarationNode, unwrapParams } from './utils';

/**
 * Transforms:
 *
 * @honey-center();
 * @honey-center(horizontal);
 * @honey-center(vertical);
 * @honey-center(block);
 * @honey-center(inline);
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
