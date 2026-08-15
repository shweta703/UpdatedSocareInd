/**
 * SOCARE IND – Website Interactions
 * Includes: Navbar scroll effects, Mobile Menu, Reveal Animations,
 * Animated Counters, FAQ Accordion, Donation Logic, and Contact Form.
 */
(function () {
  'use strict';

  /* ── Navbar & Scroll Behavior ─────────────────────────── */
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  const backTop = document.getElementById('backTop');

  if (navbar) {
    window.addEventListener('scroll', () => {
      // Add background shadow on scroll
      navbar.classList.toggle('scrolled', window.scrollY > 30);
      // Show/hide back-to-top button
      if (backTop) backTop.classList.toggle('show', window.scrollY > 300);
    });
  }

  /* ── Mobile Navigation ────────────────────────────────── */
  if (hamburger && mobileNav) {
    const setMenuOpen = (open) => {
      hamburger.classList.toggle('open', open);
      mobileNav.classList.toggle('open', open);
      document.body.classList.toggle('nav-open', open);
      hamburger.setAttribute('aria-expanded', String(open));
      if (open) {
        mobileNav.removeAttribute('hidden');
      } else {
        // Allow CSS exit animation before hiding from a11y tree
        window.setTimeout(() => {
          if (!mobileNav.classList.contains('open')) {
            mobileNav.setAttribute('hidden', '');
          }
        }, 280);
      }
    };

    const toggleMenu = () => setMenuOpen(!hamburger.classList.contains('open'));

    hamburger.addEventListener('click', toggleMenu);

    mobileNav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && hamburger.classList.contains('open')) {
        setMenuOpen(false);
        hamburger.focus();
      }
    });
  }

  /* ── Back to Top Smooth Scroll ────────────────────────── */
  if (backTop) {
    backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* ── Intersection Observer for Reveal Animations ─────────── */
  // Used for .reveal, .reveal-l, .reveal-r, and staggered .sc elements
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      
      // Handle staggered group animations for cards (.sc)
      if (el.classList.contains('sc')) {
        const group = [...el.parentElement.querySelectorAll('.sc')];
        group.forEach((s, i) => setTimeout(() => s.classList.add('in'), i * 80));
        revealObserver.unobserve(el);
      } else {
        el.classList.add('in');
        revealObserver.unobserve(el);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal, .reveal-l, .reveal-r').forEach(el => revealObserver.observe(el));
  document.querySelectorAll('.sc').forEach(el => {
    // Only observe the first element in each staggered group
    if (el === el.parentElement.querySelector('.sc')) revealObserver.observe(el);
  });

  /* ── Animated Counters ────────────────────────────────── */
  const counters = document.querySelectorAll('[data-target]');
  if (counters.length) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          animateCount(e.target);
          counterObserver.unobserve(e.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(el => counterObserver.observe(el));
  }

  /**
   * Animates a number from 0 to its data-target value
   * @param {HTMLElement} el - The element containing the counter data
   */
  function animateCount(el) {
    const target = +el.dataset.target;
    const suffix = el.dataset.suffix || '';
    const divisor = +(el.dataset.divisor || 1);
    const decimals = +(el.dataset.decimals || 0);
    const duration = 1500;
    const fps = 60;
    const steps = duration / (1000 / fps);
    let i = 0;
    
    const tick = setInterval(() => {
      i++;
      const val = (target / steps) * i / divisor;
      el.textContent = (decimals ? val.toFixed(decimals) : Math.floor(val)) + suffix;
      if (i >= steps) { 
        clearInterval(tick); 
        el.textContent = (target / divisor) + suffix; 
      }
    }, 1000 / fps);
  }

  /* ── Donation Logic ──────────────────────────────────── */

  // Global functions for donation interaction (used by onclick in HTML)
  window.selectAmount = function(amt) {
    const customInput = document.getElementById('customAmount');
    if (customInput) customInput.value = amt;
    
    // UI Feedback for preset buttons
    document.querySelectorAll('.damount, .dbtn').forEach(btn => {
      btn.classList.remove('selected');
      if (btn.textContent.includes(amt.toLocaleString())) {
        btn.classList.add('selected');
      }
    });
  };

  window.handleDonation = function() {
    const amt = document.getElementById('customAmount')?.value || 0;
    if (amt > 0) {
      alert(`Thank you for choosing to support us with ₹${amt}! You will be redirected to our secure payment gateway.`);
      // In a real scenario, this would redirect to a payment page
    } else {
      alert('Please select or enter a donation amount.');
    }
  };

  // Legacy support for .dbtn elements if any remain
  document.querySelectorAll('.dbtn').forEach(btn => {
    btn.addEventListener('click', () => {
      const amt = btn.dataset.amt;
      if (amt !== undefined) selectAmount(parseInt(amt));
    });
  });

  /* ── Contact Form (Web3Forms) ───────────────────────── */
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  const formError = document.getElementById('formError');

  const SUBJECT_LABELS = {
    volunteer: 'Volunteer Interest',
    donation: 'Donation Inquiry',
    visit: 'Visit Request',
    other: 'Other'
  };

  function showFormError(msg) {
    if (!formError) return;
    formError.textContent = msg;
    formError.style.display = 'block';
  }

  function clearFormError() {
    if (!formError) return;
    formError.textContent = '';
    formError.style.display = 'none';
    contactForm?.querySelectorAll('.form-input-v2.input-error')?.forEach(el => {
      el.classList.remove('input-error');
    });
  }

  function getWeb3FormsAccessKey() {
    const fromInput = document.getElementById('web3formsAccessKey')?.value?.trim();
    if (fromInput) return fromInput;
    const fromConfig = window.SOCARE_CONFIG?.web3formsAccessKey;
    if (typeof fromConfig === 'string' && fromConfig.trim()) return fromConfig.trim();
    return '';
  }

  function validateContact() {
    const nameEl = document.getElementById('name');
    const emailEl = document.getElementById('email');
    const subjectEl = document.getElementById('subject');
    const messageEl = document.getElementById('message');
    const name = (nameEl?.value || '').trim();
    const email = (emailEl?.value || '').trim();
    const subject = (subjectEl?.value || '').trim();
    const message = (messageEl?.value || '').trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    clearFormError();

    if (!name) {
      nameEl?.classList.add('input-error');
      showFormError('Please enter your name.');
      nameEl?.focus();
      return null;
    }
    if (!emailOk) {
      emailEl?.classList.add('input-error');
      showFormError('Please enter a valid email address.');
      emailEl?.focus();
      return null;
    }
    if (!subject || !SUBJECT_LABELS[subject]) {
      subjectEl?.classList.add('input-error');
      showFormError('Please choose a valid subject.');
      subjectEl?.focus();
      return null;
    }
    if (message.length < 10) {
      messageEl?.classList.add('input-error');
      showFormError('Please enter a message of at least 10 characters.');
      messageEl?.focus();
      return null;
    }
    if (message.length > 5000) {
      messageEl?.classList.add('input-error');
      showFormError('Message is too long.');
      messageEl?.focus();
      return null;
    }

    return {
      name,
      email,
      subject,
      subjectLabel: SUBJECT_LABELS[subject],
      message
    };
  }

  /* ── Karnataka Leaflet map ↔ location cards (contact page) ─ */
  const kaBlock = document.querySelector('.ka-locations-block');
  const kaMapEl = document.getElementById('karnataka-map');
  const kaCards = document.querySelectorAll('.ka-loc-card');

  if (kaBlock && kaMapEl && typeof L !== 'undefined') {
    const locations = {
      bangalore: {
        latlng: [13.0073074, 77.520347],
        colorClass: 'ka-leaflet-pin--bangalore',
        popup:
          "<b>Society's Care for Indigent (SoCare Ind)</b><br>" +
          '139, 2nd Main, 2nd Cross, LG Ramanna Layout,<br>' +
          'Laggere, Bangalore – 560058'
      },
      gulbarga: {
        latlng: [17.3337181, 76.8129878],
        colorClass: 'ka-leaflet-pin--gulbarga',
        popup:
          '<b>Gulbarga (Kalaburagi)</b><br>' +
          'GDA Layout, MSK Mill Colony,<br>' +
          'Kalaburagi – 585103, KA, INDIA'
      }
    };

    const markers = {};

    const clearKaActive = () => {
      kaCards.forEach((c) => c.classList.remove('is-active'));
      Object.keys(markers).forEach((key) => {
        markers[key].getElement()?.querySelector('.ka-leaflet-pin')?.classList.remove('is-active');
      });
    };

    const setKaActive = (loc) => {
      if (!loc) return;
      clearKaActive();
      kaBlock.querySelector(`.ka-loc-card[data-loc="${loc}"]`)?.classList.add('is-active');
      markers[loc]?.getElement()?.querySelector('.ka-leaflet-pin')?.classList.add('is-active');
    };

    const map = L.map(kaMapEl, { scrollWheelZoom: false }).setView([15.1, 77.1], 6.5);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const coloredIcon = (colorClass) =>
      L.divIcon({
        className: '',
        html: `<div class="ka-leaflet-pin ${colorClass}"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 26],
        popupAnchor: [0, -26]
      });

    Object.keys(locations).forEach((loc) => {
      const info = locations[loc];
      const marker = L.marker(info.latlng, { icon: coloredIcon(info.colorClass) })
        .addTo(map)
        .bindPopup(info.popup);

      marker.on('click', () => setKaActive(loc));
      marker.on('popupopen', () => setKaActive(loc));
      markers[loc] = marker;
    });

    map.fitBounds(
      L.latLngBounds(Object.values(locations).map((l) => l.latlng)),
      { padding: [50, 50] }
    );

    setTimeout(() => map.invalidateSize(), 120);
    window.addEventListener('resize', () => map.invalidateSize());

    kaCards.forEach((card) => {
      const loc = card.dataset.loc;
      card.addEventListener('mouseenter', () => setKaActive(loc));
      card.addEventListener('focus', () => setKaActive(loc));
      card.addEventListener('click', () => {
        setKaActive(loc);
        markers[loc]?.openPopup();
        map.panTo(locations[loc].latlng, { animate: true });
      });
    });

    kaBlock.addEventListener('mouseleave', (e) => {
      if (!kaBlock.contains(e.relatedTarget)) clearKaActive();
    });

    kaBlock.addEventListener('focusout', (e) => {
      if (!kaBlock.contains(e.relatedTarget)) clearKaActive();
    });
  } else if (kaBlock) {
    const kaPins = document.querySelectorAll('.ka-pin-btn');
    if (kaPins.length && kaCards.length) {
      const clearKaActive = () => {
        kaPins.forEach((p) => p.classList.remove('is-active'));
        kaCards.forEach((c) => c.classList.remove('is-active'));
      };
      const setKaActive = (loc) => {
        if (!loc) return;
        clearKaActive();
        kaBlock.querySelector(`.ka-pin-btn[data-loc="${loc}"]`)?.classList.add('is-active');
        kaBlock.querySelector(`.ka-loc-card[data-loc="${loc}"]`)?.classList.add('is-active');
      };
      kaPins.forEach((pin) => {
        const loc = pin.dataset.loc;
        pin.addEventListener('mouseenter', () => setKaActive(loc));
        pin.addEventListener('focus', () => setKaActive(loc));
        pin.addEventListener('click', () => {
          setKaActive(loc);
          document.getElementById(`ka-loc-${loc}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
      kaCards.forEach((card) => {
        card.addEventListener('mouseenter', () => setKaActive(card.dataset.loc));
      });
    }
  }

  if (contactForm) {
    const submitBtn = document.getElementById('contactSubmitBtn');
    const btnLabel = submitBtn?.querySelector('.btn-submit-text');
    const accessKeyInput = document.getElementById('web3formsAccessKey');
    const configuredKey = getWeb3FormsAccessKey();
    if (accessKeyInput && configuredKey) {
      accessKeyInput.value = configuredKey;
    }

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (formStatus) formStatus.style.display = 'none';

      const payload = validateContact();
      if (!payload) return;

      const accessKey = getWeb3FormsAccessKey();
      if (!accessKey) {
        showFormError('Contact form is not configured. Add your Web3Forms Access Key to .env (WEB3FORMS_ACCESS_KEY).');
        return;
      }

      const botcheck = contactForm.querySelector('[name="botcheck"]');
      if (botcheck?.checked) {
        contactForm.reset();
        if (accessKeyInput) accessKeyInput.value = accessKey;
        if (formStatus) formStatus.style.display = 'block';
        return;
      }

      clearFormError();
      const defaultLabel = btnLabel?.textContent || 'Send Message';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-busy', 'true');
      }
      if (btnLabel) btnLabel.textContent = 'Sending...';

      const body = {
        access_key: accessKey,
        name: payload.name,
        email: payload.email,
        subject: payload.subjectLabel,
        message: payload.message,
        from_name: payload.name
      };

      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(body)
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok || data.success === false) {
          showFormError(data.message || 'Something went wrong. Please try again.');
          return;
        }

        contactForm.reset();
        if (accessKeyInput) accessKeyInput.value = accessKey;
        if (formStatus) {
          formStatus.style.display = 'block';
          formStatus.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } catch {
        showFormError('Something went wrong. Please try again.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.removeAttribute('aria-busy');
        }
        if (btnLabel) btnLabel.textContent = defaultLabel;
      }
    });
  }

  /* ── FAQ Accordion ───────────────────────────────────── */
  const faqs = document.querySelectorAll('.faq-q');
  faqs.forEach(q => {
    q.addEventListener('click', () => {
      const answer = q.nextElementSibling;
      const isOpen = q.classList.contains('open');

      // Close other open FAQ items
      faqs.forEach(otherQ => {
        if (otherQ !== q) {
          otherQ.classList.remove('open');
          if (otherQ.nextElementSibling) otherQ.nextElementSibling.classList.remove('open');
        }
      });

      q.classList.toggle('open', !isOpen);
      if (answer) answer.classList.toggle('open', !isOpen);
    });
  });

})();
