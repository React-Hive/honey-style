import { HONEY_STYLE_REGISTRY_SYMBOL } from '../constants';

type MountStyle = typeof import('../mount-style').mountStyle;

let mountStyle: MountStyle;

const flushMicrotasks = () => Promise.resolve();

const getStyleTag = (priority: number) =>
  document.head.querySelector<HTMLStyleElement>(
    `style[data-honey-style][data-priority="${priority}"]`,
  );

const getRuleTexts = (priority: number) =>
  Array.from(getStyleTag(priority)?.sheet?.cssRules ?? []).map(cssRule =>
    cssRule.cssText.replace(/\s+/g, ''),
  );

beforeEach(async () => {
  document.head.innerHTML = '';
  Reflect.deleteProperty(window, HONEY_STYLE_REGISTRY_SYMBOL);

  // The injection mode is read once, when the module loads
  vi.stubEnv('NODE_ENV', 'production');
  vi.resetModules();
  ({ mountStyle } = await import('../mount-style'));
  vi.unstubAllEnvs();
});

describe('[mountStyle]: CSSOM injection in production', () => {
  it('should insert each rule into the sheet instead of the tag text', () => {
    mountStyle('a', () => ['.a{color:red;}', '@media (min-width: 1px){.a{color:blue;}}']);

    expect(getStyleTag(0)?.textContent).toBe('');
    expect(getRuleTexts(0)).toEqual(['.a{color:red;}', '@media(min-width:1px){.a{color:blue;}}']);
  });

  it('should delete only the rules of a class whose last usage is cleaned up', async () => {
    mountStyle('a', () => ['.a{color:red;}']);
    const cleanupB = mountStyle('b', () => ['.b{color:blue;}', '.b:hover{color:green;}']);
    mountStyle('c', () => ['.c{color:black;}']);

    cleanupB();
    await flushMicrotasks();

    expect(getRuleTexts(0)).toEqual(['.a{color:red;}', '.c{color:black;}']);
  });

  it('should remove the tag once its last rule is deleted', async () => {
    mountStyle('a', () => ['.a{color:red;}'])();
    await flushMicrotasks();

    expect(getStyleTag(0)).toBeNull();
  });

  it('should move the rules of a class to the earlier tag when a deeper composition mounts it', () => {
    mountStyle('a', () => ['.a{color:red;}'], 0);
    mountStyle('b', () => ['.b{color:blue;}'], 0);

    mountStyle('a', () => ['.a{color:red;}'], -1);

    expect(getRuleTexts(-1)).toEqual(['.a{color:red;}']);
    expect(getRuleTexts(0)).toEqual(['.b{color:blue;}']);
  });

  it('should skip a rule the sheet rejects and keep the others', async () => {
    const cleanup = mountStyle('a', () => [
      '.a{color:red;}',
      '@import url("x.css");',
      '.a:hover{color:blue;}',
    ]);

    expect(getRuleTexts(0)).toEqual(['.a{color:red;}', '.a:hover{color:blue;}']);

    cleanup();
    await flushMicrotasks();

    expect(getStyleTag(0)).toBeNull();
  });
});
