import React from "react";
// Same helper Canopy's <ReferencedItems> uses to read the current page's
// context. `page.referencedItems` is built from the page's
// `referencedManifests` frontmatter and already carries each work page's
// href (base path applied), thumbnail, and title.
// eslint-disable-next-line @typescript-eslint/no-var-requires
import navigationHelpers from "@canopy-iiif/app/lib/components/navigation.js";

type SlideItem = {
  href?: string;
  title?: string;
  summary?: string;
  thumbnail?: string;
  id?: string;
  slug?: string;
};

type SlideshowProps = {
  /** Accessible name for the carousel region. */
  label?: string;
  /** Override the slides; defaults to the page's referencedManifests. */
  items?: SlideItem[];
  /** CSS height of the image stage. */
  height?: string;
};

function usePageItems(itemsProp?: SlideItem[]): SlideItem[] {
  if (Array.isArray(itemsProp)) return itemsProp;
  const ctx =
    navigationHelpers && typeof navigationHelpers.getPageContext === "function"
      ? navigationHelpers.getPageContext()
      : null;
  if (!ctx) return [];
  const value = React.useContext(ctx) as { page?: { referencedItems?: SlideItem[] } } | null;
  const items = value && value.page ? value.page.referencedItems : null;
  return Array.isArray(items) ? items.filter(Boolean) : [];
}

// Progressive enhancement: without JS the track still scrolls (scroll-snap);
// with JS the prev/next buttons and the counter work.
const script = `(function(){
  document.querySelectorAll('[data-slideshow]:not([data-slideshow-ready])').forEach(function(root){
    root.setAttribute('data-slideshow-ready','1');
    var track=root.querySelector('[data-slideshow-track]');
    var slides=track.children;
    var count=root.querySelector('[data-slideshow-count]');
    var prev=root.querySelector('[data-slideshow-prev]');
    var next=root.querySelector('[data-slideshow-next]');
    function index(){return Math.round(track.scrollLeft/track.clientWidth);}
    function go(i){
      i=(i+slides.length)%slides.length;
      track.scrollTo({left:i*track.clientWidth,behavior:'smooth'});
    }
    function update(){var i=index();count.textContent=(i+1)+' / '+slides.length;}
    prev.addEventListener('click',function(){go(index()-1);});
    next.addEventListener('click',function(){go(index()+1);});
    root.addEventListener('keydown',function(e){
      if(e.key==='ArrowLeft'){e.preventDefault();go(index()-1);}
      if(e.key==='ArrowRight'){e.preventDefault();go(index()+1);}
    });
    track.addEventListener('scroll',function(){window.requestAnimationFrame(update);},{passive:true});
    root.classList.add('slideshow--enhanced');
    update();
  });
})();`;

export default function Slideshow({ label = "Slideshow", items: itemsProp, height }: SlideshowProps) {
  const items = usePageItems(itemsProp);
  if (!items.length) return null;
  const total = items.length;
  const style = height ? ({ "--slideshow-height": height } as React.CSSProperties) : undefined;

  return (
    <section
      className="slideshow"
      aria-roledescription="carousel"
      aria-label={label}
      data-slideshow=""
      style={style}
    >
      <ul className="slideshow__track" data-slideshow-track="" tabIndex={0}>
        {items.map((item, i) => (
          <li
            className="slideshow__slide"
            key={item.href || item.slug || item.id || i}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${total}`}
          >
            <a className="slideshow__link" href={item.href}>
              <figure className="slideshow__figure">
                {item.thumbnail ? (
                  <img
                    className="slideshow__image"
                    src={item.thumbnail}
                    alt={item.title || ""}
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                ) : null}
                <figcaption className="slideshow__caption">{item.title}</figcaption>
              </figure>
            </a>
          </li>
        ))}
      </ul>
      <div className="slideshow__controls">
        <button type="button" className="slideshow__button" data-slideshow-prev="" aria-label="Previous slide">
          <span aria-hidden="true">‹</span>
        </button>
        <span className="slideshow__count" data-slideshow-count="" aria-live="polite">
          1 / {total}
        </span>
        <button type="button" className="slideshow__button" data-slideshow-next="" aria-label="Next slide">
          <span aria-hidden="true">›</span>
        </button>
      </div>
      <script dangerouslySetInnerHTML={{ __html: script }} />
    </section>
  );
}
