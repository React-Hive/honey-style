import { parseCss, stringifyCss } from '@react-hive/honey-css';
import type { HoneyCssAstRuleNode } from '@react-hive/honey-css';

import { createAtRuleTransformer } from '../create-at-rule-transformer';
import { createDeclarationNode } from '../create-declaration-node';

const transformTest = createAtRuleTransformer('test', node => [
  createDeclarationNode('color', node.params ?? ''),
  ...(node.body ?? []),
]);

describe('[createAtRuleTransformer]: transform', () => {
  it('should replace the at-rule with the nodes the handler returns', () => {
    const ast = parseCss('.a{@test red{margin:0;}}');

    expect(stringifyCss(transformTest(ast))).toBe('.a{color:red;margin:0;}');
  });

  it('should transform the body of the at-rule before the handler sees it', () => {
    const ast = parseCss('.a{@test red{@test blue{margin:0;}}}');

    expect(stringifyCss(transformTest(ast))).toBe('.a{color:red;color:blue;margin:0;}');
  });

  it('should transform an at-rule nested in another at-rule', () => {
    const ast = parseCss('.a{@media (min-width: 1px){@test red{}}}');

    expect(stringifyCss(transformTest(ast))).toBe('.a{@media (min-width: 1px){color:red;}}');
  });
});

describe('[createAtRuleTransformer]: structural sharing', () => {
  it('should return the same AST when it has no matching at-rule', () => {
    const ast = parseCss('.a{color:red;&:hover{color:blue;}@media (min-width: 1px){margin:0;}}');

    expect(transformTest(ast)).toBe(ast);
  });

  it('should copy only the path to a matching at-rule and share every other subtree', () => {
    const ast = parseCss('.a{.b{color:blue;}.c{@test red{}}}.d{margin:0;}');

    const result = transformTest(ast);

    const [a, d] = ast.body as HoneyCssAstRuleNode[];
    const [nextA, nextD] = result.body as HoneyCssAstRuleNode[];

    expect(result).not.toBe(ast);
    expect(nextA).not.toBe(a);
    expect(nextD).toBe(d);
    // `.b` has no matching at-rule
    expect(nextA.body[0]).toBe(a.body[0]);
    expect(nextA.body[1]).not.toBe(a.body[1]);
  });

  it('should not mutate the input AST', () => {
    const ast = parseCss('.a{@test red{margin:0;}}');
    const before = JSON.stringify(ast);

    transformTest(ast);

    expect(JSON.stringify(ast)).toBe(before);
  });
});
