'use strict';

(() => {
    const body = document.body;
    const header = document.querySelector('[data-header]');
    const menu = document.querySelector('[data-mobile-menu]');
    const menuToggle = document.querySelector('[data-menu-toggle]');
    const menuOverlay = document.querySelector('[data-menu-overlay]');
    const navLinks = [...document.querySelectorAll('[data-nav-link]')];
    const sections = [...document.querySelectorAll('[data-section]')];
    const revealElements = [...document.querySelectorAll('[data-reveal]')];
    const backToTop = document.querySelector('[data-back-to-top]');
    const heroVisual = document.querySelector('[data-hero-visual]');
    const parallaxCards = [...document.querySelectorAll('[data-parallax-card]')];
    const yearElements = document.querySelectorAll('[data-current-year]');
    const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    let isMenuOpen = false;
    let previouslyFocusedElement = null;
    let parallaxFrame = null;

    const getFocusableElements = () => {
        if (!menu) return [];

        return [...menu.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
            .filter((element) => !element.hasAttribute('hidden'));
    };

    const openMenu = () => {
        if (!menu || !menuToggle || !menuOverlay || isMenuOpen) return;

        isMenuOpen = true;
        previouslyFocusedElement = document.activeElement;
        menu.classList.add('is-open');
        menuOverlay.classList.add('is-visible');
        body.classList.add('is-menu-open');
        menuToggle.setAttribute('aria-expanded', 'true');
        menuToggle.setAttribute('aria-label', 'Закрыть меню');

        const [firstFocusable] = getFocusableElements();
        window.requestAnimationFrame(() => firstFocusable?.focus());
    };

    const closeMenu = ({ restoreFocus = true } = {}) => {
        if (!menu || !menuToggle || !menuOverlay || !isMenuOpen) return;

        isMenuOpen = false;
        menu.classList.remove('is-open');
        menuOverlay.classList.remove('is-visible');
        body.classList.remove('is-menu-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.setAttribute('aria-label', 'Открыть меню');

        if (restoreFocus && previouslyFocusedElement instanceof HTMLElement) {
            previouslyFocusedElement.focus();
        }
    };

    const toggleMenu = () => {
        if (isMenuOpen) {
            closeMenu();
        } else {
            openMenu();
        }
    };

    menuToggle?.addEventListener('click', toggleMenu);
    menuOverlay?.addEventListener('click', () => closeMenu());

    document.addEventListener('keydown', (event) => {
        if (!isMenuOpen) return;

        if (event.key === 'Escape') {
            closeMenu();
            return;
        }

        if (event.key !== 'Tab') return;

        const focusableElements = getFocusableElements();
        if (!focusableElements.length) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 992 && isMenuOpen) {
            closeMenu({ restoreFocus: false });
        }
    });

    const scrollToTarget = (target) => {
        if (!target) return;

        const headerHeight = header?.offsetHeight ?? 0;
        const targetTop = target.getBoundingClientRect().top + window.scrollY - headerHeight - 12;

        window.scrollTo({
            top: Math.max(0, targetTop),
            behavior: reduceMotionQuery.matches ? 'auto' : 'smooth',
        });
    };

    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (!link) return;

        const hash = link.getAttribute('href');
        if (!hash || hash === '#') return;

        const target = document.querySelector(hash);
        if (!target) return;

        event.preventDefault();
        closeMenu({ restoreFocus: false });
        scrollToTarget(target);
        history.replaceState(null, '', hash);
    });

    const updateHeaderState = () => {
        const isScrolled = window.scrollY > 24;
        header?.classList.toggle('is-scrolled', isScrolled);
        backToTop?.classList.toggle('is-visible', window.scrollY > 700);
    };

    updateHeaderState();
    window.addEventListener('scroll', updateHeaderState, { passive: true });

    backToTop?.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: reduceMotionQuery.matches ? 'auto' : 'smooth',
        });
    });

    const setActiveLink = (sectionId) => {
        navLinks.forEach((link) => {
            const isActive = link.getAttribute('href') === `#${sectionId}`;
            link.classList.toggle('is-active', isActive);

            if (isActive) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    };

    if ('IntersectionObserver' in window && sections.length) {
        const sectionObserver = new IntersectionObserver(
            (entries) => {
                const visibleEntries = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

                if (visibleEntries[0]?.target.id) {
                    setActiveLink(visibleEntries[0].target.id);
                }
            },
            {
                rootMargin: '-22% 0px -62% 0px',
                threshold: [0.05, 0.2, 0.45],
            },
        );

        sections.forEach((section) => sectionObserver.observe(section));
    }

    if (reduceMotionQuery.matches || !('IntersectionObserver' in window)) {
        revealElements.forEach((element) => element.classList.add('is-visible'));
    } else {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                });
            },
            {
                rootMargin: '0px 0px -8% 0px',
                threshold: 0.12,
            },
        );

        revealElements.forEach((element) => revealObserver.observe(element));
    }

    const resetParallax = () => {
        parallaxCards.forEach((card) => {
            card.style.transform = '';
        });
    };

    const handleParallax = (event) => {
        if (!heroVisual || reduceMotionQuery.matches || window.innerWidth < 769) return;

        const bounds = heroVisual.getBoundingClientRect();
        const xRatio = (event.clientX - bounds.left) / bounds.width - 0.5;
        const yRatio = (event.clientY - bounds.top) / bounds.height - 0.5;

        if (parallaxFrame) {
            cancelAnimationFrame(parallaxFrame);
        }

        parallaxFrame = requestAnimationFrame(() => {
            parallaxCards.forEach((card) => {
                const depth = Number(card.dataset.depth || 1);
                const translateX = xRatio * 18 * depth;
                const translateY = yRatio * 18 * depth;
                card.style.transform = `translate3d(${translateX}px, ${translateY}px, 0)`;
            });
        });
    };

    heroVisual?.addEventListener('pointermove', handleParallax);
    heroVisual?.addEventListener('pointerleave', resetParallax);

    reduceMotionQuery.addEventListener?.('change', (event) => {
        if (event.matches) {
            resetParallax();
            revealElements.forEach((element) => element.classList.add('is-visible'));
        }
    });

    const currentYear = String(new Date().getFullYear());
    yearElements.forEach((element) => {
        element.textContent = currentYear;
    });
})();
