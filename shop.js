(() => {
  'use strict';

  const {
    PRODUCTS,
    WISHLIST_KEY,
    read,
    write,
    renderArtMarkup,
    addToBag,
    showToast,
    formatMoney
  } = window.CitraStore;

  const $ = (selector, scope = document) => scope.querySelector(selector);

  const CATEGORIES = [
    { key: 'all', label: 'All' },
    { key: 'vases', label: 'Vases' },
    { key: 'tableware', label: 'Tableware' },
    { key: 'candles', label: 'Candles' },
    { key: 'botanicals', label: 'Botanicals' },
    { key: 'sets', label: 'Sets' }
  ];

  const sanitizeWishlist = (ids) =>
    [...new Set(ids.filter((id) => typeof id === 'string' && PRODUCTS.some((p) => p.id === id)))];

  let activeCategory = 'all';
  let wishlist = sanitizeWishlist(read(WISHLIST_KEY, []));

  const searchInput = $('#productSearch');
  const sortSelect = $('#productSort');
  const maxPriceSlider = $('#maxPrice');
  const maxPriceValue = $('#maxPriceValue');
  const wishlistCheckbox = $('#wishlistOnly');
  const wishlistCountEl = $('#wishlistCount');
  const resultCountEl = $('#resultCount');
  const gridEl = $('#productGrid');
  const emptyStateEl = $('#emptyState');
  const categoryButtonsEl = $('#categoryButtons');

  /* Escape regex characters & highlight matching search text */
  const escapeHtml = (text) =>
    text.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const highlightMatch = (text, query) => {
    if (!query) return escapeHtml(text);
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedQuery})`, 'gi');
    return text
      .split(regex)
      .map((part, index) => (index % 2 === 1 ? `<mark class="search-mark">${escapeHtml(part)}</mark>` : escapeHtml(part)))
      .join('');
  };

  /* Category buttons with item counts */
  const renderCategoryButtons = () => {
    categoryButtonsEl.innerHTML = CATEGORIES.map((cat) => {
      const count =
        cat.key === 'all'
          ? PRODUCTS.length
          : PRODUCTS.filter((p) => p.category === cat.key).length;
      const isActive = activeCategory === cat.key;
      const classes = isActive
        ? 'bg-citrus border-citrus text-white'
        : 'bg-white border-[#ECECEC] text-[#7A746D] hover:border-citrus hover:text-ink';
      return `
        <button type="button" data-category="${cat.key}" class="border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition ${classes}">
          ${cat.label} <span class="opacity-75 ml-1">${count}</span>
        </button>`;
    }).join('');
  };

  const updateWishlistBadge = () => {
    if (wishlistCountEl) wishlistCountEl.textContent = String(wishlist.length);
  };

  const getFilteredProducts = () => {
    const query = searchInput.value.trim().toLowerCase();
    const maxPrice = Number(maxPriceSlider.value);
    const onlySaved = wishlistCheckbox.checked;
    const sortBy = sortSelect.value;

    const filtered = PRODUCTS.filter((product) => {
      const matchesCategory = activeCategory === 'all' || product.category === activeCategory;
      const matchesPrice = product.price <= maxPrice;
      const matchesWishlist = !onlySaved || wishlist.includes(product.id);
      const haystack = `${product.name} ${product.description} ${product.categoryLabel} ${product.material}`.toLowerCase();
      const matchesSearch = !query || haystack.includes(query);
      return matchesCategory && matchesPrice && matchesWishlist && matchesSearch;
    });

    const sorted = [...filtered];
    if (sortBy === 'price-low') sorted.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-high') sorted.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));

    return { items: sorted, rawQuery: searchInput.value.trim() };
  };

  const renderProducts = () => {
    updateWishlistBadge();
    const { items, rawQuery } = getFilteredProducts();
    resultCountEl.textContent = `${items.length} of ${PRODUCTS.length} pieces`;

    if (!items.length) {
      gridEl.innerHTML = '';
      emptyStateEl.hidden = false;
      return;
    }

    emptyStateEl.hidden = true;
    gridEl.innerHTML = items
      .map((product) => {
        const isSaved = wishlist.includes(product.id);
        const badgeHtml = product.badge
          ? `<span class="absolute top-3 left-3 bg-white px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#7A746D]">${product.badge}</span>`
          : '';
        const heartClasses = isSaved
          ? 'bg-citrus border-citrus text-white'
          : 'bg-white border-[#ECECEC] text-[#7A746D] hover:text-citrus';
        return `
          <article class="border border-[#ECECEC] bg-white flex flex-col transition duration-200 hover:-translate-y-1 hover:shadow-lg" data-product-id="${product.id}">
            <div class="relative h-52 bg-mist flex items-center justify-center overflow-hidden">
              ${badgeHtml}
              <button type="button" data-wishlist="${product.id}" class="absolute top-3 right-3 z-10 w-8 h-8 rounded-full border flex items-center justify-center text-sm transition ${heartClasses}" aria-label="${isSaved ? 'Remove' : 'Save'} ${product.name} ${isSaved ? 'from' : 'to'} wishlist" aria-pressed="${isSaved}">
                ${isSaved ? '♥' : '♡'}
              </button>
              <button type="button" data-view="${product.id}" class="w-full h-full flex items-center justify-center focus:outline-none" aria-label="Quick view ${product.name}">
                ${renderArtMarkup(product.art)}
              </button>
            </div>

            <div class="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between text-[10px] uppercase tracking-[0.14em]">
                  <span class="text-[#7A746D]">${product.categoryLabel}</span>
                  <span class="font-semibold text-citrus">★ ${product.rating.toFixed(1)}</span>
                </div>
                <h2 class="font-serif text-base font-semibold uppercase tracking-[0.08em] text-ink mt-1.5">
                  ${highlightMatch(product.name, rawQuery)}
                </h2>
                <p class="text-xs text-[#7A746D] mt-1 leading-relaxed">
                  ${highlightMatch(product.description, rawQuery)}
                </p>
              </div>

              <div class="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-[#F4F4F4]">
                <strong class="font-serif text-lg font-semibold text-citrus">${formatMoney(product.price)}</strong>
                <div class="flex items-center gap-2">
                  <button type="button" data-view="${product.id}" class="bg-[#FFE3D3] hover:bg-[#FFD2B8] text-citrus text-[10px] font-semibold uppercase tracking-[0.14em] px-3 py-1.5 transition">
                    View
                  </button>
                  <button type="button" data-add="${product.id}" class="bg-citrus hover:bg-[#d96d0e] text-white text-[10px] font-semibold uppercase tracking-[0.14em] px-3 py-1.5 transition">
                    Add
                  </button>
                </div>
              </div>
            </div>
          </article>`;
      })
      .join('');
  };

  /* Toggle wishlist state */
  const toggleWishlist = (productId) => {
    const product = PRODUCTS.find((item) => item.id === productId);
    if (!product) return;
    const exists = wishlist.includes(productId);
    wishlist = exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
    write(WISHLIST_KEY, wishlist);
    showToast(exists ? `Removed ${product.name} from wishlist` : `Saved ${product.name} to wishlist`);
    renderProducts();
  };

  /* Quick-View Modal */
  const quickModal = $('#quickModal');
  const quickBackdrop = $('#quickBackdrop');
  const quickContent = $('#quickContent');
  let activeModalId = null;

  const closeModal = () => {
    if (quickModal.hidden) return;
    quickModal.hidden = true;
    quickModal.setAttribute('aria-hidden', 'true');
    quickBackdrop.hidden = true;
    document.body.classList.remove('overflow-hidden');
    activeModalId = null;
  };

  const openModal = (productId) => {
    const product = PRODUCTS.find((item) => item.id === productId);
    if (!product) return;
    activeModalId = product.id;
    let quantity = 1;
    const isSaved = wishlist.includes(product.id);

    quickContent.innerHTML = `
      <div class="bg-mist min-h-[260px] sm:min-h-[340px] flex items-center justify-center rounded-sm p-6">
        ${renderArtMarkup(product.art, 'scale-125')}
      </div>
      <div class="flex flex-col justify-between py-2">
        <div>
          <div class="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] pr-8">
            <span class="text-citrus font-medium">${product.categoryLabel}</span>
            <span class="font-semibold text-citrus">★ ${product.rating.toFixed(1)}</span>
          </div>
          <h2 id="quickTitle" class="font-serif text-2xl font-semibold uppercase tracking-[0.1em] text-ink mt-1.5">
            ${product.name}
          </h2>
          <strong class="block font-serif text-2xl font-semibold text-citrus mt-1">${formatMoney(product.price)}</strong>
          <p class="text-xs sm:text-sm text-[#7A746D] mt-3 leading-relaxed">${product.description}</p>

          <div class="grid grid-cols-2 gap-3 mt-5">
            <div class="border border-[#ECECEC] bg-[#FAF9F7] px-3 py-2.5">
              <span class="block text-[9px] uppercase tracking-[0.16em] text-[#7A746D]">Size</span>
              <strong class="text-xs font-medium text-ink">${product.size}</strong>
            </div>
            <div class="border border-[#ECECEC] bg-[#FAF9F7] px-3 py-2.5">
              <span class="block text-[9px] uppercase tracking-[0.16em] text-[#7A746D]">Material</span>
              <strong class="text-xs font-medium text-ink">${product.material}</strong>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3 mt-6 pt-4 border-t border-[#ECECEC]">
          <div class="inline-flex items-center border border-[#ECECEC]">
            <button type="button" id="quickDecrease" class="w-9 h-10 text-sm hover:bg-mist transition" aria-label="Decrease quantity">−</button>
            <span id="quickQty" class="w-9 text-center text-xs font-semibold">1</span>
            <button type="button" id="quickIncrease" class="w-9 h-10 text-sm hover:bg-mist transition" aria-label="Increase quantity">+</button>
          </div>

          <button type="button" id="quickAddBtn" class="flex-1 bg-citrus hover:bg-[#d96d0e] text-white text-[11px] font-semibold uppercase tracking-[0.16em] px-5 h-10 transition">
            Add — ${formatMoney(product.price)}
          </button>

          <button type="button" id="quickWishlistBtn" class="w-10 h-10 border flex items-center justify-center text-base transition ${
            isSaved ? 'bg-citrus border-citrus text-white' : 'border-[#ECECEC] text-[#7A746D] hover:border-citrus hover:text-citrus'
          }" aria-label="Toggle wishlist" aria-pressed="${isSaved}">
            ${isSaved ? '♥' : '♡'}
          </button>
        </div>
      </div>`;

    const qtyEl = $('#quickQty', quickContent);
    const addBtn = $('#quickAddBtn', quickContent);
    const wishBtn = $('#quickWishlistBtn', quickContent);

    const syncTotal = () => {
      qtyEl.textContent = String(quantity);
      addBtn.textContent = `Add — ${formatMoney(product.price * quantity)}`;
    };

    $('#quickDecrease', quickContent).addEventListener('click', () => {
      quantity = Math.max(1, quantity - 1);
      syncTotal();
    });
    $('#quickIncrease', quickContent).addEventListener('click', () => {
      quantity = Math.min(10, quantity + 1);
      syncTotal();
    });
    addBtn.addEventListener('click', () => {
      addToBag(product.id, quantity);
      closeModal();
    });
    wishBtn.addEventListener('click', () => {
      toggleWishlist(product.id);
      const savedNow = wishlist.includes(product.id);
      wishBtn.textContent = savedNow ? '♥' : '♡';
      wishBtn.setAttribute('aria-pressed', String(savedNow));
      wishBtn.className = `w-10 h-10 border flex items-center justify-center text-base transition ${
        savedNow ? 'bg-citrus border-citrus text-white' : 'border-[#ECECEC] text-[#7A746D] hover:border-citrus hover:text-citrus'
      }`;
    });

    quickModal.hidden = false;
    quickModal.setAttribute('aria-hidden', 'false');
    quickBackdrop.hidden = false;
    document.body.classList.add('overflow-hidden');
  };

  /* Event bindings */
  categoryButtonsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    activeCategory = btn.dataset.category;
    renderCategoryButtons();
    renderProducts();
  });

  ['input', 'change'].forEach((evt) => {
    searchInput.addEventListener(evt, renderProducts);
    sortSelect.addEventListener(evt, renderProducts);
  });

  wishlistCheckbox.addEventListener('change', renderProducts);

  maxPriceSlider.addEventListener('input', () => {
    maxPriceValue.textContent = `$${maxPriceSlider.value}`;
    renderProducts();
  });

  $('#clearFiltersBtn').addEventListener('click', () => {
    activeCategory = 'all';
    searchInput.value = '';
    sortSelect.value = 'featured';
    maxPriceSlider.value = '100';
    maxPriceValue.textContent = '$100';
    wishlistCheckbox.checked = false;
    renderCategoryButtons();
    renderProducts();
  });

  gridEl.addEventListener('click', (event) => {
    const wishBtn = event.target.closest('[data-wishlist]');
    if (wishBtn) {
      toggleWishlist(wishBtn.dataset.wishlist);
      return;
    }
    const addBtn = event.target.closest('[data-add]');
    if (addBtn) {
      addToBag(addBtn.dataset.add, 1);
      return;
    }
    const viewBtn = event.target.closest('[data-view]');
    if (viewBtn) {
      openModal(viewBtn.dataset.view);
    }
  });

  $('#modalClose').addEventListener('click', closeModal);
  quickBackdrop.addEventListener('click', closeModal);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeModalId) {
      closeModal();
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === WISHLIST_KEY) {
      wishlist = sanitizeWishlist(read(WISHLIST_KEY, []));
      renderProducts();
      if (activeModalId) {
        const wishBtn = $('#quickWishlistBtn', quickContent);
        if (wishBtn) {
          const savedNow = wishlist.includes(activeModalId);
          wishBtn.textContent = savedNow ? '♥' : '♡';
          wishBtn.setAttribute('aria-pressed', String(savedNow));
          wishBtn.className = `w-10 h-10 border flex items-center justify-center text-base transition ${
            savedNow ? 'bg-citrus border-citrus text-white' : 'border-[#ECECEC] text-[#7A746D] hover:border-citrus hover:text-citrus'
          }`;
        }
      }
    }
  });

  /* Read URL params (?cat= and ?product=) */
  const params = new URLSearchParams(window.location.search);
  const catParam = params.get('cat')?.toLowerCase();
  if (catParam && CATEGORIES.some((c) => c.key === catParam)) {
    activeCategory = catParam;
  }

  renderCategoryButtons();
  renderProducts();

  const productParam = params.get('product');
  if (productParam) {
    openModal(productParam);
  }

  window.CitraStore.ready.then(() => {
    wishlist = sanitizeWishlist(read(WISHLIST_KEY, []));
    renderCategoryButtons();
    renderProducts();
  });
})();
