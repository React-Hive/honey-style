import type { HoneyCssAstDeclarationNode } from '@react-hive/honey-css';

import { createAtRuleTransformer, createDeclarationNode, unwrapParams } from './utils';

export const transformStackAtRule = createAtRuleTransformer('honey-stack', node => {
  const param = unwrapParams(node.params);

  const nodes: HoneyCssAstDeclarationNode[] = [
    createDeclarationNode('display', 'flex'),
    createDeclarationNode('flex-direction', 'column'),
  ];

  // If param provided → override gap explicitly
  if (param) {
    nodes.push(createDeclarationNode('gap', param));
  }

  return [...nodes, ...(node.body ?? [])];
});
