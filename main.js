(() => {
  'use strict';

  const BAG_KEY = 'citraBag';
  const WISHLIST_KEY = 'citraWishlist';
  const BOOKINGS_KEY = 'citraBookings';
  const SIGNUPS_KEY = 'citraSignups';
  const FREE_SHIPPING_THRESHOLD = 80;

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  };

  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors cleanly
    }
  };

  /* Shared 12-item catalog matching the Shop grid and Home picks */
  const PRODUCTS = [
    {
      id: 'amber-bud-vase',
      name: 'Amber Bud Vase',
      category: 'vases',
      categoryLabel: 'Vases',
      price: 48,
      rating: 4.9,
      badge: 'Studio pick',
      size: '14cm × 8cm',
      material: 'Stoneware',
      colour: 'Amber',
      art: 'bud-vase',
      description: 'Hand-glazed stoneware, 14cm. Perfect for a single stem or dried grass.'
    },
    {
      id: 'chalk-moon-vase',
      name: 'Chalk Moon Vase',
      category: 'vases',
      categoryLabel: 'Vases',
      price: 64,
      rating: 4.8,
      badge: 'Bestseller',
      size: '22cm × 22cm',
      material: 'Stoneware',
      colour: 'Chalk',
      art: 'moon-vase',
      description: 'A round, chalky white vessel with a matte mineral glaze. Made for olive branches.'
    },
    {
      id: 'peach-column-vase',
      name: 'Peach Column Vase',
      category: 'vases',
      categoryLabel: 'Vases',
      price: 42,
      rating: 4.6,
      badge: '',
      size: '20cm × 7cm',
      material: 'Peach Clay',
      colour: 'Peach',
      art: 'column-vase',
      description: 'Tall and slender in soft peach clay. Lovely in pairs on a shelf.'
    },
    {
      id: 'citrus-fruit-bowl',
      name: 'Citrus Fruit Bowl',
      category: 'tableware',
      categoryLabel: 'Tableware',
      price: 56,
      rating: 4.9,
      badge: 'New',
      size: '24cm × 10cm',
      material: 'Glazed Ceramic',
      colour: 'Chalk',
      art: 'fruit-bowl',
      description: 'A wide, deep fruit bowl for piles of seasonal fruit on the kitchen table.'
    },
    {
      id: 'morning-cup',
      name: 'Morning Cup',
      category: 'tableware',
      categoryLabel: 'Tableware',
      price: 28,
      rating: 4.8,
      badge: '',
      size: '9cm × 8cm',
      material: 'Stoneware',
      colour: 'Mist',
      art: 'morning-cup',
      description: 'Holds a generous 280ml of tea or coffee. Sweet tones, rich clay outside.'
    },
    {
      id: 'trinket-dish',
      name: 'Trinket Dish',
      category: 'tableware',
      categoryLabel: 'Tableware',
      price: 24,
      rating: 4.7,
      badge: '',
      size: '12cm × 3cm',
      material: 'Peach Clay',
      colour: 'Peach',
      art: 'trinket-dish',
      description: 'A small shallow dish for rings, keys or a slice of something sweet.'
    },
    {
      id: 'golden-hour-candle',
      name: 'Golden Hour Candle',
      category: 'candles',
      categoryLabel: 'Candles',
      price: 34,
      rating: 4.9,
      badge: 'Bestseller',
      size: '10cm × 8cm',
      material: 'Beeswax & Soy',
      colour: 'Amber',
      art: 'candle',
      description: 'Soy wax scented with neroli, bergamot and warm cedar.'
    },
    {
      id: 'orange-peel-tin',
      name: 'Orange Peel Tin',
      category: 'candles',
      categoryLabel: 'Candles',
      price: 26,
      rating: 4.6,
      badge: '',
      size: '7cm × 7cm',
      material: 'Soy Wax Tin',
      colour: 'Orange',
      art: 'tin',
      description: 'A travel-size candle that smells like peeling a fresh orange.'
    },
    {
      id: 'dried-pampas-bundle',
      name: 'Dried Pampas Bundle',
      category: 'botanicals',
      categoryLabel: 'Botanicals',
      price: 32,
      rating: 4.7,
      badge: 'Botanical',
      size: '55cm tall',
      material: 'Dried Grass',
      colour: 'Sand',
      art: 'pampas',
      description: 'Fluffy naturally dried pampas stems that last for years.'
    },
    {
      id: 'olive-stem-bunch',
      name: 'Olive Stem Bunch',
      category: 'botanicals',
      categoryLabel: 'Botanicals',
      price: 28,
      rating: 4.8,
      badge: 'New',
      size: '45cm tall',
      material: 'Preserved Foliage',
      colour: 'Olive',
      art: 'olive',
      description: 'Preserved olive branches with silvery-green leaves.'
    },
    {
      id: 'dried-citrus-garland',
      name: 'Dried Citrus Garland',
      category: 'botanicals',
      categoryLabel: 'Botanicals',
      price: 29,
      rating: 4.7,
      badge: 'Botanical',
      size: '120cm long',
      material: 'Dried Citrus',
      colour: 'Orange',
      art: 'garland',
      description: 'Slices of dried orange strung on cotton twine. Smells like the holidays.'
    },
    {
      id: 'morning-set',
      name: 'Morning Set',
      category: 'sets',
      categoryLabel: 'Sets',
      price: 90,
      rating: 5.0,
      badge: 'Save 15%',
      size: '3-piece set',
      material: 'Mixed Ceramics',
      colour: 'Amber',
      art: 'set',
      description: 'Two morning cups, a trinket dish and a candle — the full slow-morning ritual.'
    }
  ];

  const productMap = Object.fromEntries(PRODUCTS.map((item) => [item.id, item]));

  const syncProductCatalog = (items) => {
    if (!Array.isArray(items) || !items.length) return;
    const valid = items.filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.price === 'number');
    if (!valid.length) return;
    PRODUCTS.splice(0, PRODUCTS.length, ...valid);
    Object.keys(productMap).forEach((key) => { delete productMap[key]; });
    valid.forEach((item) => { productMap[item.id] = item; });
  };

  /* Render clean CSS product illustrations inside Shop, Quick View & Bag */
  const renderArtMarkup = (art, sizeClass = 'scale-100', customTone = '') => {
    const toneStyle = customTone ? ` style="background:${customTone}"` : '';
    switch (art) {
      case 'bud-vase':
        return `
          <div class="relative flex items-center justify-center ${sizeClass}">
            <div class="w-24 h-24 rounded-full bg-[#FCE5D4] flex items-center justify-center">
              <div class="art-bud-vase scale-75"${toneStyle}></div>
            </div>
            <span class="absolute -top-3 right-1 w-0.5 h-10 bg-[#5C724A] rotate-12 rounded"></span>
          </div>`;
      case 'moon-vase':
        return `
          <div class="relative flex items-center justify-center ${sizeClass}">
            <span class="absolute -top-6 -left-3 w-0.5 h-14 bg-[#5D6B4E] -rotate-12 rounded"></span>
            <span class="absolute -top-6 right-0 w-0.5 h-14 bg-[#5D6B4E] rotate-12 rounded"></span>
            <div class="art-moon-vase scale-90"></div>
          </div>`;
      case 'column-vase':
        return `
          <div class="relative flex items-center justify-center ${sizeClass}">
            <span class="absolute -top-7 left-5 w-1.5 h-10 bg-[#D7B38C] -rotate-6 rounded-full"></span>
            <span class="absolute -top-7 right-5 w-1.5 h-10 bg-[#D7B38C] rotate-6 rounded-full"></span>
            <div class="art-column-vase scale-90"></div>
          </div>`;
      case 'fruit-bowl':
        return `
          <div class="relative flex items-end justify-center ${sizeClass}">
            <span class="shape-orange w-7 h-7 absolute -top-4 left-4"></span>
            <span class="shape-orange w-8 h-8 absolute -top-5 left-10"></span>
            <span class="shape-orange w-7 h-7 absolute -top-4 right-4"></span>
            <div class="art-fruit-bowl"></div>
          </div>`;
      case 'morning-cup':
        return `
          <div class="relative flex items-end justify-center gap-3 ${sizeClass}">
            <div class="art-morning-cup"></div>
            <div class="shape-half-slice w-10 h-5"></div>
          </div>`;
      case 'trinket-dish':
        return `
          <div class="relative flex items-end justify-center gap-3 ${sizeClass}">
            <div class="relative">
              <span class="shape-orange w-6 h-6 absolute -top-4 left-1/2 -translate-x-1/2"></span>
              <div class="art-trinket-dish"></div>
            </div>
            <div class="shape-slice w-9 h-9"></div>
          </div>`;
      case 'candle':
        return `
          <div class="relative flex items-end justify-center ${sizeClass}">
            <div class="art-candle"></div>
          </div>`;
      case 'tin':
        return `
          <div class="relative flex items-end justify-center gap-2 ${sizeClass}">
            <div class="art-tin"></div>
            <span class="shape-orange w-7 h-7"></span>
          </div>`;
      case 'pampas':
        return `
          <div class="relative flex items-end justify-center ${sizeClass}">
            <span class="absolute -top-8 left-2 w-2.5 h-14 bg-[#DFC3A3] -rotate-12 rounded-full"></span>
            <span class="absolute -top-10 left-1/2 -translate-x-1/2 w-2.5 h-16 bg-[#D5B28C] rounded-full"></span>
            <span class="absolute -top-8 right-2 w-2.5 h-14 bg-[#DFC3A3] rotate-12 rounded-full"></span>
            <div class="art-pampas"></div>
          </div>`;
      case 'olive':
        return `
          <div class="relative flex items-end justify-center ${sizeClass}">
            <span class="absolute -top-7 left-6 w-1 h-12 bg-[#5A6D49] -rotate-12 rounded"></span>
            <span class="absolute -top-8 right-6 w-1 h-12 bg-[#5A6D49] rotate-12 rounded"></span>
            <div class="art-olive"></div>
          </div>`;
      case 'garland':
        return `
          <div class="relative flex items-center justify-center gap-2 ${sizeClass}">
            <div class="shape-slice w-12 h-12"></div>
            <div class="shape-slice w-12 h-12"></div>
          </div>`;
      case 'set':
      default:
        return `
          <div class="relative flex items-end justify-center gap-2.5 ${sizeClass}">
            <div class="w-8 h-14 rounded bg-white shadow border border-black/5"></div>
            <span class="shape-orange w-7 h-7"></span>
            <div class="shape-slice w-11 h-11"></div>
          </div>`;
    }
  };

  /* Toast notification queue */
  const showToast = (message, tone = 'dark') => {
    let stack = $('#toastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toastStack';
      stack.className = 'fixed bottom-5 left-1/2 -translate-x-1/2 z-[80] flex flex-col gap-2 items-center pointer-events-none px-4 w-full max-w-md';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const toast = document.createElement('div');
    const dotColor = tone === 'error' ? 'bg-red-400' : 'bg-citrus';
    toast.className = 'pointer-events-auto flex items-center gap-2.5 bg-ink text-white text-xs tracking-wide px-4 py-2.5 rounded shadow-lg transition-all duration-300 opacity-0 translate-y-2';
    toast.innerHTML = `<span class="w-2 h-2 rounded-full ${dotColor} shrink-0"></span><span>${message}</span>`;
    stack.appendChild(toast);
    requestAnimationFrame(() => {
      toast.classList.remove('opacity-0', 'translate-y-2');
    });
    setTimeout(() => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  };

  /* Bag state & drawer */
  const sanitizeBag = (entries) =>
    entries
      .filter((item) => item && typeof item.id === 'string' && productMap[item.id] && Number.isInteger(item.quantity) && item.quantity > 0)
      .map((item) => ({
        ...item,
        key: item.key || (item.variant ? `${item.id}::${item.variant}` : item.id)
      }));

  let bag = sanitizeBag(read(BAG_KEY, []));

  const updateBagCount = () => {
    const count = bag.reduce((sum, item) => sum + item.quantity, 0);
    $$('[data-bag-count]').forEach((el) => {
      el.textContent = count;
    });
    const drawerCount = $('#drawerBagCount');
    if (drawerCount) drawerCount.textContent = count;
  };

  const formatMoney = (amount) => {
    return Number.isInteger(amount) ? `$${amount}` : `$${amount.toFixed(2)}`;
  };

  const renderBag = (orderNote = '') => {
    const itemsEl = $('#bagItems');
    const subtotalEl = $('#bagSubtotal');
    const progressEl = $('#shippingProgress');
    const labelEl = $('#shippingProgressLabel');
    const orderEl = $('#checkoutConfirmation');
    updateBagCount();
    if (!itemsEl) return;

    if (orderEl) {
      if (orderNote) {
        orderEl.textContent = orderNote;
        orderEl.hidden = false;
      } else {
        orderEl.hidden = true;
      }
    }

    if (!bag.length) {
      itemsEl.innerHTML = `
        <div class="py-10 text-center text-[#7A746D] text-sm">
          <p>Your bag is currently empty.</p>
          <a href="shop.html" class="inline-block mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-citrus border-b border-citrus pb-0.5">Browse the shop</a>
        </div>`;
    } else {
      itemsEl.innerHTML = bag
        .map((entry) => {
          const product = productMap[entry.id] || entry;
          const variant = entry.variant || product.categoryLabel || product.colour || '';
          const lineTotal = product.price * entry.quantity;
          return `
            <article class="grid grid-cols-[64px_1fr_auto] gap-3.5 py-4 border-b border-[#ECECEC] items-start" data-bag-key="${entry.key}">
              <div class="w-16 h-16 bg-mist rounded flex items-center justify-center overflow-hidden">
                ${renderArtMarkup(product.art || 'bud-vase', 'scale-[0.45]')}
              </div>
              <div class="min-w-0">
                <h3 class="font-serif text-sm font-semibold uppercase tracking-[0.08em] text-ink truncate">${product.name}</h3>
                <p class="text-[10px] uppercase tracking-[0.14em] text-[#7A746D] mt-0.5">${variant}</p>
                <div class="inline-flex items-center gap-2.5 mt-2 border border-[#ECECEC]">
                  <button type="button" data-action="decrease" aria-label="Decrease ${product.name} quantity" class="w-6 h-6 text-xs hover:bg-mist transition">−</button>
                  <span class="text-xs font-medium min-w-[14px] text-center">${entry.quantity}</span>
                  <button type="button" data-action="increase" aria-label="Increase ${product.name} quantity" class="w-6 h-6 text-xs hover:bg-mist transition">+</button>
                </div>
              </div>
              <div class="flex flex-col items-end justify-between h-full">
                <strong class="text-xs font-semibold text-citrus">${formatMoney(lineTotal)}</strong>
                <button type="button" data-action="remove" aria-label="Remove ${product.name}" class="text-[10px] uppercase tracking-[0.12em] text-[#7A746D] hover:text-ink border-b border-transparent hover:border-ink transition">Remove</button>
              </div>
            </article>`;
        })
        .join('');
    }

    const subtotal = bag.reduce((sum, entry) => {
      const product = productMap[entry.id] || entry;
      return sum + product.price * entry.quantity;
    }, 0);

    if (subtotalEl) subtotalEl.textContent = formatMoney(subtotal);
    const pct = Math.min((subtotal / FREE_SHIPPING_THRESHOLD) * 100, 100);
    if (progressEl) progressEl.style.width = `${pct}%`;
    if (labelEl) {
      if (subtotal >= FREE_SHIPPING_THRESHOLD) {
        labelEl.textContent = 'You qualify for free shipping.';
      } else if (subtotal === 0) {
        labelEl.textContent = `Add $${FREE_SHIPPING_THRESHOLD} for free shipping.`;
      } else {
        labelEl.textContent = `${formatMoney(FREE_SHIPPING_THRESHOLD - subtotal)} away from free shipping.`;
      }
    }
  };

  const openDrawer = () => {
    const drawer = $('#bagDrawer');
    const backdrop = $('#drawerBackdrop');
    if (!drawer || !backdrop) return;
    drawer.setAttribute('aria-hidden', 'false');
    drawer.classList.remove('translate-x-full');
    backdrop.hidden = false;
    document.body.classList.add('overflow-hidden');
  };

  const closeDrawer = () => {
    const drawer = $('#bagDrawer');
    const backdrop = $('#drawerBackdrop');
    if (!drawer || !backdrop) return;
    drawer.setAttribute('aria-hidden', 'true');
    drawer.classList.add('translate-x-full');
    backdrop.hidden = true;
    document.body.classList.remove('overflow-hidden');
  };

  const addToBag = (id, quantity = 1, variant = '') => {
    const product = productMap[id];
    if (!product) return;
    const key = variant ? `${id}::${variant}` : id;
    const existing = bag.find((item) => item.key === key);
    if (existing) {
      existing.quantity += quantity;
    } else {
      bag.push({ key, id, quantity, variant });
    }
    write(BAG_KEY, bag);
    renderBag();
    showToast(`Added ${product.name} to your bag`);
  };

  /* Mobile navigation toggle */
  const menuToggle = $('#menuToggle');
  const mobileMenu = $('#mobileMenu');
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.toggle('hidden') === false;
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.textContent = isOpen ? '×' : '☰';
      menuToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    });

    $$('a', mobileMenu).forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.textContent = '☰';
        menuToggle.setAttribute('aria-label', 'Open menu');
      });
    });
  }

  /* Bag drawer listeners */
  $('#bagButton')?.addEventListener('click', openDrawer);
  $('#drawerClose')?.addEventListener('click', closeDrawer);
  $('#continueShoppingBtn')?.addEventListener('click', closeDrawer);
  $('#drawerBackdrop')?.addEventListener('click', closeDrawer);

  $('#bagItems')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    const row = event.target.closest('[data-bag-key]');
    if (!button || !row) return;
    const entry = bag.find((item) => item.key === row.dataset.bagKey);
    if (!entry) return;
    const product = productMap[entry.id] || entry;
    const action = button.dataset.action;

    if (action === 'increase') {
      entry.quantity += 1;
      showToast(`Updated ${product.name} to ${entry.quantity}`);
    } else if (action === 'decrease') {
      entry.quantity -= 1;
      if (entry.quantity <= 0) {
        bag = bag.filter((item) => item.key !== entry.key);
        showToast(`Removed ${product.name} from bag`);
      } else {
        showToast(`Updated ${product.name} to ${entry.quantity}`);
      }
    } else if (action === 'remove') {
      bag = bag.filter((item) => item.key !== entry.key);
      showToast(`Removed ${product.name} from bag`);
    }

    write(BAG_KEY, bag);
    renderBag();
  });

  $('#checkoutButton')?.addEventListener('click', () => {
    if (!bag.length) {
      showToast('Your bag is empty', 'error');
      return;
    }
    const orderNum = `CC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    bag = [];
    write(BAG_KEY, bag);
    renderBag(`Order ${orderNum} confirmed! Thank you for shopping with Citra & Co.`);
    showToast(`Order ${orderNum} placed`);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDrawer();
  });

  window.addEventListener('storage', (event) => {
    if (event.key === BAG_KEY) {
      bag = sanitizeBag(read(BAG_KEY, []));
      renderBag();
    }
  });

  /* Back-to-top button */
  const backToTop = $('#backToTop');
  if (backToTop) {
    const toggleTop = () => {
      if (window.scrollY > 280) {
        backToTop.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-2');
      } else {
        backToTop.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
      }
    };
    window.addEventListener('scroll', toggleTop, { passive: true });
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    toggleTop();
  }

  /* Dynamic footer year */
  const yearEl = $('#footerYear');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const loadCatalog = async () => {
    if (window.location.protocol === 'file:' || typeof fetch !== 'function') return PRODUCTS;
    try {
      const response = await fetch('./products.json');
      if (!response.ok) return PRODUCTS;
      const data = await response.json();
      syncProductCatalog(data);
      bag = sanitizeBag(read(BAG_KEY, []));
      renderBag();
    } catch {
      // Keep inline catalog fallback on offline/network errors
    }
    return PRODUCTS;
  };

  const ready = loadCatalog();

  /* Expose shared store API */
  window.CitraStore = {
    BAG_KEY,
    WISHLIST_KEY,
    BOOKINGS_KEY,
    SIGNUPS_KEY,
    PRODUCTS,
    productMap,
    ready,
    read,
    write,
    renderArtMarkup,
    addToBag,
    openDrawer,
    closeDrawer,
    showToast,
    formatMoney
  };

  renderBag();
})();
