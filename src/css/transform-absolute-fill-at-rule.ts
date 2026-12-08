import { createAtRuleTransformer, createDeclarationNode } from './utils';

export const transformAbsoluteFillAtRule = createAtRuleTransformer('honey-absolute-fill', node => {
  return [
    createDeclarationNode('position', 'absolute'),
    createDeclarationNode('inset', '0'),
    ...(node.body ?? []),
  ];
});
