(function () {
    'use strict';
    const root = document.getElementById('grwi-manage');
    if (!root) {
        // Refresh the same tab without retry loops or dropping a deep link.
        const retry = document.querySelector('[data-gm-retry]');
        if (retry) retry.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            location.reload();
        });
        return;
    }
    const one = selector => root.querySelector(selector);
    const all = selector => Array.from(root.querySelectorAll(selector));
    const pages = all('[data-gm-page]');
    const current = one('[data-gm-mount="current"]');
    const premium = one('[data-gm-mount="paid"]');
    const colour = one('#gm-colour');
    const i18n = window.grwiManageText || {};
    const shared = one('[data-gm-shared]');
    const aside = one('.gm-aside');
    const plans = one('[data-gm-plans]');
    const fallback = one('[data-gm-unavailable]');
    const jump = one('[data-gm-jump]');
    const context = one('[data-gm-context]');
    const info = context.dataset;
    const ratings = new Intl.NumberFormat(undefined, {maximumFractionDigits:1, minimumFractionDigits:1});
    const once = new Set();
    let saved, details, chosen, baseColour, tab, eligible = false, observer;
    const hint = new URL(location.href).searchParams.get('grwi_from');
    const origin = ['menu', 'banner', 'builder'].includes(hint) ? hint : 'direct';
    let entry = origin;
    const audience = root.dataset.linked === '1' ? 'linked' : 'guest';

    // The plugin does not infer measurement consent from the service connection.
    // A consented collector receives only bounded labels, never the widget key or page URL.
    function signal(step, plan, code) {
        try {
            if (typeof window.grwGetConsent !== 'function' || window.grwGetConsent() !== 'accepted') return;
            const id = [step, tab, entry, plan, code].join('/');
            if (once.has(id)) return;
            once.add(id);
            const meta = {step, placement:'wordpress', surface:'manage', tab, entry, audience, plan, code};
            window.dispatchEvent(new CustomEvent('grwi:journey', {detail:meta}));
            if (typeof window.grwJourneySignal === 'function' && step !== 'cta_eligible') {
                window.grwJourneySignal(step, 'wordpress', plan, code);
            }
        } catch (_) { /* Measurement must never interrupt navigation. */ }
    }
    function visible(el) {
        if (document.hidden || !el.getClientRects().length) return false;
        if (el.checkVisibility && !el.checkVisibility({opacityProperty:true, visibilityProperty:true})) return false;
        const rect = el.getBoundingClientRect();
        const centre = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return !!centre && el.contains(centre);
    }
    function observe() {
        if (observer) observer.disconnect();
        observer = null;
        if (!eligible || !chosen || document.visibilityState !== 'visible') return;
        const capturedTab = tab;
        const tier = el => el.dataset.gmCheckout || chosen;
        const preview = premium.closest('.gm-stage');
        if ('IntersectionObserver' in window) {
            // Measure the visible viewport of a long feed, not the entire scrollable feed.
            const timers = new WeakMap();
            const active = observer = new IntersectionObserver(entries => entries.forEach(event => {
                const el = event.target;
                clearTimeout(timers.get(el));
                if (!event.isIntersecting || event.intersectionRatio < 0.5) return;
                timers.set(el, setTimeout(() => {
                    if (active !== observer || tab !== capturedTab || !visible(el)) return;
                    signal(el === preview ? 'preview_visible' : 'cta_seen', tier(el));
                    active.unobserve(el);
                }, 400));
            }), {threshold:0.5});
            active.observe(preview);
        }
        all('[data-gm-cta],[data-gm-checkout],[data-gm-compact-cta]').forEach(el => {
            if (!el.getClientRects().length) return;
            signal('cta_eligible', tier(el));
            if (observer) observer.observe(el);
        });
    }
    function arrange(measuring = false) {
        const task = ['install', 'check', 'support'].includes(tab);
        const slot = one('[data-gm-slot="' + (task ? 'task' : tab) + '"]');
        aside.hidden = !task || (!eligible && !measuring && !current.childElementCount);
        jump.hidden = !eligible;
        root.dataset.tab = tab;
        const install = one('[data-gm-install]');
        if (install) install.hidden = tab === 'install';
        one('[data-gm-compact-cta]').hidden = !eligible;
        one('.gm-workspace').classList.toggle('gm-with-aside', !aside.hidden);
        if (task) one('[data-gm-compact-cta] span').textContent = i18n[tab];
        if (shared.parentNode !== slot) slot.appendChild(shared);
        if (tab === 'upgrade') {
            all('[data-gm-checkout]').forEach(link => {
                const url = new URL(link.href);
                url.searchParams.set('utm_term', 'upgrade_from_' + entry);
                link.href = url.href;
            });
        }
        observe();
    }
    function navigate(focus) {
        const page = pages.find(el => '#' + el.dataset.gmPage === location.hash) || pages[0];
        const previous = tab;
        tab = page.dataset.gmPage;
        entry = tab === 'upgrade' ? previous || origin : origin;
        pages.forEach(el => { el.hidden = el !== page; });
        all('.gm-nav a').forEach(el => {
            if (el.hash === '#' + tab) el.setAttribute('aria-current', 'page');
            else el.removeAttribute('aria-current');
        });
        arrange();
        if (focus) {
            page.tabIndex = -1;
            page.focus({preventScroll:true});
            root.scrollIntoView({block:'start'});
        }
    }
    function comparePlans(place, count) {
        const catalog = details.catalog || {};
        const limit = Number(i18n.currentLimit);
        if (!catalog.site || !catalog.business) return false;
        const badge = /^(badge_|sticker_)/.test(saved.layout);
        const rating = Number(place.rating);
        if (badge && count > limit && limit > 0 && rating > 0 && rating <= 5) {
            context.textContent = info.rating.replace('%1$s', ratings.format(rating)).replace('%2$s', count.toLocaleString())
                .replace('%3$s', limit.toLocaleString());
        } else if (count > limit && limit > 0 && (place.business_name || place.name)) {
            one('[data-gm-context]').textContent = i18n.currentReviews.replace('%1$s', () => place.business_name || place.name)
                .replace('%2$s', count.toLocaleString()).replace('%3$s', limit.toLocaleString());
        }
        for (const tier of ['site', 'business']) {
            const plan = catalog[tier];
            const card = one('[data-gm-plan="' + tier + '"]');
            const currentPlan = tier === details.plan;
            const price = card.querySelector('.gm-price');
            if (typeof plan.price !== 'string' || !/^\$[0-9,]+\.\d{2}$/.test(plan.price)) return false;
            price.querySelector('strong').textContent = plan.price;
            price.hidden = false;
            card.querySelector('[data-gm-current-plan]').hidden = !currentPlan;
            card.querySelector('a').hidden = currentPlan || !details.offers[tier];
            const capacity = Number(catalog.site.reviews);
            const room = count > limit && limit > 0 && capacity > limit;
            let note;
            if (tier === 'site') {
                note = currentPlan ? info.site : room && count <= capacity ? info.room.replace('%s', count.toLocaleString())
                    : room ? info.allowance.replace('%s', capacity.toLocaleString()) : i18n.siteNote;
            } else {
                // Recommend only when this preview contains eligible customer photos.
                card.querySelector('.gm-recommended').hidden = !details.offers.site || !details.offers.business?.photos;
                note = details.offers.business?.photos ? i18n.photoNote
                    : count > capacity && capacity > 0 ? i18n.moreReviews
                    : plan.sync === 'Daily sync' ? info.daily : i18n.businessNote;
            }
            card.querySelector('[data-gm-note]').textContent = note;
            const cap = card.querySelector('[data-gm-cap]');
            const sync = card.querySelector('[data-gm-sync]');
            if (!plan.sync || !(plan.reviews === null || (Number.isInteger(plan.reviews) && plan.reviews > 0))) return false;
            cap.textContent = plan.reviews === null ? cap.dataset.unlimited : plan.reviews.toLocaleString();
            sync.textContent = plan.sync === 'Bi-weekly sync' ? sync.dataset.fortnight
                : plan.sync === 'Daily sync' ? sync.dataset.daily : plan.sync;
            const list = card.querySelector('ul');
            const add = text => {
                if (!text) return;
                const item = document.createElement('li');
                item.textContent = text;
                list.appendChild(item);
            };
            add([plan.sites === 1 ? i18n.oneSite : plan.sites && i18n.websites.replace('%s', plan.sites),
                 plan.profiles === 1 ? i18n.oneProfile : plan.profiles && i18n.profiles.replace('%s', plan.profiles)]
                .filter(Boolean).join(' · '));
            if (plan.widgets === null) add(i18n.widgets);
            if (plan.filters) add(i18n.filters);
            if (plan.photos) add(i18n.photos);
            else if (plan.avatars) add(i18n.profilesPhotos);
            if (plan.summary) add(i18n.summaries);
        }
        return true;
    }
    function mount(el, data) {
        return window.grwiMountManagedPreview && window.grwiMountManagedPreview(el, data);
    }
    function renderPaid(stars) {
        const opt = details.offers[chosen];
        all('[data-gm-review]').forEach(link => {
            const url = new URL(link.href);
            if (stars && (link.dataset.gmCheckout === chosen || root.dataset.selected === 'both') && /^#[0-9a-f]{6}$/i.test(stars)) {
                url.searchParams.set('preview_stars', stars);
            } else {
                url.searchParams.delete('preview_stars');
            }
            link.href = url.href;
        });
        // Copy, never mutate the saved payload or call the widget update API.
        const config = Object.assign({}, saved.config, details.design, opt.patch);
        if (stars) {
            config.star_color = config.header_star_color = config.card_star_color = stars;
        }
        const preview = Object.assign({}, saved, {config, reviews: opt.reviews || saved.reviews});
        if (!mount(premium, preview)) throw new Error('preview');
    }
    function hidePaid() {
        eligible = false;
        plans.hidden = true;
        fallback.hidden = false;
        arrange();
        one('[data-gm-paid]').hidden = true;
        one('[data-gm-preview-only]').hidden = true;
        one('[data-gm-grid]').classList.remove('gm-two');
        all('[data-gm-offer]').forEach(el => { el.hidden = true; });
    }
    function select(tier) {
        if (!details.offers[tier]) return;
        chosen = tier;
        // Both plans may share a design. Only offer a switch if the preview input changes.
        const {site, business} = details.offers;
        const comparable = offer => JSON.stringify([offer.patch || {}, offer.reviews || saved.reviews]);
        const same = !!site && !!business && comparable(site) === comparable(business);
        const common = one('[data-gm-includes]');
        common.hidden = !!site && !!business && !same;
        if (!site || !business) common.textContent = one('[data-gm-tier="' + tier + '"]').textContent;
        one('.gm-switch').hidden = !common.hidden;
        all('[data-gm-tier]').forEach(el => {
            el.hidden = !details.offers[el.dataset.gmTier];
            el.setAttribute('aria-pressed', String(el.dataset.gmTier === tier));
        });
        all('[data-gm-offer]').forEach(el => { el.hidden = el.dataset.gmOffer !== tier; });
        one('[data-gm-paid]').hidden = false;
        one('[data-gm-grid]').classList.add('gm-two');
        one('[data-gm-preview-only]').hidden = false;
        baseColour = details.design.star_color || saved.config.star_color;
        one('.gm-colour').hidden = !/^#[a-f0-9]{6}$/i.test(baseColour);
        if (!one('.gm-colour').hidden) {
            colour.value = baseColour;
            one('.gm-swatch').style.backgroundColor = baseColour;
        }
        try {
            renderPaid();
            eligible = true;
            plans.hidden = false;
            fallback.hidden = true;
            root.dataset.selected = same ? 'both' : tier;
            arrange();
            signal('preview_loaded', tier);
        } catch (_) {
            hidePaid();
            one('[data-gm-nomatch]').hidden = false;
            signal('preview_failed', tier, 'renderer');
        }
    }
    async function load() {
        try {
            const body = new URLSearchParams({
                action: 'grwi_dashboard_widget_preview', nonce: grwiAdmin.nonce,
                embed_key: root.dataset.key, manage_preview: '1'
            });
            const response = await fetch(grwiAdmin.ajaxUrl, {method:'POST', credentials:'same-origin', body});
            const result = await response.json();
            if (!response.ok || !result.success || !result.data) throw new Error('request');
            saved = result.data;
            details = saved.management || {};
            one('.gm-load').hidden = true;
            const draft = saved.preview_state === 'draft';
            one('[data-gm-draft]').hidden = !draft;
            one('[data-gm-tag]').hidden = !draft;
            if (saved.layout_label) {
                one('[data-gm-layout]').textContent = saved.layout_label;
                one('.gm-current .gm-small').textContent = saved.layout_label;
            }
            const place = saved.place || saved.business || {};
            const count = Number(place.review_count);
            if (place.rating && count && !saved.placeholder) {
                one('[data-gm-rating]').textContent = '★ ' + Number(place.rating).toFixed(1) + '  ·  ' +
                    count.toLocaleString() + ' ' + (count === 1 ? i18n.review : i18n.reviews);
            }
            if (details.verified && one('[data-gm-install-label]')) {
                one('[data-gm-install-label]').textContent = i18n.verified;
                if (!draft) one('[data-gm-state]').textContent = one('[data-gm-state]').dataset.verified;
            }
            const sample = !!saved.placeholder || !saved.has_cached_reviews && !(saved.reviews || []).length;
            one('[data-gm-sample]').hidden = !sample;
            if (one('[data-gm-account]') && details.plan === root.dataset.plan) {
                one('[data-gm-account]').hidden = !details.trial && !['site','business','agency'].includes(details.plan);
                one('[data-gm-trial]').hidden = !details.trial;
            }
            if (/^feed_/.test(saved.layout)) {
                all('.gm-frame').forEach(el => el.classList.add('gm-feed'));
            }
            // Mount at the correct width even when arriving at the task by a direct link.
            const previewable = !sample && !details.trial && details.plan === root.dataset.plan &&
                ['wordpress','free','site'].includes(details.plan);
            if (previewable && details.catalog && details.design && (details.offers?.site || details.offers?.business)) {
                arrange(true);
            }
            if (!mount(current, saved)) throw new Error('renderer');
            if (!previewable) {
                if (details.plan === root.dataset.plan && (details.trial || ['business','agency'].includes(details.plan))) {
                    one('[data-gm-explain]').textContent = details.trial ? i18n.trialActive : i18n.included;
                    one('.gm-up-head h2').textContent = i18n.planDetails;
                    one('[data-gm-context]').hidden = true;
                    if (one('[data-gm-compare]')) one('[data-gm-compare]').hidden = true;
                    one('.gm-nav a[href="#upgrade"]').lastChild.textContent = i18n.planDetails;
                }
                hidePaid();
                return;
            }
            const offers = details.offers || {};
            if (details.plan === 'site') delete offers.site;
            if (!details.design || !Object.keys(details.design).length || (!offers.site && !offers.business)) {
                hidePaid();
                if (details.host) one('[data-gm-nomatch]').hidden = false;
                return;
            }
            if ((details.plan === 'free' && (details.trial_eligible == null ? '' : String(Number(details.trial_eligible))) !== String(grwiAdmin.trialEligible ?? ''))
                || !comparePlans(place, count)) {
                hidePaid();
                return;
            }
            one('[data-gm-host]').textContent = details.host;
            const siteBenefit = one('[data-gm-offer=site] [data-gm-benefit]');
            if (offers.site && i18n.currentLimit > 0 && count > i18n.currentLimit) {
                siteBenefit.textContent = one('[data-gm-plan=site] [data-gm-note]').textContent;
                siteBenefit.hidden = false;
            }
            if (offers.business && offers.site && !offers.business.photos && !offers.business.patch?.review_photos) {
                const businessBenefit = one('[data-gm-offer=business] [data-gm-benefit]');
                businessBenefit.textContent = count > Number(details.catalog.site.reviews) ? i18n.moreReviews : i18n.matched;
                businessBenefit.hidden = false;
            }
            // Open a private owner review only on the production origin.
            // The older checkout links and guest experience are unchanged if the adapter omits it.
            all('[data-gm-checkout]').forEach(link => {
                const offer = offers[link.dataset.gmCheckout];
                if (link.hidden) return;
                const scope = link.closest('.gm-plan').querySelector('[data-gm-scope]');
                if (scope) {
                    scope.hidden = false;
                    link.setAttribute('aria-describedby', scope.id);
                }
                if (root.dataset.linked !== '1' || saved.preview_state !== 'live' || saved.has_unpublished_draft ||
                    !['free', 'site'].includes(details.plan) || !offer?.review_url || !link.dataset.gmReviewLabel) return;
                let target;
                try { target = new URL(offer.review_url); } catch (_) { return; }
                if (target.origin !== 'https://grwidget.com' || target.username || target.password ||
                    !/^[1-9]\d*$/.test(root.dataset.widgetId) || target.pathname !== '/dashboard/widgets/' + root.dataset.widgetId ||
                    ['section', 'plan', 'review_design'].some(key => target.searchParams.getAll(key).length !== 1) ||
                    target.searchParams.get('section') !== 'upgrade' ||
                    target.searchParams.get('plan') !== link.dataset.gmCheckout ||
                    !/^[A-Za-z0-9]{32}$/.test(target.searchParams.get('review_design') || '')) return;
                link.href = target.href;
                link.dataset.gmReview = '1';
                if (scope) scope.hidden = true;
                link.removeAttribute('aria-describedby');
                link.querySelector('[data-gm-label]').textContent = link.dataset.gmReviewLabel;
            });
            select(offers.business ? 'business' : 'site');
        } catch (_) {
            hidePaid();
            one('.gm-load').hidden = true;
            one('[data-gm-failed]').hidden = false;
        }
    }
    all('[data-gm-tier]').forEach(btn => btn.addEventListener('click', function () {
        select(btn.dataset.gmTier);
        signal('plan_selected', chosen, 'switch');
    }));
    jump.addEventListener('click', () => {
        if (plans.hidden) return;
        plans.focus({preventScroll:true});
        plans.scrollIntoView({block:'start'});
    });
    colour.addEventListener('input', () => {
        renderPaid(colour.value);
        signal('preview_interacted', chosen, 'color');
    });
    one('[data-gm-reset]').addEventListener('click', () => { colour.value = baseColour; renderPaid(); });
    all('[data-gm-cta],[data-gm-compact-cta],[data-gm-checkout]').forEach(el => {
        el.addEventListener('click', event => {
            if (!event.isTrusted || !eligible) return;
            const tier = el.dataset.gmCheckout || chosen;
            if (visible(el)) signal('cta_seen', tier);
            signal('cta_clicked', tier);
        });
    });
    if (typeof window.grwOnConsent === 'function') {
        try { window.grwOnConsent(observe); } catch (_) { /* Optional host integration. */ }
    }
    document.addEventListener('visibilitychange', observe);
    window.addEventListener('hashchange', () => navigate(true));
    navigate(false);
    load();
}());
