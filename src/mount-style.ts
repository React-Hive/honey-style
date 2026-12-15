import type { Nullable } from './types';
import {
  HONEY_STYLE_ATTR,
  HONEY_STYLE_PRIORITY_ATTR,
  HONEY_STYLE_REGISTRY_SYMBOL,
} from './constants';

interface HoneyWindow extends Window {
  [HONEY_STYLE_REGISTRY_SYMBOL]?: Map<string, StyleRegistryEntry>;
}

type StyleCleanupFn = () => void;

/**
 * What one registry entry put on the page, so exactly that can be taken out again without
 * touching the CSS of any other class.
 */
type InjectedStyle =
  | {
      /**
       * The class's own `<style>` tag.
       */
      tag: HTMLStyleElement;
    }
  | {
      /**
       * The `<style>` tag shared by every class of the priority.
       */
      tag: HTMLStyleElement;
      /**
       * The rules this class inserted into that tag's sheet.
       */
      cssRules: CSSRule[];
    };

interface StyleRegistryEntry {
  /**
   * The whole CSS of the class. Kept because the registry is shared with any other copy of
   * this module on the page, and older copies rebuild their tags from it.
   */
  css: string;
  /**
   * The same CSS as top-level rules, one string each.
   */
  cssRules?: string[];
  usages: number;
  priority: number;
  /**
   * Absent on entries an older copy of this module created.
   */
  injected?: InjectedStyle;
}

/**
 * In production each priority has one `<style>` tag and each rule goes into its sheet through
 * `CSSStyleSheet.insertRule`, so the browser parses only that rule.
 *
 * Anywhere else (development, tests) each class gets its own `<style>` tag holding its CSS as
 * text, readable in DevTools and through `textContent`. Adding a class parses only its own tag,
 * and removing one parses nothing: the text of a shared tag would be parsed again whole on
 * every change.
 */
const IS_CSSOM_INJECTION = process.env.NODE_ENV === 'production';

const getStyleRegistry = (): Map<string, StyleRegistryEntry> => {
  const w = window as HoneyWindow;

  if (!w[HONEY_STYLE_REGISTRY_SYMBOL]) {
    w[HONEY_STYLE_REGISTRY_SYMBOL] = new Map();
  }

  return w[HONEY_STYLE_REGISTRY_SYMBOL];
};

const styleRegistry = getStyleRegistry();

/**
 * The last `<style>` tag of each priority, after which the next tag of that priority goes.
 */
const lastStyleTagByPriority = new Map<number, HTMLStyleElement>();

/**
 * The tag each priority's rules are inserted into, in CSSOM injection.
 */
const sharedStyleTagByPriority = new Map<number, HTMLStyleElement>();

/**
 * Class names whose last usage was cleaned up. Their CSS leaves the page in a microtask,
 * unless a mount reuses them first, as a remount in the same commit does.
 */
const pendingRemovalClassNames = new Set<string>();
let isRemovalScheduled = false;

const isStyleTagOfPriority = (element: Nullable<Element>, priority: number) =>
  element instanceof HTMLStyleElement &&
  element.hasAttribute(HONEY_STYLE_ATTR) &&
  element.getAttribute(HONEY_STYLE_PRIORITY_ATTR) === String(priority);

/**
 * Inserts a `<style>` tag after the other tags of its priority and before those of any higher
 * priority, so a lower priority's CSS always comes first in source order.
 */
const insertStyleTag = (priority: number, css = ''): HTMLStyleElement => {
  const tag = document.createElement('style');

  tag.setAttribute(HONEY_STYLE_ATTR, 'true');
  tag.setAttribute(HONEY_STYLE_PRIORITY_ATTR, String(priority));
  // Set before the tag is in the document, so the browser parses the text once
  tag.textContent = css;

  const lastTag = lastStyleTagByPriority.get(priority);

  if (lastTag?.isConnected) {
    lastTag.after(tag);
  } else {
    const insertBefore = Array.from(
      document.querySelectorAll(`style[${HONEY_STYLE_ATTR}="true"]`),
    ).find(el => Number(el.getAttribute(HONEY_STYLE_PRIORITY_ATTR)) > priority);

    if (insertBefore) {
      document.head.insertBefore(tag, insertBefore);
    } else {
      document.head.appendChild(tag);
    }
  }

  lastStyleTagByPriority.set(priority, tag);

  return tag;
};

const removeStyleTag = (tag: HTMLStyleElement, priority: number) => {
  if (lastStyleTagByPriority.get(priority) === tag) {
    const previousTag = tag.previousElementSibling;

    if (isStyleTagOfPriority(previousTag, priority)) {
      lastStyleTagByPriority.set(priority, previousTag as HTMLStyleElement);
    } else {
      lastStyleTagByPriority.delete(priority);
    }
  }

  if (sharedStyleTagByPriority.get(priority) === tag) {
    sharedStyleTagByPriority.delete(priority);
  }

  tag.remove();
};

const getSharedStyleTag = (priority: number): HTMLStyleElement => {
  let tag = sharedStyleTagByPriority.get(priority);

  if (!tag?.isConnected) {
    tag = insertStyleTag(priority);

    sharedStyleTagByPriority.set(priority, tag);
  }

  return tag;
};

const injectCssRules = (cssRules: string[], priority: number): InjectedStyle | undefined => {
  if (!cssRules.length) {
    return undefined;
  }

  if (!IS_CSSOM_INJECTION) {
    return {
      tag: insertStyleTag(priority, cssRules.join('')),
    };
  }

  const tag = getSharedStyleTag(priority);
  const { sheet } = tag;

  if (!sheet) {
    removeStyleTag(tag, priority);

    return {
      tag: insertStyleTag(priority, cssRules.join('')),
    };
  }

  const insertedRules: CSSRule[] = [];

  for (const cssRule of cssRules) {
    try {
      const index = sheet.insertRule(cssRule, sheet.cssRules.length);

      insertedRules.push(sheet.cssRules[index]);
    } catch {
      // The browser rejects a rule it cannot parse, such as a selector with another engine's
      // vendor prefix. A `<style>` tag would drop that rule as well, so skip it the same way
    }
  }

  return {
    tag,
    cssRules: insertedRules,
  };
};

const ejectInjectedStyle = (injected: InjectedStyle, priority: number) => {
  const { tag } = injected;

  if (!('cssRules' in injected)) {
    removeStyleTag(tag, priority);
    return;
  }

  const { sheet } = tag;

  if (sheet) {
    for (const cssRule of injected.cssRules) {
      const index = Array.prototype.indexOf.call(sheet.cssRules, cssRule);

      if (index !== -1) {
        sheet.deleteRule(index);
      }
    }
  }

  if (!sheet?.cssRules.length) {
    removeStyleTag(tag, priority);
  }
};

const flushPendingRemovals = () => {
  for (const className of pendingRemovalClassNames) {
    const entry = styleRegistry.get(className);

    // Mounted again before this flush: keep it
    if (!entry || entry.usages > 0) {
      continue;
    }

    styleRegistry.delete(className);

    if (entry.injected) {
      ejectInjectedStyle(entry.injected, entry.priority);
    }
  }

  pendingRemovalClassNames.clear();
};

const scheduleRemoval = (className: string) => {
  pendingRemovalClassNames.add(className);

  if (isRemovalScheduled) {
    return;
  }

  isRemovalScheduled = true;

  // microtask → no flicker (runs before paint)
  queueMicrotask(() => {
    isRemovalScheduled = false;

    flushPendingRemovals();
  });
};

const createCleanupFunction =
  (className: string): StyleCleanupFn =>
  () => {
    const entry = styleRegistry.get(className);
    if (!entry) {
      return;
    }

    entry.usages--;

    if (entry.usages <= 0) {
      scheduleRemoval(className);
    }
  };

/**
 * Mounts the CSS of a class name, or counts one more usage of it if it is already mounted.
 *
 * Only the CSS of this class is added to (and later removed from) the page: the CSS of other
 * classes is not touched or parsed again.
 *
 * @param className - The hashed class name that carries the CSS.
 * @param resolveCssRules - Returns the processed CSS as top-level rules. Called only when the
 *   class name is not mounted yet.
 * @param priority - The composition depth. Lower priorities come earlier in source order.
 *
 * @returns A function that releases this usage.
 */
export const mountStyle = (
  className: string,
  resolveCssRules: () => string[],
  priority: number = 0,
): StyleCleanupFn => {
  const existing = styleRegistry.get(className);

  if (existing) {
    // A previous last usage may have been cleaned up in this same commit: the pending removal
    // sees the new usage and keeps the entry
    existing.usages = Math.max(existing.usages, 0) + 1;

    // A deeper composition renders this class: move its CSS before the wrappers' CSS, so the
    // wrappers still win by source order
    if (existing.priority > priority) {
      const previousPriority = existing.priority;

      existing.priority = priority;

      if (existing.injected && existing.cssRules) {
        ejectInjectedStyle(existing.injected, previousPriority);

        existing.injected = injectCssRules(existing.cssRules, priority);
      }
    }

    return createCleanupFunction(className);
  }

  const cssRules = resolveCssRules();

  styleRegistry.set(className, {
    css: cssRules.join(''),
    cssRules,
    priority,
    usages: 1,
    injected: injectCssRules(cssRules, priority),
  });

  return createCleanupFunction(className);
};
