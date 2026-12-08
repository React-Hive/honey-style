import type { HoneyCssAstDeclarationNode } from '@react-hive/honey-css';

import { createAtRuleTransformer, createDeclarationNode, unwrapParams } from './utils';

export const transformInlineAtRule = createAtRuleTransformer('honey-inline', node => {
  const param = unwrapParams(node.params);

  const nodes: HoneyCssAstDeclarationNode[] = [
    createDeclarationNode('display', 'flex'),
    createDeclarationNode('align-items', 'center'),
  ];

  if (param) {
    nodes.push(createDeclarationNode('gap', param));
  }

  return [...nodes, ...(node.body ?? [])];
});
