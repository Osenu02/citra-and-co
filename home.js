(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /* 1. Time-sensitive greeting */
  const greetingEl = $('#greetingLine');
  if (greetingEl) {
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    greetingEl.textContent = `${greeting} · Autumn edit 2026`;
  }

  /* 2. Finish-colour selector */
  const finishDots = $$('.finish-dot');
  const finishLabel = $('#finishLabel');
  const heroVases = $$('[data-hero-vase]');
  finishDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      finishDots.forEach((btn) => {
        btn.classList.remove('ring-2', 'ring-citrus', 'ring-offset-2', 'ring-offset-[#F0EDE9]');
      });
      dot.classList.add('ring-2', 'ring-citrus', 'ring-offset-2', 'ring-offset-[#F0EDE9]');
      if (finishLabel) finishLabel.textContent = `${dot.dataset.finish} · 3 finishes`;

      const tone = dot.dataset.tone;
      heroVases.forEach((vase) => {
        vase.classList.remove('finish-terracotta', 'finish-peach', 'finish-mist');
        vase.classList.add(`finish-${tone}`);
      });
    });
  });

  /* 3. Animated stat counters on scroll */
  const counters = $$('[data-count]');
  const animateCounter = (el) => {
    if (el.dataset.animated === 'true') return;
    el.dataset.animated = 'true';
    const target = Number(el.dataset.count) || 0;
    const suffix = el.dataset.suffix || '';
    const duration = 900;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if (counters.length) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      counters.forEach((el) => observer.observe(el));
    } else {
      counters.forEach(animateCounter);
    }
  }

  /* 4. Scroll-reveal sections */
  const revealSections = $$('.reveal');
  if (revealSections.length) {
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealSections.forEach((section) => revealObserver.observe(section));
    } else {
      revealSections.forEach((section) => section.classList.add('is-visible'));
    }
  }

  /* 5. Autoplay testimonial slider with arrows, dots & pause on hover */
  const testimonials = [
    {
      quote: '"The peach vase changed the whole mood of our living room. It feels like golden hour all day long."',
      author: '— Amara L., Colombo'
    },
    {
      quote: '"Beautifully wrapped, and the dried orange peel in the box smelled amazing. A gift that felt like a hug."',
      author: '— Nimal P., Galle'
    },
    {
      quote: '"The morning cups hold warmth so gently. Our weekend coffee ritual feels completely unhurried now."',
      author: '— Kavya S., Kandy'
    },
    {
      quote: '"Every ceramic piece carries quiet character — subtle texture, warm tones, and zero visual clutter."',
      author: '— Theo R., Matara'
    }
  ];

  let testimonialIndex = 0;
  let testimonialTimer = null;
  const quoteEl = $('#testimonialQuote');
  const authorEl = $('#testimonialAuthor');
  const dotsWrap = $('#testimonialDots');
  const sliderEl = $('#testimonialSlider');

  const renderTestimonialDots = () => {
    if (!dotsWrap) return;
    dotsWrap.innerHTML = testimonials
      .map(
        (_, index) =>
          `<button type="button" class="h-1 rounded-full transition-all ${
            index === testimonialIndex ? 'w-5 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/75'
          }" data-slide="${index}" aria-label="Show testimonial ${index + 1}"></button>`
      )
      .join('');
  };

  const showTestimonial = (index) => {
    testimonialIndex = (index + testimonials.length) % testimonials.length;
    if (quoteEl) quoteEl.textContent = testimonials[testimonialIndex].quote;
    if (authorEl) authorEl.textContent = testimonials[testimonialIndex].author;
    renderTestimonialDots();
  };

  const startAutoplay = () => {
    clearInterval(testimonialTimer);
    testimonialTimer = setInterval(() => {
      showTestimonial(testimonialIndex + 1);
    }, 4500);
  };

  const stopAutoplay = () => {
    clearInterval(testimonialTimer);
  };

  $('#testimonialPrev')?.addEventListener('click', () => {
    showTestimonial(testimonialIndex - 1);
    startAutoplay();
  });

  $('#testimonialNext')?.addEventListener('click', () => {
    showTestimonial(testimonialIndex + 1);
    startAutoplay();
  });

  dotsWrap?.addEventListener('click', (event) => {
    const dot = event.target.closest('[data-slide]');
    if (!dot) return;
    showTestimonial(Number(dot.dataset.slide));
    startAutoplay();
  });

  sliderEl?.addEventListener('mouseenter', stopAutoplay);
  sliderEl?.addEventListener('mouseleave', startAutoplay);

  showTestimonial(0);
  startAutoplay();

  /* 6. Collection switcher (3 collections -> linked to shop.html?cat=...) */
  const collections = [
    {
      title: 'Small rituals',
      text: 'Tableware, candles and trinket dishes for slow mornings.',
      href: 'shop.html?cat=tableware',
      items: [
        { label: 'Cup', shape: '<span class="block w-4 h-6 bg-[#E5E1DC] rounded-sm"></span>' },
        { label: 'Dish', shape: '<span class="block w-9 h-4 bg-[#F0EEEB] rounded-b-full"></span>' },
        { label: 'Candle', shape: '<span class="block w-5 h-8 rounded-sm bg-gradient-to-b from-[#F3BFA6] to-[#F9D6C4]"></span>' }
      ]
    },
    {
      title: 'Quiet botanicals',
      text: 'Naturally dried stems, pampas grass and sunlit olive branches.',
      href: 'shop.html?cat=botanicals',
      items: [
        { label: 'Pampas', shape: '<span class="block w-3 h-8 bg-[#DFC3A3] rounded-full"></span>' },
        { label: 'Olive', shape: '<span class="block w-5 h-7 bg-[#CAD4BE] rounded-full"></span>' },
        { label: 'Citrus', shape: '<span class="block w-6 h-6 rounded-full bg-[#FFB26B] border-2 border-citrus"></span>' }
      ]
    },
    {
      title: 'Glow & scent',
      text: 'Hand-poured beeswax and neroli candles for late afternoons.',
      href: 'shop.html?cat=candles',
      items: [
        { label: 'Vessel', shape: '<span class="block w-5 h-7 bg-[#F5C8B4] rounded-sm"></span>' },
        { label: 'Tin', shape: '<span class="block w-7 h-4 bg-[#E5A97E] rounded-sm"></span>' },
        { label: 'Set', shape: '<span class="block w-6 h-6 bg-[#ECE9E3] rounded"></span>' }
      ]
    }
  ];

  const colDots = $$('.collection-dot');
  const setCollection = (index) => {
    const data = collections[index];
    if (!data) return;
    $('#collectionTitle').textContent = data.title;
    $('#collectionText').textContent = data.text;
    $('#collectionLink').href = data.href;
    $('#collectionPreviewLink').href = data.href;
    $('#collectionItems').innerHTML = data.items
      .map(
        (item) =>
          `<div class="flex flex-col items-center gap-1.5">${item.shape}<span class="text-[10px] uppercase tracking-[0.16em] text-[#7A746D]">${item.label}</span></div>`
      )
      .join('');

    colDots.forEach((dot, idx) => {
      if (idx === index) {
        dot.classList.add('bg-citrus', 'border-citrus');
        dot.classList.remove('bg-transparent', 'border-[#BBBBBB]');
      } else {
        dot.classList.remove('bg-citrus', 'border-citrus');
        dot.classList.add('bg-transparent', 'border-[#BBBBBB]');
      }
    });
  };

  colDots.forEach((dot) => {
    dot.addEventListener('click', () => setCollection(Number(dot.dataset.index)));
  });

  /* 7. Fresh-orange variety selector */
  const orangeVarieties = [
    {
      name: 'Valencia',
      size: '160px',
      gradient: 'radial-gradient(circle at 35% 30%, #FFB56B 0%, #F58220 52%, #D96408 100%)'
    },
    {
      name: 'Blood orange',
      size: '142px',
      gradient: 'radial-gradient(circle at 35% 30%, #F78D5C 0%, #D94E1F 55%, #8F2212 100%)'
    },
    {
      name: 'Clementine',
      size: '124px',
      gradient: 'radial-gradient(circle at 35% 30%, #FFD07B 0%, #F59A23 58%, #CF6A0B 100%)'
    },
    {
      name: 'Seville',
      size: '172px',
      gradient: 'radial-gradient(circle at 35% 30%, #FFC370 0%, #E87414 55%, #B85004 100%)'
    }
  ];

  let freshIndex = 0;
  const freshShape = $('#freshPickShape');
  const freshNameEl = $('#freshVariety');
  const renderFreshPick = (index) => {
    freshIndex = (index + orangeVarieties.length) % orangeVarieties.length;
    const variety = orangeVarieties[freshIndex];
    if (freshNameEl) freshNameEl.textContent = variety.name;
    if (freshShape) {
      freshShape.style.width = variety.size;
      freshShape.style.height = variety.size;
      freshShape.style.background = variety.gradient;
      freshShape.setAttribute('aria-label', `${variety.name} orange`);
    }
  };

  $('#freshPickPrev')?.addEventListener('click', () => renderFreshPick(freshIndex - 1));
  $('#freshPickNext')?.addEventListener('click', () => renderFreshPick(freshIndex + 1));

  /* 8. Studio pick swatches + Add actions */
  let activeVaseFinish = 'Amber';
  const swatches = $$('.swatch');
  const vaseArt = $('#studioPickVase');
  const pickFinishLabel = $('#studioPickFinish');

  swatches.forEach((swatch) => {
    swatch.addEventListener('click', () => {
      swatches.forEach((btn) => btn.classList.remove('ring-2', 'ring-citrus', 'ring-offset-1'));
      swatch.classList.add('ring-2', 'ring-citrus', 'ring-offset-1');
      activeVaseFinish = swatch.dataset.color;
      if (pickFinishLabel) pickFinishLabel.textContent = activeVaseFinish;
      if (vaseArt) vaseArt.style.background = swatch.dataset.gradient;
    });
  });

  $('#addStudioPickBtn')?.addEventListener('click', () => {
    window.CitraStore.addToBag('amber-bud-vase', 1, activeVaseFinish);
  });

  $('#addBowlBtn')?.addEventListener('click', () => {
    window.CitraStore.addToBag('citrus-fruit-bowl', 1);
  });

  $('#addMorningSetBtn')?.addEventListener('click', () => {
    window.CitraStore.addToBag('morning-set', 1);
  });

  /* 9. Expandable journal tips */
  const readMoreBtn = $('#readMoreToggle');
  const extraTips = $('#extraJournalTips');
  const readTimeEl = $('#journalReadTime');
  readMoreBtn?.addEventListener('click', () => {
    const isExpanding = extraTips.hidden;
    extraTips.hidden = !isExpanding;
    readMoreBtn.setAttribute('aria-expanded', String(isExpanding));
    readMoreBtn.textContent = isExpanding ? 'Show less' : 'Read the journal';
    if (readTimeEl) readTimeEl.textContent = isExpanding ? '07' : '05';
  });

  /* 10. Newsletter validation with duplicate check & shake animation */
  const newsletterForm = $('#newsletterForm');
  const emailInput = $('#newsletterEmail');
  const newsletterMsg = $('#newsletterMessage');

  newsletterForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = emailInput.value.trim();
    const normalized = email.toLowerCase();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    newsletterForm.classList.remove('is-shaking');

    if (!isValid) {
      newsletterMsg.textContent = 'Please enter a valid email address.';
      newsletterMsg.className = 'min-h-[20px] mt-2 text-xs text-[#b42318]';
      void newsletterForm.offsetWidth;
      newsletterForm.classList.add('is-shaking');
      emailInput.focus();
      return;
    }

    const signups = window.CitraStore.read(window.CitraStore.SIGNUPS_KEY, []);
    if (signups.includes(normalized)) {
      newsletterMsg.textContent = 'That email is already on the list.';
      newsletterMsg.className = 'min-h-[20px] mt-2 text-xs text-citrus font-medium';
      return;
    }

    signups.push(normalized);
    window.CitraStore.write(window.CitraStore.SIGNUPS_KEY, signups);
    newsletterMsg.textContent = 'Welcome to the Citra letter — 10% off awaits in your inbox.';
    newsletterMsg.className = 'min-h-[20px] mt-2 text-xs text-[#28734D] font-medium';
    window.CitraStore.showToast('Subscribed to The Citra Letter');
    emailInput.value = '';
  });
})();
