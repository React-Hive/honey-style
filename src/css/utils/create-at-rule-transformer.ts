import type {
  HoneyCssAstAtRuleNode,
  HoneyCssAstNode,
  HoneyCssAstStylesheetNode,
} from '@react-hive/honey-css';

import type { Nullable } from '../../types';

/**
 * Creates a transformer that replaces every `@<name>` at-rule in the AST with the nodes the
 * handler returns. The at-rule's body is transformed before the handler sees it.
 *
 * Nodes are never mutated, and a subtree without a matching at-rule is returned as it is,
 * not copied, so a pass over CSS that does not use the at-rule allocates nothing and returns
 * the same AST.
 *
 * @param name - The at-rule name without the `@`, such as `honey-stack`.
 * @param handler - Returns the replacement nodes; `[]` drops the block.
 */
export const createAtRuleTransformer = (
  name: string,
  handler: (node: HoneyCssAstAtRuleNode) => HoneyCssAstNode[],
) => {
  const transformNodes = (nodes: HoneyCssAstNode[]): HoneyCssAstNode[] => {
    // Copied only once a node changes: until then the input array is the result
    let result: Nullable<HoneyCssAstNode[]> = null;

    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index];

      if (node.type === 'atRule' && node.name === name) {
        result ??= nodes.slice(0, index);

        result.push(
          ...handler({
            ...node,
            body: transformNodes(node.body ?? []),
          }),
        );
        continue;
      }

      let nextNode = node;

      if (node.type === 'rule') {
        const body = transformNodes(node.body);

        if (body !== node.body) {
          nextNode = { ...node, body };
        }
      } else if (node.type === 'atRule' && node.body !== null) {
        const body = transformNodes(node.body);

        if (body !== node.body) {
          nextNode = { ...node, body };
        }
      }

      if (nextNode !== node) {
        result ??= nodes.slice(0, index);
      }

      result?.push(nextNode);
    }

    return result ?? nodes;
  };

  return (ast: HoneyCssAstStylesheetNode): HoneyCssAstStylesheetNode => {
    const body = transformNodes(ast.body);

    return body === ast.body ? ast : { ...ast, body };
  };
};
