(() => {
  'use strict';

  const { BOOKINGS_KEY, read, write, showToast } = window.CitraStore;
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const OPEN_DAYS = new Set([4, 5, 6, 0]); // Thu, Fri, Sat, Sun

  const EXPERIENCES = {
    visit: { label: 'Studio visit', price: 0, perGuest: false },
    pottery: { label: 'Pottery for two', price: 90, perGuest: false },
    styling: { label: 'Styling session', price: 35, perGuest: true }
  };

  /* 1. Live opening status + highlight today */
  const renderOpeningStatus = () => {
    const now = new Date();
    const day = now.getDay();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const isOpenDay = OPEN_DAYS.has(day);
    const isOpenNow = isOpenDay && minutes >= 600 && minutes < 1080; // 10am - 6pm
    const closingSoon = isOpenNow && minutes >= 1020; // 5pm - 6pm

    const badgeEl = $('#openStatusBadge');
    const statusTextEl = $('#openStatusText');
    const nextNoteEl = $('#openNextNote');

    if (isOpenNow) {
      badgeEl.className = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] bg-[#D8ECD9] text-[#28734D]';
      statusTextEl.textContent = 'Open now';
      nextNoteEl.textContent = closingSoon ? 'Closing soon · closes at 6pm' : 'Open today · closes at 6pm';
    } else {
      badgeEl.className = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] bg-[#F4F4F4] text-[#7A746D]';
      statusTextEl.textContent = 'Closed';

      let nextLabel = 'Opens Thursday at 10am';
      if (isOpenDay && minutes < 600) {
        nextLabel = 'Opens today at 10am';
      } else {
        for (let offset = 1; offset <= 7; offset += 1) {
          const checkDay = (day + offset) % 7;
          if (OPEN_DAYS.has(checkDay)) {
            nextLabel = offset === 1 ? 'Opens tomorrow at 10am' : `Opens ${DAY_NAMES[checkDay]} at 10am`;
            break;
          }
        }
      }
      nextNoteEl.textContent = nextLabel;
    }

    $$('#hoursList li').forEach((row) => {
      const labelSpan = row.querySelector('span:first-child');
      const existingPill = labelSpan?.querySelector('.today-pill');
      if (Number(row.dataset.day) === day) {
        row.classList.remove('text-[#7A746D]');
        row.classList.add('text-ink', 'font-semibold', 'bg-[#FFF6EE]', 'px-2', '-mx-2', 'rounded');
        if (labelSpan && !existingPill) {
          labelSpan.insertAdjacentHTML(
            'beforeend',
            ' <span class="today-pill ml-1.5 bg-[#FFE3D3] text-citrus text-[9px] font-semibold uppercase tracking-[0.14em] px-1.5 py-0.5 rounded-sm">Today</span>'
          );
        }
      } else {
        row.classList.remove('font-semibold', 'bg-[#FFF6EE]', 'px-2', '-mx-2', 'rounded');
        if (existingPill) existingPill.remove();
      }
    });
  };

  renderOpeningStatus();
  setInterval(renderOpeningStatus, 60000);

  /* Form elements */
  const form = $('#bookingForm');
  const nameInput = $('#bookingName');
  const emailInput = $('#bookingEmail');
  const phoneInput = $('#bookingPhone');
  const experienceSelect = $('#bookingExperience');
  const guestsInput = $('#bookingGuests');
  const dateInput = $('#bookingDate');
  const timeSelect = $('#bookingTime');
  const notesInput = $('#bookingNotes');
  const notesCounter = $('#notesCounter');
  const totalEl = $('#bookingTotal');
  const bookingListEl = $('#bookingList');
  const bookingCountBadge = $('#bookingCountBadge');

  const getLocalToday = () => {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().split('T')[0];
  };

  dateInput.min = getLocalToday();

  /* Live total calculation */
  const computeTotal = () => {
    const expKey = experienceSelect.value;
    const exp = EXPERIENCES[expKey];
    if (!exp) return 0;
    const guests = Math.max(0, Number(guestsInput.value) || 0);
    return exp.perGuest ? exp.price * guests : exp.price;
  };

  const updateTotal = () => {
    totalEl.textContent = `$${computeTotal()}`;
  };

  experienceSelect.addEventListener('change', updateTotal);
  guestsInput.addEventListener('input', updateTotal);
  updateTotal();

  /* Disable past time slots when today is selected */
  const syncTimeAvailability = () => {
    const chosenDate = dateInput.value;
    const todayStr = getLocalToday();
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    $$('option[value]', timeSelect).forEach((option) => {
      if (!option.value) return;
      if (chosenDate === todayStr) {
        const [hr, min] = option.value.split(':').map(Number);
        const slotMinutes = hr * 60 + min;
        option.disabled = slotMinutes <= currentMinutes;
      } else {
        option.disabled = false;
      }
    });

    if (timeSelect.selectedOptions[0]?.disabled) {
      timeSelect.value = '';
    }
  };

  dateInput.addEventListener('change', syncTimeAvailability);
  syncTimeAvailability();

  /* 300-character message counter */
  notesInput.addEventListener('input', () => {
    notesCounter.textContent = `${notesInput.value.length} / 300`;
  });

  /* Sync active experience card styling */
  const syncExperienceCards = () => {
    const selected = experienceSelect.value;
    $$('.experience-card').forEach((card) => {
      const isSelected = card.dataset.experience === selected;
      card.classList.toggle('border-citrus', isSelected);
      card.classList.toggle('bg-[#FFFEFC]', isSelected);
      card.classList.toggle('shadow-sm', isSelected);
      card.classList.toggle('border-[#ECECEC]', !isSelected);
      card.classList.toggle('bg-white', !isSelected);
    });
  };

  experienceSelect.addEventListener('change', syncExperienceCards);

  /* 2. Experience cards prefill form & scroll smoothly */
  $$('.experience-card').forEach((card) => {
    card.addEventListener('click', () => {
      const exp = card.dataset.experience;
      experienceSelect.value = exp;
      if (exp === 'pottery') {
        guestsInput.value = '2';
      } else if (!guestsInput.value || Number(guestsInput.value) < 1) {
        guestsInput.value = '1';
      }
      ['experience', 'guests'].forEach((field) => {
        fieldElements[field].classList.remove('border-[#b42318]');
        fieldElements[field].classList.add('border-[#DDDDDD]');
        const err = $(`[data-error="${field}"]`);
        if (err) err.textContent = '';
      });
      syncExperienceCards();
      updateTotal();
      $('#book').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* 3. Form validation & red error borders */
  const fieldElements = {
    name: nameInput,
    email: emailInput,
    phone: phoneInput,
    experience: experienceSelect,
    guests: guestsInput,
    date: dateInput,
    time: timeSelect
  };

  const clearErrors = () => {
    Object.values(fieldElements).forEach((el) => {
      el.classList.remove('border-[#b42318]');
      el.classList.add('border-[#DDDDDD]');
    });
    $$('[data-error]').forEach((el) => {
      el.textContent = '';
    });
  };

  const setError = (field, message) => {
    const input = fieldElements[field];
    const errorEl = $(`[data-error="${field}"]`);
    if (input) {
      input.classList.remove('border-[#DDDDDD]');
      input.classList.add('border-[#b42318]');
    }
    if (errorEl) errorEl.textContent = message;
  };

  Object.entries(fieldElements).forEach(([field, el]) => {
    const clearSingle = () => {
      el.classList.remove('border-[#b42318]');
      el.classList.add('border-[#DDDDDD]');
      const err = $(`[data-error="${field}"]`);
      if (err) err.textContent = '';
    };
    el.addEventListener('input', clearSingle);
    el.addEventListener('change', clearSingle);
  });

  const formatDisplayDate = (isoDate) => {
    const [year, month, day] = isoDate.split('-').map(Number);
    const dt = new Date(year, month - 1, day);
    return dt.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTimeLabel = (timeVal) => {
    const [hr] = timeVal.split(':').map(Number);
    if (hr === 12) return '12pm';
    return hr > 12 ? `${hr - 12}pm` : `${hr}am`;
  };

  const validateBooking = () => {
    clearErrors();
    let isValid = true;

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const experience = experienceSelect.value;
    const guestsRaw = guestsInput.value.trim();
    const guests = Number(guestsRaw);
    const date = dateInput.value;
    const time = timeSelect.value;
    const notes = notesInput.value.trim();
    const todayStr = getLocalToday();

    const letterCount = (name.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length;
    if (letterCount < 2 || !/^[A-Za-zÀ-ÖØ-öø-ÿ\s'-]+$/.test(name)) {
      setError('name', 'Name must contain at least 2 letters.');
      isValid = false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('email', "That email address doesn't look right.");
      isValid = false;
    }

    if (phone) {
      const digitsOnly = phone.replace(/[\s()+-]/g, '');
      if (!/^\d{9,15}$/.test(digitsOnly) || !/^[+\d\s()-]+$/.test(phone)) {
        setError('phone', 'Phone must contain 9 to 15 digits.');
        isValid = false;
      }
    }

    if (!experience || !EXPERIENCES[experience]) {
      setError('experience', 'Please choose an experience.');
      isValid = false;
    }

    if (!Number.isInteger(guests) || guests < 1 || guests > 6) {
      setError('guests', 'Enter between 1 and 6 guests.');
      isValid = false;
    } else if (experience === 'pottery' && guests !== 2) {
      setError('guests', 'Pottery sessions are for exactly 2 people.');
      isValid = false;
    }

    if (!date) {
      setError('date', 'Please choose a date.');
      isValid = false;
    } else if (date < todayStr) {
      setError('date', 'Date cannot be in the past.');
      isValid = false;
    } else {
      const [y, m, d] = date.split('-').map(Number);
      const weekday = new Date(y, m - 1, d).getDay();
      if (!OPEN_DAYS.has(weekday)) {
        setError('date', `We're closed on ${DAY_NAMES[weekday]}s — choose Thu to Sun.`);
        isValid = false;
      }
    }

    if (!time) {
      setError('time', 'Please pick a time.');
      isValid = false;
    } else if (date === todayStr) {
      const [hr, min] = time.split(':').map(Number);
      const now = new Date();
      if (hr * 60 + min <= now.getHours() * 60 + now.getMinutes()) {
        setError('time', 'Please pick an upcoming time today.');
        isValid = false;
      }
    }

    const existing = read(BOOKINGS_KEY, []);
    if (date && existing.some((entry) => entry.date === date)) {
      setError('date', 'You already have a booking on that date.');
      isValid = false;
    }

    if (!isValid) return null;

    return {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name,
      email,
      phone,
      experience,
      experienceLabel: EXPERIENCES[experience].label,
      guests,
      date,
      time,
      notes,
      total: computeTotal()
    };
  };

  /* 4. Render saved bookings (sorted by date) */
  const renderBookings = () => {
    const bookings = read(BOOKINGS_KEY, [])
      .filter((entry) => entry && typeof entry.date === 'string' && typeof entry.time === 'string')
      .sort((a, b) => (a.date === b.date ? a.time.localeCompare(b.time) : a.date.localeCompare(b.date)));
    const bookingsSprig = $('#bookingsSprig');
    bookingCountBadge.textContent = String(bookings.length);

    if (!bookings.length) {
      if (bookingsSprig) {
        bookingsSprig.classList.add('hidden');
        bookingsSprig.classList.remove('flex');
      }
      bookingListEl.innerHTML = `
        <div class="py-10 text-center">
          <p class="text-xs font-semibold text-ink">No bookings yet</p>
          <p class="text-[11px] text-[#7A746D] mt-1">Pick an open time to get started.</p>
          <svg class="w-10 h-16 mx-auto mt-6 text-citrus opacity-65" viewBox="0 0 60 100" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M30 92V14" />
            <path d="M30 58C18 52 14 40 20 32C28 34 30 46 30 58Z" />
            <path d="M30 44C42 38 46 26 40 18C32 20 30 32 30 44Z" />
            <path d="M30 74C20 70 16 60 22 54C28 56 30 66 30 74Z" />
          </svg>
        </div>`;
      return;
    }

    if (bookingsSprig) {
      bookingsSprig.classList.remove('hidden');
      bookingsSprig.classList.add('flex');
    }

    bookingListEl.innerHTML = bookings
      .map((booking) => {
        const expLabel = booking.experienceLabel || EXPERIENCES[booking.experience]?.label || booking.experience || 'Studio visit';
        const priceVal = Number(booking.total) || 0;
        const priceLabel = priceVal === 0 ? 'Free' : `$${priceVal}`;
        return `
          <article class="border border-[#F5C8B4] bg-white p-4 rounded-md">
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-citrus">${expLabel}</p>
                <h3 class="font-serif text-base font-semibold uppercase tracking-[0.08em] text-ink mt-1">${formatDisplayDate(booking.date)}</h3>
              </div>
              <span class="bg-citrus text-white text-[10px] font-semibold px-2 py-0.5 rounded-sm">${priceLabel}</span>
            </div>
            <p class="text-xs text-[#7A746D] mt-0.5">
              ${formatTimeLabel(booking.time)} · ${booking.guests} ${booking.guests === 1 ? 'guest' : 'guests'} · ${booking.name}
            </p>
            <button type="button" data-cancel="${booking.id}" class="mt-3 text-[10px] font-medium uppercase tracking-[0.14em] text-[#7A746D] hover:text-citrus transition">
              Cancel booking
            </button>
          </article>`;
      })
      .join('');
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const booking = validateBooking();
    if (!booking) {
      showToast('Please fix the highlighted fields', 'error');
      return;
    }

    const bookings = read(BOOKINGS_KEY, []);
    bookings.push(booking);
    write(BOOKINGS_KEY, bookings);
    renderBookings();

    const firstName = booking.name.split(/\s+/)[0];
    showToast(`See you on ${formatDisplayDate(booking.date)}, ${firstName}!`);

    form.reset();
    guestsInput.value = '1';
    notesCounter.textContent = '0 / 300';
    syncExperienceCards();
    syncTimeAvailability();
    updateTotal();
  });

  bookingListEl.addEventListener('click', (event) => {
    const cancelBtn = event.target.closest('[data-cancel]');
    if (!cancelBtn) return;
    const updated = read(BOOKINGS_KEY, []).filter((entry) => entry.id !== cancelBtn.dataset.cancel);
    write(BOOKINGS_KEY, updated);
    renderBookings();
    showToast('Booking cancelled');
  });

  window.addEventListener('storage', (event) => {
    if (event.key === BOOKINGS_KEY) renderBookings();
  });

  renderBookings();

  /* 5. FAQ Accordion */
  const faqItems = $$('.faq-item');
  const toggleAllBtn = $('#faqToggleAll');

  const syncAllButtonLabel = () => {
    const allOpen = faqItems.every((item) => item.querySelector('.faq-question').getAttribute('aria-expanded') === 'true');
    toggleAllBtn.textContent = allOpen ? 'Close all' : 'Open all';
  };

  faqItems.forEach((item) => {
    const questionBtn = item.querySelector('.faq-question');
    const answerEl = item.querySelector('.faq-answer');
    const iconEl = item.querySelector('.faq-icon');

    questionBtn.addEventListener('click', () => {
      const willOpen = questionBtn.getAttribute('aria-expanded') !== 'true';
      faqItems.forEach((other) => {
        other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq-answer').hidden = true;
        other.querySelector('.faq-icon').textContent = '+';
      });
      if (willOpen) {
        questionBtn.setAttribute('aria-expanded', 'true');
        answerEl.hidden = false;
        iconEl.textContent = '×';
      }
      syncAllButtonLabel();
    });
  });

  toggleAllBtn.addEventListener('click', () => {
    const openAll = toggleAllBtn.textContent.trim().toLowerCase() === 'open all';
    faqItems.forEach((item) => {
      item.querySelector('.faq-question').setAttribute('aria-expanded', String(openAll));
      item.querySelector('.faq-answer').hidden = !openAll;
      item.querySelector('.faq-icon').textContent = openAll ? '×' : '+';
    });
    toggleAllBtn.textContent = openAll ? 'Close all' : 'Open all';
  });
})();
