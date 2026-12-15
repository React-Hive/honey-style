import { HONEY_STYLE_REGISTRY_SYMBOL } from '../constants';

type MountStyle = typeof import('../mount-style').mountStyle;

let mountStyle: MountStyle;

const flushMicrotasks = () => Promise.resolve();

const getStyleTags = (priority?: number) =>
  Array.from(
    document.head.querySelectorAll<HTMLStyleElement>(
      priority === undefined
        ? 'style[data-honey-style]'
        : `style[data-honey-style][data-priority="${priority}"]`,
    ),
  );

const getCss = (priority?: number) =>
  getStyleTags(priority)
    .map(tag => tag.textContent)
    .join('');

beforeEach(async () => {
  document.head.innerHTML = '';
  Reflect.deleteProperty(window, HONEY_STYLE_REGISTRY_SYMBOL);

  vi.resetModules();
  ({ mountStyle } = await import('../mount-style'));
});

describe('[mountStyle]: text injection', () => {
  it('should add the CSS of a class as the text of its own tag', () => {
    mountStyle('a', () => ['.a{color:red;}', '@media (min-width: 1px){.a{color:blue;}}']);
    mountStyle('b', () => ['.b{color:green;}']);

    expect(getStyleTags(0).map(tag => tag.textContent)).toEqual([
      '.a{color:red;}@media (min-width: 1px){.a{color:blue;}}',
      '.b{color:green;}',
    ]);
  });

  it('should resolve the CSS of a class name only on its first mount', () => {
    const resolveCssRules = vi.fn(() => ['.a{color:red;}']);

    mountStyle('a', resolveCssRules);
    mountStyle('a', resolveCssRules);

    expect(resolveCssRules).toHaveBeenCalledTimes(1);
    expect(getStyleTags()).toHaveLength(1);
  });

  it('should take out only the CSS of a class whose last usage is cleaned up', async () => {
    const cleanupA = mountStyle('a', () => ['.a{color:red;}']);
    mountStyle('b', () => ['.b{color:blue;}']);

    cleanupA();

    // Removal waits for a microtask
    expect(getCss()).toBe('.a{color:red;}.b{color:blue;}');

    await flushMicrotasks();

    expect(getCss()).toBe('.b{color:blue;}');
    expect(getStyleTags()).toHaveLength(1);
  });

  it('should keep the CSS while another usage is mounted', async () => {
    const cleanupFirst = mountStyle('a', () => ['.a{color:red;}']);
    mountStyle('a', () => ['.a{color:red;}']);

    cleanupFirst();
    await flushMicrotasks();

    expect(getCss()).toBe('.a{color:red;}');
  });

  it('should keep the CSS, without resolving it again, when the class remounts before the removal', async () => {
    const resolveCssRules = vi.fn(() => ['.a{color:red;}']);

    const cleanup = mountStyle('a', resolveCssRules);
    cleanup();
    mountStyle('a', resolveCssRules);

    await flushMicrotasks();

    expect(resolveCssRules).toHaveBeenCalledTimes(1);
    expect(getCss()).toBe('.a{color:red;}');
  });

  it('should resolve the CSS again once the class has been removed', async () => {
    const resolveCssRules = vi.fn(() => ['.a{color:red;}']);

    mountStyle('a', resolveCssRules)();
    await flushMicrotasks();

    mountStyle('a', resolveCssRules);

    expect(resolveCssRules).toHaveBeenCalledTimes(2);
    expect(getCss()).toBe('.a{color:red;}');
  });

  it('should not add a tag for a class without CSS', () => {
    mountStyle('a', () => []);

    expect(getStyleTags()).toHaveLength(0);
  });

  it('should order the tags by ascending priority, then by mount order', () => {
    mountStyle('a', () => ['.a{}'], 0);
    mountStyle('b', () => ['.b{}'], 0);
    mountStyle('c', () => ['.c{}'], -1);
    mountStyle('d', () => ['.d{}'], 0);
    mountStyle('e', () => ['.e{}'], -1);
    mountStyle('f', () => ['.f{}'], 1);
    mountStyle('g', () => ['.g{}'], -2);

    expect(getCss()).toBe('.g{}.c{}.e{}.a{}.b{}.d{}.f{}');
  });

  it('should keep the order when the last tag of a priority is removed', async () => {
    mountStyle('a', () => ['.a{}'], 0);
    const cleanupB = mountStyle('b', () => ['.b{}'], 0);
    mountStyle('z', () => ['.z{}'], 1);

    cleanupB();
    await flushMicrotasks();

    mountStyle('c', () => ['.c{}'], 0);

    expect(getCss()).toBe('.a{}.c{}.z{}');
  });

  it('should keep the order when every tag of a priority is removed', async () => {
    const cleanupA = mountStyle('a', () => ['.a{}'], 0);
    mountStyle('y', () => ['.y{}'], -1);
    mountStyle('z', () => ['.z{}'], 1);

    cleanupA();
    await flushMicrotasks();

    mountStyle('b', () => ['.b{}'], 0);

    expect(getCss()).toBe('.y{}.b{}.z{}');
  });

  it('should move the CSS of a class before the wrappers when a deeper composition mounts it', () => {
    mountStyle('a', () => ['.a{color:red;}'], 0);
    mountStyle('b', () => ['.b{color:blue;}'], 0);

    mountStyle('a', () => ['.a{color:red;}'], -1);

    expect(getCss(-1)).toBe('.a{color:red;}');
    expect(getCss(0)).toBe('.b{color:blue;}');
  });

  it('should remove the CSS of a moved class once its last usage is cleaned up', async () => {
    const cleanupShallow = mountStyle('a', () => ['.a{color:red;}'], 0);
    const cleanupDeep = mountStyle('a', () => ['.a{color:red;}'], -1);

    cleanupShallow();
    cleanupDeep();
    await flushMicrotasks();

    expect(getStyleTags()).toHaveLength(0);
  });
});
