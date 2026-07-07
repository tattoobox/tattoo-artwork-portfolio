const data = window.PORTFOLIO_DATA || { tattoo: [], artwork: [] };
const routes = new Set(["bio", "tattoo", "artwork"]);
const state = {
  route: "bio",
  lightbox: {
    open: false,
    type: "tattoo",
    index: 0,
  },
  carousel: new Map(),
};

const views = [...document.querySelectorAll("[data-view]")];
const navLinks = [...document.querySelectorAll("[data-route-link]")];
const galleries = {
  tattoo: document.querySelector('[data-gallery="tattoo"]'),
  artwork: document.querySelector('[data-gallery="artwork"]'),
};

const lightbox = document.querySelector("[data-lightbox]");
const lightboxImage = document.querySelector("[data-lightbox-image]");
const lightboxCaption = document.querySelector("[data-lightbox-caption]");
const lightboxThumbs = document.querySelector("[data-lightbox-thumbs]");

const routeMeta = {
  bio: {
    title: "Татуировщик, живописец, график | Портфолио",
    description: "Личный сайт профессионального татуировщика, живописца и графика.",
  },
  tattoo: {
    title: "Тату | Портфолио",
    description: "Выбранные тату-работы и серии из частной студийной практики.",
  },
  artwork: {
    title: "Артворк | Портфолио",
    description: "Живопись, графика и авторские артворки.",
  },
};

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
);

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getRoute() {
  const clean = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return routes.has(clean) ? clean : "bio";
}

function setMeta(route) {
  const meta = routeMeta[route] || routeMeta.bio;
  document.title = meta.title;
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute("content", meta.description);
}

function showRoute(route) {
  state.route = route;
  setMeta(route);

  views.forEach((view) => {
    view.hidden = view.dataset.view !== route;
  });

  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.routeLink === route);
  });

  if (route === "tattoo" || route === "artwork") {
    renderGallery(route);
  }

  observeVisibleElements();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function initRouting() {
  if (!window.location.hash) {
    history.replaceState(null, "", "#/bio");
  }

  showRoute(getRoute());

  window.addEventListener("hashchange", () => {
    showRoute(getRoute());
  });
}

function flatten(type) {
  return data[type].flatMap((work, workIndex) =>
    work.images.map((image, imageIndex) => ({
      type,
      work,
      workIndex,
      image,
      imageIndex,
    })),
  );
}

function getCarouselKey(type, workIndex) {
  return `${type}:${workIndex}`;
}

function activeImageIndex(type, workIndex) {
  return state.carousel.get(getCarouselKey(type, workIndex)) || 0;
}

function setActiveImageIndex(type, workIndex, nextIndex) {
  const work = data[type][workIndex];
  if (!work) return;
  const bounded = (nextIndex + work.images.length) % work.images.length;
  state.carousel.set(getCarouselKey(type, workIndex), bounded);
  updateCard(type, workIndex);
}

function renderGallery(type) {
  const gallery = galleries[type];
  if (!gallery || gallery.dataset.rendered === "true") return;

  gallery.innerHTML = data[type]
    .map((work, workIndex) => {
      const activeIndex = activeImageIndex(type, workIndex);
      const image = work.images[activeIndex];
      const thumbs = work.images
        .map(
          (item, imageIndex) => `
            <button type="button" class="${imageIndex === activeIndex ? "is-active" : ""}" data-card-thumb="${imageIndex}" aria-label="Показать кадр ${imageIndex + 1}">
              <img src="${escapeHtml(item.thumb)}" alt="" loading="lazy">
            </button>
          `,
        )
        .join("");

      return `
        <article class="work-card" data-work-card data-type="${type}" data-work-index="${workIndex}">
          <div class="work-main">
            <img src="${escapeHtml(image.thumb)}" alt="${escapeHtml(image.alt)}" loading="lazy" data-card-image>
            <button class="work-open" type="button" data-open-work aria-label="Открыть ${escapeHtml(work.title)}"></button>
            ${
              work.images.length > 1
                ? `<div class="work-controls" aria-label="Кадры работы">
                    <button class="icon-button" type="button" data-card-prev aria-label="Предыдущий кадр">←</button>
                    <button class="icon-button" type="button" data-card-next aria-label="Следующий кадр">→</button>
                  </div>`
                : ""
            }
          </div>
          <div class="work-meta">
            <span>${escapeHtml(work.title)}</span>
            <span>${work.images.length > 1 ? `${activeIndex + 1}/${work.images.length}` : "1"}</span>
          </div>
          ${work.images.length > 1 ? `<div class="thumb-row">${thumbs}</div>` : ""}
        </article>
      `;
    })
    .join("");

  gallery.dataset.rendered = "true";
  gallery.addEventListener("click", handleGalleryClick);
  observeVisibleElements();
}

function updateCard(type, workIndex) {
  const card = document.querySelector(`[data-work-card][data-type="${type}"][data-work-index="${workIndex}"]`);
  const work = data[type][workIndex];
  if (!card || !work) return;

  const index = activeImageIndex(type, workIndex);
  const image = work.images[index];
  const img = card.querySelector("[data-card-image]");
  const meta = card.querySelector(".work-meta span:last-child");
  const thumbs = [...card.querySelectorAll("[data-card-thumb]")];

  if (img) {
    img.style.opacity = "0";
    window.setTimeout(() => {
      img.src = image.thumb;
      img.alt = image.alt;
      img.style.opacity = "";
    }, 120);
  }

  if (meta) meta.textContent = work.images.length > 1 ? `${index + 1}/${work.images.length}` : "1";
  thumbs.forEach((thumb, thumbIndex) => thumb.classList.toggle("is-active", thumbIndex === index));
}

function handleGalleryClick(event) {
  const card = event.target.closest("[data-work-card]");
  if (!card) return;

  const type = card.dataset.type;
  const workIndex = Number(card.dataset.workIndex);
  const work = data[type][workIndex];
  if (!work) return;

  if (event.target.closest("[data-card-prev]")) {
    setActiveImageIndex(type, workIndex, activeImageIndex(type, workIndex) - 1);
    return;
  }

  if (event.target.closest("[data-card-next]")) {
    setActiveImageIndex(type, workIndex, activeImageIndex(type, workIndex) + 1);
    return;
  }

  const thumb = event.target.closest("[data-card-thumb]");
  if (thumb) {
    setActiveImageIndex(type, workIndex, Number(thumb.dataset.cardThumb));
    return;
  }

  if (event.target.closest("[data-open-work]")) {
    openLightbox(type, workIndex, activeImageIndex(type, workIndex));
  }
}

function openLightbox(type, workIndex, imageIndex) {
  const items = flatten(type);
  const index = items.findIndex((item) => item.workIndex === workIndex && item.imageIndex === imageIndex);
  state.lightbox = {
    open: true,
    type,
    index: Math.max(index, 0),
  };

  document.body.classList.add("is-locked");
  lightbox.hidden = false;
  renderLightbox();
  document.querySelector("[data-lightbox-close]").focus();
}

function closeLightbox() {
  state.lightbox.open = false;
  lightbox.hidden = true;
  document.body.classList.remove("is-locked");
}

function moveLightbox(direction) {
  const items = flatten(state.lightbox.type);
  if (!items.length) return;
  state.lightbox.index = (state.lightbox.index + direction + items.length) % items.length;
  renderLightbox(true);
}

function renderLightbox(animate = false) {
  const items = flatten(state.lightbox.type);
  const current = items[state.lightbox.index];
  if (!current) return;

  if (animate) lightboxImage.classList.add("is-switching");

  window.setTimeout(
    () => {
      lightboxImage.src = current.image.src;
      lightboxImage.alt = current.image.alt;
      lightboxCaption.textContent = `${state.lightbox.type === "tattoo" ? "Тату" : "Артворк"} · ${current.work.title} · ${current.imageIndex + 1}/${current.work.images.length} · ${state.lightbox.index + 1}/${items.length}`;

      lightboxThumbs.innerHTML = items
        .map(
          (item, index) => `
            <button type="button" class="${index === state.lightbox.index ? "is-active" : ""}" data-lightbox-thumb="${index}" aria-label="Открыть ${escapeHtml(item.work.title)}, кадр ${item.imageIndex + 1}">
              <img src="${escapeHtml(item.image.thumb)}" alt="" loading="lazy">
            </button>
          `,
        )
        .join("");

      lightboxImage.classList.remove("is-switching");
      const activeThumb = lightboxThumbs.querySelector(".is-active");
      activeThumb?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    },
    animate ? 120 : 0,
  );
}

function initLightbox() {
  document.querySelector("[data-lightbox-close]").addEventListener("click", closeLightbox);
  document.querySelector("[data-lightbox-prev]").addEventListener("click", () => moveLightbox(-1));
  document.querySelector("[data-lightbox-next]").addEventListener("click", () => moveLightbox(1));

  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();

    const thumb = event.target.closest("[data-lightbox-thumb]");
    if (thumb) {
      state.lightbox.index = Number(thumb.dataset.lightboxThumb);
      renderLightbox(true);
    }
  });

  window.addEventListener("keydown", (event) => {
    if (!state.lightbox.open) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") moveLightbox(-1);
    if (event.key === "ArrowRight") moveLightbox(1);
  });

  let touchStartX = 0;
  lightbox.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0]?.clientX || 0;
  });
  lightbox.addEventListener("touchend", (event) => {
    const delta = (event.changedTouches[0]?.clientX || 0) - touchStartX;
    if (Math.abs(delta) > 48) moveLightbox(delta > 0 ? -1 : 1);
  });
}

function observeVisibleElements() {
  document.querySelectorAll(".reveal:not(.is-visible), .work-card:not(.is-visible)").forEach((element) => {
    revealObserver.observe(element);
  });
}

initLightbox();
initRouting();
