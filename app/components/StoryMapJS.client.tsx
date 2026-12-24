import {withBasePath} from '@canopy-iiif/app/base-path';
import React, {useEffect, useId, useMemo, useRef} from 'react';

type StoryMapData = string | Record<string, unknown>;
type StoryMapOptions = Record<string, unknown>;

type KnightLabStoryMap = {
  StoryMap: new (
    id: string,
    data: StoryMapData,
    options?: StoryMapOptions
  ) => StoryMapInstance;
};

type StoryMapInstance = {
  current_slide?: number;
  updateDisplay: () => void;
  destroy?: () => void;
  on?: (event: string, handler: () => void) => void;
};

const STORYMAP_STYLE = 'https://cdn.knightlab.com/libs/storymapjs/latest/css/storymap.css';
const STORYMAP_SCRIPT = 'https://cdn.knightlab.com/libs/storymapjs/latest/js/storymap-min.js';

const loaders = new Map<string, Promise<void>>();

function loadAsset(kind: 'script' | 'style', url: string) {
  if (!loaders.has(url)) {
    loaders.set(
      url,
      new Promise<void>((resolve, reject) => {
        const tag = document.createElement(kind === 'script' ? 'script' : 'link');
        if (kind === 'script') {
          tag.setAttribute('src', url);
          tag.setAttribute('async', 'true');
        } else {
          tag.setAttribute('rel', 'stylesheet');
          tag.setAttribute('href', url);
        }
        tag.addEventListener('load', () => resolve(), {once: true});
        tag.addEventListener(
          'error',
          () => reject(new Error(`Failed to load ${url}`)),
          {once: true}
        );
        document.head.appendChild(tag);
      })
    );
  }
  return loaders.get(url)!;
}

/**
 * StoryMapJS draws its controls as plain divs and spans, gives images no alt
 * text, and leaves links on off-screen slides in the tab order. Repair that
 * each time it changes the page.
 */
function improveAccessibility(root: HTMLElement, currentSlide: number) {
  const makeButton = (el: HTMLElement, label?: string) => {
    if (label) el.setAttribute('aria-label', label);
    if (el.getAttribute('role') === 'button') return;
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      el.click();
    });
  };

  root.querySelectorAll<HTMLElement>('.vco-menubar-button, .vco-slide-calltoaction-button-text')
    .forEach((el) => makeButton(el));
  for (const [selector, word] of [
    ['.vco-slidenav-previous', 'Previous'],
    ['.vco-slidenav-next', 'Next'],
  ]) {
    const el = root.querySelector<HTMLElement>(selector);
    const title = el?.querySelector('.vco-slidenav-title')?.textContent?.trim();
    if (el) makeButton(el, title && title !== word ? `${word}: ${title}` : word);
  }

  // Every entry is reachable with Previous and Next, so keep the markers
  // (one per slide) from adding a tab stop each.
  root.querySelectorAll<HTMLElement>('.vco-mapmarker').forEach((el) => {
    el.tabIndex = -1;
  });

  root.querySelectorAll<HTMLElement>('.vco-slide').forEach((slide, index) => {
    slide.toggleAttribute('inert', index !== currentSlide);
    const caption = slide.querySelector('.vco-caption')?.textContent?.trim();
    slide.querySelectorAll('img:not([alt])').forEach((img) => {
      img.setAttribute('alt', caption || '');
    });
    slide.querySelectorAll('h2, h3').forEach((heading) => {
      heading.toggleAttribute('hidden', !heading.textContent?.trim());
    });
  });
}

export default function StoryMapJS({
  data,
  options,
  height = 600,
}: {
  data: StoryMapData;
  options?: StoryMapOptions;
  height?: number | string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rawId = useId();
  const elementId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const resolvedData = useMemo<StoryMapData>(() => {
    if (typeof data !== 'string') return data;
    return withBasePath(data);
  }, [data]);

  useEffect(() => {
    let storymap: StoryMapInstance | null = null;
    let timer = 0;
    const improve = () => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        if (containerRef.current) {
          improveAccessibility(containerRef.current, storymap?.current_slide ?? 0);
        }
      }, 50);
    };
    const observer = new MutationObserver(improve);
    // Focusing a control that is still sliding into place makes the browser
    // scroll the map sideways, with no way for the visitor to scroll back.
    const container = containerRef.current;
    const undoSidewaysScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.scrollLeft) target.scrollLeft = 0;
    };
    container?.addEventListener('scroll', undoSidewaysScroll, true);
    const handleResize = () => storymap?.updateDisplay();

    const mount = async () => {
      await Promise.all([
        loadAsset('style', STORYMAP_STYLE),
        loadAsset('script', STORYMAP_SCRIPT),
      ]);

      const {KLStoryMap} = window as typeof window & {
        KLStoryMap?: KnightLabStoryMap;
      };
      if (!KLStoryMap || !containerRef.current) return;

      storymap = new KLStoryMap.StoryMap(elementId, resolvedData, options ?? {});
      storymap.on?.('change', improve);
      observer.observe(containerRef.current, {childList: true, subtree: true});
      improve();
      window.addEventListener('resize', handleResize);
    };

    mount();

    return () => {
      window.removeEventListener('resize', handleResize);
      container?.removeEventListener('scroll', undoSidewaysScroll, true);
      observer.disconnect();
      window.clearTimeout(timer);
      storymap?.destroy?.();
      storymap = null;
    };
  }, [resolvedData, options, elementId]);

  return (
    <div
      id={elementId}
      ref={containerRef}
      style={{
        width: '100%',
        height: typeof height === 'number' ? `${height}px` : height,
      }}
      data-canopy-storymap
    />
  );
}
