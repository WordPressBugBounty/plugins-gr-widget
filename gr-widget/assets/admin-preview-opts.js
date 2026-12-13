(function (window, $) {
    'use strict';

    var LAYOUT_PICKER_FLAGS = {
        layoutPickerPreview: true,
        builderPreview: true,
        show_branding: false,
        flyout_enabled: false,
        review_click_action: 'none',
    };

    /** Saved-widget canvas (customize + list modal) — hosted builder parity, not layout-picker mount. */
    var SAVED_WIDGET_PREVIEW_FLAGS = {
        builderPreview: true,
        flyout_enabled: false,
        review_click_action: 'none',
    };

    function resolveTheme(theme) {
        return theme === 'dark' || theme === 'transparent' ? theme : 'light';
    }

    function layoutPickerDemoConfig(previewMeta, layout, theme) {
        var demos = previewMeta && previewMeta.layout_picker_demo && previewMeta.layout_picker_demo.configs;
        var picker = demos && demos[layout];
        var base = picker || (previewMeta && previewMeta.layout_master_defaults) || {};
        return $.extend({}, base, {
            layout: layout,
            theme: resolveTheme(theme),
        });
    }

    function layoutFullDefaultsFor(previewMeta, layout, theme) {
        var resolvedTheme = resolveTheme(theme);
        var byLayout = previewMeta && previewMeta.layout_full_defaults_by_layout;
        if (byLayout && byLayout[layout]) {
            var mapped = byLayout[layout];
            if (mapped.light || mapped.dark) {
                return $.extend({}, mapped[resolvedTheme] || mapped.light || {});
            }
            return $.extend({}, mapped);
        }

        var bundle = previewMeta && previewMeta.layout_full_defaults;
        if (!bundle) {
            return layoutPickerDemoConfig(previewMeta, layout, theme);
        }

        // Single light/dark bundle is only valid for the layout the editor opened with.
        var bundleFor = previewMeta && previewMeta.layout_full_defaults_for;
        if ((bundle.light || bundle.dark) && bundleFor && bundleFor !== layout) {
            return layoutPickerDemoConfig(previewMeta, layout, theme);
        }
        if (bundle.light || bundle.dark) {
            return $.extend({}, bundle[resolvedTheme] || bundle.light || {});
        }
        var perLayout = bundle[layout];
        if (perLayout && (perLayout.light || perLayout.dark)) {
            return $.extend({}, perLayout[resolvedTheme] || perLayout.light || {});
        }
        return $.extend({}, perLayout || bundle);
    }

    function examplesPreviewConfigFor(previewMeta, layout) {
        var configs = previewMeta && previewMeta.examples_preview_configs;
        if (configs && configs[layout]) {
            return configs[layout];
        }
        var single = previewMeta && previewMeta.examples_preview_config;
        return single && typeof single === 'object' ? single : null;
    }

    function examplesPreviewPresentationFor(previewMeta, layout) {
        var presentations = previewMeta && previewMeta.examples_preview_presentations;
        if (presentations && presentations[layout]) {
            return presentations[layout];
        }
        var single = previewMeta && previewMeta.examples_preview_presentation;
        return single && typeof single === 'object' ? single : null;
    }

    function layoutDefaultsForPreview(previewMeta, layout, theme) {
        // Saved customize/dashboard canvas uses layout defaults + saved config.
        // Do not merge marketing examples configs — those cap galleries at 5–6 cards.
        return layoutFullDefaultsFor(previewMeta, layout, theme);
    }

    function mergeHostedOverlay(base, merged, previewMeta) {
        var out = $.extend({}, base || {});
        if (!merged || !previewMeta) {
            return out;
        }

        var keySet = {};
        (previewMeta.visibility_keys || [])
            .concat(previewMeta.appearance_keys || [])
            .concat(previewMeta.typography_keys || [])
            .concat(previewMeta.display_keys || [])
            .concat(previewMeta.ai_summary_keys || [])
            .concat(previewMeta.review_photo_keys || [])
            .forEach(function (key) {
                keySet[key] = true;
            });

        Object.keys(keySet).forEach(function (key) {
            if (!Object.prototype.hasOwnProperty.call(merged, key)) {
                return;
            }
            out[key] = merged[key];
        });

        [
            'custom_css',
            'language',
            'language_mode', 'ai_summary_language', 'ai_summary_language_override',
            'theme',
            'badge_element_order',
            'sticker_element_order',
            'review_sort',
            'review_sort_dir',
            'max_reviews',
            'max_reviews_mode',
            'hidden_review_ids',
            'review_order',
            'min_rating',
            'widget_align',
            'widget_width_mode',
            'widget_width_custom',
            'widget_width',
            'widget_display_mode',
            'widget_float_position',
            'widget_float_offset_x',
            'widget_float_offset_y',
            'widget_float_hide_mobile',
            'widget_visible_desktop',
            'widget_visible_mobile',
            'badge_alignment',
            'pill_alignment',
            'widget_margin_top',
            'widget_margin_right',
            'widget_margin_bottom',
            'widget_margin_left',
            'google_logo_style',
            'google_logo_size',
            'showcase_title',
            'rating_display_mode',
            'rating_custom_label',
            'review_count_format',
            'review_count_label_preset',
            'review_count_label_before',
            'review_count_label_after',
            'badge_logo_position',
            'badge_logo_align',
            'font_source',
            'font_family_preset',
            // AI Summary explore / upgrade tease must overlay saved config even if
            // previewMeta.ai_summary_keys is missing from an older editor payload.
            'ai_summary_enabled',
            'ai_summary_upgrade_tease',
            'ai_summary_text',
            'ai_summary_list',
            'ai_summary_style',
            'ai_summary_typing_animation',
            'ai_summary_picture_animation',
            'ai_summary_label',
            'ai_summary_star_color',
            'ai_summary_star_size_mode',
            'ai_summary_star_size_custom',
            'ai_summary_bg_color',
            'ai_summary_regenerated_at',
            'ai_summary_review_count',
            'hide_branding',
            'show_branding',
            'flyout_show_ai_summary',
            'review_panel_mode',
            'flyout_enabled',
            'review_click_action',
            'flyout_title',
            'show_view_on_google_in_flyout',
            'flyout_theme',
            'flyout_show_drawer_title',
            'flyout_show_business_name',
            'flyout_show_address',
            'flyout_show_rating_summary',
            'flyout_show_review_photos',
            'flyout_review_image_filter',
            'show_review_photos',
            'review_image_filter',
            'list_show_review_photos',
            'carousel_show_review_photos',
            'grid_show_review_photos',
            'masonry_show_review_photos',
            'showcase_show_review_photos',
            'list_show_author_avatar',
            'carousel_show_author_avatar',
            'grid_show_author_avatar',
            'masonry_show_author_avatar',
            'showcase_show_author_avatar',
            'show_view_all',
            'list_show_view_all',
            'carousel_show_view_all',
            'grid_show_view_all',
            'masonry_show_view_all',
            'showcase_show_view_all',
            'feed_review_button_mode',
            'feed_footer_button_bg_color',
            'feed_footer_button_border_color',
            'feed_columns',
            'feed_rows',
            'feed_initial_review_count',
            'feed_load_more_count',
            'ai_summary_enabled',
            'list_review_image_filter',
            'carousel_review_image_filter',
            'grid_review_image_filter',
            'masonry_review_image_filter',
            'showcase_review_image_filter',
            'flyout_show_author',
            'flyout_show_date',
            'flyout_show_review_text',
            'flyout_show_write_review_button',
            'flyout_bg',
            'flyout_text',
            'flyout_heading',
            'flyout_border',
            'flyout_button_bg',
            'flyout_button_text',
            'flyout_link',
            'flyout_muted',
            'flyout_star_color',
        ].forEach(function (key) {
            if (Object.prototype.hasOwnProperty.call(merged, key)) {
                out[key] = merged[key];
            }
        });

        return out;
    }

    function mergeSavedConfig(base, savedConfig) {
        if (!savedConfig || typeof savedConfig !== 'object') {
            return $.extend({}, base || {});
        }
        return $.extend({}, base || {}, savedConfig);
    }

    function applyPresentation(opts, presentation) {
        if (!presentation) {
            return opts;
        }
        if (presentation.filled_class) {
            opts.filledClass = presentation.filled_class;
        }
        if (presentation.preview_variant) {
            opts.previewVariant = presentation.preview_variant;
        }
        if (presentation.masonry_show_all) {
            opts.masonryShowAll = true;
        }
        if (presentation.max_reviews != null) {
            var n = parseInt(presentation.max_reviews, 10);
            if (!isNaN(n) && n > 0) {
                opts.maxReviews = n;
            }
        }
        if (presentation.showcase_rows != null) {
            var rows = parseInt(presentation.showcase_rows, 10);
            if (!isNaN(rows) && rows > 0) {
                opts.showcase_rows = rows;
            }
        }
        if (presentation.demo_photos) {
            opts.demoPhotos = presentation.demo_photos;
        }
        return opts;
    }

    function previewMetaFromDemo(previewDemo) {
        if (!previewDemo) {
            return {};
        }
        return {
            layout_picker_demo: previewDemo,
            layout_master_defaults: null,
        };
    }

    /**
     * Layout picker cards, create-flow live preview — demo configs only.
     */
    function buildLayoutPickerPreviewOpts(options) {
        options = options || {};
        var layout = options.layout || 'badge_card';
        var theme = resolveTheme(options.theme || 'light');
        var previewMeta = options.previewMeta || previewMetaFromDemo(options.previewDemo);
        var base = layoutPickerDemoConfig(previewMeta, layout, theme);
        var opts = $.extend({}, base, LAYOUT_PICKER_FLAGS, options.extra || {}, {
            layout: layout,
            theme: theme,
            reviews: options.reviews || [],
        });

        if (options.maxReviews != null) {
            opts.maxReviews = options.maxReviews;
        }
        if (options.filledClass) {
            opts.filledClass = options.filledClass;
        }
        applyPresentation(opts, options.presentation || examplesPreviewPresentationFor(previewMeta, layout));
        return opts;
    }

    /**
     * Saved widget previews (dashboard modal, customize canvas) — layout defaults + saved config + optional form overlay.
     */
    function buildSavedWidgetPreviewOpts(options) {
        options = options || {};
        var layout = options.layout || 'badge_card';
        var savedConfig = options.savedConfig || {};
        var previewMeta = options.previewMeta || previewMetaFromDemo(options.previewDemo);
        var theme = resolveTheme(options.theme || savedConfig.theme || 'light');
        var base = layoutDefaultsForPreview(previewMeta, layout, theme);
        var merged = mergeSavedConfig(base, savedConfig);

        if (options.formOverlay) {
            merged = mergeHostedOverlay(merged, options.formOverlay, previewMeta);
        }

        var opts = $.extend({}, merged, SAVED_WIDGET_PREVIEW_FLAGS, {
            layout: layout,
            theme: theme,
            reviews: options.reviews || [],
        });
        var hideBranding = true;
        opts.hide_branding = hideBranding;
        opts.show_branding = !hideBranding;

        if (options.layoutLocked) {
            opts.layoutLocked = true;
        }
        if (options.maxReviews != null) {
            opts.maxReviews = options.maxReviews;
        } else if (opts.max_reviews != null) {
            var max = parseInt(opts.max_reviews, 10);
            if (!isNaN(max) && max > 0) {
                opts.maxReviews = max;
            }
        }
        if (options.filledClass) {
            opts.filledClass = options.filledClass;
        }
        // Layout-picker / marketing thumbs use examples presentation. Saved customize
        // canvas must keep the widget's own max_reviews (and not a 5–6 card gallery cap).
        applyPresentation(opts, options.presentation || null);
        if (options.maxReviews != null) {
            opts.maxReviews = options.maxReviews;
        }
        opts.language = merged.language || 'auto';
        opts.language_mode = opts.language === 'auto' ? 'auto' : 'fixed';
        return opts;
    }

    // Sample portraits are part of the plugin. A site-relative web release URL
    // would otherwise resolve against the customer's WordPress installation.
    function sampleReviews(reviews) {
        var base = (window.grwiAdmin || window.grwiCustomize || {}).pluginUrl;
        return (reviews || []).map(function (review) {
            var match = /(?:^|\/)assets\/demo\/avatars\/(avatar-(?:[1-9]|1[0-4])\.webp)(?:[?#].*)?$/.exec(review.profile_photo_url || '');
            if (!match || !base) return review;
            return $.extend({}, review, {
                profile_photo_url: base.replace(/\/?$/, '/') + 'assets/demo/avatars/' + match[1]
            });
        });
    }

    // A photo may expire after sync. Scope error handling to known profile URLs
    // so review attachments, logos and unrelated admin images are never changed.
    function watchAvatars(target, reviews) {
        var names = Object.create(null);
        (reviews || []).forEach(function (review) {
            if (!review.profile_photo_url) return;
            try {
                var url = new URL(review.profile_photo_url, document.baseURI);
                names[url.href] = String(review.author_name || review.name || '').trim();
            } catch (e) { /* Ignore malformed URLs. */ }
        });
        target.__grwiAvatarNames = names;
        target.addEventListener('error', replaceMissingAvatar, true);
    }

    function replaceMissingAvatar(event) {
        var img = event.target;
        var names = event.currentTarget.__grwiAvatarNames;
        if (!img || img.tagName !== 'IMG' || !Object.prototype.hasOwnProperty.call(names, img.src)) return;
        var initials = names[img.src].split(/\s+/).slice(0, 2).map(function (word) {
            return Array.from(word)[0] || '';
        }).join('').toUpperCase();
        var fallback = document.createElement('span');
        fallback.className = img.className + ' grw-review-avatar-initials';
        fallback.setAttribute('aria-hidden', 'true');
        fallback.style.cssText = img.style.cssText;
        fallback.style.width = (img.width || 40) + 'px';
        fallback.style.height = (img.height || 40) + 'px';
        fallback.style.background = '#dbeafe';
        fallback.style.color = '#1e40af';
        fallback.style.fontSize = Math.max(9, Math.round((img.height || 40) / 3)) + 'px';
        fallback.textContent = initials || '•';
        img.replaceWith(fallback);
    }

    // Keep the create screen and the editor's Layout tab on one set of
    // thumbnail sizes, review counts and presentation rules.
    function thumbnailRecipe(layout, demo) {
        var config = (demo.configs || {})[layout] || {};
        var batch = parseInt(config.feed_initial_review_count, 10);
        if (!isFinite(batch) || batch < 1) batch = (demo.reviews || []).length || 6;
        var open = parseInt(config.max_reviews, 10);
        if (!isFinite(open) || open < 1 || open >= 100000) open = 6;
        if (layout.indexOf('feed_') === 0) {
            switch (layout) {
                case 'feed_list': return { mode: 'feed', width: 540, reviews: batch };
                case 'feed_grid': return { mode: 'feed', width: 960, reviews: batch };
                case 'feed_masonry': return { mode: 'feed', width: 1000, reviews: batch };
                case 'feed_carousel': return { mode: 'feed', width: 560, reviews: batch };
                case 'feed_slider': return { mode: 'feed', width: 1400, reviews: batch };
                case 'feed_classic_carousel': return { mode: 'feed', width: 960, reviews: batch };
                case 'feed_mini_slider': return { mode: 'feed', width: 740, reviews: batch };
                case 'feed_reputation_snapshot': return { mode: 'feed', width: 590, reviews: 4 };
                case 'feed_review_mosaic': return { mode: 'feed', width: 1040, reviews: 6 };
                case 'feed_classic_slider': return { mode: 'feed', width: 740, reviews: 6 };
                case 'feed_classic_list': return { mode: 'feed', width: 740, reviews: 3 };
                case 'feed_classic_grid': return { mode: 'feed', width: 1090, reviews: 6 };
                case 'feed_classic_masonry': return { mode: 'feed', width: 1090, reviews: 6 };
                case 'feed_review_ribbon': return { mode: 'feed', width: 900, reviews: Math.max(batch, open) };
                case 'feed_photo_spotlight': return { mode: 'feed', width: 940, reviews: 3 };
                case 'feed_quote_thread': return { mode: 'feed', width: 425, reviews: 4 };
                case 'feed_signature_showcase': return { mode: 'feed', width: 720, reviews: 4 };
                default: return { mode: 'feed', width: 540, reviews: batch };
            }
        }
        switch (layout) {
            case 'sticker_light': return { mode: 'container', width: 200 };
            case 'sticker_bold': return { mode: 'container', width: 200 };
            case 'sticker_tag': return { mode: 'container', width: 220 };
            case 'sticker_pill': return { mode: 'container', width: 280 };
            case 'sticker_ribbon': return { mode: 'container', width: 380 };
            case 'badge_card': return { mode: 'intrinsic', width: 300 };
            case 'badge_compact': return { mode: 'intrinsic', width: 340 };
            case 'badge_inline': return { mode: 'intrinsic', width: 460 };
            case 'badge_avatar': return { mode: 'intrinsic', width: 380, reviews: 8 };
            case 'badge_inline_reviews': return { mode: 'intrinsic', width: 420, reviews: 5 };
            case 'badge_essential': return { mode: 'intrinsic', width: 320 };
            case 'badge_text_rating': return { mode: 'intrinsic', width: 360 };
            case 'badge_stacked': return { mode: 'intrinsic', width: 280, reviews: 5 };
            case 'badge_micro_strip': return { mode: 'intrinsic', width: 520, reviews: 5 };
            case 'badge_reviews_button': return { mode: 'intrinsic', width: 420 };
            case 'badge_review_request': return { mode: 'container', width: 440, reviews: 4 };
            case 'badge_pocket_proof': return { mode: 'intrinsic', width: 348, reviews: 4 };
            default: return { mode: 'intrinsic' }; // badges
        }
    }

    function buildThumbnail(layout, theme, demo) {
        var cfg = (demo.configs || {})[layout] || {};
        var recipe = thumbnailRecipe(layout, demo);
        var columns = ['feed_grid', 'feed_masonry', 'feed_slider'].indexOf(layout) !== -1;
        var batch = parseInt(cfg.feed_initial_review_count, 10);
        var count = recipe.reviews || 1;
        if (recipe.mode === 'feed' && batch > 0) count = columns ? Math.max(8, batch) : batch;
        var opts = buildLayoutPickerPreviewOpts({
            layout: layout,
            theme: theme,
            previewDemo: demo,
            reviews: sampleReviews((demo.reviews || []).slice(0, count))
        });
        if (columns) opts.feed_columns = 4;
        if (layout === 'feed_grid') {
            if (!opts.previewVariant) opts.previewVariant = 'examples';
            if (!opts.demoPhotos && !opts.demo_photos) opts.demoPhotos = 'selective';
            if (opts.showcase_rows == null && opts.showcaseRows == null) opts.showcase_rows = 2;
        } else if (layout === 'feed_masonry') {
            if (!opts.previewVariant) opts.previewVariant = 'examples-masonry';
            if (opts.masonryShowAll == null && opts.masonry_show_all == null) opts.masonryShowAll = true;
        } else if (layout === 'feed_photo_spotlight' || layout === 'feed_review_mosaic') {
            if (!opts.demoPhotos && !opts.demo_photos) opts.demoPhotos = 'all';
        } else if (layout === 'badge_compact') {
            opts.widget_border_style = 'google_tracer';
            opts.widget_border_width = '3px';
            opts.star_color = 'multicolour';
        } else if (layout === 'feed_classic_carousel') {
            opts.ai_summary_enabled = false;
        }
        if (layout !== 'feed_review_ribbon' && recipe.reviews) opts.maxReviews = recipe.reviews;
        opts.filledClass = recipe.mode === 'feed' ? 'w-full min-w-0 text-left'
            : (recipe.mode === 'container' ? 'w-full min-w-0' : 'w-max max-w-full inline-block');
        opts.emptyClass = 'w-full h-full';
        opts.emptyHtml = '';
        return { recipe: recipe, opts: opts };
    }

    function thumbnailVisualRoot(target) {
        return target.querySelector('.grw-sticker-shape')
            || target.querySelector('.grw-pill-chip')
            || target.querySelector('.grw-mosaic')
            || target.querySelector('.grw-rs-widget')
            || target.querySelector('.grw-mini-slider')
            || target.querySelector('.lf-review-button')
            || target.querySelector('.lf-request')
            || target.querySelector('.og-ribbon')
            || target.querySelector('.og-story')
            || target.querySelector('.grw-avatar-proof')
            || target.querySelector('.grw-badge')
            || target.querySelector('.grw-mock')
            || target.firstElementChild
            || target;
    }

    function fitThumbnail(mock) {
        var stage = mock.querySelector('[data-grw-layout-stage]');
        var target = mock.querySelector('[data-grw-layout-target]');
        if (!stage || !target) return;
        var preview = mock.closest('.grw-layout-card__preview');
        var width = mock.clientWidth || (preview && preview.clientWidth);
        var height = mock.clientHeight || (preview && preview.clientHeight);
        if (!width || !height) return;
        stage.style.transform = 'none';
        var visual = thumbnailVisualRoot(target).getBoundingClientRect();
        var area = stage.getBoundingClientRect();
        var scale, top;
        if ((mock.__grwLayoutRecipe || {}).mode === 'feed') {
            var w = stage.offsetWidth;
            var h = stage.scrollHeight || stage.offsetHeight;
            if (!w || !h) return;
            // Saved dashboard cards keep the whole widget visible. The layout
            // picker fits to width, showing the header and first reviews.
            var saved = mock.closest('.grw-widget-row');
            var fitHeight = saved || mock.getAttribute('data-layout') === 'feed_grid';
            scale = fitHeight ? Math.min(1, width * 0.88 / w, height * 0.94 / h) : Math.min(1, width * 0.98 / w);
            top = Math.max(0, (height - h * scale) / 2);
        } else {
            if (!visual.width || !visual.height) return;
            scale = Math.min(1, width * 0.94 / visual.width, height * 0.9 / visual.height);
            top = height / 2 - scale * (visual.top - area.top + visual.height / 2);
        }
        var left = width / 2 - scale * (visual.width ? visual.left - area.left + visual.width / 2 : area.width / 2);
        stage.style.left = stage.style.top = '0px';
        stage.style.transformOrigin = '0 0';
        stage.style.transform = 'translate(' + left + 'px, ' + top + 'px) scale(' + scale + ')';
    }

    function mountThumbnail(mock, demo) {
        var stage = mock.querySelector('[data-grw-layout-stage]');
        var target = mock.querySelector('[data-grw-layout-target]');
        if (!stage || !target || !demo || !demo.place || !window.GrwPreview) return false;
        var layout = mock.getAttribute('data-layout') || 'badge_card';
        var theme = mock.getAttribute('data-preview-theme') || demo.preview_theme || 'light';
        var thumb = buildThumbnail(layout, theme, demo);
        mock.__grwLayoutRecipe = thumb.recipe;
        stage.style.width = thumb.recipe.width ? thumb.recipe.width + 'px' : 'max-content';
        stage.style.minWidth = thumb.recipe.mode === 'intrinsic' ? stage.style.width : '';
        target.setAttribute('data-preview-wrapper-class', 'grw-layout-card__target');
        function refit() { fitThumbnail(mock); }
        target.__wbAfterLayoutPickerMount = refit;
        watchAvatars(target, thumb.opts.reviews);
        try {
            window.GrwPreview.mount(target, $.extend({}, demo.place), layout, thumb.opts);
        } catch (err) {
            return false;
        }
        mock.setAttribute('data-grw-preview-mounted', '1');
        target.querySelectorAll('a, button, [href], [role="button"], [tabindex]').forEach(function (el) {
            el.setAttribute('tabindex', '-1');
        });
        refit();
        requestAnimationFrame(refit);
        target.querySelectorAll('img').forEach(function (img) {
            if (img.complete) return;
            img.addEventListener('load', refit, { once: true });
            img.addEventListener('error', refit, { once: true });
        });
        return true;
    }


    window.GrwiPreviewOpts = {
        mountThumbnail: mountThumbnail,
        buildThumbnail: buildThumbnail,
        fitThumbnail: fitThumbnail,
        thumbnailRecipe: thumbnailRecipe,
        sampleReviews: sampleReviews,
        watchAvatars: watchAvatars,
        LAYOUT_PICKER_FLAGS: LAYOUT_PICKER_FLAGS,
        SAVED_WIDGET_PREVIEW_FLAGS: SAVED_WIDGET_PREVIEW_FLAGS,
        layoutPickerDemoConfig: layoutPickerDemoConfig,
        layoutFullDefaultsFor: layoutFullDefaultsFor,
        layoutDefaultsForPreview: layoutDefaultsForPreview,
        mergeHostedOverlay: mergeHostedOverlay,
        mergeSavedConfig: mergeSavedConfig,
        buildLayoutPickerPreviewOpts: buildLayoutPickerPreviewOpts,
        buildSavedWidgetPreviewOpts: buildSavedWidgetPreviewOpts,
    };
})(window, jQuery);
