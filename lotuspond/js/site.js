// Shared page behavior: light/dark switch, accessibility panel, mobile nav, footer reveal, pause buttons, tabs, lightboxes.
// Loaded with defer from the shared head, so the DOM is ready when it runs.
(() => {
    const html = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // ~ Theme: the head partial sets data-theme before first paint (saved pick, else the system).
    // Until the visitor picks, it keeps following the system. data-force-theme pins a page (the 404).
    const themeKey = 'lpc-theme';
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const themeSwitches = document.querySelectorAll('[data-theme-switch]');

    const savedTheme = () => {
        try { return localStorage.getItem(themeKey); } catch (e) { return null; }
    };

    // The phone menu's wall switch. tilt runs from 1 (right end up: light) to -1 (left end up: dark).
    // The rocker never moves or resizes; the raised end shows a lip along its edge.
    const rockers = [...document.querySelectorAll('.rocker')];
    let tilt = null;
    let rockerFrame;
    const drawRocker = svg => {
        const w = svg.clientWidth;
        if (!w) return;
        const x0 = 24, x1 = w - 24, top = 9, bottom = 33, center = w / 2, middle = 21;
        const lipLeft = 7 * Math.max(0, -tilt), lipRight = 7 * Math.max(0, tilt);
        const box = (a, b) => `M${a} ${top}H${b}V${bottom}H${a}Z`;
        const set = (el, attrs) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        const part = name => svg.querySelector(`.rocker-${name}`);
        const icon = x => ({ transform: `translate(${x} ${middle}) scale(0.8) translate(-12 -12)` });
        const screws = svg.querySelectorAll('.rocker-screw');
        set(screws[0], { transform: `translate(10 ${middle}) rotate(-35)` });
        set(screws[1], { transform: `translate(${w - 10} ${middle}) rotate(20)` });
        set(part('frame'), { x: x0 - 5, y: top - 5, width: x1 - x0 + 10, height: bottom - top + 10 });
        // The halves overlap a hair so no seam shows between them.
        set(part('sun'), { d: box(x0, center + 0.2) });
        set(part('moon'), { d: box(center, x1) });
        set(part('lip'), { d: tilt > 0 ? box(x1 - lipRight, x1) : box(x0, x0 + lipLeft), 'data-end': tilt > 0 ? 'right' : 'left' });
        set(part('edge'), { d: box(x0, x1) });
        set(part('icon-sun'), icon((x0 + lipLeft + center) / 2));
        set(part('icon-moon'), icon((center + x1 - lipRight) / 2));
    };
    const tipRockers = to => {
        cancelAnimationFrame(rockerFrame);
        const from = tilt ?? to;
        const instant = from === to || reducedMotion.matches || html.dataset.motion === 'reduce';
        const start = performance.now();
        const step = now => {
            const t = instant ? 1 : Math.min(1, Math.max(0, (now - start) / 360));
            const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
            tilt = from + (to - from) * eased;
            rockers.forEach(drawRocker);
            if (t < 1) rockerFrame = requestAnimationFrame(step);
        };
        step(start);
    };

    const syncSwitches = () => {
        const dark = html.dataset.theme === 'dark';
        themeSwitches.forEach(s => s.setAttribute('aria-checked', String(dark)));
        tipRockers(dark ? -1 : 1);
    };

    themeSwitches.forEach(s => s.addEventListener('click', () => {
        if (html.dataset.forceTheme) return;
        const next = html.dataset.theme === 'dark' ? 'light' : 'dark';
        html.dataset.theme = next;
        try { localStorage.setItem(themeKey, next); } catch (e) { /* private mode: pick lasts for this page only */ }
        syncSwitches();
    }));
    systemDark.addEventListener('change', () => {
        if (html.dataset.forceTheme || savedTheme()) return;
        html.dataset.theme = systemDark.matches ? 'dark' : 'light';
        syncSwitches();
    });
    syncSwitches();
    // Its width is only known once the menu opens, and changes with the screen.
    const rockerSize = new ResizeObserver(entries => entries.forEach(e => drawRocker(e.target)));
    rockers.forEach(svg => rockerSize.observe(svg));

    // ~ Accessibility panel (header partial). Settings live in localStorage "lpc-a11y"; the head script
    // applies them before first paint, this keeps the panel and <html> in step when they change.
    const a11yKey = 'lpc-a11y';
    const a11y = document.querySelector('[data-a11y]');
    if (a11y) {
        const a11yBtn = a11y.querySelector('[data-a11y-toggle]');
        const panel = a11y.querySelector('.a11y-panel');
        const textSteps = [0.9, 1, 1.15, 1.3, 1.5];
        const cursorSteps = ['', 'lg', 'xl'];
        const cursorLabels = ['100%', '150%', '200%'];
        const fontCss = { atkinson: 'Atkinson+Hyperlegible:wght@400;700', lexend: 'Lexend:wght@400;700' };
        const dataKeys = ['cv', 'contrast', 'motion', 'font', 'cursor', 'pond'];

        let settings = {};
        try { settings = JSON.parse(localStorage.getItem(a11yKey)) || {}; } catch (e) { /* none saved */ }

        const addStylesheet = (id, href) => {
            if (document.getElementById(id)) return;
            const link = Object.assign(document.createElement('link'), { id, rel: 'stylesheet', href });
            document.head.appendChild(link);
        };
        // The font tiles show "Aa" in each font: fetch just those two letters until one is picked.
        const loadTileFonts = () => addStylesheet('a11y-tile-fonts',
            'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@700&family=Lexend:wght@700&text=Aa&display=swap');

        const apply = () => {
            dataKeys.forEach(k => { if (settings[k]) html.dataset[k] = settings[k]; else delete html.dataset[k]; });
            if (settings.text && settings.text !== 1) html.style.setProperty('--text-scale', settings.text);
            else html.style.removeProperty('--text-scale');
            if (fontCss[settings.font]) addStylesheet(`a11y-font-${settings.font}`, `https://fonts.googleapis.com/css2?family=${fontCss[settings.font]}&display=swap`);
            try { localStorage.setItem(a11yKey, JSON.stringify(settings)); } catch (e) { /* private mode: lasts for this page */ }
            sync();
        };

        const sync = () => {
            const ti = Math.max(0, textSteps.indexOf(settings.text || 1));
            const ci = Math.max(0, cursorSteps.indexOf(settings.cursor || ''));
            a11y.querySelector('[data-a11y-out="text"]').textContent = `${Math.round(textSteps[ti] * 100)}%`;
            a11y.querySelector('[data-a11y-out="cursor"]').textContent = cursorLabels[ci];
            a11y.querySelectorAll('[data-a11y-step]').forEach(b => {
                const i = b.dataset.a11yStep === 'text' ? ti : ci;
                const last = (b.dataset.a11yStep === 'text' ? textSteps : cursorSteps).length - 1;
                b.disabled = b.dataset.dir === '-1' ? i === 0 : i === last;
            });
            a11y.querySelectorAll('input[name="a11y-cv"]').forEach(r => {
                r.checked = r.value === (settings.cv || '');
                if (r.checked) a11y.querySelector('[data-a11y-note]').textContent = r.dataset.note;
            });
            a11y.querySelectorAll('input[name="a11y-font"]').forEach(r => { r.checked = r.value === (settings.font || ''); });
            a11y.querySelectorAll('[data-a11y-toggle-setting]').forEach(b => {
                b.setAttribute('aria-pressed', String(settings[b.dataset.a11yToggleSetting] === b.dataset.on));
            });
        };

        a11y.querySelectorAll('[data-a11y-step]').forEach(b => b.addEventListener('click', () => {
            const dir = Number(b.dataset.dir);
            if (b.dataset.a11yStep === 'text') {
                const i = Math.max(0, textSteps.indexOf(settings.text || 1)) + dir;
                settings.text = textSteps[Math.min(textSteps.length - 1, Math.max(0, i))];
            } else {
                const i = Math.max(0, cursorSteps.indexOf(settings.cursor || '')) + dir;
                settings.cursor = cursorSteps[Math.min(cursorSteps.length - 1, Math.max(0, i))];
            }
            apply();
        }));
        a11y.querySelectorAll('input[name="a11y-cv"]').forEach(r => r.addEventListener('change', () => { settings.cv = r.value; apply(); }));
        a11y.querySelectorAll('input[name="a11y-font"]').forEach(r => r.addEventListener('change', () => { settings.font = r.value; apply(); }));
        a11y.querySelectorAll('[data-a11y-toggle-setting]').forEach(b => b.addEventListener('click', () => {
            const key = b.dataset.a11yToggleSetting;
            settings[key] = settings[key] === b.dataset.on ? '' : b.dataset.on;
            apply();
        }));
        a11y.querySelector('[data-a11y-reset]').addEventListener('click', () => {
            settings = {};
            apply();
        });

        // Wide screens show the panel as a dropdown. Narrow ones open it as a modal sheet, where the browser
        // keeps focus inside and the page behind can't be used.
        const sheetScreen = window.matchMedia('(max-width: 63.99rem)');
        const panelOpen = () => panel.open && !panel.hasAttribute('data-closing');

        const openPanel = () => {
            loadTileFonts();
            panel.removeAttribute('data-closing');
            if (!panel.open) {
                if (sheetScreen.matches) panel.showModal();
                else panel.show();
            }
            a11yBtn.setAttribute('aria-expanded', 'true');
            panel.querySelector('.a11y-close').focus();
        };
        const closePanel = async returnFocus => {
            if (!panelOpen()) return;
            const active = document.activeElement;
            panel.setAttribute('data-closing', '');
            a11yBtn.setAttribute('aria-expanded', 'false');
            await Promise.allSettled(panel.getAnimations().map(a => a.finished));
            if (!panel.hasAttribute('data-closing')) return;
            // close() hands focus back to where it was before opening, which is wrong after a click elsewhere.
            const movedTo = document.activeElement !== active || !panel.contains(active) ? document.activeElement : null;
            panel.close();
            if (returnFocus) a11yBtn.focus();
            else if (movedTo) movedTo.focus({ preventScroll: true });
        };

        a11yBtn.addEventListener('click', () => { if (panelOpen()) closePanel(true); else openPanel(); });
        a11y.querySelector('[data-a11y-close]').addEventListener('click', () => closePanel(true));
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && panel.open) {
                e.preventDefault();
                e.stopImmediatePropagation();
                closePanel(true);
            }
        }, true);
        // Android's back gesture arrives as "cancel" with no key press.
        panel.addEventListener('cancel', e => {
            e.preventDefault();
            closePanel(true);
        });
        panel.addEventListener('close', () => {
            panel.removeAttribute('data-closing');
            a11yBtn.setAttribute('aria-expanded', 'false');
        });
        document.addEventListener('click', e => {
            if (!panelOpen()) return;
            const onBackdrop = e.target === panel && e.clientY < panel.getBoundingClientRect().top;
            if (onBackdrop) closePanel(true);
            else if (!a11y.contains(e.target)) closePanel(false);
        });
        sheetScreen.addEventListener('change', () => { if (panel.open) panel.close(); });

        sync();
    }

    // ~ Mobile nav
    const header = document.querySelector('.site-header');
    const navToggle = document.querySelector('[data-nav-toggle]');
    const desktop = window.matchMedia('(min-width: 64rem)');

    const setNavOpen = open => {
        if (!header || !navToggle) return;
        header.toggleAttribute('data-nav-open', open);
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.querySelector('[data-nav-label]').textContent = open ? 'Close' : 'Menu';
    };

    if (navToggle) {
        navToggle.addEventListener('click', () => setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true'));
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
                setNavOpen(false);
                navToggle.focus();
            }
        });
        header.querySelectorAll('.site-nav a').forEach(a => a.addEventListener('click', () => setNavOpen(false)));
        desktop.addEventListener('change', () => setNavOpen(false));
    }

    // ~ Header height, for patterned page tops that run up behind the floating header (--header-h).
    // An open mobile menu doesn't count, so the page doesn't jump when it opens.
    if (header) {
        const setHeaderHeight = () => {
            if (!header.hasAttribute('data-nav-open')) html.style.setProperty('--header-h', `${header.offsetHeight}px`);
        };
        new ResizeObserver(setHeaderHeight).observe(header);
        setHeaderHeight();
    }

    // ~ Footer: slides up when the visitor reaches the bottom, or tabs into it.
    const footer = document.querySelector('[data-site-footer]');
    if (footer) {
        // Over half the screen tall (phones, bigger text): it joins the page and scrolls with it. Sliding in would
        // mean a long empty stretch first, and its top could end up off screen.
        // clientHeight, not innerHeight, because it holds still while a phone's address bar comes and goes.
        const setFooterHeight = () => {
            footer.classList.toggle('is-tall', footer.offsetHeight > html.clientHeight / 2);
            html.style.setProperty('--footer-h', `${footer.offsetHeight}px`);
        };
        const checkFooter = () => {
            const atBottom = window.scrollY + window.innerHeight >= html.scrollHeight - 50;
            footer.classList.toggle('is-visible', atBottom || footer.contains(document.activeElement));
        };

        window.addEventListener('scroll', checkFooter, { passive: true });
        window.addEventListener('resize', () => {
            setFooterHeight();
            checkFooter();
        });
        footer.addEventListener('focusin', () => footer.classList.add('is-visible'));
        footer.addEventListener('focusout', () => requestAnimationFrame(checkFooter));

        // Page height changes for many reasons (images loading, tabs, fonts), not only on scroll.
        new ResizeObserver(() => {
            setFooterHeight();
            checkFooter();
        }).observe(document.body);
        new ResizeObserver(setFooterHeight).observe(footer);
        setFooterHeight();
        checkFooter();
    }

    // ~ Pause buttons: <button data-pause aria-controls="id" aria-pressed="false">
    // set data-paused on the target. Under reduced motion they stay pressed and locked, since nothing can play.
    const motionReduced = () => reducedMotion.matches || html.dataset.motion === 'reduce';
    const pauseButtons = [...document.querySelectorAll('[data-pause]')].map(btn => {
        const target = document.getElementById(btn.getAttribute('aria-controls'));
        if (!target) return null;
        let chosen = btn.getAttribute('aria-pressed') === 'true';
        const render = () => {
            const locked = motionReduced();
            const paused = locked || chosen;
            target.toggleAttribute('data-paused', paused);
            btn.setAttribute('aria-pressed', String(paused));
            btn.toggleAttribute('data-locked', locked);
            if (locked) btn.setAttribute('aria-disabled', 'true');
            else btn.removeAttribute('aria-disabled');
            btn.setAttribute('aria-label', locked ? 'Animation off: reduce motion is on'
                : paused ? 'Play animation' : 'Pause animation');
        };
        btn.addEventListener('click', () => {
            if (motionReduced()) return;
            chosen = !chosen;
            render();
        });
        render();
        return render;
    }).filter(Boolean);
    const syncPauseButtons = () => pauseButtons.forEach(render => render());
    reducedMotion.addEventListener('change', syncPauseButtons);
    new MutationObserver(syncPauseButtons).observe(html, { attributes: true, attributeFilter: ['data-motion'] });

    // ~ Tabs: <div role="tablist" data-tabs> with role="tab" buttons that name their panel in aria-controls.
    // Arrow keys move between tabs. data-tabs="hash" also keeps the pick in the URL and remembers it.
    document.querySelectorAll('[data-tabs]').forEach(list => {
        const tabs = [...list.querySelectorAll('[role="tab"]')];
        const useHash = list.dataset.tabs === 'hash';
        const storeKey = `lpc-tab-${location.pathname.split('/').pop() || 'index'}`;
        const keyOf = tab => tab.id.replace(/^tab-/, '');

        const pick = (tab, { push = false } = {}) => {
            tabs.forEach(t => {
                const on = t === tab;
                t.setAttribute('aria-selected', String(on));
                t.tabIndex = on ? 0 : -1;
                const panel = document.getElementById(t.getAttribute('aria-controls'));
                if (panel) panel.hidden = !on;
            });
            const scroller = list.dataset.scrollReset && document.querySelector(list.dataset.scrollReset);
            if (scroller) scroller.scrollTop = 0;
            if (useHash) {
                if (push) history.pushState(null, '', `#${keyOf(tab)}`);
                try { localStorage.setItem(storeKey, tab.id); } catch (e) { /* not saved, fine */ }
            }
        };

        const fromUrl = () => {
            const byHash = location.hash && document.getElementById(`tab-${location.hash.slice(1)}`);
            if (byHash && tabs.includes(byHash)) return byHash;
            let saved = null;
            try { saved = document.getElementById(localStorage.getItem(storeKey)); } catch (e) { /* none */ }
            if (saved && tabs.includes(saved)) return saved;
            return tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
        };

        tabs.forEach((tab, i) => {
            tab.addEventListener('click', () => pick(tab, { push: true }));
            tab.addEventListener('keydown', e => {
                const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
                const jump = { Home: 0, End: tabs.length - 1 }[e.key];
                if (step === undefined && jump === undefined) return;
                e.preventDefault();
                const next = jump !== undefined ? tabs[jump] : tabs[(i + step + tabs.length) % tabs.length];
                next.focus();
                pick(next, { push: true });
            });
        });

        pick(useHash ? fromUrl() : tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0]);
        if (useHash) window.addEventListener('popstate', () => pick(fromUrl()));
    });

    // ~ Filter sentence: <div data-tag-filter="list id" hidden> with one dropdown button per kind (data-filter-kind).  Options come from the cards: a card's first tag is its category, every tag after that is a platform. data-filter-names swaps in wording that reads better in the sentence.
    document.querySelectorAll('[data-tag-filter]').forEach(filter => {
        const list = document.getElementById(filter.dataset.tagFilter);
        if (!list) return;
        const status = filter.querySelector('[data-filter-status]');
        const empty = filter.parentElement.querySelector('[data-filter-empty]');
        const buttons = [...filter.querySelectorAll('[data-filter-kind]')];
        const picked = {};
        const cards = [...list.children].map(el => {
            const [category, ...platform] = [...el.querySelectorAll('.tag')].map(t => t.textContent.trim());
            return { el, category: [category], platform, on: true };
        });
        const matches = c => Object.entries(picked).every(([kind, value]) => !value || c[kind].includes(value));
        let running = [];
        let cleanups = [];
        const play = (el, frames, duration) => {
            const a = el.animate(frames, { duration, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' });
            running.push(a);
            return a;
        };

        // Cards that stay glide to their new spot, new ones pop in, and the rest shrink away where they were.
        const update = () => {
            const before = new Map(cards.filter(c => c.on).map(c => [c, c.el.getBoundingClientRect()]));
            running.forEach(a => a.cancel());
            cleanups.forEach(f => f());
            running = [];
            cleanups = [];
            const leaving = cards.filter(c => c.on && !matches(c)).map(c => ({
                c,
                box: { left: c.el.offsetLeft, top: c.el.offsetTop, width: c.el.offsetWidth, height: c.el.offsetHeight },
            }));
            cards.forEach(c => { c.on = matches(c); c.el.hidden = !c.on; });
            const shown = cards.filter(c => c.on).length;
            status.textContent = shown ? `Showing ${shown} of ${cards.length} apps` : 'No apps match both of those yet!';
            empty.hidden = shown > 0;
            if (motionReduced()) return;

            cards.filter(c => c.on).forEach(c => {
                const was = before.get(c);
                if (!was) {
                    play(c.el, [{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'none' }], 350);
                    return;
                }
                const now = c.el.getBoundingClientRect();
                const dx = was.left - now.left;
                const dy = was.top - now.top;
                if (dx || dy) play(c.el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], 450);
            });
            if (shown) leaving.forEach(({ c, box }) => {
                const reset = () => {
                    c.el.removeAttribute('style');
                    c.el.inert = false;
                    c.el.hidden = !c.on;
                };
                c.el.hidden = false;
                c.el.inert = true;
                c.el.style.position = 'absolute';
                Object.entries(box).forEach(([k, v]) => { c.el.style[k] = `${v}px`; });
                cleanups.push(reset);
                play(c.el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.85)' }], 180).onfinish = reset;
            });
        };

        // Focus stays on the button; aria-activedescendant points at the highlighted option.
        const resets = buttons.map(btn => {
            const kind = btn.dataset.filterKind;
            const box = document.getElementById(btn.getAttribute('aria-controls'));
            const text = btn.querySelector('[data-pick-text]');
            const names = JSON.parse(btn.dataset.filterNames || '{}');
            const options = [text.textContent, ...new Set(cards.flatMap(c => c[kind]))].map((value, i) => {
                const el = document.createElement('li');
                el.id = `${box.id}-${i}`;
                el.setAttribute('role', 'option');
                el.innerHTML = '<span></span><iconify-icon icon="mdi:check-bold" width="22" height="22" aria-hidden="true"></iconify-icon>';
                const name = names[value] || value;
                el.firstChild.textContent = name;
                box.append(el);
                return { el, name, value: i ? value : '' };
            });
            let active = 0;
            let typed = '';
            let typedTimer;

            const isOpen = () => !box.hidden;
            const highlight = i => {
                active = Math.min(options.length - 1, Math.max(0, i));
                options.forEach((o, n) => o.el.classList.toggle('is-active', n === active));
                btn.setAttribute('aria-activedescendant', options[active].el.id);
            };
            const setOpen = open => {
                box.hidden = !open;
                btn.setAttribute('aria-expanded', String(open));
                if (!open) {
                    btn.removeAttribute('aria-activedescendant');
                    return;
                }
                highlight(options.findIndex(o => o.value === picked[kind]));
                const spot = btn.parentElement.getBoundingClientRect();
                const middle = spot.left + spot.width / 2;
                const half = box.offsetWidth / 2;
                const edge = 12;
                const nudge = Math.max(edge - (middle - half), Math.min(0, html.clientWidth - edge - (middle + half)));
                box.style.setProperty('--nudge', `${nudge}px`);
                box.scrollIntoView({ block: 'nearest' });
            };
            const choose = i => {
                picked[kind] = options[i].value;
                text.textContent = options[i].name;
                options.forEach((o, n) => o.el.setAttribute('aria-selected', String(n === i)));
            };
            const pick = i => {
                setOpen(false);
                if (options[i].value === picked[kind]) return;
                choose(i);
                update();
            };

            btn.addEventListener('click', () => setOpen(!isOpen()));
            btn.addEventListener('blur', () => setOpen(false));
            btn.addEventListener('keydown', e => {
                if (e.ctrlKey || e.metaKey || (e.altKey && !e.key.startsWith('Arrow'))) return;
                const go = { ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: options.length - 1 }[e.key];
                if (go !== undefined) {
                    e.preventDefault();
                    if (isOpen()) highlight(go);
                    else setOpen(true);
                } else if (e.key === 'Escape' && isOpen()) {
                    setOpen(false);
                } else if (e.key === 'Tab') {
                    setOpen(false);
                } else if (e.key === 'Enter' || (e.key === ' ' && !typed)) {
                    e.preventDefault();
                    if (e.repeat) return;
                    if (isOpen()) pick(active);
                    else setOpen(true);
                } else if (e.key.length === 1 && e.key !== ' ') {
                    typed += e.key.toLowerCase();
                    clearTimeout(typedTimer);
                    typedTimer = setTimeout(() => { typed = ''; }, 600);
                    if (!isOpen()) setOpen(true);
                    const hit = options.findIndex(o => o.name.toLowerCase().startsWith(typed));
                    if (hit >= 0) highlight(hit);
                }
            });
            // Firefox also clicks a button on Space keyup, which would undo what keydown just did.
            btn.addEventListener('keyup', e => { if (e.key === ' ') e.preventDefault(); });
            // Keeps focus on the button, so the blur above doesn't close the list before the click lands.
            box.addEventListener('mousedown', e => e.preventDefault());
            options.forEach((o, i) => {
                o.el.addEventListener('mousemove', () => { if (active !== i) highlight(i); });
                o.el.addEventListener('click', () => pick(i));
            });

            choose(0);
            return () => choose(0);
        });
        empty.querySelector('[data-filter-clear]').addEventListener('click', () => {
            resets.forEach(reset => reset());
            update();
            buttons[0].focus();
        });
        filter.hidden = false;
    });

    // ~ Hover-scroll screenshots: data-scroll-speed (pixels per second) keeps every screenshot at the same pace, however tall it is. The observer also covers late-loading images, resizes and tabs that start hidden.
    const scrollShots = document.querySelectorAll('[data-scroll-speed] .scroll-shot');
    if (scrollShots.length) {
        const shotSizes = new ResizeObserver(entries => entries.forEach(({ target }) => {
            const box = target.closest('[data-scroll-speed]');
            const distance = target.offsetHeight - box.clientHeight;
            if (distance > 0) box.style.setProperty('--scroll-time', `${(distance / box.dataset.scrollSpeed).toFixed(2)}s`);
        }));
        scrollShots.forEach(img => shotSizes.observe(img));
    }

    // ~ Service packages: arrows and a "1 of 3" count above the row, only while some cards are out of view.
    const pkgScroll = document.querySelector('[data-pkg-scroll]');
    const pkgNav = document.querySelector('[data-pkg-nav]');
    if (pkgScroll && pkgNav) {
        const cards = [...pkgScroll.children];
        const count = pkgNav.querySelector('[data-pkg-count]');
        const arrows = [...pkgNav.querySelectorAll('[data-dir]')];

        // Where the row stops for each card. Cards that share the last screenful share a stop.
        const stops = () => {
            const max = pkgScroll.scrollWidth - pkgScroll.clientWidth;
            return [...new Set(cards.map(c => Math.min(max, c.offsetLeft - cards[0].offsetLeft)))];
        };
        const nearest = list => list.reduce((best, s, i) =>
            Math.abs(s - pkgScroll.scrollLeft) < Math.abs(list[best] - pkgScroll.scrollLeft) ? i : best, 0);

        const updatePkgNav = () => {
            const list = stops();
            const at = nearest(list);
            pkgNav.hidden = pkgScroll.scrollWidth - pkgScroll.clientWidth < 2;
            arrows.forEach(b => b.setAttribute('aria-disabled', String(!(at + Number(b.dataset.dir) in list))));
            const start = list[at] + cards[0].offsetLeft;
            const shown = cards.map((c, i) => i + 1).filter((n, i) =>
                cards[i].offsetLeft >= start - 2 - cards[0].offsetLeft && cards[i].offsetLeft + cards[i].offsetWidth <= start + pkgScroll.clientWidth + 2);
            const label = `${shown.length > 1 ? `${shown[0]}-${shown.at(-1)}` : shown[0] || at + 1} of ${cards.length}`;
            if (count.textContent !== label) count.textContent = label;
        };

        arrows.forEach(b => b.addEventListener('click', () => {
            const list = stops();
            const to = list[nearest(list) + Number(b.dataset.dir)];
            if (to !== undefined) pkgScroll.scrollTo({ left: to, behavior: motionReduced() ? 'instant' : 'smooth' });
        }));
        pkgScroll.addEventListener('scroll', updatePkgNav, { passive: true });
        new ResizeObserver(updatePkgNav).observe(pkgScroll);
        cards.forEach(c => new ResizeObserver(updatePkgNav).observe(c));
        updatePkgNav();
    }

    if (window.Fancybox) window.Fancybox.bind('[data-fancybox]', {});
})();
