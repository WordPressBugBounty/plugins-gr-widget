(function (window, $) {
    'use strict';

    var FLOAT_POSITIONS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];

    var LAYOUT_FEATURE_SLUGS = {
        feed_masonry: 'premium_layout_masonry',
        feed_slider: 'premium_layout_slider',
        feed_classic_carousel: 'premium_layout_classic_carousel',
        feed_classic_masonry: 'premium_layout_classic_masonry',
        sticker_bold: 'premium_layout_bold',
        sticker_ribbon: 'premium_layout_ribbon',
        sticker_pill: 'premium_layout_pill'
    };

    var GROUP_LABELS = {
        theme: 'Theme',
        typography: 'Typography',
        google_logo: 'Google Logo',
        widget: 'Widget',
        header: 'Header',
        navigation: 'Navigation',
        border: 'Widget Border',
        widget_padding: 'Widget Padding',
        spacing: 'Spacing',
        filters: 'Filters',
        display: 'Display Options',
        ai: 'AI Review Summary',
        ai_enable: 'AI Review Summary',
        ai_style: 'Summary Style',
        ai_label: 'Summary Label',
        ai_stars: 'Summary Stars',
        ai_content: 'Summary Content',
        ai_panel: 'Review Panel',
        photos: 'Review Photos',
        review_photos: 'Customer-uploaded Review Photos',
        reviewer_avatars: 'Reviewer Profile Photos',
        json_ld: 'Structured Data',
        branding: 'Branding',
        panel_show: 'Review Panel',
        panel_style: 'Panel Style',
        panel_colors: 'Panel Colours',
        panel_content: 'Panel Content',
        rating: 'Rating Label',
        rating_score: 'Rating Score',
        star_rating: 'Rating Stars',
        header_title: 'Widget Title',
        header_stars: 'Rating Stars',
        card_stars: 'Card Stars',
        review_cards: 'Review Cards',
        card_reviewer_name: 'Reviewer Name',
        card_review_date: 'Review Date',
        curation: 'Content',
        limits: 'Display limits',
        placement: 'Placement',
        display_mode: 'Display Mode',
        float_position: 'Screen Position',
        device_visibility: 'Visibility',
        float_offsets: 'Offset From Edge',
        outer_spacing: 'Outer Spacing',
        widget_width: 'Width',
        review_count: 'Review Count',
        feed_display: 'Review Cards',
        feed_review_button: 'Review Button',
        feed_footer_button: 'Footer Button',
        install_shortcode: 'WordPress Shortcode',
        install_embed: 'HTML Embed',
    };

    var SECTION_ACCORDION_IDS = {
        options: true,
        reviews: true,
        install: true,
        'ai-summary': true,
        customize: true,
        panel: true,
        settings: true,
    };

    function sectionDisplayTitle(section) {
        var id = section && (section.id || section);
        var title = (section && typeof section === 'object') ? String(section.title || '') : '';
        if (String(id || '') === 'panel' && (!title || title === 'Panel')) {
            return 'Review Panel';
        }
        return title || String(id || '');
    }

    // Maps spacing_elements keys → web Customize accordion / nested labels.
    var CUSTOMIZE_SPACING_NEST = {
        logo: { parent: 'google_logo', label: 'Google Logo', nested: false },
        rating_label: { parent: 'rating', label: 'Rating Label', nested: false },
        rating_value: { parent: 'rating_score', label: 'Rating Score', nested: false },
        stars: { parent: 'star_rating', label: 'Star Rating', nested: false },
        review_count: { parent: 'review_count', label: 'Review Count', nested: false },
        verified_badge: { parent: 'review_count', label: 'Verified Badge', nested: true },
        showcase_title: { parent: 'header', label: 'Widget Title', nested: true },
        business_name: { parent: 'header', label: 'Business Name', nested: true },
        header_stars: { parent: 'header', label: 'Rating Stars', nested: true },
        cta: { parent: 'header', label: 'Review Button', nested: true },
        card_stars: { parent: 'review_cards', label: 'Card Stars', nested: true },
        review_card_text: { parent: 'review_cards', label: 'Review Text', nested: true },
        review_card_author: { parent: 'review_cards', label: 'Reviewer Name', nested: true },
        review_card_date: { parent: 'review_cards', label: 'Review Date', nested: true },
        slide_stars: { parent: 'review_cards', label: 'Card Stars', nested: true },
    };

    function escHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    var placementKeys = ['widget_display_mode', 'widget_float_position', 'widget_float_offsets', 'widget_device_visibility'];

    // Older service responses may still group schema in Settings or omit Language.
    function ensureLanguageSeoTabs(editor) {
        var cfg = window.grwiCustomize || {};
        editor = editor || {};
        var builder = editor.builder = editor.builder || {};
        // Older editor responses include the web-only CSS field on every layout.
        var fields = builder.fields = (Array.isArray(builder.fields) ? builder.fields : []).filter(function (field) {
            return field.key !== 'custom_css' && field.group !== 'custom_css';
        });
        var panelMode = fieldByKey(fields, 'flyout_max_reviews_mode');
        if (panelMode && !fieldByKey(fields, 'flyout_max_reviews')) {
            fields.push({ key: 'flyout_max_reviews', type: 'number', section: 'panel', group: 'panel_layout',
                label: 'Number of reviews', min: 1, max: 500, layouts: panelMode.layouts,
                locked: panelMode.locked, upgrade_feature: panelMode.upgrade_feature,
                show_when: { flyout_max_reviews_mode: 'custom' } });
        }
        // Mirror GRWI_Customize::language_seo_tabs for refreshed and cached layouts.
        var spacingKeys = ['widget_align', 'widget_width_mode', 'widget_width_custom', 'badge_alignment', 'pill_alignment', 'widget_outer_spacing'];
        fields.forEach(function (field) {
            var placement = placementKeys.indexOf(field.key) >= 0;
            if (placement || spacingKeys.indexOf(field.key) >= 0) {
                field.section = 'style';
                field.group = placement ? 'placement' : 'layout_spacing';
            } else if ((field.section === 'settings' || field.section === 'options') && field.key !== 'enable_json_ld') {
                field.section = 'layout';
            }
        });
        var seoField = fields.find(function (field) { return field.key === 'enable_json_ld'; });
        if (seoField) seoField.section = 'seo';
        else { seoField = {key:'enable_json_ld',type:'checkbox',section:'seo',group:'json_ld',label:'Enable review & rating schema',locked:true,upgrade_feature:'json_ld'}; fields.push(seoField); }
        if (!fields.some(function (field) { return field.key === 'language'; })) fields.push({key:'language',type:'select',section:'language',label:'Widget language',options:cfg.languageOptions || []});
        // Display old saved Dutch values canonically without persisting or resetting config.
        ['config','draft_config'].forEach(function(key){
            if (!editor[key]) return;
            ['language','ai_summary_language_override'].forEach(function(field){if(editor[key][field]==='nl')editor[key][field]='nl-NL';});
        });
        if (Array.isArray(cfg.languageOptions) && cfg.languageOptions.length) {
            fields.forEach(function(field){
                if (field.key==='language') field.options=cfg.languageOptions;
                if (field.key==='ai_summary_language_override') field.options=[{value:'follow',label:'Follow widget language'}].concat(cfg.languageOptions.filter(function(option){return option.value!=='auto';}));
            });
        }
        var sections = (builder.sections || []).filter(function (section) { return ['language','seo','settings','options'].indexOf(section.id)<0; });
        var install = sections.findIndex(function (section) { return section.id === 'install'; });
        sections.splice(install < 0 ? sections.length : install,0,
            {id:'language',title:'Language',subtitle:'Choose the language visitors see in your widget.'},
            {id:'seo',title:'SEO',subtitle:'Review and rating structured data',locked:!!seoField.locked,upgrade_feature:'json_ld'});
        var order=['layout','reviews','style','customize','ai-summary','panel','language','seo','install'];
        sections.sort(function(a,b){return order.indexOf(a.id)-order.indexOf(b.id);});
        sections.forEach(function(section){if(section.id==='ai-summary')section.title='AI Summary';});
        builder.sections = sections;
        return editor;
    }

    function readEditor() {
        if (activeEditorRef && activeEditorRef.builder) return activeEditorRef;
        var $json = $('#grwi-customize-editor');
        if (!$json.length) {
            return {};
        }
        try {
            return ensureLanguageSeoTabs(JSON.parse($json.text() || '{}') || {});
        } catch (e) {
            return {};
        }
    }

    function dropLegacyOptionsNav(editor) {
        if (!(window.grwiCustomize || {}).mergedSettingsNav || !editor || typeof editor !== 'object') {
            return editor;
        }
        if (!editor.builder || typeof editor.builder !== 'object') {
            editor.builder = {};
        }
        var sections = Array.isArray(editor.builder.sections) ? editor.builder.sections : [];
        editor.builder.sections = sections.filter(function (section) {
            return !(section && section.id === 'options');
        });
        var placementFieldKeys = {
            widget_display_mode: true,
            widget_float_position: true,
            widget_device_visibility: true,
            widget_float_offsets: true,
            widget_align: true
        };
        var placementGroups = {
            placement: true,
            display_mode: true,
            float_position: true,
            device_visibility: true,
            float_offsets: true
        };
        var fields = Array.isArray(editor.builder.fields) ? editor.builder.fields : [];
        editor.builder.fields = fields.map(function (field) {
            if (!field) {
                return field;
            }
            var copy = field;
            var changed = false;
            if (field.section === 'options') {
                copy = $.extend({}, field);
                copy.section = 'settings';
                changed = true;
            }
            if ((copy.section === 'settings' || field.section === 'options')
                && (placementFieldKeys[copy.key] || placementGroups[copy.group])) {
                if (!changed) {
                    copy = $.extend({}, copy);
                }
                copy.group = 'placement';
                copy.section = 'settings';
            }
            return copy;
        });
        return ensureLanguageSeoTabs(editor);
    }

    function layoutFullDefaultsForEditor(editor) {
        editor = editor || readEditor();
        var previewMeta = (editor.builder && editor.builder.preview) || {};
        var layout = (editor.builder && editor.builder.layout) || editor.layout || 'badge_card';
        var theme = (editor.config && editor.config.theme) || 'light';
        theme = theme === 'dark' ? 'dark' : 'light';
        var bundle = previewMeta.layout_full_defaults;
        if (!bundle) {
            return {};
        }
        if (bundle.light || bundle.dark) {
            return $.extend({}, bundle[theme] || bundle.light || {});
        }
        var perLayout = bundle[layout];
        if (perLayout && (perLayout.light || perLayout.dark)) {
            return $.extend({}, perLayout[theme] || perLayout.light || {});
        }
        return $.extend({}, perLayout || bundle);
    }

    function colorPickerDefaultsForEditor(editor) {
        editor = editor || readEditor();
        var previewMeta = (editor.builder && editor.builder.preview) || {};
        var theme = (editor.config && editor.config.theme) || 'light';
        theme = theme === 'dark' ? 'dark' : 'light';
        var bundle = previewMeta.color_picker_defaults;
        if (!bundle) {
            return {};
        }
        return $.extend({}, bundle[theme] || bundle.light || {});
    }

    function layoutDefaultColorForField(fieldKey, editor) {
        if (!fieldKey) {
            return '';
        }
        var pickerDefaults = colorPickerDefaultsForEditor(editor);
        if (Object.prototype.hasOwnProperty.call(pickerDefaults, fieldKey)) {
            var pickerValue = pickerDefaults[fieldKey];
            if (pickerValue != null && String(pickerValue).trim() !== '') {
                return String(pickerValue).trim();
            }
        }
        var defaults = layoutFullDefaultsForEditor(editor);
        if (!Object.prototype.hasOwnProperty.call(defaults, fieldKey)) {
            return '';
        }
        var value = defaults[fieldKey];
        if (value == null || String(value).trim() === '') {
            return '';
        }
        return String(value).trim();
    }

    function cssColorToHex(raw) {
        var val = String(raw || '').trim();
        if (!val) {
            return '';
        }
        if (/^#[0-9a-fA-F]{6}$/.test(val)) {
            return val.toLowerCase();
        }
        if (/^#[0-9a-fA-F]{3}$/.test(val)) {
            return ('#' + val.charAt(1) + val.charAt(1) + val.charAt(2) + val.charAt(2) + val.charAt(3) + val.charAt(3)).toLowerCase();
        }
        var rgba = val.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
        if (rgba) {
            var r = Math.max(0, Math.min(255, Math.round(parseFloat(rgba[1]))));
            var g = Math.max(0, Math.min(255, Math.round(parseFloat(rgba[2]))));
            var b = Math.max(0, Math.min(255, Math.round(parseFloat(rgba[3]))));
            return '#' + [r, g, b].map(function (part) {
                return part.toString(16).padStart(2, '0');
            }).join('');
        }
        return '';
    }

    function normalizeHexColor(raw) {
        return cssColorToHex(raw) || '';
    }

    function isMulticolourColorValue(raw) {
        var val = String(raw == null ? '' : raw).trim().toLowerCase();
        return val === '' || val === 'multicolour' || val === 'multicolor';
    }

    function colorFieldEmptyMeansMulticolour(field) {
        return !!(field && field.empty_means_multicolour);
    }

    function typographyRoleFromColorField(fieldKey) {
        var match = String(fieldKey || '').match(/^typo_(.+)_color$/);
        return match ? match[1] : '';
    }

    function typographyColorSemantic(role) {
        if (role === 'rating_label') {
            return 'accent';
        }
        if (role === 'review_count' || role === 'review_date' || role === 'flyout_label') {
            return 'muted';
        }
        if (role === 'link') {
            return 'link';
        }
        if (role === 'button') {
            return 'button';
        }
        return 'fg';
    }

    function typographyThemeSemantics(editor) {
        editor = editor || readEditor();
        var theme = (editor.config && editor.config.theme) || 'light';
        theme = theme === 'dark' ? 'dark' : 'light';
        var primary = String((editor.config && editor.config.primary_color) || '').trim();
        if (!primary) {
            var defaults = layoutFullDefaultsForEditor(editor);
            primary = String(defaults.primary_color || '').trim();
        }
        if (!primary) {
            primary = '#1e3a8a';
        }
        return {
            fg: theme === 'dark' ? '#f8fafc' : '#0f172a',
            muted: theme === 'dark' ? 'rgba(248,250,252,.68)' : '#64748b',
            accent: primary,
            link: '#1a73e8',
            button: '#ffffff',
        };
    }

    function typographyResolvedSwatchColor(fieldKey, editor) {
        var role = typographyRoleFromColorField(fieldKey);
        if (!role) {
            return '';
        }
        var sem = typographyThemeSemantics(editor);
        return sem[typographyColorSemantic(role)] || sem.fg;
    }

    function colorSwatchValueForField(key, storedValue, editor, fieldMeta) {
        var isUnset = storedValue === '' || storedValue == null;
        if (colorFieldEmptyMeansMulticolour(fieldMeta) && (isUnset || isMulticolourColorValue(storedValue))) {
            return 'multicolour';
        }
        if (!isUnset) {
            return normalizeHexColor(storedValue) || '#000000';
        }
        if (typographyRoleFromColorField(key)) {
            var typoSwatch = normalizeHexColor(typographyResolvedSwatchColor(key, editor));
            if (typoSwatch) {
                return typoSwatch;
            }
        }
        if (key === 'header_star_color' || key === 'card_star_color') {
            var starDefault = normalizeHexColor(layoutDefaultColorForField('star_color', editor));
            if (starDefault) {
                return starDefault;
            }
        }
        var defaultColor = normalizeHexColor(layoutDefaultColorForField(key, editor));
        return defaultColor || '#ffffff';
    }

    function colorResetIconSvg() {
        return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">' +
            '<path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h5M16 16v-5h-5M5.5 14.5A6 6 0 1 0 6 6l-1.5 3"/>' +
            '</svg>';
    }

    function syncColorFieldSwatch(key, editor, fieldMeta) {
        if (!key) {
            return;
        }
        var $field = $('[data-grwi-color-field="' + key + '"]');
        if (!$field.length) {
            return;
        }
        var stored = $('[data-config-key="' + key + '"]').val();
        var isUnset = stored === '' || stored == null;
        var swatchValue = colorSwatchValueForField(key, stored, editor, fieldMeta);
        var isMulticolour = swatchValue === 'multicolour';
        $field.toggleClass('is-multicolour', isMulticolour);
        $field.find('.grw-color-input').val(isMulticolour ? '#ffffff' : swatchValue);
        $field.find('.grw-color-hex').val(isUnset || isMulticolour ? '' : String(swatchValue || '').toUpperCase());
        $field.toggleClass('is-unset', !!($field.find('.grw-color-input').data('allowEmpty') && isUnset && !isMulticolour));
    }

    function syncAllColorFieldSwatches(editor) {
        var colorMeta = {};
        (editor.builder && editor.builder.colors || []).forEach(function (field) {
            colorMeta[field.key] = field;
        });
        $('[data-grwi-color-field]').each(function () {
            var key = $(this).data('grwi-color-field');
            syncColorFieldSwatch(key, editor, colorMeta[key] || null);
        });
    }

    function layoutFamilyFromLayout(layout, editor) {
        editor = editor || readEditor();
        var map = (editor.builder && editor.builder.layout_families) || {};
        if (map[layout]) {
            return map[layout];
        }
        layout = String(layout || '');
        if (layout === 'feed_slider' || layout === 'showcase' || layout === 'slider') {
            return 'showcase';
        }
        if (layout.indexOf('badge_') === 0) {
            return 'badge';
        }
        if (layout.indexOf('sticker_') === 0) {
            return 'pill';
        }
        if (layout.indexOf('feed_') === 0) {
            return layout.replace(/^feed_/, '');
        }
        return layout.split('_')[0] || layout;
    }

    function typographyElementVisibleInConfig(role, config, layout, typography, editor, ignoreVisibility) {
        editor = editor || readEditor();
        var roleMeta = null;
        (typography.roles || []).some(function (entry) {
            if (entry.role === role) {
                roleMeta = entry;
                return true;
            }
            return false;
        });
        if (!roleMeta || !roleMeta.layouts || roleMeta.layouts.indexOf(layout) < 0) {
            return false;
        }
        if (ignoreVisibility) {
            return true;
        }
        var element = roleMeta.visibility_element;
        var merged = $.extend({}, layoutFullDefaultsForEditor(editor), config || {});
        var family = layoutFamilyFromLayout(layout, editor);
        if (element === '__flyout__') {
            return true;
        }
        if (element === '__link__') {
            if (!isFeedLayoutKey(layout)) {
                return true;
            }
            var viewAllKey = family + '_show_view_all';
            if (Object.prototype.hasOwnProperty.call(merged, viewAllKey)) {
                return configFlagTruthy(merged, viewAllKey);
            }
            return configFlagTruthy(merged, 'show_view_all');
        }
        if (role === 'button') {
            if (!isFeedLayoutKey(layout)) {
                var writeKey = family + '_show_write_review';
                if (Object.prototype.hasOwnProperty.call(merged, writeKey)) {
                    return configFlagTruthy(merged, writeKey) && configFlagTruthy(merged, 'show_write_review_button');
                }
                return configFlagTruthy(merged, 'show_write_review_button');
            }
            var headerCtaKey = family + '_show_write_review';
            if (Object.prototype.hasOwnProperty.call(merged, headerCtaKey) && configFlagTruthy(merged, headerCtaKey)) {
                return true;
            }
            var footerViewAllKey = family + '_show_view_all';
            if (Object.prototype.hasOwnProperty.call(merged, footerViewAllKey) && configFlagTruthy(merged, footerViewAllKey)) {
                return true;
            }
            return String(merged.feed_review_button_mode || 'show_more') === 'show_more';
        }
        if (!element) {
            return true;
        }
        if (element === 'review_count') {
            return reviewsDisplayReviewCountPreviewVisible(merged, layout);
        }
        var key = family + '_show_' + element;
        if (Object.prototype.hasOwnProperty.call(merged, key)) {
            return configFlagTruthy(merged, key);
        }
        return true;
    }

    function feedHeaderVisibleInConfig(config, layout) {
        if (!isFeedLayoutKey(layout)) {
            return false;
        }
        return configFlagTruthy(config, 'feed_header_show');
    }

    function feedHeaderStarsVisibleInConfig(config, layout) {
        if (!isFeedLayoutKey(layout)) {
            return false;
        }
        var family = layoutFamilyFromLayout(layout, readEditor());
        var starKey = family === 'carousel' ? family + '_show_header_stars' : family + '_show_stars';
        return configFlagTruthy(config, starKey);
    }

    function configFlagTruthy(config, key) {
        if (!config || !Object.prototype.hasOwnProperty.call(config, key)) {
            return true;
        }
        var value = config[key];
        return value !== false && value !== 0 && value !== '0' && value !== '';
    }

    function previewVisibleRule(rule, config, layout, editor) {
        if (!rule) {
            return true;
        }
        editor = editor || readEditor();
        var withoutChrome = (editor.builder && editor.builder.layouts_without_google_logo_chrome) || [];
        if (rule === 'google_logo_background') {
            if (withoutChrome.indexOf(layout) >= 0) {
                return false;
            }
            return configFlagTruthy(config, 'google_logo_show_bg');
        }
        if (rule === 'google_logo_chrome') {
            return configFlagTruthy(config, 'google_logo_show_bg') || configFlagTruthy(config, 'google_logo_show_border');
        }
        if (rule === 'google_logo_border') {
            return configFlagTruthy(config, 'google_logo_show_border');
        }
        if (rule === 'review_count' || rule === 'read_more' || rule === 'view_all' || rule === 'write_review') {
            return reviewsDisplayOptionPreviewVisible(rule, config, layout);
        }
        if (rule === 'feed_header') {
            return isFeedLayoutKey(layout);
        }
        if (rule === 'feed_header_stars') {
            return feedHeaderStarsVisibleInConfig(config, layout);
        }
        return true;
    }

    function reviewsDisplayOptionKeyForElement(element) {
        return {
            review_count: 'show_review_count',
            read_more: 'show_read_more',
            view_all: 'show_view_all',
            write_review: 'show_write_review_button',
        }[element] || '';
    }

    function reviewsDisplayOptionLayouts(optionKey, editor) {
        editor = editor || readEditor();
        var map = (editor.builder && editor.builder.reviews_display_option_layouts) || {};
        return map[optionKey] || [];
    }

    function reviewsDisplayReviewCountPreviewVisible(config, layout) {
        var family = layoutFamilyFromLayout(layout, readEditor());
        var familyKey = family + '_show_review_count';
        if (Object.prototype.hasOwnProperty.call(config, familyKey) && !configFlagTruthy(config, familyKey)) {
            return false;
        }
        if (Object.prototype.hasOwnProperty.call(config, 'show_review_count') && !configFlagTruthy(config, 'show_review_count')) {
            return false;
        }
        if (!isFeedLayoutKey(layout)) {
            return true;
        }
        if (!configFlagTruthy(config, 'feed_header_show_review_count')) {
            return false;
        }
        return true;
    }

    function reviewsDisplayOptionPreviewVisible(element, config, layout) {
        var optionKey = reviewsDisplayOptionKeyForElement(element);
        if (!optionKey) {
            return true;
        }
        var allowedLayouts = reviewsDisplayOptionLayouts(optionKey);
        if (allowedLayouts.length && allowedLayouts.indexOf(layout) < 0) {
            return false;
        }
        if (element === 'review_count') {
            return reviewsDisplayReviewCountPreviewVisible(config, layout);
        }
        if (element === 'read_more') {
            var readMoreKey = layoutFamilyFromLayout(layout, readEditor()) + '_show_read_more';
            if (Object.prototype.hasOwnProperty.call(config, readMoreKey)) {
                return configFlagTruthy(config, readMoreKey);
            }
            return true;
        }
        return false;
    }

    function isFeedLayoutKey(layout) {
        return String(layout || '').indexOf('feed_') === 0;
    }

    function layoutUsesFixedWidth(layout) {
        var key = String(layout || '');
        return key === 'sticker_light' || key === 'sticker_bold';
    }

    function defaultWidgetWidthModeForLayout(layout) {
        if (layoutUsesFixedWidth(layout)) return 'auto';
        return isFeedLayoutKey(layout) ? 'full' : 'auto';
    }

    function normalizeBuilderWidgetWidthMode(value, layout) {
        if (layoutUsesFixedWidth(layout)) return 'auto';
        var v = String(value == null ? '' : value).toLowerCase();
        if (v === 'fit') return isFeedLayoutKey(layout) ? 'fit' : 'auto';
        if (v === 'fixed') return defaultWidgetWidthModeForLayout(layout);
        if (v === 'custom' || v === 'full') return v;
        if (v === 'auto') return isFeedLayoutKey(layout) ? 'full' : 'auto';
        return defaultWidgetWidthModeForLayout(layout);
    }

    function widgetAlignmentShouldShow(layout, config) {
        var mode = normalizeBuilderWidgetWidthMode(config && config.widget_width_mode, layout);
        if (layoutUsesFixedWidth(layout)) return true;
        if (mode === 'full') return false;
        if (isFeedLayoutKey(layout)) return mode === 'custom' || mode === 'fit';
        return true;
    }

    function contentAlignmentShouldShow(layout, config) {
        var mode = normalizeBuilderWidgetWidthMode(config && config.widget_width_mode, layout);
        if (layoutUsesFixedWidth(layout)) return false;
        if (isFeedLayoutKey(layout)) return false;
        var key = String(layout || '');
        if (key.indexOf('badge_') !== 0 && key.indexOf('sticker_') !== 0) return false;
        return mode === 'full' || mode === 'custom';
    }

    function layoutIdAliases(layout) {
        var id = String(layout || '');
        var aliases = [id];
        if (id.indexOf('feed_') === 0) {
            aliases.push(id.slice(5));
        } else if (['list', 'grid', 'masonry', 'carousel', 'slider', 'showcase'].indexOf(id) >= 0) {
            aliases.push('feed_' + id);
        }
        return aliases;
    }

    function fieldLayoutsAllow(field, layout) {
        if (!field || !Array.isArray(field.layouts) || !field.layouts.length) {
            return true;
        }
        var aliases = layoutIdAliases(layout);
        for (var i = 0; i < aliases.length; i++) {
            if (field.layouts.indexOf(aliases[i]) >= 0) {
                return true;
            }
        }
        return false;
    }

    function supportsFloatingLayout(builder, layout) {
        var layouts = builder && builder.floating_layouts;
        return Array.isArray(layouts) ? layouts.indexOf(layout) >= 0 : !isFeedLayoutKey(layout);
    }

    function fieldVisible(field, config, layout) {
        if (field.key === 'widget_align') {
            if (!widgetAlignmentShouldShow(layout, config || {})) {
                return false;
            }
        }
        if (field.key === 'badge_alignment' || field.key === 'pill_alignment') {
            if (!contentAlignmentShouldShow(layout, config || {})) {
                return false;
            }
        }
        // Saved *_card_alignment still applies in preview/embed; hide the control.
        if (field.key !== 'flyout_card_alignment' && /_card_alignment$/.test(String(field.key || ''))) {
            return false;
        }
        if (!fieldLayoutsAllow(field, layout)) {
            return false;
        }
        var editor = readEditor();
        if (field.preview_visible && !previewVisibleRule(field.preview_visible, config, layout, editor)) {
            return false;
        }
        if (field.visibility_element) {
            var elements = String(field.visibility_element).split(',').map(function (part) {
                return part.trim();
            }).filter(Boolean);
            var anyVisible = elements.some(function (element) {
                return styleElementVisibleInConfig(element, config, layout, editor);
            });
            if (!anyVisible) {
                return false;
            }
        }
        if (field.show_unless) {
            var unlessKeys = Object.keys(field.show_unless);
            for (var i = 0; i < unlessKeys.length; i++) {
                var unlessKey = unlessKeys[i];
                var unlessValues = field.show_unless[unlessKey];
                var current = String(config[unlessKey]);
                if (Array.isArray(unlessValues)) {
                    if (unlessValues.indexOf(current) >= 0) {
                        return false;
                    }
                } else if (current === String(unlessValues)) {
                    return false;
                }
            }
        }
        if (!field.show_when) {
            return true;
        }
        var keys = Object.keys(field.show_when);
        for (var j = 0; j < keys.length; j++) {
            var key = keys[j];
            if (key === 'widget_display_mode' && !supportsFloatingLayout(editor.builder, layout)) {
                continue;
            }
            if (String(config[key]) !== String(field.show_when[key])) {
                return false;
            }
        }
        return true;
    }

    function styleElementVisibleInConfig(element, config, layout, editor) {
        editor = editor || readEditor();
        var merged = $.extend({}, layoutFullDefaultsForEditor(editor), config || {});
        var family = layoutFamilyFromLayout(layout, editor);
        if (element === 'google_logo') {
            if (isFeedLayoutKey(layout)) {
                return configFlagTruthy(merged, 'feed_header_show_google_logo');
            }
            return configFlagTruthy(merged, family + '_show_google_logo') && configFlagTruthy(merged, 'google_logo_visible');
        }
        if (element === 'review_count') {
            if (!reviewsDisplayReviewCountPreviewVisible(merged, layout)) {
                return false;
            }
            // Global show_review_count (Customize → Header) must also stay on.
            if (Object.prototype.hasOwnProperty.call(merged, 'show_review_count')
                && !configFlagTruthy(merged, 'show_review_count')) {
                return false;
            }
            return true;
        }
        if (element === 'verified_badge') {
            return configFlagTruthy(merged, 'show_verified_badge_on_review_count')
                && configFlagTruthy(merged, family + '_show_verified_badge');
        }
        if (element === 'write_review') {
            if (isFeedLayoutKey(layout)) {
                return configFlagTruthy(merged, family + '_show_write_review');
            }
            return configFlagTruthy(merged, 'show_write_review_button')
                && configFlagTruthy(merged, family + '_show_write_review');
        }
        if (element === 'stars') {
            if (family === 'carousel') {
                return configFlagTruthy(merged, 'carousel_show_header_stars')
                    || configFlagTruthy(merged, 'carousel_show_slide_stars');
            }
            // Badge/sticker: only {family}_show_stars. Absent _show_card_stars must not
            // default-true via configFlagTruthy (that kept Star rating panels visible).
            if (family === 'badge' || family === 'pill') {
                return configFlagTruthy(merged, family + '_show_stars');
            }
            if (configFlagTruthy(merged, family + '_show_stars')) {
                return true;
            }
            if (Object.prototype.hasOwnProperty.call(merged, family + '_show_card_stars')) {
                return configFlagTruthy(merged, family + '_show_card_stars');
            }
            return false;
        }
        if (element === 'header_stars') {
            return feedHeaderStarsVisibleInConfig(merged, layout);
        }
        if (element === 'card_stars') {
            if (family === 'carousel') {
                return configFlagTruthy(merged, 'carousel_show_slide_stars');
            }
            if (Object.prototype.hasOwnProperty.call(merged, family + '_show_card_stars')) {
                return configFlagTruthy(merged, family + '_show_card_stars');
            }
            return configFlagTruthy(merged, family + '_show_stars');
        }
        if (element === 'author_meta') {
            return configFlagTruthy(merged, family + '_show_author')
                || configFlagTruthy(merged, family + '_show_author_avatar')
                || configFlagTruthy(merged, family + '_show_date')
                || configFlagTruthy(merged, family + '_show_google_posted');
        }
        var key = family + '_show_' + element;
        if (Object.prototype.hasOwnProperty.call(merged, key)) {
            return configFlagTruthy(merged, key);
        }
        return true;
    }

    function isAppearanceUpgradeFeature(feature) {
        return feature === 'advanced_customisation' || feature === 'builder_customize';
    }

    function groupFields(fields, sectionId) {
        var groups = {};
        var groupOrder = [];
        (fields || []).forEach(function (field) {
            if (field.section !== sectionId) {
                return;
            }
            var group = field.group || 'default';
            if (!groups[group]) {
                groups[group] = [];
                groupOrder.push(group);
            }
            groups[group].push(field);
        });
        groups.__order = groupOrder;
        return groups;
    }

    function isCompositeFieldType(type) {
        return type === 'outer_spacing' || type === 'float_offsets' || type === 'device_visibility' || type === 'static_hint';
    }

    function groupCardTitle(groupKey, fields) {
        if (GROUP_LABELS[groupKey]) {
            return GROUP_LABELS[groupKey];
        }
        if (fields.length === 1 && fields[0].label) {
            return fields[0].label;
        }
        return String(groupKey || 'Options').replace(/_/g, ' ').replace(/\b\w/g, function (letter) {
            return letter.toUpperCase();
        });
    }

    function renderCardHeading(label) {
        return '<div class="grw-field grw-field--card-head"><span class="grw-field__label">' + escHtml(label) + '</span></div>';
    }

    var accordionSeq = 0;

    function nextAccordionId(groupKey, title) {
        accordionSeq += 1;
        var slug = String(groupKey || title || 'section')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'section';
        return 'grwi-acc-' + slug + '-' + accordionSeq;
    }

    function optionLabelForValue(options, value) {
        var found = '';
        (options || []).some(function (opt) {
            if (String(opt.value) === String(value)) {
                found = opt.label || String(opt.value);
                return true;
            }
            return false;
        });
        if (found) {
            return found;
        }
        if (value == null || value === '') {
            return '';
        }
        return String(value);
    }

    function accordionValueFromField(field, config) {
        if (!field || !field.key) {
            return null;
        }
        if (field.type !== 'select' && field.type !== 'radio' && field.type !== 'visual') {
            return null;
        }
        if (!field.options || !field.options.length) {
            return null;
        }
        var lookupValue = config ? config[field.key] : undefined;
        if (field.key === 'review_sort') {
            lookupValue = canonicalReviewSortField(lookupValue, config && config.review_order, reviewSortAllowsPhotos(field));
        }
        var label = optionLabelForValue(field.options, lookupValue);
        if (!label) {
            return null;
        }
        return { key: field.key, label: label };
    }

    function accordionPlanPill(planKey) {
        var cfg = window.grwiCustomize || {};
        var i18n = cfg.i18n || {};
        if (planKey === 'business') {
            return i18n.businessPlan || 'BUSINESS PLAN';
        }
        return i18n.sitePlan || 'SITE PLAN';
    }

    function compactPlanBadgeText(planKey) {
        var cfg = window.grwiCustomize || {};
        var i18n = cfg.i18n || {};
        if (planKey === 'agency') {
            return i18n.agencyPlanCompact || 'AGENCY';
        }
        if (planKey === 'business') {
            return i18n.businessPlanCompact || 'BUSINESS';
        }
        return i18n.sitePlanCompact || 'SITE';
    }

    function planPrettyName(planKey) {
        var cfg = window.grwiCustomize || {};
        var i18n = cfg.i18n || {};
        if (planKey === 'agency') {
            return i18n.agencyPlanName || 'Agency';
        }
        if (planKey === 'business') {
            return i18n.businessPlanName || 'Business';
        }
        return i18n.sitePlanName || 'Site';
    }

    function planRequirementLabel(planKey) {
        var cfg = window.grwiCustomize || {};
        var i18n = cfg.i18n || {};
        if (planKey === 'agency') {
            return i18n.requiresAgencyPlan || 'Requires Agency plan';
        }
        if (planKey === 'business') {
            return i18n.requiresBusinessPlan || 'Requires Business plan or above';
        }
        return i18n.requiresSitePlan || 'Requires Site plan or above';
    }

    function premiumPreviewLockLabel(planKey) {
        var cfg = window.grwiCustomize || {};
        var i18n = cfg.i18n || {};
        var tpl = i18n.premiumPreviewLock || 'Preview freely — %s is required to publish';
        return tpl.replace('%s', planPrettyName(planKey));
    }

    function renderPlanBadge(planKey, options) {
        options = options || {};
        var premiumPreview = !!options.premiumPreview;
        var compact = options.compact !== false;
        var text = compact ? compactPlanBadgeText(planKey) : accordionPlanPill(planKey);
        var label = premiumPreview ? premiumPreviewLockLabel(planKey) : planRequirementLabel(planKey);
        var classes = 'grw-collapse__pill grw-plan-badge';
        if (compact) {
            classes += ' grw-plan-badge--compact';
        }
        if (premiumPreview) {
            classes += ' grw-plan-badge--preview';
        }
        if (planKey === 'business') {
            classes += ' grw-plan-badge--business';
        }
        return '<span class="' + classes + '" title="' + escHtml(label) + '" aria-label="' + escHtml(label) + '">' +
            escHtml(text) + '</span>';
    }

    function renderEntitlementLock(options) {
        options = options || {};
        var premiumPreview = !!options.premiumPreview;
        var label = premiumPreview ? premiumPreviewLockLabel(options.plan) : (options.label || planRequirementLabel(options.plan));
        var classes = 'grw-collapse__lock' + (premiumPreview ? ' grw-collapse__lock--preview' : '');
        return '<svg class="' + classes + '" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"' +
            ' title="' + escHtml(label) + '" aria-label="' + escHtml(label) + '">' +
            '<path stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" ' +
            'd="M16.5 10.5V7.75a4.5 4.5 0 10-9 0V10.5m-.75 0h10.5c.966 0 1.75.784 1.75 1.75v7A1.75 1.75 0 0117.25 21H6.75A1.75 1.75 0 015 19.25v-7c0-.966.784-1.75 1.75-1.75z"/>' +
            '</svg>';
    }

    function accordionLockIconSvg() {
        return renderEntitlementLock({});
    }

    function accordionChromeFromOptions(options, extra) {
        var chrome = {};
        if (options) {
            if (options.locked) {
                chrome.locked = true;
                chrome.plan = options.plan;
                if (options.pill) {
                    chrome.pill = options.pill;
                }
            }
            if (options.premiumPreview) {
                chrome.premiumPreview = true;
                chrome.plan = options.plan || chrome.plan;
            }
            if (options.overflowVisible) {
                chrome.overflowVisible = true;
            }
            if (options.value) {
                chrome.value = options.value;
                if (options.valueKey) {
                    chrome.valueKey = options.valueKey;
                }
            }
        }
        if (extra) {
            Object.keys(extra).forEach(function (key) {
                chrome[key] = extra[key];
            });
        }
        if (chrome.locked && editorIsPreviewFirst()) {
            chrome.premiumPreview = true;
            delete chrome.locked;
        }
        return chrome;
    }

    // Same glyphs and tile proportions as the web builder's accordion navigation.
    var ACCORDION_ICONS = {
        language: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c2.5 2.5 3.75 5.5 3.75 9S14.5 18.5 12 21C9.5 18.5 8.25 15.5 8.25 12S9.5 5.5 12 3Z',
        photo: 'M3 4h18v16H3ZM3 16l5-5 4 4 3-3 6 6M16 8h.01',
        verified: 'm12 2 3 2 3.5.5.5 3.5 2 3-2 3-.5 3.5-3.5.5-3 2-3-2-3.5-.5L4 15l-2-3 2-3 .5-3.5L8 4ZM8 12l3 3 5-6',
        shadow: 'M4 3h12v12H4ZM19 7h2v14H8v-3',
        google: 'M20 11.5h-8v3.25h4.6C15.9 17 14.2 18 12 18a6 6 0 1 1 4.1-10.4l2.4-2.4A9.4 9.4 0 1 0 21.4 12c0-.2 0-.4-.1-.5Z',
        people: 'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM5 21v-2a7 7 0 0 1 14 0v2M4 5a3 3 0 0 0 0 6m16-6a3 3 0 0 1 0 6',
        business: 'M4 21V3h12v18M2 21h20M8 7h4M8 11h4M8 15h4M16 11h4v10',
        calendar: 'M4 5h16v16H4ZM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2M8 18h2',
        corners: 'M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4m6 0h4a2 2 0 0 0 2-2v-4',
        button: 'M5 6h14a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3ZM8 12h8m-3-3 3 3-3 3',
        appearance: 'M4.098 19.902a3.75 3.75 0 0 0 5.304 0l6.401-6.402M6.75 21A3.75 3.75 0 0 1 3 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 0 0 3.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008Z',
        layout: 'M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z',
        spacing: 'M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15',
        elements: 'M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.01M3.75 12h.01M3.75 17.25h.01',
        animation: 'M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z',
        sparkles: 'M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z',
        header: 'M3 8.25V18a2.25 2.25 0 0 0 2.25 2.25h13.5A2.25 2.25 0 0 0 21 18V8.25m-18 0V6a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 6v2.25m-18 0h18',
        footer: 'M3 15.75V6a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 6v9.75m-18 0V18a2.25 2.25 0 0 0 2.25 2.25h13.5A2.25 2.25 0 0 0 21 18v-2.25m-18 0h18',
        cards: 'M6 6.878V6a2.25 2.25 0 0 1 2.25-2.25h7.5A2.25 2.25 0 0 1 18 6v.878m-12 0c.235-.083.487-.128.75-.128h10.5c.263 0 .515.045.75.128m-12 0A2.25 2.25 0 0 0 4.5 9v.878m13.5-3A2.25 2.25 0 0 1 19.5 9v.878m0 0a2.246 2.246 0 0 0-.75-.128H5.25c-.263 0-.515.045-.75.128m15 0A2.25 2.25 0 0 1 21 12v6a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 18v-6c0-.98.626-1.813 1.5-2.122',
        panel: 'M3.75 6A2.25 2.25 0 0 1 6 3.75h12A2.25 2.25 0 0 1 20.25 6v12A2.25 2.25 0 0 1 18 20.25H6A2.25 2.25 0 0 1 3.75 18V6ZM14.25 3.75v16.5',
        star: 'M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.563.563 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z',
        chat: 'M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z',
        link: 'M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244',
        arrows: 'M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5',
        code: 'M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5',
        tag: 'M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3ZM6 6h.008v.008H6V6Z',
        search: 'm21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z',
        funnel: 'M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z',
        sort: 'M3 4.5h14.25M3 9h9.75M3 13.5h9.75m4.5-4.5v12m0 0-3.75-3.75M17.25 21 21 17.25',
        document: 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z',
        hash: 'M5.25 8.25h15m-16.5 7.5h15m-1.8-13.5-3.9 19.5m-2.1-19.5-3.9 19.5',
        eye: 'M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
        pin: 'M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z',
        font: 'M5 19.5 12 4.5l7 15M7.8 14h8.4',
        pencil: 'm16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10',
    };

    var ACCORDION_ICON_NAMES = {
        placement: 'pin', layout_spacing: 'spacing', typography: 'font', widget: 'appearance',
        language: 'language', json_ld: 'code', limits: 'hash', filters: 'funnel', display: 'eye',
        sorting: 'sort', curation: 'document', filter_rating: 'star', filter_keywords: 'tag', filter_reviewers: 'people',
        reviewer_avatars: 'people', review_photos: 'photo', photo_filtering: 'funnel',
        element_order: 'arrows', widget_border: 'corners', widget_shadow: 'shadow',
        customize_header: 'header', header_container: 'spacing', header_widget_title: 'font',
        header_business_name: 'business', header_mosaic_badge: 'verified', header_ribbon_excerpt: 'chat',
        header_ribbon_toggle: 'button', feed_display: 'cards', card_layout: 'spacing',
        navigation: 'arrows', nav_style: 'arrows', pagination: 'arrows', feed_footer_button: 'footer',
        footer_behaviour: 'arrows', footer_arrangement: 'arrows', footer_typography: 'font',
        footer: 'footer',
        review_request: 'pencil', title: 'font', rating: 'tag', rating_score: 'hash',
        review_count: 'hash', header_review_count: 'hash', header_rating_score: 'hash',
        ai: 'sparkles', ai_style: 'layout', ai_elements: 'elements', ai_animation: 'animation',
        ai_preview: 'sparkles', ai_language: 'language', panel_show: 'panel', panel_style: 'appearance',
        panel_layout: 'panel', panel_header: 'star', panel_content: 'chat', panel_buttons: 'link',
        panel_review_date: 'calendar', panel_view_on_google: 'link', panel_rating_summary: 'star',
        panel_address: 'pin', 'WordPress Shortcode': 'tag', 'HTML Embed': 'code',
    };

    function accordionIconHtml(groupKey, title) {
        var name = ACCORDION_ICON_NAMES[groupKey] || ACCORDION_ICON_NAMES[title];
        if (!name) {
            var rules = [
                [/typography|font|title|heading/, 'font'], [/spacing|padding|width|size/, 'spacing'],
                [/background|colour|appearance|color|theme|chrome/, 'appearance'], [/logo/, 'google'],
                [/avatar|reviewer|author/, 'people'], [/photo/, 'photo'], [/verified/, 'verified'],
                [/business/, 'business'], [/date/, 'calendar'], [/button/, 'button'], [/star/, 'star'],
                [/count|score/, 'hash'], [/label|tag/, 'tag'], [/language/, 'language'],
                [/order|alignment|behaviour|position/, 'arrows'], [/link|read_more/, 'link'],
                [/ai|summary/, 'sparkles'], [/text|body|content/, 'document'], [/panel/, 'panel'],
            ];
            var match = rules.find(function (rule) { return rule[0].test(String(groupKey || title).toLowerCase()); });
            name = match ? match[1] : 'layout';
        }
        return '<span class="grw-accordion-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" ' +
            'stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="' + ACCORDION_ICONS[name] + '"/></svg></span>';
    }

    function renderElementRow(title, groupKey, options, nested) {
        if (!options || !options.switchHtml) return '';
        return '<div class="grw-element-row' + (nested ? ' grw-element-row--nested' : '') +
            '" data-grwi-accordion-key="' + escHtml(groupKey) + '">' +
            renderFeatureGroupHeader(title, options, groupKey) + '</div>';
    }

    function renderFeatureGroupHeader(title, options, groupKey) {
        options = options || {};
        var showLock = !!options.locked || !!options.premiumPreview;
        var html = '<span class="grw-collapse__label">';
        html += options.iconHtml || accordionIconHtml(groupKey, title);
        html += '<span class="grw-collapse__title">' + escHtml(/^(limits|filter_rating|filter_reviewers)$/.test(groupKey) ? title : String(title).replace(/(^|[\s/&—-])([a-z])/g, function (_, prefix, letter) { return prefix + letter.toUpperCase(); })) + '</span>';
        if (showLock || options.requirementTag) {
            html += options.pill
                ? '<span class="grw-collapse__pill grw-plan-badge grw-plan-badge--compact' +
                    (options.plan === 'business' ? ' grw-plan-badge--business' : '') +
                    (options.plan === 'agency' ? ' grw-plan-badge--agency' : '') + '" title="' +
                    escHtml(options.premiumPreview ? premiumPreviewLockLabel(options.plan) : planRequirementLabel(options.plan)) +
                    '" aria-label="' +
                    escHtml(options.premiumPreview ? premiumPreviewLockLabel(options.plan) : planRequirementLabel(options.plan)) +
                    '">' + escHtml(options.pill) + '</span>'
                : renderPlanBadge(options.plan, { premiumPreview: !!options.premiumPreview });
        }
        html += '</span>';
        html += '<span class="grw-collapse__meta">';
        if (options.value) {
            html += '<span class="grw-collapse__value"' +
                (options.valueKey ? ' data-grwi-accordion-value="' + escHtml(options.valueKey) + '"' : '') +
                '>' + escHtml(options.value) + '</span>';
        }
        if (showLock) {
            html += renderEntitlementLock({
                plan: options.plan,
                premiumPreview: !!options.premiumPreview,
            });
        }
        html += '</span>';
        if (options.switchHtml) {
            // A summary accepts phrasing content. Keep the switch's label, IDs and sync inputs intact.
            html += options.switchHtml.replace(/^<div /, '<span ').replace(/<\/div>$/, '</span>');
        }
        return html;
    }

    function renderAccordionSummary(title, options) {
        return renderFeatureGroupHeader(title, options);
    }

    var pendingAccordionOpenGroups = null;
    var accordionStateRestoring = false;
    var accordionInteractFromBody = false;
    var suppressSummaryToggleUntil = 0;
    var exclusiveParentDetailsName = '';

    function setExclusiveParentDetailsName(name) {
        exclusiveParentDetailsName = name ? String(name) : '';
    }

    function exclusiveParentNameAttr() {
        if (!exclusiveParentDetailsName) {
            return '';
        }
        return ' name="' + escHtml(exclusiveParentDetailsName) + '"';
    }

    function isExclusiveParentAccordion(details) {
        if (!details || !details.classList) {
            return false;
        }
        if (details.classList.contains('grw-collapse--nested') || details.hasAttribute('data-grwi-nested-accordion')) {
            return false;
        }
        return details.classList.contains('grw-style-accordion') || details.classList.contains('grw-feature-group');
    }

    function exclusiveParentGroup(target) {
        if (!target || !target.closest) {
            return null;
        }
        return target.closest('[data-grwi-exclusive-parents], [data-grwi-style-accordions], [data-grwi-section-accordions], [data-grwi-section-body]');
    }

    function closeSiblingExclusiveParents(target) {
        var group = exclusiveParentGroup(target);
        if (!group) {
            return;
        }
        group.querySelectorAll('details.grw-style-accordion[open], details.grw-feature-group[open]').forEach(function (other) {
            if (other === target) {
                return;
            }
            if (!isExclusiveParentAccordion(other)) {
                return;
            }
            if (target.contains(other) || other.contains(target)) {
                return;
            }
            other.open = false;
        });
    }

    function accordionKeyList(groupKey, title) {
        var keys = [];
        if (groupKey) {
            keys.push(String(groupKey));
        }
        if (title) {
            keys.push(String(title));
            keys.push('nested:' + String(title));
        }
        if (groupKey && title) {
            keys.push('nested:' + String(groupKey) + ':' + String(title));
        }
        return keys;
    }

    function applyPreservedAccordionOpen(attrs, groupKey, title) {
        attrs = String(attrs || '');
        if (!pendingAccordionOpenGroups) {
            return attrs;
        }
        var keys = accordionKeyList(groupKey, title);
        var shouldOpen = keys.some(function (key) {
            return !!pendingAccordionOpenGroups[key];
        });
        attrs = attrs.replace(/\s*\bopen\b/g, '');
        if (shouldOpen) {
            attrs += ' open';
        }
        return attrs;
    }

    function accordionKeyFromDetails(details) {
        if (!details || !details.getAttribute) {
            return '';
        }
        var key = details.getAttribute('data-grwi-accordion-key');
        if (key) {
            return key;
        }
        var wrap = details.closest ? details.closest('[data-grwi-group]') : null;
        var group = wrap ? wrap.getAttribute('data-grwi-group') : '';
        if (group && details.classList && details.classList.contains('grw-style-accordion')) {
            return group;
        }
        var titleEl = details.querySelector
            ? details.querySelector(':scope > .grw-collapse__summary .grw-collapse__title')
            : null;
        var title = titleEl ? String(titleEl.textContent || '').trim() : '';
        if (group && title && details.classList && (
            details.classList.contains('grw-collapse--nested')
            || details.hasAttribute('data-grwi-nested-accordion')
        )) {
            return 'nested:' + group + ':' + title;
        }
        return group || title;
    }

    function captureOpenAccordionGroups(root) {
        if (!root || !root.querySelectorAll) {
            return null;
        }
        var nodes = root.querySelectorAll('details.grw-collapse');
        if (!nodes.length) {
            return null;
        }
        var open = {};
        nodes.forEach(function (details) {
            if (!details.open) {
                return;
            }
            var key = accordionKeyFromDetails(details);
            if (key) {
                open[key] = true;
            }
        });
        return open;
    }

    function restoreOpenAccordionGroups(root, openGroups) {
        if (!root || !root.querySelectorAll || !openGroups) {
            return;
        }
        accordionStateRestoring = true;
        try {
            root.querySelectorAll('details.grw-collapse').forEach(function (details) {
                var key = accordionKeyFromDetails(details);
                if (!key) {
                    return;
                }
                var shouldOpen = !!openGroups[key];
                if (!!details.open !== shouldOpen) {
                    details.open = shouldOpen;
                }
                syncAccordionAria(details);
            });
        } finally {
            accordionStateRestoring = false;
        }
    }

    function isAccordionBodyFieldEvent(event) {
        var node = event && event.target;
        if (!node || !node.closest) {
            return false;
        }
        if (node.closest('.grw-switch')) return true;
        if (node.closest('summary.grw-collapse__summary')) {
            return false;
        }
        if (!node.closest('.grw-collapse__body')) {
            return false;
        }
        return !!node.closest(
            'input, select, textarea, button, label, option, .grw-segmented, .grw-segmented__option, .grw-switch, .grw-select, .grw-visual-option, .grw-color-field, .grw-outer-spacing, .grw-float-offsets, .grw-device-visibility'
        );
    }

    function preserveAccordionOpenGroups(groups) {
        pendingAccordionOpenGroups = groups && typeof groups === 'object' ? groups : null;
    }

    function scheduleAccordionOpenRestore(root, openGroups) {
        if (!openGroups || typeof window === 'undefined' || typeof window.setTimeout !== 'function') {
            return;
        }
        window.setTimeout(function () {
            restoreOpenAccordionGroups(root, openGroups);
        }, 0);
    }

    function renderFeatureGroup(title, bodyHtml, attrs, groupKey, options) {
        if (!bodyHtml) {
            return renderElementRow(title, groupKey, options, false);
        }
        options = options || {};
        attrs = applyPreservedAccordionOpen(attrs, groupKey, title);
        var id = nextAccordionId(groupKey, title);
        var bodyId = id + '-panel';
        var isOpen = /\bopen\b/.test(String(attrs || ''));
        var classes = 'grw-collapse grw-style-accordion grw-feature-group';
        if (options.locked) {
            classes += ' grw-collapse--locked';
        }
        if (options.premiumPreview) {
            classes += ' grw-collapse--premium-preview';
        }
        if (options.overflowVisible) {
            classes += ' grw-feature-group--overflow';
        }
        var html = '<details class="' + classes + '"' +
            (groupKey ? ' data-grwi-accordion-key="' + escHtml(groupKey) + '"' : '') +
            exclusiveParentNameAttr() +
            (attrs || '') + '>' +
            '<summary class="grw-collapse__summary" aria-expanded="' + (isOpen ? 'true' : 'false') +
            '" aria-controls="' + bodyId + '">' +
            renderFeatureGroupHeader(title, options, groupKey) +
            '</summary>' +
            '<div class="grw-collapse__body" id="' + bodyId + '">' + bodyHtml + '</div></details>';
        if (groupKey) {
            return '<div data-grwi-group="' + escHtml(groupKey) + '">' + html + '</div>';
        }
        return html;
    }

    function renderSectionAccordion(title, bodyHtml, attrs, groupKey, options) {
        return renderFeatureGroup(title, bodyHtml, attrs, groupKey, options);
    }

    function wrapFeatureChildren(html, options) {
        if (!html) {
            return '';
        }
        options = options || {};
        var extra = options.attrs || '';
        if (options.offTooltip) {
            extra += ' title="' + escHtml(options.offTooltip) + '" data-grwi-requires-parent="' + escHtml(options.offTooltip) + '"';
        }
        return '<div class="grw-nested-accordions grw-feature-children" data-grwi-nested-accordions' + extra + '>' + html + '</div>';
    }

    function renderNestedGroups(items, wrapOptions) {
        var html = '';
        (items || []).forEach(function (item) {
            if (!item || (!item.html && !(item.options && item.options.switchHtml))) {
                return;
            }
            html += renderFeatureChildAccordion(
                item.title,
                item.html,
                item.attrs || '',
                item.key,
                item.options || {}
            );
        });
        if (!html) {
            return '';
        }
        if (wrapOptions === false) {
            return html;
        }
        return wrapFeatureChildren(html, wrapOptions || {});
    }

    function fieldsByKeys(fields, keys) {
        var map = {};
        (keys || []).forEach(function (key) {
            map[key] = true;
        });
        return (fields || []).filter(function (field) {
            return field && map[field.key];
        });
    }

    function fieldsExceptKeys(fields, keys) {
        var map = {};
        (keys || []).forEach(function (key) {
            map[key] = true;
        });
        return (fields || []).filter(function (field) {
            return field && !map[field.key];
        });
    }

    function renderFieldsList(fields, config, layout, extraOptions) {
        var html = '';
        extraOptions = extraOptions || {};
        (fields || []).forEach(function (field) {
            if (field && field.type === 'outer_spacing') {
                html += renderOuterSpacingLabeled(field, config, layout, extraOptions);
                return;
            }
            html += renderField(field, config, layout, extraOptions);
        });
        return html;
    }

    function renderFeatureChildAccordion(title, bodyHtml, attrs, groupKey, options) {
        if (!bodyHtml) {
            return renderElementRow(title, groupKey, options, true);
        }
        options = options || {};
        var nestedKey = groupKey || ('nested:' + String(title || '').trim());
        attrs = applyPreservedAccordionOpen(attrs, nestedKey, title);
        var id = nextAccordionId(groupKey || 'nested', title);
        var isOpen = /\bopen\b/.test(String(attrs || ''));
        var classes = 'grw-collapse grw-collapse--nested grw-feature-child';
        if (options.locked) {
            classes += ' grw-collapse--locked';
        }
        if (options.premiumPreview) {
            classes += ' grw-collapse--premium-preview';
        }
        return '<details class="' + classes + '" data-grwi-nested-accordion data-grwi-accordion-key="' +
            escHtml(nestedKey) + '"' + (attrs || '') + '>' +
            '<summary class="grw-collapse__summary" aria-expanded="' + (isOpen ? 'true' : 'false') +
            '" aria-controls="' + id + '-panel">' +
            renderFeatureGroupHeader(title, options, groupKey) +
            '</summary>' +
            '<div class="grw-collapse__body" id="' + id + '-panel">' + bodyHtml + '</div></details>';
    }

    function wrapSectionAccordions(html, sectionId) {
        if (!html || !SECTION_ACCORDION_IDS[sectionId]) {
            return html;
        }
        return '<div class="grw-style-accordions" data-grwi-section-accordions data-grwi-exclusive-parents="' +
            escHtml(sectionId) + '">' + html + '</div>';
    }

    function syncAccordionAria(details) {
        if (!details || !details.querySelector) {
            return;
        }
        var summary = details.querySelector(':scope > .grw-collapse__summary');
        if (summary) {
            summary.setAttribute('aria-expanded', details.open ? 'true' : 'false');
        }
    }

    function fontFamilySummaryLabel(config, typographyFields) {
        if (String((config && config.font_source) || '') === 'inherit') {
            return 'Inherit from site';
        }
        var preset = fieldByKey(typographyFields || [], 'font_family_preset');
        if (preset) {
            return optionLabelForValue(preset.options, config ? config.font_family_preset : undefined) || '';
        }
        return '';
    }

    // PHP_INT_MAX denotes an unlimited plan, never a review count. Custom
    // values use the same 1–500 range as the WordPress save schema.
    function validReviewLimit(value) {
        var count = Number(value);
        return Number.isInteger(count) && count >= 1 && count <= 500 ? count : null;
    }

    function defaultReviewLimit(editor, layout) {
        var size = /^(?:feed_)?(?:classic_)?(?:grid|masonry)$/.test(layout) ? 12 : 10;
        var limits = editor.limits || {};
        var cfg = window.grwiCustomize || {};
        var catalog = editor.preview_first_catalog || cfg.previewFirstCatalog || {};
        var caps = catalog.max_reviews || {};
        var cap = validReviewLimit(limits.max_reviews_shown) || validReviewLimit(limits.max_reviews_display)
            || validReviewLimit(caps.entitled) || 500;
        if (catalog.account_linked === false || catalog.account_linked === 0 ||
            cfg.isLinked === false || cfg.isLinked === 0 || cfg.isLinked === '0' || cfg.isLinked === '') {
            cap = Math.min(cap, validReviewLimit(caps.unlinked) || 5);
        }
        return Math.min(size, cap);
    }

    function normalizeReviewLimit(editor, isNew) {
        var config = editor.config;
        if (!config) return;
        var layout = (editor.builder || {}).layout || editor.layout || 'badge_card';
        var count = validReviewLimit(config.max_reviews);
        var fallback = defaultReviewLimit(editor, layout);
        if (isNew || !count) {
            config.max_reviews = fallback;
            if (isNew || config.max_reviews_mode !== 'max') config.max_reviews_mode = 'custom';
        } else if (config.max_reviews_mode !== 'max') {
            config.max_reviews_mode = 'custom';
        }
        if (Number(config.flyout_max_reviews) > 500) config.flyout_max_reviews = fallback;
    }

    function displayLimitSummaryLabel(field, config) {
        field = field || {};
        config = config || {};
        var modeKey = field.mode_key || 'max_reviews_mode';
        var mode = String(config[modeKey] != null ? config[modeKey] : '');
        var parsed = parseInt(config[field.key || 'max_reviews'], 10);
        var unlimited = !!field.unlimited;
        var planMax = field.plan_max != null ? parseInt(field.plan_max, 10) : null;
        if (mode !== 'custom' && mode !== 'max') {
            if (!isNaN(parsed) && !unlimited && planMax != null && parsed < planMax) {
                mode = 'custom';
            } else {
                mode = 'max';
            }
        }
        if (mode === 'custom' && !isNaN(parsed) && parsed > 0) {
            return 'Custom · ' + parsed;
        }
        return 'Max';
    }

    function fontFamilySummaryFromBody(body) {
        var sourceRadio = body.querySelector('input[type="radio"][name="grwi-font_source"]:checked');
        var sourceHidden = body.querySelector('[data-config-key="font_source"]');
        var source = sourceRadio ? sourceRadio.value : (sourceHidden ? sourceHidden.value : '');
        if (String(source) === 'inherit') {
            return 'Inherit from site';
        }
        var select = body.querySelector('select[data-config-key="font_family_preset"]');
        if (select && select.selectedOptions && select.selectedOptions[0]) {
            return String(select.selectedOptions[0].textContent || '').trim();
        }
        return '';
    }

    function displayLimitSummaryFromBody(body) {
        var modeRadio = body.querySelector('input[type="radio"][name="grwi-max_reviews_mode"]:checked');
        var modeHidden = body.querySelector('[data-config-key="max_reviews_mode"]');
        var mode = modeRadio ? modeRadio.value : (modeHidden ? modeHidden.value : '');
        if (String(mode) === 'custom') {
            var custom = body.querySelector('[data-grwi-review-limit-custom]');
            var hidden = body.querySelector('[data-config-key="max_reviews"]');
            var n = custom && custom.value !== '' ? custom.value : (hidden ? hidden.value : '');
            var parsed = parseInt(n, 10);
            return !isNaN(parsed) && parsed > 0 ? ('Custom · ' + parsed) : 'Custom';
        }
        return 'Max';
    }

    function labelForAccordionValue(details, key) {
        var body = details && details.querySelector ? details.querySelector(':scope > .grw-collapse__body') : null;
        if (!body) {
            return '';
        }
        if (key === 'font_family_summary') {
            return fontFamilySummaryFromBody(body);
        }
        if (key === 'max_reviews_summary') {
            return displayLimitSummaryFromBody(body);
        }
        var select = body.querySelector('select[data-config-key="' + key + '"]');
        if (select && select.selectedOptions && select.selectedOptions[0]) {
            return String(select.selectedOptions[0].textContent || '').trim();
        }
        var radio = body.querySelector('input[type="radio"][name="grwi-' + key + '"]:checked');
        if (radio) {
            var segmentedText = radio.closest('.grw-segmented__option');
            segmentedText = segmentedText ? segmentedText.querySelector('.grw-segmented__text') : null;
            if (segmentedText) {
                return String(segmentedText.textContent || '').trim();
            }
            var radioLabel = radio.closest('label');
            return radioLabel ? String(radioLabel.textContent || '').trim() : '';
        }
        var visual = body.querySelector('.grw-visual-option.is-selected');
        if (visual) {
            var visualLabel = visual.getAttribute('aria-label')
                || (visual.querySelector('.grw-visual-option__label') && visual.querySelector('.grw-visual-option__label').textContent)
                || '';
            return String(visualLabel).trim();
        }
        return '';
    }

    function syncAccordionValueEl(el) {
        if (!el || !el.getAttribute) {
            return;
        }
        var key = el.getAttribute('data-grwi-accordion-value');
        if (!key) {
            return;
        }
        var details = el.closest('details.grw-collapse');
        if (!details) {
            return;
        }
        var label = labelForAccordionValue(details, key);
        if (label) {
            el.textContent = label;
        }
    }

    function isDisplayLimitSummarySource(node) {
        if (!node || !node.getAttribute) {
            return false;
        }
        if (node.getAttribute('data-grwi-review-limit-custom')) {
            return true;
        }
        var key = node.getAttribute('data-config-key');
        if (key === 'max_reviews' || key === 'max_reviews_mode') {
            return true;
        }
        var name = node.name ? String(node.name) : '';
        return name === 'grwi-max_reviews_mode' || name === 'grwi-max_reviews';
    }

    function syncDisplayLimitSummaries(fromNode) {
        var scope = fromNode && fromNode.closest ? fromNode.closest('details.grw-collapse') : null;
        var root = scope || document;
        root.querySelectorAll('.grw-collapse__value[data-grwi-accordion-value="max_reviews_summary"]').forEach(syncAccordionValueEl);
    }

    function syncAccordionSummaries(scope) {
        var root = scope && scope.querySelectorAll ? scope : document;
        root.querySelectorAll('.grw-collapse__value[data-grwi-accordion-value]').forEach(syncAccordionValueEl);
    }

    function bindAccordionChromeOnce() {
        if (typeof document === 'undefined' || !document.documentElement) {
            return;
        }
        if (document.documentElement.getAttribute('data-grwi-accordion-chrome') === '1') {
            return;
        }
        document.documentElement.setAttribute('data-grwi-accordion-chrome', '1');
        document.addEventListener('pointerdown', function (event) {
            accordionInteractFromBody = isAccordionBodyFieldEvent(event);
        }, true);
        document.addEventListener('keydown', function (event) {
            var key = event && event.key;
            if (key === ' ' || key === 'Enter' || key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
                accordionInteractFromBody = isAccordionBodyFieldEvent(event);
            }
        }, true);
        document.addEventListener('click', function (event) {
            if (isAccordionBodyFieldEvent(event)) {
                accordionInteractFromBody = true;
            }
            if (!suppressSummaryToggleUntil || Date.now() > suppressSummaryToggleUntil) {
                return;
            }
            var summary = event.target && event.target.closest
                ? event.target.closest('summary.grw-collapse__summary')
                : null;
            if (summary && !event.target.closest('.grw-switch')) {
                event.preventDefault();
                event.stopPropagation();
            }
        }, true);
        document.addEventListener('toggle', function (event) {
            var target = event.target;
            if (target && target.classList && target.classList.contains('grw-collapse')) {
                syncAccordionAria(target);
            }
            // Named exclusive <details> can close the open panel when a body
            // control (Linked button, number input) is clicked. Undo that.
            if (target && target.classList && target.classList.contains('grw-collapse')
                && !target.open
                && accordionInteractFromBody
                && !accordionStateRestoring) {
                target.open = true;
                return;
            }
            if (!isExclusiveParentAccordion(target) || !target.open) {
                return;
            }
            if (accordionStateRestoring || accordionInteractFromBody) {
                return;
            }
            if (suppressSummaryToggleUntil && Date.now() < suppressSummaryToggleUntil) {
                return;
            }
            closeSiblingExclusiveParents(target);
        }, true);
        document.addEventListener('input', function (event) {
            if (isDisplayLimitSummarySource(event && event.target)) {
                syncDisplayLimitSummaries(event.target);
            }
        }, true);
        document.addEventListener('change', function (event) {
            var node = event.target;
            if (!node) {
                return;
            }
            if (isDisplayLimitSummarySource(node)) {
                syncDisplayLimitSummaries(node);
            }
            var key = node.getAttribute && node.getAttribute('data-config-key');
            if (!key && node.name && String(node.name).indexOf('grwi-') === 0) {
                key = String(node.name).replace(/^grwi-/, '');
            }
            if (!key) {
                return;
            }
            document.querySelectorAll('.grw-collapse__value[data-grwi-accordion-value="' + key + '"]').forEach(syncAccordionValueEl);
            if (key === 'font_source' || key === 'font_family_preset') {
                document.querySelectorAll('.grw-collapse__value[data-grwi-accordion-value="font_family_summary"]').forEach(syncAccordionValueEl);
            }
            if (key === 'max_reviews' || key === 'max_reviews_mode') {
                syncDisplayLimitSummaries(node);
            }
        }, true);
        document.addEventListener('toggle', function (event) {
            var details = event && event.target;
            if (!details || !details.querySelectorAll) {
                return;
            }
            details.querySelectorAll('.grw-collapse__value[data-grwi-accordion-value]').forEach(syncAccordionValueEl);
        }, true);
        document.addEventListener('click', function (event) {
            var opt = event.target && event.target.closest ? event.target.closest('.grw-visual-option') : null;
            if (!opt) {
                return;
            }
            var key = opt.getAttribute('data-visual-key');
            if (!key) {
                return;
            }
            window.setTimeout(function () {
                document.querySelectorAll('.grw-collapse__value[data-grwi-accordion-value="' + key + '"]').forEach(syncAccordionValueEl);
            }, 0);
        }, true);
    }

    function collectExclusiveAccordionGroups(scope) {
        var selector = '[data-grwi-style-accordions], [data-grwi-section-accordions], [data-grwi-exclusive-parents]';
        var groups = [];
        if (scope.matches && scope.matches(selector)) {
            groups.push(scope);
        }
        scope.querySelectorAll(selector).forEach(function (group) {
            groups.push(group);
        });
        return groups;
    }

    function initExclusiveAccordions(root) {
        bindAccordionChromeOnce();
        var scope = root && root.querySelectorAll ? root : (typeof document !== 'undefined' ? document : null);
        if (!scope || !scope.querySelectorAll) {
            return;
        }
        collectExclusiveAccordionGroups(scope).forEach(function (group) {
            if (group.getAttribute('data-grwi-accordion-bound') === '1') {
                return;
            }
            group.setAttribute('data-grwi-accordion-bound', '1');
            group.addEventListener('toggle', function (event) {
                var target = event.target;
                if (!target || target.tagName !== 'DETAILS') {
                    return;
                }
                if (accordionStateRestoring) {
                    return;
                }
                if (accordionInteractFromBody || (suppressSummaryToggleUntil && Date.now() < suppressSummaryToggleUntil)) {
                    return;
                }
                if (!target.open) {
                    return;
                }
                if (!isExclusiveParentAccordion(target)) {
                    return;
                }
                closeSiblingExclusiveParents(target);
            }, true);
        });
        scope.querySelectorAll('[data-grwi-nested-accordions]').forEach(function (group) {
            if (group.getAttribute('data-grwi-nested-accordion-bound') === '1') {
                return;
            }
            group.setAttribute('data-grwi-nested-accordion-bound', '1');
            group.addEventListener('toggle', function (event) {
                var target = event.target;
                if (!target || target.tagName !== 'DETAILS') {
                    return;
                }
                if (accordionStateRestoring || accordionInteractFromBody) {
                    return;
                }
                if (!target.open) {
                    return;
                }
                if (!target.classList.contains('grw-collapse--nested') && !target.hasAttribute('data-grwi-nested-accordion')) {
                    return;
                }
                if (target.closest('[data-grwi-nested-accordions]') !== group) {
                    return;
                }
                group.querySelectorAll('details.grw-collapse--nested[open], details[data-grwi-nested-accordion][open]').forEach(function (other) {
                    if (other !== target && other.closest('[data-grwi-nested-accordions]') === group) {
                        other.open = false;
                    }
                });
            }, true);
        });
    }

    function wrapLabeledInner(label, innerHtml) {
        if (!innerHtml) {
            return '';
        }
        return '<div class="grw-field grw-field--placement-control">' +
            (label ? '<span class="grw-field__label">' + escHtml(label) + '</span>' : '') +
            innerHtml +
            '</div>';
    }

    function renderCompositeInner(field, config) {
        if (field.type === 'outer_spacing') {
            var spacingKey = String((field.sides && field.sides.top) || 'widget_margin_top');
            var compactSpacing = /_margin_/.test(spacingKey);
            return wrapLabeledInner(compactSpacing ? '' : field.label, renderOuterSpacingInner(field, config));
        }
        if (field.type === 'float_offsets') {
            return wrapLabeledInner(field.label || 'Offset from edge', renderFloatOffsetsInner(field, config));
        }
        if (field.type === 'device_visibility') {
            return wrapLabeledInner(field.label || 'Visibility', renderDeviceVisibilityInner(field, config));
        }
        if (field.type === 'static_hint') {
            return renderStaticHintField(field);
        }
        return '';
    }

    function renderFieldsHtml(fields, config, layout, upgradeUrl, renderedUpgradeFeatures, builderUpgrade, options) {
        options = options || {};
        var groupHtml = '';
        (fields || []).forEach(function (field) {
            if (!fieldVisible(field, config, layout)) {
                return;
            }
            if (!options.showLockedControls && field.locked && field.upgrade_feature && !isAppearanceUpgradeFeature(field.upgrade_feature)) {
                if (renderedUpgradeFeatures[field.upgrade_feature]) {
                    return;
                }
                renderedUpgradeFeatures[field.upgrade_feature] = true;
                groupHtml += renderUpgradeCard(
                    (builderUpgrade || {})[field.upgrade_feature],
                    upgradeUrl,
                    field.upgrade_feature
                );
                return;
            }
            if (isCompositeFieldType(field.type)) {
                if (options.compositeAsInner) {
                    groupHtml += renderCompositeInner(field, config);
                    return;
                }
                groupHtml += renderSpecialFieldCard(field, config);
                return;
            }
            groupHtml += renderField(field, config, layout, options.fieldOptions || {});
        });
        return groupHtml;
    }

    function renderSpecialFieldCard(field, config) {
        if (field.type === 'outer_spacing') {
            return renderOuterSpacingCard(field, config);
        }
        if (field.type === 'float_offsets') {
            return renderFloatOffsetsCard(field, config);
        }
        if (field.type === 'device_visibility') {
            return renderDeviceVisibilityCard(field, config);
        }
        if (field.type === 'static_hint') {
            return renderStaticHintField(field);
        }
        return '';
    }

    function typographyDependsOnKey(driverKey, editor) {
        editor = editor || readEditor();
        var map = (editor.builder && editor.builder.typography_role_preview_drivers) || {};
        return Object.keys(map).some(function (role) {
            return (map[role] || []).indexOf(driverKey) >= 0;
        });
    }

    function visibilityElementDriverKeys(element, editor) {
        editor = editor || readEditor();
        var layout = (editor.builder && editor.builder.layout) || editor.layout || 'badge_card';
        var family = layoutFamilyFromLayout(layout, editor);
        var keys = [];
        String(element || '').split(',').map(function (part) {
            return part.trim();
        }).filter(Boolean).forEach(function (el) {
            if (el === 'google_logo') {
                keys.push(family + '_show_google_logo', 'google_logo_visible', 'feed_header_show', 'feed_header_show_google_logo');
                return;
            }
            if (el === 'review_count') {
                keys.push(family + '_show_review_count', 'show_review_count', 'feed_header_show', 'feed_header_show_review_count');
                return;
            }
            if (el === 'verified_badge') {
                keys.push(family + '_show_verified_badge', 'show_verified_badge_on_review_count');
                return;
            }
            if (el === 'stars') {
                keys.push(family + '_show_stars', family + '_show_card_stars', 'carousel_show_header_stars', 'carousel_show_slide_stars');
                return;
            }
            if (el === 'header_stars') {
                keys.push('feed_header_show', family + '_show_stars', 'carousel_show_header_stars');
                return;
            }
            if (el === 'card_stars') {
                keys.push(family + '_show_card_stars', family + '_show_stars', 'carousel_show_slide_stars');
                return;
            }
            if (el === 'author_meta') {
                keys.push(
                    family + '_show_author',
                    family + '_show_author_avatar',
                    family + '_show_date',
                    family + '_show_google_posted'
                );
                return;
            }
            keys.push(family + '_show_' + el, 'feed_header_show');
        });
        return keys;
    }

    function fieldDependsOnVisibilityElement(field, driverKey, editor) {
        if (!field || !field.visibility_element) {
            return false;
        }
        return visibilityElementDriverKeys(field.visibility_element, editor).indexOf(driverKey) >= 0;
    }

    function fieldDependsOnKey(fields, driverKey) {
        var editor = readEditor();
        // Master Show header only toggles the live widget, not Customize UI.
        if (driverKey === 'feed_header_show') {
            return false;
        }
        // Any family/global show_* toggle can hide Style/Customize cards; always
        // treat those as conditional drivers even when no field lists them yet.
        if (/_show_/.test(String(driverKey || ''))
            || driverKey === 'google_logo_visible'
            || driverKey === 'show_review_count'
            || driverKey === 'show_write_review_button'
            || driverKey === 'show_verified_badge_on_review_count') {
            return true;
        }
        if (driverKey === 'widget_width_mode') {
            return true;
        }
        return (fields || []).some(function (field) {
            if (field.show_when && Object.prototype.hasOwnProperty.call(field.show_when, driverKey)) {
                return true;
            }
            if (field.show_unless && Object.prototype.hasOwnProperty.call(field.show_unless, driverKey)) {
                return true;
            }
            if (fieldDependsOnVisibilityElement(field, driverKey, editor)) {
                return true;
            }
            if (field.preview_visible === 'google_logo_background' && driverKey === 'google_logo_show_bg') {
                return true;
            }
            if (field.preview_visible === 'google_logo_chrome' && (driverKey === 'google_logo_show_bg' || driverKey === 'google_logo_show_border')) {
                return true;
            }
            if (field.preview_visible === 'google_logo_border' && driverKey === 'google_logo_show_border') {
                return true;
            }
            if (field.preview_visible === 'review_count' || field.preview_visible === 'read_more' || field.preview_visible === 'view_all' || field.preview_visible === 'write_review') {
                var optionKey = reviewsDisplayOptionKeyForElement(field.preview_visible);
                var drivers = (editor.builder && editor.builder.reviews_display_option_drivers) || {};
                return (drivers[optionKey] || []).indexOf(driverKey) >= 0;
            }
            if (field.preview_visible === 'feed_header' || field.preview_visible === 'feed_header_stars') {
                var colorDrivers = (editor.builder && editor.builder.style_color_preview_drivers) || {};
                return (colorDrivers[field.preview_visible] || []).indexOf(driverKey) >= 0;
            }
            return false;
        }) || typographyDependsOnKey(driverKey);
    }

    function builderConditionalFields(builder) {
        return (builder.fields || []).concat(builder.colors || []);
    }

    function sectionsForConditionalDriver(builder, driverKey) {
        if (driverKey === 'feed_header_show') {
            return [];
        }
        var sections = {};
        var editor = { builder: builder, layout: builder.layout };
        builderConditionalFields(builder).forEach(function (field) {
            if (field.show_when && Object.prototype.hasOwnProperty.call(field.show_when, driverKey)) {
                sections[field.section] = true;
            }
            if (field.show_unless && Object.prototype.hasOwnProperty.call(field.show_unless, driverKey)) {
                sections[field.section] = true;
            }
            if (fieldDependsOnVisibilityElement(field, driverKey, editor)) {
                sections[field.section || 'style'] = true;
            }
            if (field.preview_visible === 'feed_header' || field.preview_visible === 'feed_header_stars') {
                var colorDrivers = builder.style_color_preview_drivers || {};
                if ((colorDrivers[field.preview_visible] || []).indexOf(driverKey) >= 0) {
                    sections[field.section || 'customize'] = true;
                }
            }
        });
        if (typographyDependsOnKey(driverKey)) {
            sections.customize = true;
        }
        // Visibility toggles live on Customize; refresh that panel when show_* keys change.
        if ((/_show_/.test(String(driverKey || '')) && driverKey !== 'feed_header_show') || driverKey === 'google_logo_visible') {
            sections.customize = true;
        }
        return Object.keys(sections);
    }

    var activeEditorRef = null;
    var AI_SUMMARY_RAIL_SVG = 'M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z';
    var DEFAULT_AI_SUMMARY_FIELDS = [
        { key: 'ai_summary_enabled', type: 'checkbox', section: 'ai-summary', group: 'ai_enable', label: 'Show AI summary card' },
        { key: 'ai_summary_style', type: 'select', section: 'ai-summary', group: 'ai_style', label: 'Style', options: [
            { value: 'list', label: 'List' },
            { value: 'text', label: 'Text' },
        ] },
        { key: 'ai_summary_typing_animation', type: 'checkbox', section: 'ai-summary', group: 'ai_style', label: 'Text Typing Animation' },
        { key: 'ai_summary_picture_animation', type: 'checkbox', section: 'ai-summary', group: 'ai_style', label: 'AI Picture Animation' },
        { key: 'ai_summary_label', type: 'text', section: 'ai-summary', group: 'ai_label', label: 'Card label', maxlength: 40 },
        { key: 'typo_ai_summary_label_size', type: 'text', section: 'ai-summary', group: 'ai_label', label: 'Label size' },
        { key: 'typo_ai_summary_label_weight', type: 'select', section: 'ai-summary', group: 'ai_label', label: 'Label weight' },
        { key: 'typo_ai_summary_label_color', type: 'color', section: 'ai-summary', group: 'ai_label', label: 'Label colour', allow_empty: true },
        { key: 'ai_summary_star_color', type: 'color', section: 'ai-summary', group: 'ai_stars', label: 'AI summary star colour', allow_empty: true, hint: 'Only affects the AI summary card. Leave blank for the default AI blue gradient.' },
        { key: 'ai_summary_star_size_mode', type: 'visual', section: 'ai-summary', group: 'ai_stars', label: 'Star size', options: [
            { value: 'small', label: 'Small', hint: '12px' },
            { value: 'middle', label: 'Middle', hint: '16px' },
            { value: 'large', label: 'Large', hint: '20px' },
            { value: 'custom', label: 'Custom' },
        ] },
        { key: 'ai_summary_star_size_custom', type: 'number', section: 'ai-summary', group: 'ai_stars', label: 'Custom size (px)', min: 8, max: 48, show_when: { ai_summary_star_size_mode: 'custom' } },
    ];

    function customizeTrialEligibility(editor) {
        var cfg = window.grwiCustomize || {};
        if (editor && Object.prototype.hasOwnProperty.call(editor, 'trial_eligible')) {
            if (editor.trial_eligible === null) {
                return null;
            }
            return !!editor.trial_eligible;
        }
        if (cfg.isLinked === false || cfg.isLinked === 0 || cfg.isLinked === '0') {
            return null;
        }
        if (cfg.trialEligible === '' || typeof cfg.trialEligible === 'undefined' || cfg.trialEligible === null) {
            return null;
        }
        return cfg.trialEligible === true || cfg.trialEligible === 1 || cfg.trialEligible === '1';
    }

    function customizeTrialEligible(editor) {
        return customizeTrialEligibility(editor) === true;
    }

    function trialCopyBag(plan, editor) {
        var cfg = window.grwiCustomize || {};
        var bags = (editor && editor.trial_copy) || cfg.trialCopy || {};
        return bags[plan === 'business' ? 'business' : 'site'] || {};
    }

    function trialSupportingCopy(plan, eligible, i18n, editor) {
        i18n = i18n || {};
        var bag = trialCopyBag(plan, editor);
        if (eligible === null) {
            return bag.unknown_supporting || i18n.trialUnknownSupporting || 'Trial eligibility will be confirmed before payment.';
        }
        if (eligible) {
            return bag.eligible_supporting || i18n.siteLayoutSupporting || i18n.businessTrialSupporting || '';
        }
        if (plan === 'business') {
            return bag.ineligible_supporting || i18n.businessTrialIneligibleSupporting || 'Charged at checkout. Cancel anytime.';
        }
        return bag.ineligible_supporting || i18n.trialIneligibleSupporting || 'Charged at checkout. Cancel anytime.';
    }

    function trialCtaLabel(plan, eligible, i18n, editor) {
        i18n = i18n || {};
        var bag = trialCopyBag(plan, editor);
        if (eligible === null) {
            return bag.unknown_cta || 'Sign in to continue';
        }
        if (eligible) {
            return bag.eligible_cta || i18n.customizeTrialCta || 'Start 7-day free trial';
        }
        return bag.ineligible_cta || (plan === 'business' ? (i18n.aiUpgradeCta || 'Upgrade to Business') : (i18n.customizeUpgradeCta || 'Upgrade to Site'));
    }

    function rewriteCheckoutPlan(url, plan) {
        if (!url) {
            return '';
        }
        try {
            var parsed = new URL(url, window.location.origin);
            parsed.searchParams.set('plan', plan);
            if (!parsed.searchParams.get('cycle')) {
                parsed.searchParams.set('cycle', 'monthly');
            }
            return parsed.toString();
        } catch (err) {
            return String(url).replace(/([?&])plan=[^&]*/i, '$1plan=' + encodeURIComponent(plan));
        }
    }

    function customizeCheckoutUrl(editor, forTrial, plan) {
        var cfg = window.grwiCustomize || {};
        plan = plan === 'business' || plan === 'agency' ? plan : 'site';
        var href = '';
        var catalog = (editor && editor.preview_first_catalog) || (window.grwiCustomize && window.grwiCustomize.previewFirstCatalog) || {};
        if (catalog.checkout_urls && catalog.checkout_urls[plan]) {
            return rewriteCheckoutPlan(catalog.checkout_urls[plan], plan);
        }
        if (plan === 'agency') {
            if (forTrial) {
                href = (editor && editor.agency_trial_url) || cfg.agencyTrialUrl || '';
            } else {
                href = (editor && editor.agency_upgrade_checkout_url) || cfg.agencyUpgradeCheckoutUrl || '';
            }
            if (href) {
                return rewriteCheckoutPlan(href, plan);
            }
        }
        if (plan === 'business') {
            if (forTrial) {
                href = (editor && editor.business_trial_url) || cfg.businessTrialUrl || '';
            } else {
                href = (editor && editor.business_upgrade_checkout_url) || cfg.businessUpgradeCheckoutUrl || '';
            }
            if (href) {
                return rewriteCheckoutPlan(href, plan);
            }
        }
        if (forTrial) {
            href = (editor && editor.trial_url) || cfg.trialUrl || cfg.upgradeUrl || '';
        } else {
            href = (editor && editor.upgrade_checkout_url)
                || cfg.upgradeCheckoutUrl
                || cfg.upgradeUrl
                || cfg.trialUrl
                || '';
        }
        if (plan !== 'site' && href) {
            return rewriteCheckoutPlan(href, plan);
        }
        return href;
    }

    function featurePromptFromEditor(editor, featureKey) {
        var prompts = (editor && editor.feature_prompts) || {};
        var map = {
            filters: 'review_filters',
            review_filters: 'review_filters',
            ai_summary: 'ai_summary',
            builder_customize: 'advanced_customisation',
            advanced_customisation: 'advanced_customisation',
            review_limit: 'review_limit',
            json_ld: 'review_jsonld',
            review_jsonld: 'review_jsonld',
            reviewer_avatars: 'reviewer_profile_photos',
            review_photos: 'uploaded_review_photos',
            remove_branding: 'remove_branding',
            widget_limit: 'widget_limit',
            domain_limit: 'domain_limit',
            layouts: 'premium_layouts',
            premium_layouts: 'premium_layouts'
        };
        return prompts[map[featureKey] || featureKey] || {};
    }

    function upsellCopyForFeature(featureKey, trialEligible, i18n) {
        i18n = i18n || {};
        if (featureKey === 'ai_summary') {
            return {
                plan: 'business',
                pill: i18n.businessPlan || i18n.businessPlanPill || 'BUSINESS PLAN',
                headline: trialEligible
                    ? (i18n.aiTrialHeadline || 'Unlock AI Summary')
                    : (i18n.aiUpgradeHeadline || 'Unlock AI Summary'),
                body: trialEligible
                    ? (i18n.aiTrialBody || 'Try an AI-written review overview on your feed free for 7 days.')
                    : (i18n.aiUpgradeBody || 'Add an AI-written review overview to your feed with Business.'),
                cta: trialEligible
                    ? (i18n.aiTrialCta || 'Start 7-day Business trial')
                    : (i18n.aiUpgradeCta || 'Upgrade to Business'),
                foot: trialEligible
                    ? (i18n.aiTrialFoot || 'Then $14.99/month · Cancel anytime')
                    : (i18n.aiUpgradeFoot || 'From $14.99/month · Cancel anytime'),
            };
        }
        if (featureKey === 'filters') {
            return {
                plan: 'site',
                pill: i18n.sitePlanPill || i18n.sitePlan || 'SITE PLAN',
                headline: trialEligible
                    ? (i18n.filtersTrialHeadline || 'Unlock review filters and sorting with Site')
                    : (i18n.filtersUpgradeHeadline || 'Unlock review filters and sorting with Site'),
                body: trialEligible
                    ? (i18n.filtersTrialBody || 'Choose which reviews appear using star ratings, keywords and reviewer filters, and sort them by newest, rating or a custom order. Site also includes reviewer profile photos, up to 30 reviews and bi-weekly syncing.')
                    : (i18n.filtersUpgradeBody || 'Choose which reviews appear using star ratings, keywords and reviewer filters, and sort them by newest, rating or a custom order. Site also includes reviewer profile photos, up to 30 reviews and bi-weekly syncing.'),
                cta: trialEligible
                    ? (i18n.filtersTrialCta || 'Start 7-day Site trial')
                    : (i18n.filtersUpgradeCta || 'Upgrade to Site'),
                foot: trialEligible
                    ? (i18n.filtersTrialFoot || 'Then $5.99/month · Cancel anytime')
                    : (i18n.filtersUpgradeFoot || 'From $5.99/month · Cancel anytime'),
            };
        }
        if (featureKey === 'review_photos') {
            return {
                plan: 'business',
                pill: i18n.businessPlan || i18n.businessPlanPill || 'BUSINESS PLAN',
                headline: 'Show customer photos with Business',
                body: 'Display photos customers uploaded with their Google reviews. Included with Business and Agency.',
                cta: trialEligible
                    ? (i18n.aiTrialCta || 'Start 7-day Business trial')
                    : (i18n.aiUpgradeCta || 'Upgrade to Business'),
                foot: trialEligible
                    ? (i18n.aiTrialFoot || 'Then $14.99/month · Cancel anytime')
                    : (i18n.aiUpgradeFoot || 'From $14.99/month · Cancel anytime'),
            };
        }
        if (featureKey === 'reviewer_avatars') {
            return {
                plan: 'site',
                pill: i18n.sitePlanPill || i18n.sitePlan || 'SITE PLAN',
                headline: 'Unlock reviewer profile photos with Site',
                body: 'Show each reviewer’s Google profile photo where available. Included with Site, Business and Agency.',
                cta: trialEligible
                    ? (i18n.filtersTrialCta || 'Start 7-day Site trial')
                    : (i18n.filtersUpgradeCta || 'Upgrade to Site'),
                foot: trialEligible
                    ? (i18n.filtersTrialFoot || 'Then $5.99/month · Cancel anytime')
                    : (i18n.filtersUpgradeFoot || 'From $5.99/month · Cancel anytime'),
            };
        }
        if (featureKey === 'json_ld') {
            return {
                plan: 'business',
                pill: i18n.businessPlan || i18n.businessPlanPill || 'BUSINESS PLAN',
                headline: 'Add review structured data with Business',
                body: 'Get Business to unlock structured data and star ratings in search.',
                cta: trialEligible
                    ? (i18n.aiTrialCta || 'Start 7-day Business trial')
                    : (i18n.aiUpgradeCta || 'Upgrade to Business'),
                foot: trialEligible
                    ? (i18n.aiTrialFoot || 'Then $14.99/month · Cancel anytime')
                    : (i18n.aiUpgradeFoot || 'From $14.99/month · Cancel anytime'),
            };
        }
        // builder_customize / advanced_customisation / default Site card
        return {
            plan: 'site',
            pill: i18n.sitePlanPill || i18n.sitePlan || 'SITE PLAN',
            headline: trialEligible
                ? (i18n.customizeTrialHeadline || 'Make every widget match your brand')
                : (i18n.customizeUpgradeHeadline || 'Make every widget match your brand'),
            body: trialEligible
                ? (i18n.customizeTrialBody || 'Try custom colours, typography, spacing, borders, and labels free for 7 days on Site.')
                : (i18n.customizeUpgradeBody || 'Unlock custom colours, typography, spacing, borders, and labels with Site.'),
            cta: trialEligible
                ? (i18n.customizeTrialCta || 'Start 7-day free trial')
                : (i18n.customizeUpgradeCta || 'Upgrade to Site'),
            foot: trialEligible
                ? (i18n.customizeTrialFoot || 'Then $5.99/month · Cancel anytime')
                : (i18n.customizeUpgradeFoot || 'From $5.99/month · Cancel anytime'),
        };
    }

    function renderUpsellCard(editor, featureKey, options) {
        options = options || {};
        var cfg = window.grwiCustomize || {};
        var i18n = cfg.i18n || {};
        var trialEligible = customizeTrialEligibility(editor);
        var copy = upsellCopyForFeature(featureKey || 'builder_customize', trialEligible === true, i18n);
        var prompt = featurePromptFromEditor(editor, featureKey || 'builder_customize');
        if (prompt.title) {
            copy.headline = prompt.title;
        }
        if (prompt.body) {
            copy.body = prompt.body;
        }
        if (prompt.primary_label) {
            copy.cta = prompt.primary_label;
        } else if (trialEligible === null) {
            copy.cta = trialCtaLabel(copy.plan, null, i18n, editor);
            copy.foot = trialSupportingCopy(copy.plan, null, i18n, editor);
        } else if (trialEligible === false) {
            copy.cta = trialCtaLabel(copy.plan, false, i18n, editor);
            copy.foot = trialSupportingCopy(copy.plan, false, i18n, editor);
        }
        if (prompt.supporting) {
            copy.foot = prompt.supporting;
        } else if (trialEligible === null) {
            copy.foot = trialSupportingCopy(copy.plan, null, i18n, editor);
        } else if (trialEligible === false) {
            copy.foot = trialSupportingCopy(copy.plan, false, i18n, editor);
        }
        var href = prompt.checkout_url || customizeCheckoutUrl(editor, trialEligible === true, copy.plan);
        var featureLabel = featureKey === 'ai_summary'
            ? 'AI Summary'
            : (featureKey === 'filters' ? 'review filters and sorting'
                : (featureKey === 'review_photos' ? 'customer review photos'
                    : (featureKey === 'reviewer_avatars' ? 'reviewer profile photos'
                    : (featureKey === 'json_ld' ? 'review structured data' : 'full customisation'))));
        var planName = copy.plan === 'business'
            ? (i18n.businessPlanName || 'Business')
            : (i18n.sitePlanName || 'Site');
        var modalTitle = prompt.title || ('Unlock ' + featureLabel + ' with ' + planName);
        var modalBody = prompt.body || copy.body;
        var modalSupporting = prompt.supporting || trialSupportingCopy(copy.plan, trialEligible, i18n, editor);
        var sparkle = '<svg class="grw-customize-trial-card__sparkle" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
            '<path fill="currentColor" d="M12 2.25c.28 0 .52.18.6.45l1.1 3.7a2.25 2.25 0 0 0 1.52 1.52l3.7 1.1a.63.63 0 0 1 0 1.21l-3.7 1.1a2.25 2.25 0 0 0-1.52 1.52l-1.1 3.7a.63.63 0 0 1-1.21 0l-1.1-3.7a2.25 2.25 0 0 0-1.52-1.52l-3.7-1.1a.63.63 0 0 1 0-1.21l3.7-1.1a2.25 2.25 0 0 0 1.52-1.52l1.1-3.7a.63.63 0 0 1 .61-.45Z"/></svg>';
        var isLinkPrimary = prompt.mode === 'link' || (trialEligible === null && String(copy.cta || '').indexOf('Link') === 0);
        var ctaHtml = isLinkPrimary
            ? '<button type="button" class="grw-customize-trial-card__cta" data-grwi-connect-account>' +
                escHtml(copy.cta) + '</button>'
            : (href
            ? '<button type="button" class="grw-customize-trial-card__cta" data-grwi-trial-cta="1"' +
                ' data-feature="' + escHtml(featureKey || 'builder_customize') + '"' +
                ' data-plan="' + escHtml(copy.plan || 'site') + '"' +
                ' data-trial-eligible="' + (trialEligible === null ? '' : (trialEligible ? '1' : '0')) + '"' +
                ' data-checkout-url="' + escHtml(href) + '"' +
                ' data-feature-label="' + escHtml(featureLabel) + '"' +
                ' data-modal-title="' + escHtml(modalTitle) + '"' +
                ' data-modal-body="' + escHtml(modalBody) + '"' +
                ' data-modal-supporting="' + escHtml(modalSupporting) + '">' +
                escHtml(copy.cta) + '</button>'
            : '<span class="grw-customize-trial-card__cta" aria-disabled="true">' + escHtml(copy.cta) + '</span>');
        var classes = 'grw-customize-trial-card grw-upsell-card';
        if (options.compact) {
            classes += ' grw-customize-trial-card--compact';
        }
        var mediaHtml = '';
        if (featureKey === 'json_ld') {
            mediaHtml = jsonLdExplainerFigureHtml(editor, jsonLdExplainerField(editor), { inCard: true });
        }

        return '<aside class="' + classes + '" data-grwi-upsell-card="' + escHtml(featureKey || 'builder_customize') +
            '" data-trial-eligible="' + (trialEligible === null ? '' : (trialEligible ? '1' : '0')) + '">' +
            '<div class="grw-customize-trial-card__eyebrow">' + sparkle +
            '<span class="grw-customize-trial-card__pill">' + escHtml(copy.pill) + '</span></div>' +
            '<h3 class="grw-customize-trial-card__title">' + escHtml(copy.headline) + '</h3>' +
            mediaHtml +
            '<p class="grw-customize-trial-card__body">' + escHtml(copy.body) + '</p>' +
            ctaHtml +
            (prompt.secondary_label
                ? (prompt.mode === 'link' && prompt.secondary_label.indexOf('Link') === 0
                ? '<button type="button" class="grw-customize-trial-card__cta grw-customize-trial-card__cta--secondary" data-grwi-connect-account>' +
                    escHtml(prompt.secondary_label) + '</button>'
                    : '<button type="button" class="grw-customize-trial-card__cta grw-customize-trial-card__cta--secondary" data-grwi-trial-cta="1"' +
                        ' data-feature="' + escHtml(featureKey || 'builder_customize') + '"' +
                        ' data-plan="' + escHtml(copy.plan || 'site') + '"' +
                        ' data-trial-eligible="' + (trialEligible === null ? '' : (trialEligible ? '1' : '0')) + '"' +
                        ' data-checkout-url="' + escHtml(prompt.secondary_url || prompt.compare_url || href) + '"' +
                        ' data-feature-label="' + escHtml(featureLabel) + '"' +
                        ' data-modal-title="' + escHtml(modalTitle) + '"' +
                        ' data-modal-body="' + escHtml(modalBody) + '"' +
                        ' data-modal-supporting="' + escHtml(modalSupporting) + '">' +
                        escHtml(prompt.secondary_label) + '</button>')
                : '') +
            '<p class="grw-customize-trial-card__foot">' + escHtml(copy.foot) + '</p>' +
            '</aside>';
    }

    function renderUpgradeCard(upgrade, upgradeUrl, featureKey) {
        // Prefer shared upsell chrome; keep a tiny fallback if editor context is missing.
        var editor = activeEditorRef || readEditor();
        var key = featureKey || (upgrade && upgrade.upgrade_feature) || 'builder_customize';
        if (key === 'filters' || key === 'ai_summary' || key === 'builder_customize' || key === 'advanced_customisation'
            || key === 'review_photos' || key === 'json_ld' || key === 'reviewer_avatars') {
            return renderUpsellCard(editor, key === 'advanced_customisation' ? 'builder_customize' : key, {
                compact: key !== 'builder_customize' && key !== 'advanced_customisation',
            });
        }
        if (!upgrade) {
            return renderUpsellCard(editor, key, { compact: true });
        }
        var link = upgradeUrl
            ? '<p class="grw-layout-upgrade__actions"><button type="button" class="button button-primary" data-grwi-trial-cta="1"' +
                ' data-feature="' + escHtml(key) + '" data-plan="site" data-trial-eligible="1"' +
                ' data-checkout-url="' + escHtml(upgradeUrl) + '"' +
                ' data-feature-label="this feature"' +
                ' data-modal-title="Unlock with Site"' +
                ' data-modal-body="' + escHtml(upgrade.message || 'Site includes 31 layouts, up to 30 reviews, reviewer photos, filters, bi-weekly syncing and full design control.') + '"' +
                ' data-modal-supporting="' + escHtml(trialSupportingCopy('site', customizeTrialEligibility(editor), (window.grwiCustomize && grwiCustomize.i18n) || {}, editor)) + '">' +
                'Start 7-day free trial</button></p>'
            : '';
        return '<div class="grw-layout-upgrade grw-layout-upgrade--compact">' +
            '<h3 class="grw-layout-upgrade__title">' + escHtml(upgrade.title || 'Start 7-day free trial') + '</h3>' +
            '<p class="grw-layout-upgrade__lede">' + escHtml(upgrade.message || '') + '</p>' + link + '</div>';
    }

    function renderCustomizeTrialCard(editor) {
        return renderUpsellCard(editor, 'builder_customize');
    }

    function parseWidthCustomParts(raw) {
        var value = String(raw || '').trim();
        var match = value.match(/^(\d+(?:\.\d+)?)(px|%)$/i);
        if (match) {
            return { number: match[1], unit: match[2].toLowerCase() };
        }
        if (/^\d+$/.test(value)) {
            return { number: value, unit: 'px' };
        }
        return { number: '320', unit: 'px' };
    }

    function composeWidthCustomValue(number, unit) {
        unit = unit === '%' ? '%' : 'px';
        var num = parseFloat(number);
        if (!isFinite(num) || num <= 0) num = 320;
        if (unit === '%') {
            num = Math.min(100, num);
            return String(num) + '%';
        }
        num = Math.max(1, Math.min(2000, Math.round(num)));
        return num + 'px';
    }

    function renderWidthCustomField(field, value, options) {
        var parts = parseWidthCustomParts(value);
        var html = '<div class="grw-width-custom" data-grwi-width-custom="' + escHtml(field.key) + '">';
        html += '<input type="number" class="grw-input grw-width-custom__number" min="1" max="2000" step="1" value="' +
            escHtml(parts.number) + '" aria-label="' + escHtml(field.label || 'Custom width') + '"' +
            (field.locked && !fieldIsPremiumPreview(field) ? ' disabled' : '') + ' />';
        html += '<div class="grw-width-custom__units" role="radiogroup" aria-label="Custom width unit">';
        ['px', '%'].forEach(function (unit) {
            html += '<button type="button" class="grw-width-custom__unit' + (parts.unit === unit ? ' is-selected' : '') +
                '" data-grwi-width-unit="' + escHtml(unit) + '"' + (field.locked && !fieldIsPremiumPreview(field) ? ' disabled' : '') + '>' +
                escHtml(unit) + '</button>';
        });
        html += '</div>';
        html += '<input type="hidden"' + (options.inputAttrs || '') + ' value="' + escHtml(composeWidthCustomValue(parts.number, parts.unit)) + '" />';
        html += '</div>';
        return html;
    }

    function renderStaticHintField(field) {
        var html = '<p class="grw-field__hint grw-field__hint--static">' + escHtml(field.label || '') + '</p>';
        if (field.persist_value != null && field.key) {
            html += '<input type="hidden" data-config-key="' + escHtml(field.key) + '" value="' + escHtml(String(field.persist_value)) + '" />';
        }
        if (field.manage_in_web_dashboard) {
            var cfg = window.grwiCustomize || {};
            var href = (readEditor() && readEditor().widget_web_edit_url) || cfg.dashboardUrl || cfg.upgradeUrl || '';
            if (href) {
                html += '<p class="grw-field__hint"><a class="grw-style-customize-hint__link" href="' + escHtml(href) + '" target="_blank" rel="noopener noreferrer">Manage in web dashboard</a></p>';
            } else {
                html += '<p class="grw-field__hint">Manage in web dashboard</p>';
            }
        }
        if (field.open_section) {
            html += '<p class="grw-field__hint"><button type="button" class="grw-style-customize-hint__link" data-grwi-open-section="' +
                escHtml(field.open_section) + '">' + escHtml(field.open_section_label || 'Open tab') + '</button></p>';
        }
        return html;
    }

    function disableLockedExploreControls($root) {
        if (editorIsPreviewFirst()) {
            return;
        }
        if (!$root || !$root.length) {
            return;
        }
        $root.find('input, textarea, select, button').each(function () {
            if ($(this).closest('summary').length) {
                return;
            }
            if ($(this).closest('.grw-customize-trial-card, .grw-upsell-card, .grw-layout-upgrade').length) {
                return;
            }
            if ($(this).closest('.grw-switch--premium-preview, .grw-segmented--premium-preview, .grw-select--premium-preview, .grw-typography-row--premium-preview').length) {
                return;
            }
            this.disabled = true;
            this.setAttribute('aria-disabled', 'true');
            var $selectWrap = $(this).closest('.grw-select');
            if ($selectWrap.length) {
                $selectWrap.addClass('grw-select--disabled');
            }
        });
    }

    function lockedFieldAttrs(field) {
        if (!field || !field.locked || fieldIsPremiumPreview(field)) {
            return '';
        }
        var extra = ' disabled aria-disabled="true" data-grwi-locked-field="1"';
        if (field.upgrade_feature) {
            extra += ' data-grwi-locked-switch="' + escHtml(field.upgrade_feature) + '"';
        }
        return extra;
    }

    function marginDirIconSvg(side) {
        if (side === 'top') {
            return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12.5V4M5.25 6.75 8 4l2.75 2.75"/></svg>';
        }
        if (side === 'right') {
            return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h8.5M9.25 5.25 12 8l-2.75 2.75"/></svg>';
        }
        if (side === 'bottom') {
            return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3.5v8.5M5.25 9.25 8 12l2.75-2.75"/></svg>';
        }
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 8H4M6.75 5.25 4 8l2.75 2.75"/></svg>';
    }

    function marginSideLabel(side) {
        if (side === 'top') return 'Top';
        if (side === 'right') return 'Right';
        if (side === 'bottom') return 'Bottom';
        if (side === 'center') return 'Horizontal';
        return 'Left';
    }

    function spacingAriaLabel(field, side) {
        var base = String((field && field.aria_base) || (field && field.label) || '').trim();
        var sideKey = String(side || '').toLowerCase();
        if (base) {
            return base + ' ' + sideKey;
        }
        return marginSideLabel(side);
    }

    function floatOffsetAxesForPosition(position) {
        position = String(position || 'bottom-left').toLowerCase();
        var primary = position.indexOf('top') === 0 ? 'top' : 'bottom';
        var secondary = 'center';
        if (position.indexOf('left') >= 0) secondary = 'left';
        else if (position.indexOf('right') >= 0) secondary = 'right';
        return { primary: primary, secondary: secondary };
    }

    function floatOffsetDirIcon(side) {
        if (side === 'center') {
            return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h2M10.5 8h2M6.75 5.25 8 4l1.25 1.25M6.75 10.75 8 12l1.25-1.25"/></svg>';
        }
        return marginDirIconSvg(side);
    }

    function floatPositionLabel(anchor) {
        var labels = {
            'top-left': 'Top left',
            'top-center': 'Top center',
            'top-right': 'Top right',
            'bottom-left': 'Bottom left',
            'bottom-center': 'Bottom center',
            'bottom-right': 'Bottom right',
        };
        return labels[String(anchor || '').toLowerCase()] || anchor;
    }

    function widgetAlignLabel(align) {
        var labels = {
            left: 'Left',
            center: 'Centre',
            right: 'Right',
        };
        return labels[String(align || 'left').toLowerCase()] || align;
    }

    function widgetAlignIconSvg(align) {
        align = String(align || 'left').toLowerCase();
        if (align === 'center') {
            return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4.5h8M3 8h10M5 11.5h6"/></svg>';
        }
        if (align === 'right') {
            return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 4.5h8M3 8h10M7 11.5h6"/></svg>';
        }
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 4.5h8M3 8h10M3 11.5h6"/></svg>';
    }

    function floatPositionIconSvg(anchor) {
        var angles = {
            'top-left': -45, 'top-center': 0, 'top-right': 45,
            'bottom-left': -135, 'bottom-center': 180, 'bottom-right': 135,
        };
        return '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path transform="rotate(' + angles[anchor] + ' 8 8)" d="M8 13V3M4 7l4-4 4 4"/></svg>';
    }

    function dropShadowIconSvg() {
        return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<rect x="4" y="4" width="12" height="12" rx="2.5"/>' +
            '<path d="M7 17.5c1.2-1.4 2.6-2.1 4.5-2.1s3.3.7 4.5 2.1" opacity="0.75"/>' +
            '</svg>';
    }

    var SEGMENTED_VISUAL_KEYS = {
        widget_display_mode: true,
        widget_width_mode: true,
        widget_align: true,
        google_logo_style: true,
        header_star_size_mode: true,
        card_star_size_mode: true,
        star_size_mode: true,
        ai_summary_star_size_mode: true,
    };

    var SEGMENTED_SELECT_KEYS = {
        font_source: true,
        ai_summary_style: true,
        ai_summary_star_size_mode: true,
        review_count_format: true,
        rating_display_mode: true,
    };

    function visualFieldUsesIconOnly(key) {
        return key === 'badge_logo_position' || key === 'badge_logo_align';
    }

    function fieldUsesSegmentedControl(field) {
        if (field && field.key === 'min_rating' && (field.options || []).length === 5) return true;
        if (!field || !Array.isArray(field.options) || field.options.length < 2 || field.options.length > 4) {
            return false;
        }
        var key = String(field.key || '');
        if (field.type === 'radio') {
            return !/_review_image_filter$/.test(key);
        }
        if (field.type === 'visual') {
            return !!SEGMENTED_VISUAL_KEYS[key] || /_card_alignment$/.test(key);
        }
        if (field.type === 'select') {
            return !!SEGMENTED_SELECT_KEYS[key];
        }
        return false;
    }

    function editorIsPreviewFirst() {
        var editor = activeEditorRef || readEditor();
        if (!editor) {
            return false;
        }
        return !!(editor.premium_preview || editor.premiumPreview || editor.preview_first || editor.previewFirst || editor.view_as_plan || editor.viewAsPlan);
    }

    function fieldIsPremiumPreview(field) {
        if (!field) {
            return false;
        }
        if (field.premium_preview || field.premiumPreview) {
            return true;
        }
        if (!editorIsPreviewFirst()) {
            return false;
        }
        return !!(field.locked || field.upgrade_feature || field.min_plan || field.minPlan);
    }

    function segmentedSunIconSvg() {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"/>' +
            '</svg>';
    }

    function segmentedMoonIconSvg() {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z"/>' +
            '</svg>';
    }

    function widgetThemeIconSvg(value) {
        if (value === 'light') {
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' +
                '<circle cx="12" cy="12" r="3.25"></circle>' +
                '<path d="M12 3.25v1.9M12 18.85v1.9M4.7 4.7l1.35 1.35M17.95 17.95l1.35 1.35M3.25 12h1.9M18.85 12h1.9M4.7 19.3l1.35-1.35M17.95 6.05l1.35-1.35"></path>' +
                '</svg>';
        }
        if (value === 'dark') {
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M16.7 14.6A6.35 6.35 0 0 1 9.4 5.15 6.6 6.6 0 1 0 16.7 14.6z"></path>' +
                '</svg>';
        }
        if (value === 'transparent') {
            return '<svg viewBox="0 0 24 24" fill="none">' +
                '<rect x="3.5" y="3.5" width="7.4" height="7.4" rx="1.3" fill="currentColor"></rect>' +
                '<rect x="13.1" y="13.1" width="7.4" height="7.4" rx="1.3" fill="currentColor"></rect>' +
                '<rect x="13.1" y="3.5" width="7.4" height="7.4" rx="1.3" stroke="currentColor" stroke-width="1.6"></rect>' +
                '<rect x="3.5" y="13.1" width="7.4" height="7.4" rx="1.3" stroke="currentColor" stroke-width="1.6"></rect>' +
                '</svg>';
        }
        return '';
    }

    function segmentedOptionIconHtml(key, opt) {
        var value = String((opt && opt.value) || '').toLowerCase();
        if (key === 'theme') {
            var themeIcon = widgetThemeIconSvg(value);
            return themeIcon ? '<span class="grw-segmented__icon" aria-hidden="true">' + themeIcon + '</span>' : '';
        }
        if (opt && opt.icon) {
            return '<span class="grw-segmented__icon" aria-hidden="true">' + opt.icon + '</span>';
        }
        if (key === 'flyout_theme') {
            if (value === 'light') {
                return '<span class="grw-segmented__icon" aria-hidden="true">' + segmentedSunIconSvg() + '</span>';
            }
            if (value === 'dark') {
                return '<span class="grw-segmented__icon" aria-hidden="true">' + segmentedMoonIconSvg() + '</span>';
            }
        }
        if (key === 'widget_align' || /_card_alignment$/.test(key)) {
            return '<span class="grw-segmented__icon" aria-hidden="true">' + widgetAlignIconSvg(opt && opt.value) + '</span>';
        }
        return '';
    }

    function renderSegmentedControl(key, groupLabel, options, selectedValue, controlOptions) {
        controlOptions = controlOptions || {};
        options = options || [];
        var cols = parseInt(controlOptions.columns, 10);
        if (isNaN(cols) || cols < 1) {
            cols = options.length || 2;
        }
        if (cols < 2) {
            cols = 2;
        }
        if (cols > 4) {
            cols = key === 'min_rating' ? 5 : 4;
        }
        var premiumPreview = !!controlOptions.premiumPreview;
        var disabled = (!!controlOptions.disabled || !!controlOptions.locked) && !premiumPreview;
        var fieldId = controlOptions.id || ('grwi-field-' + String(key).replace(/[^a-z0-9_-]/gi, '-'));
        var omitLabel = !!controlOptions.omitLabel;
        var radioDisabledAttrs = disabled ? ' disabled aria-disabled="true"' : '';
        var classes = 'grw-segmented grw-segmented--cols-' + cols;
        if (disabled) {
            classes += ' grw-segmented--disabled';
        }
        if (premiumPreview) {
            classes += ' grw-segmented--premium-preview';
        }
        var html = '<div class="grw-segmented-field">';
        if (premiumPreview) {
            html += '<div class="grw-segmented-lock" title="' + escHtml(premiumPreviewLockLabel(controlOptions.minPlan)) + '">' +
                renderPlanBadge(controlOptions.minPlan === 'business' ? 'business' : (controlOptions.minPlan === 'agency' ? 'agency' : 'site'), { premiumPreview: true }) +
                renderEntitlementLock({ premiumPreview: true, plan: controlOptions.minPlan }) +
                '</div>';
        }
        html += '<fieldset class="' + classes + '" data-grwi-segmented="' + escHtml(key) + '"' +
            (disabled ? ' disabled' : '') + '>';
        html += '<legend class="grw-segmented__legend' + (omitLabel ? '' : ' grw-segmented__legend--visible') + '">' +
            escHtml(groupLabel || key) + '</legend>';
        html += '<div class="grw-segmented__track" style="--grw-segmented-cols: ' + cols + '">';
        options.forEach(function (opt) {
            var optValue = opt.value;
            var optId = fieldId + '-' + String(optValue).replace(/[^a-z0-9_-]/gi, '-');
            var selected = String(selectedValue) === String(optValue);
            var optLabel = opt.label || String(optValue);
            var iconHtml = typeof controlOptions.iconForOption === 'function'
                ? controlOptions.iconForOption(opt)
                : segmentedOptionIconHtml(key, opt);
            html += '<label class="grw-segmented__option' + (selected ? ' is-selected' : '') + '">' +
                '<input type="radio" class="grw-segmented__input" id="' + escHtml(optId) +
                '" name="grwi-' + escHtml(key) + '" value="' + escHtml(optValue) + '"' +
                (selected ? ' checked' : '') +
                radioDisabledAttrs +
                ' />' +
                '<span class="grw-segmented__face">' +
                iconHtml +
                '<span class="grw-segmented__text">' + escHtml(optLabel) + '</span>' +
                '</span></label>';
        });
        html += '</div></fieldset>';
        html += '<input type="hidden"' + (controlOptions.hiddenAttrs || '') + ' value="' + escHtml(selectedValue == null ? '' : selectedValue) + '" />';
        html += '</div>';
        return html;
    }

    function renderSegmentedControlForField(field, value, renderOptions) {
        renderOptions = renderOptions || {};
        var key = field.key;
        var id = field.id || ('grwi-field-' + key.replace(/[^a-z0-9_-]/gi, '-'));
        var premiumPreview = fieldIsPremiumPreview(field);
        var hiddenAttrs = ' data-config-key="' + escHtml(key) + '" id="' + escHtml(id) + '"';
        if (field.locked && !premiumPreview) {
            hiddenAttrs += lockedFieldAttrs(field);
        }
        var minPlan = field.min_plan || field.minPlan || field.plan || '';
        if (!minPlan && field.upgrade_feature) {
            minPlan = (field.upgrade_feature === 'review_photos' || field.upgrade_feature === 'json_ld' || field.upgrade_feature === 'ai_summary')
                ? 'business'
                : 'site';
        }
        var options = field.options || [];
        var label = field.label || key;
        if (key === 'min_rating') {
            label = 'Minimum stars';
            value = value || 1;
            options = [1, 2, 3, 4, 5].map(function (n) { return {value: n, label: String(n)}; });
        }
        if (key === 'theme') {
            label = 'Widget theme';
            options = options.map(function (option) {
                return option.value === 'transparent' ? Object.assign({}, option, { label: 'Blend' }) : option;
            });
            value = value || 'light';
        }
        return renderSegmentedControl(key, label, options, value, {
            id: id,
            omitLabel: !!renderOptions.omitLabel,
            locked: !!field.locked,
            disabled: !!field.locked,
            premiumPreview: premiumPreview,
            minPlan: minPlan,
            upgradeFeature: field.upgrade_feature,
            hiddenAttrs: hiddenAttrs,
            columns: options.length,
        });
    }

    function selectChevronSvg() {
        return '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
            '<path d="M5.25 7.75 10 12.5l4.75-4.75" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>' +
            '</svg>';
    }

    function renderSelectControlHtml(key, options, selectedValue, controlOptions) {
        controlOptions = controlOptions || {};
        options = options || [];
        var premiumPreview = !!controlOptions.premiumPreview;
        var disabled = (!!controlOptions.disabled || !!controlOptions.locked) && !premiumPreview;
        var fieldId = controlOptions.id || ('grwi-field-' + String(key).replace(/[^a-z0-9_-]/gi, '-'));
        var nativeClass = 'grw-select__native' + (controlOptions.nativeClass ? (' ' + controlOptions.nativeClass) : '');
        var extraAttrs = controlOptions.attrs || '';
        var describedBy = controlOptions.describedBy || '';
        var html = '<div class="grw-select__control">';
        html += '<select class="' + nativeClass + '"' + extraAttrs;
        if (describedBy) {
            html += ' aria-describedby="' + escHtml(describedBy) + '"';
        }
        if (disabled && extraAttrs.indexOf('disabled') < 0) {
            html += ' disabled aria-disabled="true"';
        }
        html += '>';
        if (controlOptions.includeEmpty) {
            var emptySelected = selectedValue == null || selectedValue === '' ? ' selected' : '';
            html += '<option value=""' + emptySelected + '>' + escHtml(controlOptions.emptyLabel || 'Auto') + '</option>';
        }
        options.forEach(function (opt) {
            var selected = String(selectedValue) === String(opt.value) ? ' selected' : '';
            html += '<option value="' + escHtml(opt.value) + '"' + selected + '>' + escHtml(opt.label) + '</option>';
        });
        html += '</select>';
        html += '<span class="grw-select__chevron" aria-hidden="true">' + selectChevronSvg() + '</span>';
        html += '</div>';
        return html;
    }

    function renderSelectField(key, label, options, selectedValue, controlOptions) {
        controlOptions = controlOptions || {};
        var premiumPreview = !!controlOptions.premiumPreview;
        var disabled = (!!controlOptions.disabled || !!controlOptions.locked) && !premiumPreview;
        var omitLabel = !!controlOptions.omitLabel;
        var fieldId = controlOptions.id || ('grwi-field-' + String(key).replace(/[^a-z0-9_-]/gi, '-'));
        var classes = 'grw-select';
        if (controlOptions.compact) {
            classes += ' grw-select--compact';
        }
        if (disabled) {
            classes += ' grw-select--disabled';
        }
        if (premiumPreview) {
            classes += ' grw-select--premium-preview';
        }
        var html = '<div class="' + classes + '" data-grwi-select="' + escHtml(key) + '">';
        if (!omitLabel && label) {
            html += '<label class="grw-select__label" for="' + escHtml(fieldId) + '">' + escHtml(label) + '</label>';
        }
        html += renderSelectControlHtml(key, options, selectedValue, {
            id: fieldId,
            attrs: controlOptions.attrs || '',
            disabled: disabled,
            locked: !!controlOptions.locked,
            premiumPreview: premiumPreview,
            describedBy: controlOptions.describedBy || '',
            includeEmpty: !!controlOptions.includeEmpty,
            emptyLabel: controlOptions.emptyLabel,
            nativeClass: controlOptions.nativeClass || '',
        });
        html += '</div>';
        return html;
    }

    function renderSelectFieldForField(field, value, renderOptions) {
        renderOptions = renderOptions || {};
        var key = field.key;
        var id = field.id || ('grwi-field-' + key.replace(/[^a-z0-9_-]/gi, '-'));
        var premiumPreview = fieldIsPremiumPreview(field);
        var attrs = ' data-config-key="' + escHtml(key) + '" id="' + escHtml(id) + '"';
        if (field.locked && !premiumPreview) {
            attrs += lockedFieldAttrs(field);
        }
        return renderSelectField(key, field.label || key, field.options || [], value, {
            id: id,
            omitLabel: !!renderOptions.omitLabel,
            locked: !!field.locked,
            disabled: !!field.locked,
            premiumPreview: premiumPreview,
            attrs: attrs,
        });
    }

    function switchMinPlan(field) {
        var minPlan = (field && (field.min_plan || field.minPlan || field.plan)) || '';
        if (!minPlan && field && field.upgrade_feature) {
            minPlan = (field.upgrade_feature === 'review_photos' || field.upgrade_feature === 'json_ld' || field.upgrade_feature === 'ai_summary')
                ? 'business'
                : 'site';
        }
        return minPlan;
    }

    function renderSwitchField(key, label, checked, controlOptions) {
        controlOptions = controlOptions || {};
        var premiumPreview = !!controlOptions.premiumPreview;
        var planLocked = (!!controlOptions.locked || !!controlOptions.disabled) && !premiumPreview;
        var fieldId = controlOptions.id || ('grwi-field-' + String(key).replace(/[^a-z0-9_-]/gi, '-'));
        var description = controlOptions.description || '';
        var descId = description ? (fieldId + '-desc') : '';
        var tooltip = controlOptions.tooltip || '';
        var upgradeFeature = controlOptions.upgradeFeature || '';
        var syncKeys = Array.isArray(controlOptions.syncKeys) ? controlOptions.syncKeys : [];
        var config = controlOptions.config || {};

        var classes = 'grw-switch';
        if (planLocked) {
            classes += ' grw-switch--locked grw-switch--disabled';
        }
        if (premiumPreview) {
            classes += ' grw-switch--premium-preview';
        }

        var inputAttrs = ' type="checkbox" class="grw-switch__input" role="switch"' +
            ' id="' + escHtml(fieldId) + '"' +
            ' aria-checked="' + (checked ? 'true' : 'false') + '"' +
            (controlOptions.inputAttrs || '');
        if (checked) {
            inputAttrs += ' checked';
        }
        if (planLocked) {
            inputAttrs += lockedFieldAttrs({
                locked: true,
                upgrade_feature: upgradeFeature,
            });
        }
        if (descId) {
            inputAttrs += ' aria-describedby="' + escHtml(descId) + '"';
        }
        if (syncKeys.length) {
            inputAttrs += ' data-grwi-sync-keys="' + escHtml(JSON.stringify(syncKeys)) + '"';
        }

        var labelAttrs = ' class="' + classes + '" for="' + escHtml(fieldId) + '"';
        if (planLocked && upgradeFeature) {
            labelAttrs += ' data-grwi-locked-switch="' + escHtml(upgradeFeature) + '"';
        }
        if (tooltip) {
            labelAttrs += ' title="' + escHtml(tooltip) + '"';
        }

        var html = '<div class="grw-field grw-field--switch" data-grwi-field="' + escHtml(key) + '">';
        html += '<label' + labelAttrs + '>';
        html += '<span class="grw-switch__copy">';
        html += '<span class="grw-switch__label">' + escHtml(label || key) + '</span>';
        if (description) {
            html += '<span class="grw-switch__desc" id="' + escHtml(descId) + '">' + escHtml(description) + '</span>';
        }
        html += '</span>';
        html += '<input' + inputAttrs + ' />';
        html += '<span class="grw-switch__track" aria-hidden="true"><span class="grw-switch__knob"></span></span>';
        html += '</label>';
        syncKeys.forEach(function (syncKey) {
            html += '<input type="hidden" data-config-key="' + escHtml(syncKey) +
                '" data-grwi-sync-target="1" value="' + (configFlagTruthy(config, syncKey) ? '1' : '0') + '" />';
        });
        if (controlOptions.dependentsHtml) {
            html += '<div class="grw-switch__dependents">' + controlOptions.dependentsHtml + '</div>';
        }
        html += '</div>';
        return html;
    }

    function renderSwitchFieldForField(field, config, layout, options) {
        options = options || {};
        var key = field.key;
        var value = config[key];
        var id = field.id || ('grwi-field-' + key.replace(/[^a-z0-9_-]/gi, '-'));
        var checked = Object.prototype.hasOwnProperty.call(options, 'checked')
            ? !!options.checked
            : (value === true || value === 1 || value === '1');
        if ((key === 'widget_shadow_enabled' || key === 'slider_footer_show_logo') && (value === undefined || value === null || value === '')) {
            checked = true;
        }
        if (key === 'enable_json_ld' && (value === undefined || value === null || value === '')
            && !Object.prototype.hasOwnProperty.call(options, 'checked')) {
            var catalogSource = (window.grwiCustomize && window.grwiCustomize.previewFirstCatalog)
                || (typeof editor !== 'undefined' && editor && editor.preview_first_catalog)
                || {};
            var draftDefaults = catalogSource.new_draft_feature_defaults || {};
            checked = !!draftDefaults.enable_json_ld;
        }
        if ((key === 'show_review_photos' || /_show_review_photos$/.test(key))
            && (value === undefined || value === null || value === '')
            && !Object.prototype.hasOwnProperty.call(options, 'checked')) {
            var photoCatalog = (window.grwiCustomize && window.grwiCustomize.previewFirstCatalog)
                || (typeof editor !== 'undefined' && editor && editor.preview_first_catalog)
                || {};
            var photoDefaults = photoCatalog.new_draft_feature_defaults || {};
            if (Object.prototype.hasOwnProperty.call(photoDefaults, key)) {
                checked = !!photoDefaults[key];
            }
        }
        if (key === 'hide_branding' && (value === undefined || value === null || value === '')
            && !Object.prototype.hasOwnProperty.call(options, 'checked')) {
            checked = true;
        }
        var premiumPreview = fieldIsPremiumPreview(field);
        if (field.locked && !premiumPreview && !Object.prototype.hasOwnProperty.call(options, 'checked')) {
            checked = false;
        }
        return renderSwitchField(key, field.label || key, checked, {
            id: id,
            description: (field.hint && !options.omitHint) ? field.hint : '',
            locked: !!field.locked,
            disabled: !!field.locked,
            premiumPreview: premiumPreview,
            minPlan: switchMinPlan(field),
            upgradeFeature: field.upgrade_feature || '',
            tooltip: field.tooltip || options.tooltip || '',
            syncKeys: Array.isArray(field.sync_keys) ? field.sync_keys : [],
            config: config,
            inputAttrs: ' data-config-key="' + escHtml(key) + '"',
            dependentsHtml: options.dependentsHtml || '',
        });
    }

    function visualOptionUsesPictogram(preview) {
        preview = String(preview || '');
        return preview.indexOf('logo-') === 0 ||
            preview === 'google-icon' ||
            preview === 'google-full';
    }

    function visualOptionPreviewHtml(key, opt) {
        var preview = opt.preview || '';
        if (visualOptionUsesPictogram(preview)) {
            return '<span class="grw-visual-option__pictogram grw-visual-option__pictogram--' + escHtml(preview) + '" aria-hidden="true"></span>';
        }
        if (key === 'widget_align') {
            return '<span class="grw-visual-option__icon" aria-hidden="true">' + widgetAlignIconSvg(opt.value) + '</span>';
        }
        if (key === 'badge_logo_align') {
            return '<span class="grw-visual-option__icon" aria-hidden="true">' + widgetAlignIconSvg(opt.value) + '</span>';
        }
        return '';
    }

    function syncFloatOffsetAxisIcons(position) {
        var axes = floatOffsetAxesForPosition(position || 'bottom-left');
        var sides = [axes.primary, axes.secondary];
        var $card = $('.grw-float-offsets');
        if (!$card.length) {
            return;
        }
        $card.find('.grw-float-offsets__axis').each(function (index) {
            var side = sides[index] || 'bottom';
            var label = marginSideLabel(side);
            $(this).find('.grw-float-offsets__dir').attr('title', label).html(floatOffsetDirIcon(side));
            $(this).find('.grw-float-offsets__input').attr('aria-label', label + ' offset');
        });
    }

    function parseVisibilityValue(config, key, fallback) {
        if (!Object.prototype.hasOwnProperty.call(config, key)) {
            return fallback;
        }
        var raw = config[key];
        if (raw === true || raw === 1 || raw === '1') return true;
        if (raw === false || raw === 0 || raw === '0') return false;
        return fallback;
    }

    function parseMarginValue(config, key, fallback) {
        var raw = config[key];
        var num = parseInt(raw, 10);
        return isNaN(num) ? (fallback || 0) : num;
    }

    function renderOuterSpacingInner(field, config) {
        var sides = field.sides || {
            top: 'widget_margin_top',
            right: 'widget_margin_right',
            bottom: 'widget_margin_bottom',
            left: 'widget_margin_left',
        };
        var min = field.min != null ? field.min : 0;
        var max = field.max != null ? field.max : 200;
        var linkId = field.link_id || 'grwi-widget-margin-link';
        var sidePrefix = field.side_id_prefix || 'grwi-widget-margin';
        var values = {
            top: parseMarginValue(config, sides.top, 0),
            right: parseMarginValue(config, sides.right, 0),
            bottom: parseMarginValue(config, sides.bottom, 0),
            left: parseMarginValue(config, sides.left, 0),
        };
        var linked = values.top === values.right && values.right === values.bottom && values.bottom === values.left;
        var sampleKey = String(sides.top || '');
        var compact = /_margin_/.test(sampleKey);
        var heading = field.label || (compact ? 'Margin' : 'Spacing');
        var html = '';
        if (field.hint) {
            html += '<p class="grw-field__hint grw-field__hint--card">' + escHtml(field.hint) + '</p>';
        }
        var lockedAttrs = lockedFieldAttrs(field);
        html += '<div class="grw-outer-spacing' + (compact ? ' grw-outer-spacing--compact' : '') + '" role="group" aria-labelledby="' + escHtml(linkId) + '-label">';
        if (compact) {
            html += '<div class="grw-outer-spacing__head">' +
                '<div class="grw-outer-spacing__head-copy">' +
                '<span class="grw-outer-spacing__title" id="' + escHtml(linkId) + '-label">' + escHtml(heading) + '</span>' +
                '<span class="grw-outer-spacing__unit">px</span>' +
                '</div>';
        } else {
            html += '<span class="screen-reader-text" id="' + escHtml(linkId) + '-label">' + escHtml(heading) + '</span>';
        }
        html += '<button type="button" class="grw-outer-spacing__link" id="' + escHtml(linkId) + '" aria-pressed="' + (linked ? 'true' : 'false') + '" ' +
            'aria-label="' + escHtml(linked ? 'Unlink sides — edit each side separately' : 'Link all sides — use one value for all') + '" ' +
            'title="' + escHtml(linked ? 'Unlink sides' : 'Link all sides') + '"' +
            lockedAttrs + '>' +
            '<svg class="grw-outer-spacing__link-icon grw-outer-spacing__link-icon--linked" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">' +
            '<path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"/>' +
            '</svg>' +
            '<svg class="grw-outer-spacing__link-icon grw-outer-spacing__link-icon--unlinked" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">' +
            '<path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244M4.5 4.5l15 15"/>' +
            '</svg>' +
            '<span class="grw-outer-spacing__link-text" aria-hidden="true"></span>' +
            '</button>';
        if (compact) {
            html += '</div>';
        }
        html += '<div class="grw-outer-spacing__sides">';
        ['top', 'right', 'bottom', 'left'].forEach(function (side) {
            var configKey = sides[side];
            var inputId = sidePrefix + '-' + side;
            html += '<div class="grw-outer-spacing__side">';
            if (compact) {
                html += '<label class="grw-outer-spacing__side-label" for="' + escHtml(inputId) + '">' + escHtml(marginSideLabel(side)) + '</label>';
            } else {
                html += '<span class="grw-outer-spacing__dir" title="' + escHtml(marginSideLabel(side)) + '" aria-hidden="true">' +
                    marginDirIconSvg(side) +
                    '</span>';
            }
            html += '<input type="number" class="grw-input grw-outer-spacing__input" id="' + escHtml(inputId) + '" ' +
                'data-config-key="' + escHtml(configKey) + '" value="' + escHtml(values[side]) + '" ' +
                'min="' + escHtml(min) + '" max="' + escHtml(max) + '" step="1" inputmode="numeric" ' +
                'aria-label="' + escHtml(spacingAriaLabel(field, side)) + '"' + lockedAttrs + ' />' +
                '</div>';
        });
        html += '</div></div>';
        return html;
    }

    function renderOuterSpacingCard(field, config) {
        var sampleKey = String((field.sides && field.sides.top) || 'widget_margin_top');
        if (/_margin_/.test(sampleKey)) {
            return '<div class="grw-field grw-field--outer-spacing" data-grwi-group="' + escHtml(field.group || 'outer_spacing') + '">' +
                renderOuterSpacingInner(field, config) +
                '</div>';
        }
        return '<div class="grw-card grw-card--outer-spacing" data-grwi-group="' + escHtml(field.group || 'outer_spacing') + '">' +
            '<div class="grw-card__body">' +
            renderOuterSpacingInner(field, config) +
            '</div></div>';
    }

    function floatOffsetAxisLabel(axis) {
        return axis;
    }

    function renderFloatOffsetsInner(field, config) {
        var position = config.widget_float_position || 'bottom-left';
        var axes = floatOffsetAxesForPosition(position);
        var axisOrder = [
            { axis: axes.primary, configKey: 'widget_float_offset_y' },
            { axis: axes.secondary, configKey: 'widget_float_offset_x' },
        ];
        var min = field.min != null ? field.min : 0;
        var max = field.max != null ? field.max : 200;
        var fallback = field.default != null ? field.default : 20;
        var html = '';
        if (field.hint) {
            html += '<p class="grw-field__hint grw-field__hint--card">' + escHtml(field.hint) + '</p>';
        }
        html += '<div class="grw-float-offsets" role="group" aria-labelledby="grwi-float-offsets-label">' +
            '<span class="screen-reader-text" id="grwi-float-offsets-label">' + escHtml(field.label || 'Offset from edge') + '</span>' +
            '<div class="grw-float-offsets__axes">';
        axisOrder.forEach(function (entry, index) {
            var side = entry.axis;
            var configKey = entry.configKey;
            var inputId = 'grwi-float-offset-' + index;
            var label = marginSideLabel(side);
            html += '<div class="grw-float-offsets__axis">' +
                '<span class="grw-float-offsets__dir" title="' + escHtml(label) + '" aria-hidden="true">' +
                floatOffsetDirIcon(side) +
                '</span>' +
                '<input type="number" class="grw-input grw-float-offsets__input" id="' + escHtml(inputId) + '" ' +
                'data-config-key="' + escHtml(configKey) + '" value="' + escHtml(parseMarginValue(config, configKey, fallback)) + '" ' +
                'min="' + escHtml(min) + '" max="' + escHtml(max) + '" step="1" inputmode="numeric" ' +
                'aria-label="' + escHtml(label) + ' offset" />' +
                '</div>';
        });
        html += '</div></div>';
        return html;
    }

    function renderFloatOffsetsCard(field, config) {
        return '<div class="grw-card grw-card--float-offsets" data-grwi-group="' + escHtml(field.group || 'float_offsets') + '">' +
            '<div class="grw-card__body">' +
            renderCardHeading(field.label || 'Offset from edge') +
            renderFloatOffsetsInner(field, config) +
            '</div></div>';
    }

    function deviceVisibilityIconSvg(device) {
        if (device === 'mobile') {
            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">' +
                '<rect x="7.5" y="2.75" width="9" height="18.5" rx="2.25" stroke-linecap="round" stroke-linejoin="round"/>' +
                '<path stroke-linecap="round" d="M11.25 18.75h1.5"/>' +
                '</svg>';
        }
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">' +
            '<rect x="3" y="4.5" width="18" height="11.5" rx="1.75" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path stroke-linecap="round" stroke-linejoin="round" d="M8 19.5h8M12 16v3.5"/>' +
            '</svg>';
    }

    function renderDeviceVisibilityInner(field, config) {
        var keys = field.keys || {
            desktop: 'widget_visible_desktop',
            mobile: 'widget_visible_mobile',
        };
        var visibleDesktop = parseVisibilityValue(config, keys.desktop, true);
        var visibleMobile = parseVisibilityValue(config, keys.mobile, true);
        if (!Object.prototype.hasOwnProperty.call(config, keys.mobile) && Object.prototype.hasOwnProperty.call(config, 'widget_float_hide_mobile')) {
            visibleMobile = !parseVisibilityValue(config, 'widget_float_hide_mobile', false);
        }
        var html = '';
        if (field.hint) {
            html += '<p class="grw-field__hint grw-field__hint--card">' + escHtml(field.hint) + '</p>';
        }
        html += '<div class="grw-device-visibility" role="group" aria-labelledby="grwi-device-visibility-label">' +
            '<span class="screen-reader-text" id="grwi-device-visibility-label">' + escHtml(field.label || 'Visibility') + '</span>' +
            '<button type="button" class="grw-device-visibility__btn' + (visibleDesktop ? ' is-active' : '') + '" data-visibility-key="' + escHtml(keys.desktop) + '" aria-pressed="' + (visibleDesktop ? 'true' : 'false') + '" title="Desktop — ' + (visibleDesktop ? 'visible' : 'hidden') + '">' +
            '<span class="grw-device-visibility__icon">' + deviceVisibilityIconSvg('desktop') + '</span>' +
            '<span class="grw-device-visibility__label">Desktop</span></button>' +
            '<button type="button" class="grw-device-visibility__btn' + (visibleMobile ? ' is-active' : '') + '" data-visibility-key="' + escHtml(keys.mobile) + '" aria-pressed="' + (visibleMobile ? 'true' : 'false') + '" title="Mobile — ' + (visibleMobile ? 'visible' : 'hidden') + '">' +
            '<span class="grw-device-visibility__icon">' + deviceVisibilityIconSvg('mobile') + '</span>' +
            '<span class="grw-device-visibility__label">Mobile</span></button>' +
            '<input type="hidden" data-config-key="' + escHtml(keys.desktop) + '" value="' + (visibleDesktop ? '1' : '0') + '" />' +
            '<input type="hidden" data-config-key="' + escHtml(keys.mobile) + '" value="' + (visibleMobile ? '1' : '0') + '" />' +
            '</div>';
        return html;
    }

    function renderDeviceVisibilityCard(field, config) {
        return '<div class="grw-card grw-card--device-visibility" data-grwi-group="' + escHtml(field.group || 'device_visibility') + '">' +
            '<div class="grw-card__body">' +
            renderCardHeading(field.label || 'Visibility') +
            renderDeviceVisibilityInner(field, config) +
            '</div></div>';
    }

    function renderReviewLimitControl(field, value, options) {
        options = options || {};
        var key = field.key || 'max_reviews';
        var id = field.id || ('grwi-field-' + key.replace(/[^a-z0-9_-]/gi, '-'));
        var unlimited = !!field.unlimited;
        var planMax = validReviewLimit(field.plan_max);
        var customMax = validReviewLimit(field.preview_max) || planMax || 500;
        var fallback = defaultReviewLimit(readEditor() || {}, options.layout);
        var planLocked = !!field.locked && !fieldIsPremiumPreview(field);
        var min = field.min != null ? parseInt(field.min, 10) : 1;
        if (isNaN(min) || min < 1) {
            min = 1;
        }
        var current = validReviewLimit(value) || Math.min(fallback, customMax);
        var overLimit = !unlimited && current > customMax;
        var html = '';
        if (overLimit) {
            html += '<p class="grw-field__warn">The saved display limit (' + escHtml(current) +
                ') is above the reviews available to this widget' +
                (planMax != null ? ' (' + escHtml(planMax) + ')' : '') +
                '. Choose a number up to your plan limit.</p>';
        }
        var modeKey = field.mode_key || 'max_reviews_mode';
        var editorConfig = (options && options.config) || ((readEditor() || {}).config) || {};
        var savedMode = String(editorConfig[modeKey] != null ? editorConfig[modeKey] : '');
        var mode = savedMode === 'max' && !overLimit ? 'max' : 'custom';
        var customVal = mode === 'custom' ? current : Math.min(fallback, customMax);
        html += '<div class="grw-review-limit" data-grwi-review-limit="' + escHtml(key) + '" data-grwi-review-limit-plan-max="' +
            (unlimited ? '' : escHtml(planMax || '')) + '" data-grwi-review-limit-preview-max="' +
            escHtml(customMax) + '" data-grwi-review-limit-unlimited="' + (unlimited ? '1' : '0') + '">';
        html += renderSegmentedControl(modeKey, options.layout === 'feed_review_ribbon' ? 'Open panel reviews' : 'Max. reviews shown', [
            { value: 'max', label: 'Max' },
            { value: 'custom', label: 'Custom' },
        ], mode, {
            id: id + '-mode',
            omitLabel: false,
            locked: planLocked,
            disabled: planLocked,
            premiumPreview: fieldIsPremiumPreview(field),
            hiddenAttrs: ' data-config-key="' + escHtml(modeKey) + '" data-grwi-review-limit-mode-value="' +
                escHtml(key) + '"',
        });
        html += '<div class="grw-review-limit-custom"' + (mode === 'custom' ? '' : ' hidden') + '>';
        html += '<label class="grw-field__label" for="' + escHtml(id) + '-custom">Number of reviews</label>';
        html += '<input type="number" class="grw-input" data-grwi-review-limit-custom="' + escHtml(key) + '" id="' +
            escHtml(id) + '-custom" min="' + escHtml(min) + '"' +
            ' max="' + escHtml(customMax) + '"' +
            ' value="' + escHtml(customVal) + '" step="1" inputmode="numeric"' +
            (planLocked ? ' disabled aria-disabled="true"' : '') + ' />';
        html += '</div>';
        html += '<input type="hidden" data-config-key="' + escHtml(key) + '" id="' + escHtml(id) + '" value="' +
            escHtml(mode === 'max' && planMax != null ? planMax : current) + '"' + lockedFieldAttrs(field) + ' />';
        html += '</div>';
        return html;
    }

    function canonicalReviewSortField(value, order, allowPhotos) {
        var v = String(value || '').toLowerCase();
        if (v === 'newest' || v === 'oldest') return 'date';
        if (v === 'highest_rated' || v === 'highest' || v === 'lowest_rated' || v === 'lowest') return 'rating';
        if (v === 'photos_first' || v === 'photos_last' || v === 'photos') return allowPhotos === false ? 'date' : 'photos';
        if (v === 'date' || v === 'rating' || v === 'photos' || v === 'manual') {
            if (v === 'photos' && allowPhotos === false) return 'date';
            return v;
        }
        if (Array.isArray(order) && order.length) return 'manual';
        return 'date';
    }

    function canonicalReviewSortDir(field, sort, dir) {
        var v = String(dir || '').toLowerCase();
        var legacy = String(sort || '').toLowerCase();
        if (legacy === 'newest' || legacy === 'oldest') v = legacy;
        if (legacy === 'highest_rated' || legacy === 'highest') v = 'highest';
        if (legacy === 'lowest_rated' || legacy === 'lowest') v = 'lowest';
        if (legacy === 'photos_first' || legacy === 'photos_last') v = legacy;
        var defaults = { date: 'newest', rating: 'highest', photos: 'photos_first' };
        if (field === 'date' && (v === 'newest' || v === 'oldest')) return v;
        if (field === 'rating' && (v === 'highest' || v === 'lowest')) return v;
        if (field === 'photos' && (v === 'photos_first' || v === 'photos_last')) return v;
        return defaults[field] || 'newest';
    }

    function reviewSortAllowsPhotos(field) {
        var options = field && field.options ? field.options : [];
        return options.some(function (opt) { return String(opt.value) === 'photos'; });
    }

    function renderField(field, config, layout, options) {
        options = options || {};
        if (!fieldVisible(field, config, layout)) {
            return '';
        }

        if (isCompositeFieldType(field.type)) {
            return '';
        }

        if (field.type === 'checkbox') {
            return renderSwitchFieldForField(field, config, layout, options);
        }

        var key = field.key;
        var value = config[key];
        if (key === 'widget_width_mode') {
            value = normalizeBuilderWidgetWidthMode(value, layout);
            if (layoutUsesFixedWidth(layout)) {
                return '<div class="grw-field" data-grwi-field="' + escHtml(key) + '">' +
                    renderStaticHintField({
                        key: key,
                        label: 'Fixed width',
                        persist_value: 'auto'
                    }) +
                    '</div>';
            }
            if (isFeedLayoutKey(layout)) {
                field = $.extend({}, field, {
                    options: (field.options || []).map(function (opt) { return Object.assign({},opt,{value:opt.value==='auto'?'fit':opt.value}); })
                });
            }
        }
        if (key === 'review_sort') {
            value = canonicalReviewSortField(config.review_sort, config.review_order, reviewSortAllowsPhotos(field));
        }
        if (key === 'review_sort_dir') {
            var sortField = canonicalReviewSortField(config.review_sort, config.review_order, !!(field.options_by_sort && field.options_by_sort.photos));
            field = Object.assign({}, field, {label: sortField === 'rating' ? 'Rating order' : sortField === 'photos' ? 'Photo order' : 'Date order'});
            var bySort = field.options_by_sort || {};
            if (bySort[sortField]) {
                field = Object.assign({}, field, { options: bySort[sortField] });
            }
            value = canonicalReviewSortDir(sortField, config.review_sort, config.review_sort_dir);
        }
        var id = field.id || ('grwi-field-' + key.replace(/[^a-z0-9_-]/gi, '-'));
        var attrs = ' data-config-key="' + escHtml(key) + '" id="' + escHtml(id) + '"' + lockedFieldAttrs(field);
        var html = '<div class="grw-field" data-grwi-field="' + escHtml(key) + '">';

        if (!options.omitLabel && !fieldUsesSegmentedControl(field) && field.type !== 'select' && field.type !== 'review_limit') {
            html += '<label class="grw-field__label" for="' + escHtml(id) + '">' + escHtml(field.label || key) + '</label>';
        }
        if (options.srLabel) {
            html += '<label class="screen-reader-text" for="' + escHtml(id) + '">' + escHtml(options.srLabel) + '</label>';
        }

        if (field.type === 'select') {
            if (fieldUsesSegmentedControl(field)) {
                html += renderSegmentedControlForField(field, value, options);
            } else {
                html += renderSelectFieldForField(field, value, options);
            }
        } else if (field.type === 'radio') {
            if (fieldUsesSegmentedControl(field)) {
                html += renderSegmentedControlForField(field, value, options);
            } else {
            html += '<div class="grw-segment" role="group">';
            (field.options || []).forEach(function (opt) {
                var selected = String(value) === String(opt.value);
                html += '<label><input type="radio" name="grwi-' + escHtml(key) + '" value="' + escHtml(opt.value) + '"' +
                        (selected ? ' checked' : '') +
                        (field.locked && !fieldIsPremiumPreview(field) ? ' disabled aria-disabled="true"' : '') +
                        '> ' + escHtml(opt.label) + '</label>';
            });
            html += '<input type="hidden"' + attrs + ' value="' + escHtml(value || '') + '" />';
            html += '</div>';
            }
        } else if (field.type === 'range') {
            var min = field.min != null ? field.min : 0;
            var max = field.max != null ? field.max : 100;
            var num = parseInt(value, 10);
            // Native range inputs cannot represent the layout's automatic size.
            // Preserve Auto until the user actually moves the slider.
            var automatic = isNaN(num);
            if (automatic) {
                attrs += ' data-grwi-auto-range="1" aria-valuetext="Auto"';
                num = key === 'google_logo_size' ? 22 : min;
            }
            num = Math.max(min, Math.min(max, num));
            html += '<input type="range" class="grw-range"' + attrs + ' min="' + escHtml(min) + '" max="' + escHtml(max) + '" value="' + escHtml(num) + '" />' +
                '<output class="grw-range-value" for="' + escHtml(id) + '">' + (automatic ? 'Auto' : escHtml(num) + 'px') + '</output>';
        } else if (field.type === 'number') {
            html += '<input type="number" class="grw-input"' + attrs + ' value="' + escHtml(value == null ? '' : value) + '"' +
                (field.min != null ? ' min="' + escHtml(field.min) + '"' : '') +
                (field.max != null ? ' max="' + escHtml(field.max) + '"' : '') + ' />';
        } else if (field.type === 'review_limit') {
            html += renderReviewLimitControl(field, value, $.extend({}, options, { config: config, layout: layout }));
        } else if (field.type === 'review_limit_mode') {
            return '';
        } else if (field.type === 'color') {
            // Native <input type="color"> cannot hold an empty value — real browsers
            // silently coerce "" to #000000, which breaks "allow empty" (inherit/theme
            // default) fields. So the swatch is a plain visual control (no
            // data-config-key) and the real, possibly-empty string value lives in a
            // paired hidden input that collectConfigFromForm() actually reads.
            var editor = readEditor();
            var isUnset = value === '' || value == null;
            var allowEmpty = !!field.allow_empty;
            var colorVal = colorSwatchValueForField(key, value, editor, field);
            var isMulticolour = colorVal === 'multicolour';
            html += '<span class="grw-color-field' + (allowEmpty && isUnset && !isMulticolour ? ' is-unset' : '') + (isMulticolour ? ' is-multicolour' : '') + '" data-grwi-color-field="' + escHtml(key) + '">';
            if (allowEmpty) {
                html += '<button type="button" class="grw-btn-icon grw-color-reset" data-reset-key="' + escHtml(key) + '" aria-label="Reset to default" title="Reset to default">' +
                    colorResetIconSvg() + '</button>';
            }
            html += '<input type="text" class="grw-color-hex" value="' + escHtml(isUnset || isMulticolour ? '' : String(value).toUpperCase()) + '"' +
                ' maxlength="9" spellcheck="false" aria-label="' + escHtml((field.label || key) + ' hex colour') + '" placeholder="#RRGGBB" />';
            html += '<input type="color" class="grw-color-input" id="' + escHtml(id) + '" value="' + escHtml(isMulticolour ? '#ffffff' : colorVal) + '"' +
                (allowEmpty ? ' data-allow-empty="1"' : '') +
                (field.empty_means_multicolour ? ' data-empty-means-multicolour="1"' : '') + ' />';
            html += '<input type="hidden" data-config-key="' + escHtml(key) + '" value="' + escHtml(isUnset ? '' : String(value)) + '" />' +
                '</span>';
        } else if (field.type === 'textarea') {
            var textareaClass = 'grw-input grw-textarea' + (options.textareaClass ? (' ' + options.textareaClass) : '');
            var rows = options.rows != null ? options.rows : 6;
            html += '<textarea class="' + textareaClass + '"' + attrs + ' rows="' + escHtml(rows) + '"';
            if (options.placeholder || field.placeholder) {
                html += ' placeholder="' + escHtml(options.placeholder || field.placeholder) + '"';
            }
            if (options.ariaLabel || field.aria_label) {
                html += ' aria-label="' + escHtml(options.ariaLabel || field.aria_label) + '"';
            }
            html += '>' + escHtml(value || '') + '</textarea>';
        } else if (field.type === 'width_custom') {
            html += renderWidthCustomField(field, value, { inputAttrs: attrs });
        } else if (field.type === 'visual' && fieldUsesSegmentedControl(field)) {
            html += renderSegmentedControlForField(field, value, options);
        } else if (field.type === 'visual') {
            var iconOnly = visualFieldUsesIconOnly(key);
            var gridClass = iconOnly ? ' grw-visual-options--icon-only' : '';
            if (iconOnly && key === 'badge_logo_position') {
                gridClass += ' grw-visual-options--grid-2';
            }
            if (iconOnly && key === 'badge_logo_align') {
                gridClass += ' grw-visual-options--grid-3';
            }
            html += '<div class="grw-visual-options' + gridClass + '"' +
                (iconOnly ? ' role="radiogroup" aria-label="' + escHtml(field.label || key) + '"' : '') + '>';
            (field.options || []).forEach(function (opt) {
                var selected = String(value) === String(opt.value);
                var optionLabel = iconOnly ? (opt.label || opt.value) : (opt.label || opt.value);
                var previewHtml = iconOnly ? visualOptionPreviewHtml(key, opt) : '';
                var lockedBtn = field.locked && !fieldIsPremiumPreview(field) ? ' disabled aria-disabled="true"' : '';
                if (iconOnly) {
                    html += '<button type="button" class="grw-visual-option' + (selected ? ' is-selected' : '') + '" data-visual-key="' + escHtml(key) + '" data-visual-value="' + escHtml(opt.value) + '" aria-label="' + escHtml(optionLabel) + '" title="' + escHtml(optionLabel) + '"' + lockedBtn + '>' +
                        previewHtml +
                        '</button>';
                } else {
                    html += '<button type="button" class="grw-visual-option' + (selected ? ' is-selected' : '') + '" data-visual-key="' + escHtml(key) + '" data-visual-value="' + escHtml(opt.value) + '"' + lockedBtn + '>' +
                        '<span class="grw-visual-option__label">' + escHtml(opt.label) + '</span>' +
                        (opt.hint ? '<span class="grw-visual-option__hint">' + escHtml(opt.hint) + '</span>' : '') +
                        '</button>';
                }
            });
            html += '<input type="hidden"' + attrs + ' value="' + escHtml(value || '') + '" />';
            html += '</div>';
        } else if (field.type === 'float_position') {
            html += '<div class="grw-float-grid" role="group" aria-label="' + escHtml(field.label || 'Screen position') + '">';
            FLOAT_POSITIONS.forEach(function (anchor) {
                var selected = String(value || 'bottom-left') === anchor;
                var label = floatPositionLabel(anchor);
                html += '<button type="button" class="grw-float-chip' + (selected ? ' is-selected' : '') + '" data-float-key="' + escHtml(key) + '" data-float-value="' + escHtml(anchor) + '" aria-pressed="' + selected + '" aria-label="' + escHtml(label) + '" title="' + escHtml(label) + '"' +
                    (field.locked && !fieldIsPremiumPreview(field) ? ' disabled aria-disabled="true"' : '') + '>' +
                    '<span class="grw-float-chip__icon" aria-hidden="true">' + floatPositionIconSvg(anchor) + '</span>' +
                    '</button>';
            });
            html += '<input type="hidden"' + attrs + ' value="' + escHtml(value || 'bottom-left') + '" />';
            html += '</div>';
        } else {
            html += '<input type="text" class="grw-input"' + attrs + ' value="' + escHtml(value || '') + '"' +
                (field.maxlength != null ? ' maxlength="' + escHtml(field.maxlength) + '"' : '') +
                (field.placeholder ? ' placeholder="' + escHtml(field.placeholder) + '"' : '') + ' />';
        }

        if (field.hint && !options.omitHint) {
            html += '<p class="grw-field__hint">' + escHtml(field.hint) + '</p>';
        }
        html += '</div>';
        return html;
    }

    function renderColorsInner(colors, config, layout) {
        var groups = (readEditor().builder && readEditor().builder.color_groups) || [
            { id: 'header_colours', title: 'Header' },
            { id: 'widget_colours', title: 'Widget' },
            { id: 'review_card_colours', title: 'Review cards' },
        ];
        var html = '';
        groups.forEach(function (group) {
            var groupHtml = '';
            (colors || []).forEach(function (colorField) {
                if ((colorField.color_group || 'widget_colours') !== group.id) {
                    return;
                }
                if (colorField.layouts && colorField.layouts.indexOf(layout) < 0) {
                    return;
                }
                var colorMeta = {
                    key: colorField.key,
                    type: colorField.type || 'color',
                    label: colorField.label,
                    allow_empty: colorField.allow_empty,
                    empty_means_multicolour: colorField.empty_means_multicolour,
                    theme_aware: colorField.theme_aware,
                    options: colorField.options,
                    preview_visible: colorField.preview_visible,
                    visibility_element: colorField.visibility_element,
                    layouts: colorField.layouts,
                    section: 'style',
                };
                if (!fieldVisible(colorMeta, config, layout)) {
                    return;
                }
                groupHtml += renderField(colorMeta, config, layout);
            });
            if (!groupHtml) {
                return;
            }
            if (group.title) {
                html += '<div class="grw-colour-section" data-grwi-colour-section="' + escHtml(group.id) + '">';
                html += '<p class="grw-colour-section__title">' + escHtml(group.title) + '</p>';
                html += '<div class="grw-color-grid">' + groupHtml + '</div></div>';
            } else {
                html += '<div class="grw-color-grid" data-grwi-colour-section="' + escHtml(group.id) + '">' + groupHtml + '</div>';
            }
        });
        return html;
    }

    function renderColors(colors, config, layout) {
        var inner = renderColorsInner(colors, config, layout);
        if (!inner) {
            return '';
        }
        return '<div class="grw-card" data-grwi-group="colours"><div class="grw-card__body">' + renderCardHeading('Colours') + inner + '</div></div>';
    }

    function renderTypographyRolesInner(typography, config, layout) {
        var editor = readEditor();
        var html = '';
        (typography.roles || []).forEach(function (role) {
            if (role.role === 'button' || role.role === 'link') {
                return;
            }
            if (role.layouts && role.layouts.length && role.layouts.indexOf(layout) < 0) {
                return;
            }
            if (!typographyElementVisibleInConfig(role.role, config, layout, typography, editor)) {
                return;
            }
            html += renderTypographyRoleRow(role, typography, config, editor);
        });
        return html;
    }

    function renderTypography(typography, config, layout) {
        var rolesHtml = renderTypographyRolesInner(typography, config, layout);
        if (!rolesHtml) {
            return '';
        }
        return '<div class="grw-card" data-grwi-group="typography_roles"><div class="grw-card__body">' + renderCardHeading('Typography') + rolesHtml + '</div></div>';
    }

    function renderTypographyRoleRow(roleMeta, typography, config, editor, options) {
        options = options || {};
        var sizeKey = roleMeta.size_key;
        var colorKey = roleMeta.color_key;
        var weightKey = roleMeta.weight_key;
        var sizeId = 'grwi-field-' + sizeKey.replace(/[^a-z0-9_-]/gi, '-');
        var colorId = 'grwi-field-' + colorKey.replace(/[^a-z0-9_-]/gi, '-');
        var weightId = 'grwi-field-' + weightKey.replace(/[^a-z0-9_-]/gi, '-');
        var sizeVal = config[sizeKey];
        var colorVal = config[colorKey];
        var weightVal = config[weightKey];
        var isUnset = colorVal === '' || colorVal == null;
        var colorSwatch = colorSwatchValueForField(colorKey, colorVal, editor, { allow_empty: true });
        var isMulticolour = colorSwatch === 'multicolour';
        var locked = !!roleMeta.locked;
        var premiumPreview = fieldIsPremiumPreview(roleMeta);
        var rowClass = 'grw-typography-row';
        if (premiumPreview) {
            rowClass += ' grw-typography-row--premium-preview';
        }
        var lockedAttrs = (locked && !premiumPreview)
            ? lockedFieldAttrs({ locked: true, upgrade_feature: roleMeta.upgrade_feature || '' })
            : '';
        var inner = '<div class="' + rowClass + '" data-grwi-typo-role="' + escHtml(roleMeta.role) + '">';

        inner += '<div class="grw-typography-row__row grw-typography-row__row--controls">';
        inner += '<div class="grw-typography-row__cell grw-typography-row__cell--size">';
        inner += '<span class="grw-typography-row__label" id="' + escHtml(sizeId) + '-label">Size</span>';
        inner += '<input type="text" class="grw-input grw-typography-row__size" data-config-key="' + escHtml(sizeKey) + '" id="' + escHtml(sizeId) + '" value="' + escHtml(sizeVal == null ? '' : sizeVal) + '" placeholder="auto" aria-labelledby="' + escHtml(sizeId) + '-label"' + lockedAttrs + ' />';
        inner += '</div>';

        inner += '<div class="grw-typography-row__cell grw-typography-row__cell--weight">';
        inner += '<label class="grw-typography-row__label" id="' + escHtml(weightId) + '-label" for="' + escHtml(weightId) + '">Weight</label>';
        inner += renderSelectField(weightKey, 'Weight', typography.weight_options || [], weightVal, {
            id: weightId,
            omitLabel: true,
            compact: true,
            locked: locked,
            disabled: locked,
            premiumPreview: premiumPreview,
            attrs: ' data-config-key="' + escHtml(weightKey) + '" id="' + escHtml(weightId) + '" aria-labelledby="' + escHtml(weightId) + '-label"' + lockedAttrs,
            includeEmpty: true,
            emptyLabel: 'Auto',
            nativeClass: 'grw-typography-row__weight',
        });
        inner += '</div>';

        inner += '<button type="button" class="grw-btn-icon grw-typography-row__reset" data-grwi-typo-reset' +
            ' data-size-key="' + escHtml(sizeKey) + '"' +
            ' data-color-key="' + escHtml(colorKey) + '"' +
            ' data-weight-key="' + escHtml(weightKey) + '"' +
            (locked && !premiumPreview ? ' disabled aria-disabled="true"' : '') +
            ' aria-label="Reset to default" title="Reset to default">';
        inner += colorResetIconSvg() + '</button>';
        inner += '</div>';

        inner += '<div class="grw-typography-row__row grw-typography-row__row--colour">';
        inner += '<div class="grw-typography-row__cell grw-typography-row__cell--color">';
        inner += '<span class="grw-typography-row__label" id="' + escHtml(colorId) + '-label">Colour</span>';
        inner += '<span class="grw-color-field' + (isUnset && !isMulticolour ? ' is-unset' : '') + (isMulticolour ? ' is-multicolour' : '') + '" data-grwi-color-field="' + escHtml(colorKey) + '">';
        inner += '<input type="text" class="grw-color-hex" value="' + escHtml(isUnset || isMulticolour ? '' : String(colorVal).toUpperCase()) + '"' +
            ' maxlength="9" spellcheck="false" aria-label="Hex colour" placeholder="#RRGGBB"' + lockedAttrs + ' />';
        inner += '<input type="color" class="grw-color-input" id="' + escHtml(colorId) + '" value="' + escHtml(isMulticolour ? '#ffffff' : colorSwatch) + '" data-allow-empty="1" aria-labelledby="' + escHtml(colorId) + '-label"' + lockedAttrs + ' />';
        inner += '<input type="hidden" data-config-key="' + escHtml(colorKey) + '" value="' + escHtml(isUnset ? '' : String(colorVal)) + '"' + lockedAttrs + ' />';
        inner += '</span></div>';
        inner += '</div>';

        inner += '</div>';
        if (options.bare) {
            return inner;
        }
        var roleAccId = nextAccordionId('typo-' + roleMeta.role, roleMeta.label);
        var roleKey = 'nested:' + roleMeta.label;
        var nestedAttrs = applyPreservedAccordionOpen('', 'typo-' + roleMeta.role, roleMeta.label);
        var roleOpen = /\bopen\b/.test(nestedAttrs);
        return '<details class="grw-collapse grw-collapse--nested" data-grwi-accordion-key="' + escHtml(roleKey) + '"' + nestedAttrs + '>' +
            '<summary class="grw-collapse__summary" aria-expanded="' + (roleOpen ? 'true' : 'false') + '" aria-controls="' + roleAccId + '-panel">' +
            renderAccordionSummary(roleMeta.label) +
            '</summary>' +
            '<div class="grw-collapse__body" id="' + roleAccId + '-panel">' + inner + '</div></details>';
    }

    function resetTypographyRoleFields(sizeKey, colorKey, weightKey, editor) {
        editor = editor || readEditor();
        var $size = $('[data-config-key="' + sizeKey + '"]').filter('input[type="text"],input:not([type])').first();
        if ($size.length) {
            $size.val('');
        }
        $('[data-config-key="' + colorKey + '"]').val('');
        syncColorFieldSwatch(colorKey, editor, { allow_empty: true });
        var $weight = $('[data-config-key="' + weightKey + '"]');
        if ($weight.length) {
            $weight.val('');
        }
    }

    function renderNestedAccordion(title, bodyHtml, attrs, groupKey, options) {
        return renderFeatureChildAccordion(title, bodyHtml, attrs, groupKey, options);
    }

    function visibilityToggleChecked(toggle, config) {
        var keys = [toggle.key].concat(toggle.sync_keys || []);
        return keys.every(function (key) {
            return configFlagTruthy(config, key);
        });
    }

    // The service supplies the visibility keys for the current layout family.
    // Use each switch once, even when an element has no editable styling.
    function visibilityControls(visibility, config, layout, fields) {
        var toggles = {};
        var source = visibility.is_feed
            ? (visibility.feed_header_elements || []).concat(visibility.feed_card_elements || [])
            : visibility.toggles || [];
        source.forEach(function (toggle) {
            if (toggle.layouts && toggle.layouts.length && toggle.layouts.indexOf(layout) < 0) return;
            if (['truncate', 'full'].indexOf(config.review_text_mode) >= 0 &&
                /^(showcase|classic_carousel)_show_read_more$/.test(toggle.key)) return;
            var element = toggle.element || toggle.key.replace(/^.*?_show_/, '');
            toggles[element] = toggle;
        });

        function take(element) {
            var toggle = toggles[element];
            if (!toggle) return '';
            delete toggles[element];
            var original = fieldByKey(fields, toggle.key);
            var aliases = (toggle.sync_keys || []).slice();
            // Legacy designs can hide the logo with either flag. The same switch must restore it.
            if (element === 'google_logo' && aliases.indexOf('google_logo_visible') < 0) {
                aliases.push('google_logo_visible');
            }
            var field = Object.assign({}, original, toggle, {
                type: 'checkbox', section: 'customize', sync_keys: aliases,
            });
            return renderSwitchFieldForField(field, config, layout, {
                checked: visibilityToggleChecked(field, config), omitHint: true,
            });
        }

        function remaining() {
            return Object.keys(toggles).map(function (element) {
                var toggle = toggles[element];
                return renderElementRow(toggle.label, toggle.key, { switchHtml: take(element) }, false);
            }).join('');
        }
        return { take: take, remaining: remaining };
    }

    function renderRequestSection(groups, typography, controls, config, layout, logoBody, lockedChrome) {
        var fields = groups.review_request || [];
        function requestFields(keys) {
            return renderFieldsList(fieldsByKeys(fields, keys), config, layout);
        }
        function requestText(title, element) {
            var key = 'review_request_' + element;
            var body = requestFields([key]) + renderTypographyRoleBare(typography, key, config, layout);
            return renderFeatureChildAccordion(title, body, '', key, { switchHtml: controls.take(element) });
        }
        var rows = renderFeatureChildAccordion('Element Order', requestFields([
            'review_request_element_order', 'review_request_element_separators',
        ]), '', 'request_order');
        rows += renderFeatureChildAccordion('Google Logo', logoBody, '', 'google_logo', { switchHtml: controls.take('google_logo') });
        rows += renderFeatureChildAccordion('Avatar Photos', requestFields(['review_request_avatar_count', 'review_request_avatar_size']),
            '', 'avatars', { switchHtml: controls.take('avatars') });
        rows += requestText('Source Label', 'kicker');
        rows += requestText('Heading', 'headline');
        rows += requestText('Body Text', 'body');
        var button = requestFields(['review_request_cta', 'review_request_button_size', 'review_request_button_padding_x',
            'review_request_button_padding_y', 'review_request_button_font_size', 'review_request_button_border_radius']);
        button += renderFieldsList(groups.feed_review_button, config, layout);
        rows += renderFeatureChildAccordion('Write A Review Button', button, '', 'request_button', {
            switchHtml: controls.take('write_review'),
        });
        return renderSectionAccordion('Review Request', wrapFeatureChildren(rows), '', 'review_request', lockedChrome);
    }


    function spacingSideIdPrefix(elementKey) {
        var map = {
            logo: 'grwi-google-logo-padding',
            stars: 'grwi-rating-stars-margin',
            header_stars: 'grwi-rating-stars-margin',
            rating_label: 'grwi-rating-label-margin',
            rating_value: 'grwi-rating-score-margin',
            review_count: 'grwi-review-count-margin',
            showcase_title: 'grwi-widget-title-margin',
            business_name: 'grwi-business-name-margin',
            cta: 'grwi-review-button-margin',
            card_stars: 'grwi-card-stars-margin',
            slide_stars: 'grwi-card-stars-margin',
            review_card_text: 'grwi-review-text-margin',
            review_card_author: 'grwi-reviewer-name-margin',
            review_card_date: 'grwi-review-date-margin',
            verified_badge: 'grwi-verified-badge-margin',
        };
        if (map[elementKey]) {
            return map[elementKey];
        }
        return 'grwi-' + String(elementKey || 'spacing').replace(/_/g, '-') + '-margin';
    }

    function renderElementMarginGrid(element, config, layout, options) {
        if (!element || !element.keys) {
            return '';
        }
        if (element.layouts && element.layouts.indexOf(layout) < 0) {
            return '';
        }
        options = options || {};
        var prefix = element.side_id_prefix || spacingSideIdPrefix(element.element);
        var field = {
            label: element.label || 'Spacing',
            sides: element.keys,
            min: 0,
            max: 200,
            link_id: prefix + '-link',
            side_id_prefix: prefix,
            locked: !!element.locked,
        };
        var inner = renderOuterSpacingInner(field, config);
        if (options.omitLabel || /_margin_/.test(String((element.keys && element.keys.top) || ''))) {
            return '<div class="grw-field grw-field--outer-spacing" data-grwi-spacing="' + escHtml(element.element || '') + '">' +
                inner +
                '</div>';
        }
        return '<div class="grw-field grw-field--outer-spacing" data-grwi-spacing="' + escHtml(element.element || '') + '">' +
            '<span class="grw-field__label">' + escHtml(field.label) + '</span>' +
            inner +
                '</div>';
    }

    function spacingElementsByParent(spacingElements, layout) {
        var byParent = {};
        (spacingElements || []).forEach(function (element) {
            if (element.layouts && element.layouts.indexOf(layout) < 0) {
                return;
            }
            var nest = CUSTOMIZE_SPACING_NEST[element.element];
            if (!nest) {
                return;
            }
            if (!byParent[nest.parent]) {
                byParent[nest.parent] = {};
            }
            var label = nest.label;
            if (!byParent[nest.parent][label]) {
                byParent[nest.parent][label] = { nested: nest.nested, elements: [] };
            }
            byParent[nest.parent][label].elements.push(element);
        });
        return byParent;
    }

    function renderSpacingGroupBodies(parentKey, spacingByParent, config, layout) {
        var groups = spacingByParent[parentKey] || {};
        var nestedHtml = '';
        var inlineHtml = '';
        Object.keys(groups).forEach(function (label) {
            var entry = groups[label];
            var body = '';
            entry.elements.forEach(function (element) {
                body += renderElementMarginGrid(element, config, layout, { omitLabel: !!entry.nested });
            });
            if (!body) {
                return;
            }
            if (entry.nested) {
                nestedHtml += renderNestedAccordion(label, body);
            } else {
                inlineHtml += body;
            }
        });
        return { nestedHtml: nestedHtml, inlineHtml: inlineHtml };
    }

    function customizeLockedChrome(customizeLocked) {
        if (!customizeLocked) {
            return {};
        }
        if (fieldIsPremiumPreview({ locked: true, upgrade_feature: 'advanced_customisation' })) {
            return { premiumPreview: true, plan: 'site' };
        }
        return { locked: true, plan: 'site' };
    }

    function layoutHasCarouselNav(layout, builder) {
        var layouts = (builder && builder.style_panel_layouts && builder.style_panel_layouts.carousel_nav) || ['feed_carousel', 'feed_slider'];
        return layouts.indexOf(layout) >= 0;
    }

    function fieldByKey(fields, key) {
        var found = null;
        (fields || []).some(function (field) {
            if (field.key === key) {
                found = field;
                return true;
            }
            return false;
        });
        return found;
    }

    function renderOuterSpacingLabeled(field, config, layout, options) {
        options = options || {};
        if (!field || !fieldVisible(field, config, layout)) {
            return '';
        }
        var inner = renderOuterSpacingInner(field, config);
        if (options.omitLabel) {
            return '<div class="grw-field grw-field--outer-spacing" data-grwi-field="' + escHtml(field.key) + '">' +
                inner +
                '</div>';
        }
        return '<div class="grw-field grw-field--outer-spacing" data-grwi-field="' + escHtml(field.key) + '">' +
            '<span class="grw-field__label">' + escHtml(field.label || '') + '</span>' +
            inner +
            '</div>';
    }

    function renderColorFieldsForCustomizeGroup(colors, groupId, config, layout) {
        var html = '';
        (colors || []).forEach(function (colorField) {
            if ((colorField.customize_group || '') !== groupId) {
                return;
            }
            if (colorField.layouts && colorField.layouts.indexOf(layout) < 0) {
                return;
            }
            var colorMeta = {
                key: colorField.key,
                type: colorField.type || 'color',
                label: colorField.label,
                allow_empty: colorField.allow_empty,
                empty_means_multicolour: colorField.empty_means_multicolour,
                theme_aware: colorField.theme_aware,
                options: colorField.options,
                preview_visible: colorField.preview_visible,
                visibility_element: colorField.visibility_element,
                layouts: colorField.layouts,
                show_when: colorField.show_when,
                show_unless: colorField.show_unless,
                section: 'customize',
            };
            html += renderField(colorMeta, config, layout);
        });
        return html;
    }

    function renderSingleColorField(colors, key, config, layout) {
        var match = null;
        (colors || []).some(function (colorField) {
            if (colorField.key === key) {
                match = colorField;
                return true;
            }
            return false;
        });
        if (!match) {
            return '';
        }
        return renderColorFieldsForCustomizeGroup([match], match.customize_group || 'google_logo', config, layout);
    }

    function renderTypographyRoleBare(typography, roleName, config, layout, options) {
        options = options || {};
        var editor = readEditor();
        var role = null;
        (typography.roles || []).some(function (entry) {
            if (entry.role === roleName) {
                role = entry;
                return true;
            }
            return false;
        });
        if (!role) {
            return '';
        }
        if (role.layouts && role.layouts.length && role.layouts.indexOf(layout) < 0) {
            return '';
        }
        if (!typographyElementVisibleInConfig(role.role, config, layout, typography, editor, options.ignoreVisibility !== false)) {
            return '';
        }
        return renderTypographyRoleRow(role, typography, config, editor, { bare: true });
    }

    function takeSpacingLabel(spacingByParent, parent, label) {
        if (!spacingByParent[parent] || !spacingByParent[parent][label]) {
            return null;
        }
        var entry = spacingByParent[parent][label];
        delete spacingByParent[parent][label];
        return entry;
    }

    function renderSpacingEntry(entry, config, layout) {
        if (!entry || !entry.elements) {
            return '';
        }
        var html = '';
        entry.elements.forEach(function (element) {
            html += renderElementMarginGrid(element, config, layout, { omitLabel: true });
        });
        return html;
    }

    function renderGoogleLogoKey(logoFields, colors, config, layout, key) {
        if (key === 'google_logo_color' || key === 'google_logo_bg_color' || key === 'google_logo_border_color') {
            return renderSingleColorField(colors, key, config, layout);
        }
        var field = fieldByKey(logoFields, key);
        return field ? renderField(field, config, layout) : '';
    }

    function renderGoogleLogoKeys(logoFields, colors, config, layout, keys) {
        var html = '';
        (keys || []).forEach(function (key) {
            html += renderGoogleLogoKey(logoFields, colors, config, layout, key);
        });
        return html;
    }

    function renderGoogleLogoControls(groups, colors, config, layout, groupOptions, spacingHtml) {
        var logoFields = groups.google_logo || [];
        var typeHtml = renderGoogleLogoKeys(logoFields, colors, config, layout, ['google_logo_style', 'badge_logo_position']);
        var colourHtml = renderGoogleLogoKeys(logoFields, colors, config, layout, ['google_logo_color']);
        var sizeHtml = renderGoogleLogoKeys(logoFields, colors, config, layout, ['google_logo_size', 'google_logo_bg_padding']) +
            (spacingHtml || '');
        var chromeHtml = renderGoogleLogoKeys(logoFields, colors, config, layout, [
            'google_logo_show_bg',
            'google_logo_bg_color',
            'google_logo_bg_radius',
            'google_logo_show_border',
            'google_logo_border_color',
            'google_logo_border_width',
        ]);
        var used = {
            google_logo_visible: true,
            google_logo_style: true,
            badge_logo_position: true,
            google_logo_color: true,
            google_logo_size: true,
            google_logo_bg_padding: true,
            google_logo_show_bg: true,
            google_logo_bg_color: true,
            google_logo_bg_radius: true,
            google_logo_show_border: true,
            google_logo_border_color: true,
            google_logo_border_width: true,
        };
        var leftoverHtml = '';
        logoFields.forEach(function (field) {
            if (!field || used[field.key]) {
                return;
            }
            leftoverHtml += renderField(field, config, layout);
        });
        if (leftoverHtml) {
            typeHtml += leftoverHtml;
        }
        if (!groupOptions) {
            return typeHtml + colourHtml + sizeHtml + chromeHtml;
        }
        return renderNestedGroups([
            { title: 'Type', html: typeHtml, key: 'google_logo_type' },
            { title: 'Colours', html: colourHtml, key: 'google_logo_colours' },
            { title: 'Size & Spacing', html: sizeHtml, key: 'google_logo_size_spacing' },
            { title: 'Background & Border', html: chromeHtml, key: 'google_logo_chrome' },
        ]);
    }

    function renderTextTypoSpacingGroups(prefix, textHtml, typoHtml, spacingHtml, extraItems) {
        var items = [
            { title: 'Text', html: textHtml, key: prefix + '_text' },
            { title: 'Typography', html: typoHtml, key: prefix + '_typography' },
            { title: 'Spacing', html: spacingHtml, key: prefix + '_spacing' },
        ].concat(extraItems || []);
        return renderNestedGroups(items);
    }

    function renderWidgetCustomizeBody(groups, colors, config, layout) {
        var widgetFields = groups.widget || [];
        var used = {};
        var bgHtml = renderColorFieldsForCustomizeGroup(colors, 'widget', config, layout);
        var paddingField = fieldByKey(widgetFields, 'widget_inner_padding');
        if (paddingField) {
            bgHtml += renderOuterSpacingLabeled(paddingField, config, layout);
            used.widget_inner_padding = true;
        }
        var borderHtml = renderFieldsList(fieldsByKeys(widgetFields, [
            'widget_border_style',
            'widget_border_color',
            'widget_border_radius',
            'widget_border_width',
        ]), config, layout);
        used.widget_border_style = true;
        used.widget_border_color = true;
        used.widget_border_radius = true;
        used.widget_border_width = true;
        var shadowHtml = renderFieldsList(fieldsByKeys(widgetFields, ['widget_shadow_enabled']), config, layout);
        used.widget_shadow_enabled = true;
        var leftover = fieldsExceptKeys(widgetFields, Object.keys(used));
        if (leftover.length) {
            bgHtml += renderFieldsList(leftover, config, layout);
        }
        return renderNestedGroups([
            { title: 'Background', html: bgHtml, key: 'widget_background' },
            { title: 'Border & Corners', html: borderHtml, key: 'widget_border' },
            { title: 'Shadow', html: '', key: 'widget_shadow', options: { switchHtml: shadowHtml } },
        ]);
    }

    // Render every applicable schema control, including newly added web controls.
    // Existing composed accordions keep their layout; new controls join the matching group.
    function renderUnrepresentedCustomizeControls(html, editor, config, layout, lockedChrome, sectionId) {
        sectionId=sectionId || 'customize';
        var builder = editor.builder || {}, candidates = (builder.fields || []).filter(function (field) { return field.section === sectionId && field.key !== 'custom_css'; }).slice();
        (sectionId==='customize' ? builder.colors || [] : []).forEach(function (field) { candidates.push(Object.assign({type:'color',group:field.customize_group || 'widget'},field)); });
        (builder.spacing_elements || []).forEach(function (entry) {
            var owner=String(entry.element).indexOf('ai_summary_')===0?'ai-summary':'customize';
            if(owner!==sectionId)return;
            Object.keys(entry.keys || {}).forEach(function (side) {
                candidates.push({key:entry.keys[side],type:'number',label:entry.label+' · '+side,section:'customize',group:(CUSTOMIZE_SPACING_NEST[entry.element] || {}).parent || 'widget',layouts:entry.layouts,min:0,max:200,locked:!editor.can_use_builder_customize,upgrade_feature:'advanced_customisation'});
            });
        });
        (builder.typography && builder.typography.roles || []).forEach(function (role) {
            var owner=/^ai_summary_/.test(role.role)?'ai-summary':/^flyout_/.test(role.role)?'panel':'customize';
            if(owner!==sectionId)return;
            ['size','color','weight'].forEach(function (kind) {
                var key=role[kind+'_key'];if (!key) return;
                candidates.push({key:key,type:kind==='color'?'color':kind==='weight'?'select':'text',label:role.label+' · '+kind,section:'customize',group:(CUSTOMIZE_SPACING_NEST[role.role] || {}).parent || 'widget',layouts:role.layouts,options:builder.typography.weight_options,locked:role.locked,upgrade_feature:role.upgrade_feature});
            });
        });
        var present={},match,re=/data-config-key=["']([^"']+)["']/g;
        while ((match=re.exec(html))) present[match[1]]=true;
        var extras={}, titles={review_request:'Review request',title:'Widget title',pagination:'Pagination',verified_badge:'Verified badge'};
        candidates.forEach(function (field) {
            if (!field || !field.key || !fieldVisible(field,config,layout)) return;
            var keys=field.sides ? Object.keys(field.sides).map(function(side){return field.sides[side];}) : [field.key];
            if (keys.every(function(key){return present[key];})) return;
            var rendered=renderField(field,config,layout); if (!rendered) return;
            var group=field.group || 'widget';
            extras[group]=(extras[group] || '')+rendered;
            re.lastIndex=0;while ((match=re.exec(rendered))) present[match[1]]=true;
        });
        if (typeof document !== 'undefined' && document.createElement) {
            var root=document.createElement('div'); root.innerHTML=html;
            Object.keys(extras).forEach(function(group){
                var parent=root.querySelector('[data-grwi-accordion-key="'+group+'"] > .grw-collapse__body');
                if (parent) parent.insertAdjacentHTML('beforeend',extras[group]);
                else root.insertAdjacentHTML('beforeend',renderSectionAccordion(titles[group] || GROUP_LABELS[group] || group.replace(/_/g,' '),extras[group],'',group,lockedChrome));
            });
            return root.innerHTML;
        }
        Object.keys(extras).forEach(function(group){ html+=renderSectionAccordion(titles[group] || GROUP_LABELS[group] || group.replace(/_/g,' '),extras[group],'',group,lockedChrome); });
        return html;
    }

    function resetAppearanceConfig(editor, current) {
        var contract=window.GrwiBuilderReset || {}, layout=(editor.builder || {}).layout || editor.layout || 'badge_card';
        var preview=(editor.builder || {}).preview || {}, bundle=(preview.layout_full_defaults_by_layout || {})[layout] || preview.layout_full_defaults || {};
        bundle=bundle[layout] || bundle;
        var defaults=Object.assign({},(contract.defaults || {})[layout] || {},bundle.light || bundle);
        var next=Object.assign({},current || editor.config || {});
        (contract.keys || []).forEach(function (key) {
            if (key !== 'custom_css' && Object.prototype.hasOwnProperty.call(defaults, key)) next[key] = defaults[key];
        });
        next.hide_branding=true;next.show_branding=false;
        return next;
    }

    function hydrateReviewDetailConfig(config, layout, editor) {
        var defaults = (window.GrwiBuilderReset || {}).reviewDetails || {
            review_date_display_style: 'relative', review_date_calendar_format: 'long',
            review_date_show_google: null, review_date_google_multicolour: true,
            review_author_name_format: 'full'
        };
        var next = $.extend({}, defaults, config || {});
        if (next.review_date_show_google === null || next.review_date_show_google === undefined) {
            var family = layoutFamilyFromLayout(layout, editor || readEditor());
            var supported = ['list', 'grid', 'masonry', 'carousel', 'showcase', 'classic_carousel'].indexOf(family) >= 0;
            var legacy = next[family + '_show_google_posted'];
            if (legacy === null || legacy === undefined) legacy = true;
            next.review_date_show_google = supported && (legacy === true || legacy === 1 || /^(1|true|on|yes)$/i.test(String(legacy)));
        }
        return next;
    }

    function renderFeedFooter(groups, config, layout, loadMoreFields, lockedChrome) {
        var fields = (groups.feed_footer_button || []).concat(groups.pagination || []).filter(function (field) {
            return fieldLayoutsAllow(field, layout);
        });
        // Keep the visibility switch outside its dependent controls. Slider footers
        // have a separate master switch that also governs pagination.
        function takeSwitch(pattern) {
            var field = fields.find(function (item) { return pattern.test(item.key); });
            if (!field) return '';
            fields = fieldsExceptKeys(fields, [field.key]);
            var options = { omitHint: true };
            if (/^slider_/.test(field.key)) options.checked = configFlagTruthy(config, field.key);
            return renderField(field, config, layout, options);
        }
        function row(title, key, pattern, switchHtml, extra) {
            var selected = fields.filter(function (field) { return pattern.test(field.key); });
            fields = fields.filter(function (field) { return !pattern.test(field.key); });
            var content = renderFieldsList(selected.concat(extra || []), config, layout);
            return renderNestedAccordion(title, content, '', key, { switchHtml: switchHtml });
        }
        var master = takeSwitch(/^slider_footer_show$/) || takeSwitch(/_show_view_all$/);
        var rows = row('Show More Button', 'show_more_button', /^show_more_button_/, takeSwitch(/^show_more_button_enabled$/));
        rows += row('View All Reviews Button', 'view_all_button', /^(view_all_button_|slider_footer_)/,
            takeSwitch(/^view_all_button_enabled$/));
        rows += row('Arrangement & Spacing', 'footer_arrangement', /^footer_buttons_/);
        rows += row('Pagination', 'pagination', /^slider_pagination_/, takeSwitch(/^slider_pagination_show$/));
        rows += row('Footer Text', 'ribbon_footer_text', /^(ribbon_footer_text|typo_ribbon_footer_text_)/);
        rows += row('Close Reviews Link', 'ribbon_footer_link', /^typo_ribbon_footer_link_/);
        // Older widgets still use shared button behaviour, colour and typography.
        rows += row('Button Behaviour', 'footer_behaviour', /(_show_view_all$|^feed_review_button_mode$|^feed_footer_button_fixed_hint$)/,
            '', loadMoreFields);
        rows += row('Button Appearance', 'footer_appearance', /^feed_footer_button_/);
        rows += row('Button Typography', 'footer_typography', /^typo_link_/);
        var body = wrapFeatureChildren(rows) + renderFieldsList(fields, config, layout);
        return renderSectionAccordion('Footer', body, '', 'feed_footer_button',
            Object.assign({}, lockedChrome, { switchHtml: master }));
    }

    function renderCustomizeSection(editor) {
        var builder = editor.builder || {};
        var layout = builder.layout || editor.layout || 'badge_card';
        var config = hydrateReviewDetailConfig(editor.config, layout, editor);
        var upgradeUrl = editor.upgrade_url || '';
        var canCustomize = !!editor.can_use_builder_customize;
        var section = (builder.sections || []).find(function (s) { return s.id === 'customize'; }) || {};
        var customizeLocked = !canCustomize || !!section.locked;
        var lockedChrome = customizeLockedChrome(customizeLocked);
        var visibility = builder.visibility || {};
        var isFeed = !!visibility.is_feed || isFeedLayoutKey(layout);
        var limitKey = extraDisplayLimitKey(layout);
        var customizeFields = (builder.fields || []).filter(function (field) { return field.key !== limitKey; });
        var groups = groupFields(customizeFields, 'customize');
        var reviewGroups = groupFields(builder.fields || [], 'reviews');
        var renderedUpgradeFeatures = {};
        var spacingByParent = spacingElementsByParent(builder.spacing_elements || [], layout);
        var colors = builder.colors || [];
        var typography = builder.typography || {};
        var accordionHtml = '';
        var upgrade = builder.upgrade || {};

        var controls = visibilityControls(visibility, config, layout, builder.fields || []);
        var mediaControls = renderReviewPhotosAccordion(editor, reviewGroups, config, layout, upgradeUrl, renderedUpgradeFeatures);
        var displayControls = renderFieldsHtml(reviewGroups.display || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade, {showLockedControls:true});
        function child(title, body, key, element) {
            return renderFeatureChildAccordion(title, body, '', key, { switchHtml: controls.take(element) });
        }
        function elementChrome(element) {
            return Object.assign({}, lockedChrome, { switchHtml: controls.take(element) });
        }

        accordionHtml += renderSectionAccordion('Widget Appearance', renderWidgetCustomizeBody(groups, colors, config, layout), '', 'widget', lockedChrome);

        if (isFeed) {
            var regularHeader = /^feed_(classic_)?(list|grid|carousel|slider|masonry)$/.test(layout);
            var headerSwitch = regularHeader && visibility.feed_header_master ? renderSwitchFieldForField({
                key: visibility.feed_header_master, label: layout === 'feed_classic_carousel' ? 'Show badge' : 'Show header',
            }, config, layout, { checked: configFlagTruthy(config, visibility.feed_header_master) }) : '';
            var headerTitle = regularHeader ? 'Header' : 'Rating';
            if (layout === 'feed_review_ribbon') headerTitle = 'Closed Ribbon';
            if (layout === 'feed_classic_carousel' || layout === 'feed_review_mosaic') headerTitle = 'Badge';
            var headerContainerHtml = renderColorFieldsForCustomizeGroup(colors, 'header', config, layout);
            fieldsExceptKeys(groups.header, ['review_ribbon_header_avatar_size', 'review_mosaic_show_score']).forEach(function (field) {
                if (field.type === 'outer_spacing') {
                    headerContainerHtml += renderOuterSpacingLabeled(field, config, layout, { omitLabel: true });
                    return;
                }
                headerContainerHtml += renderField(field, config, layout);
            });
            var headerChildren = child('Show Badge', '', 'header_mosaic_badge', 'score');
            headerChildren += renderNestedAccordion('Layout & Spacing', headerContainerHtml, '', 'header_container');

            var logoHtml = renderGoogleLogoControls(
                groups,
                colors,
                config,
                layout,
                false,
                renderSpacingEntry(takeSpacingLabel(spacingByParent, 'google_logo', 'Google Logo'), config, layout) +
                    renderSpacingEntry(takeSpacingLabel(spacingByParent, 'header', 'Google Logo'), config, layout)
            );
            headerChildren += child('Google Logo', logoHtml, 'header_google_logo', 'google_logo');
            var ribbonAvatars = renderFieldsList(fieldsByKeys(groups.header, ['review_ribbon_header_avatar_size']), config, layout);
            headerChildren += child('Avatar Photos', ribbonAvatars, 'header_ribbon_avatars', 'avatars');

            var businessHtml = renderTypographyRoleBare(typography, 'business_name', config, layout);
            businessHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'header', 'Business Name'), config, layout);
            headerChildren += child('Business Name', businessHtml, 'header_business_name', 'business_name');

            var titleHtml = renderFieldsHtml(groups.header_title || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            titleHtml += renderTypographyRoleBare(typography, 'showcase_title', config, layout);
            titleHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'header', 'Widget Title'), config, layout);
            headerChildren += child('Widget Title', titleHtml, 'header_widget_title', 'title');

            var ratingLabelHtml = renderFieldsHtml(groups.rating || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            ratingLabelHtml += renderTypographyRoleBare(typography, 'rating_label', config, layout);
            ratingLabelHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'header', 'Rating Label'), config, layout);
            ratingLabelHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'rating', 'Rating Label'), config, layout);
            headerChildren += child('Rating Label', ratingLabelHtml, 'header_rating_label', 'rating_label');

            var ratingScoreHtml = renderTypographyRoleBare(typography, 'rating_value', config, layout);
            ratingScoreHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'rating_score', 'Rating Score'), config, layout);
            headerChildren += child('Rating Score', ratingScoreHtml, 'header_rating_score', 'rating_value');

            var headerStarsHtml = renderSingleColorField(colors, 'header_star_color', config, layout);
            headerStarsHtml += renderFieldsHtml(groups.header_stars || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            headerStarsHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'header', 'Rating Stars'), config, layout);
            headerStarsHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'star_rating', 'Star Rating'), config, layout);
            var headerStarSwitch = controls.take('header_stars') || (layout !== 'feed_mini_slider' ? controls.take('stars') : '');
            headerChildren += renderNestedAccordion('Rating Stars', headerStarsHtml, '', 'header_rating_stars', { switchHtml: headerStarSwitch });

            var reviewCountHtml = renderFieldsHtml(groups.review_count || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            reviewCountHtml += renderTypographyRoleBare(typography, 'review_count', config, layout);
            reviewCountHtml += renderSingleColorField(colors, 'verified_badge_color', config, layout);
            reviewCountHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'header', 'Review Count'), config, layout);
            reviewCountHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'review_count', 'Review Count'), config, layout);
            headerChildren += child('Review Count', reviewCountHtml, 'header_review_count', 'review_count');

            var ribbonExcerpt = renderTypographyRoleBare(typography, 'ribbon_closed_text', config, layout) +
                renderTypographyRoleBare(typography, 'ribbon_closed_meta', config, layout);
            headerChildren += child('Short Review', ribbonExcerpt, 'header_ribbon_excerpt', 'excerpt');
            headerChildren += child('Read Reviews Button', '', 'header_ribbon_toggle', 'toggle');

            var reviewButtonFields = (groups.feed_review_button || []).filter(function (field) {
                return fieldLayoutsAllow(field, layout);
            });
            var writeField = reviewButtonFields.find(function (field) { return /_show_write_review$/.test(field.key); });
            var writeSwitch = writeField ? renderField(writeField, config, layout, { omitHint: true }) : '';
            var reviewBtnHtml = renderFieldsHtml(
                reviewButtonFields.filter(function (field) { return field !== writeField; }),
                config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade
            );
            reviewBtnHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'header', 'Review Button'), config, layout);
            headerChildren += renderNestedAccordion('Review Button', reviewBtnHtml, '', 'header_review_button', { switchHtml: writeSwitch });

            var leftoverHeader = renderSpacingGroupBodies('header', spacingByParent, config, layout);
            headerChildren += leftoverHeader.nestedHtml;
            var headerBody = wrapFeatureChildren(headerChildren) + leftoverHeader.inlineHtml;
            accordionHtml += renderSectionAccordion(headerTitle, headerBody, '', 'customize_header',
                Object.assign({}, lockedChrome, { switchHtml: headerSwitch }));

            var cardLayoutHtml = renderSingleColorField(colors, 'feed_card_bg_color', config, layout);
            fieldsExceptKeys(groups.review_cards, ['mini_slider_read_more_label']).forEach(function (field) {
                if (field.type === 'outer_spacing') {
                    cardLayoutHtml += renderOuterSpacingLabeled(field, config, layout, { omitLabel: true });
                    return;
                }
                cardLayoutHtml += renderField(field, config, layout);
            });
            var columnFields = fieldsByKeys(groups.feed_display || [], ['feed_columns', 'feed_rows']);
            cardLayoutHtml += renderFieldsHtml(columnFields, config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            var loadMoreFields = fieldsExceptKeys(groups.feed_display || [], ['feed_columns', 'feed_rows']).filter(function (field) {
                // Grid/masonry visible count is rows × columns — do not show "Reviews shown initially".
                if (field && field.key === 'feed_initial_review_count') {
                    var id = String(layout || '');
                    if (id === 'feed_grid' || id === 'grid' || id === 'feed_masonry' || id === 'masonry') {
                        return false;
                    }
                }
                return true;
            });
            var cardChildren = '';
            cardChildren += renderNestedAccordion('Layout & Spacing', cardLayoutHtml, '', 'card_layout');

            var cardStarsHtml = renderSingleColorField(colors, 'card_star_color', config, layout);
            cardStarsHtml += renderFieldsHtml(groups.card_stars || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            cardStarsHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'review_cards', 'Card Stars'), config, layout);
            var cardStarSwitch = controls.take('card_stars') || controls.take('slide_stars') || controls.take('stars');
            cardChildren += renderNestedAccordion('Card Stars', cardStarsHtml, '', 'card_stars', { switchHtml: cardStarSwitch });

            var reviewTextHtml = renderFieldsHtml(groups.review_card_text_length || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            reviewTextHtml += renderTypographyRoleBare(typography, 'review_text', config, layout);
            reviewTextHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'review_cards', 'Review Text'), config, layout);
            cardChildren += child('Review Text', reviewTextHtml, 'card_review_text', 'review_text');

            var reviewerHtml = renderTypographyRoleBare(typography, 'review_author', config, layout);
            reviewerHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'review_cards', 'Reviewer Name'), config, layout);
            cardChildren += child('Reviewer Name', reviewerHtml, 'card_reviewer_name', 'author');

            var reviewDateHtml = renderTypographyRoleBare(typography, 'review_date', config, layout);
            reviewDateHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'review_cards', 'Review Date'), config, layout);
            cardChildren += child('Review Date', reviewDateHtml, 'card_review_date', 'date');

            cardChildren += child('Verified Badge', '', 'card_verified_badge', 'verified_badge');
            var readMoreLabel = renderFieldsList(fieldsByKeys(groups.review_cards, ['mini_slider_read_more_label']), config, layout);
            cardChildren += child('Read More Link', readMoreLabel, 'card_read_more', 'read_more');

            var leftoverCards = renderSpacingGroupBodies('review_cards', spacingByParent, config, layout);
            cardChildren += leftoverCards.nestedHtml;
            cardChildren += mediaControls;
            if (displayControls) cardChildren += renderNestedAccordion('Display options', displayControls, '', 'display');
            var cardsBody = leftoverCards.inlineHtml + wrapFeatureChildren(cardChildren);
            accordionHtml += renderSectionAccordion(layout === 'feed_review_ribbon' ? 'Open Panel' : 'Review Cards', cardsBody, '', 'feed_display', lockedChrome);

            if (layoutHasCarouselNav(layout, builder)) {
                var navHtml = renderColorFieldsForCustomizeGroup(colors, 'navigation', config, layout);
                var navigationFields = groups.navigation || [];
                var playbackFields = navigationFields.filter(function (field) { return field.key.indexOf('review_autoplay') === 0; });
                var styleFields = navigationFields.filter(function (field) { return field.key.indexOf('review_autoplay') !== 0; });
                navHtml += renderFieldsHtml(styleFields, config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
                accordionHtml += renderSectionAccordion('Navigation', renderNestedGroups([
                    { title: 'Navigation Style', html: navHtml, key: 'nav_style' },
                    { title: 'Autoplay', html: renderFieldsHtml(playbackFields, config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade), key: 'autoplay' }
                ]), '', 'navigation', lockedChrome);
            }

            accordionHtml += renderFeedFooter(groups, config, layout, loadMoreFields, lockedChrome);
        } else {
            var request = layout === 'badge_review_request';
            var orderBody = renderFieldsList(groups.element_order, config, layout);
            accordionHtml += renderSectionAccordion('Element Order', orderBody, '', 'element_order', lockedChrome);
            if (!request) {
                var widgetTitle = renderFieldsList(groups.title, config, layout) +
                    renderTypographyRoleBare(typography, 'reviews_button_title', config, layout);
                accordionHtml += renderSectionAccordion('Widget Title', widgetTitle, '', 'title', elementChrome('title'));
                var avatarBody = renderFieldsList(fieldsExceptKeys(groups.avatars, ['badge_show_avatars']), config, layout);
                accordionHtml += renderSectionAccordion('Avatar Photos', avatarBody, '', 'avatars', elementChrome('avatars'));
            }

            var logoSpacing = renderSpacingEntry(takeSpacingLabel(spacingByParent, 'google_logo', 'Google Logo'), config, layout);
            var leftoverLogo = renderSpacingGroupBodies('google_logo', spacingByParent, config, layout);
            logoSpacing += leftoverLogo.inlineHtml;
            var logoBody = renderGoogleLogoControls(groups, colors, config, layout, !request, logoSpacing);
            logoBody += leftoverLogo.nestedHtml;
            if (request) {
                accordionHtml += renderRequestSection(groups, typography, controls, config, layout, logoBody, lockedChrome);
            } else {
                accordionHtml += renderSectionAccordion('Google Logo', logoBody, '', 'google_logo', elementChrome('google_logo'));
            }

            var ratingRows = '';
            function ratingElement(title, body, key, element) {
                var options = elementChrome(element);
                if (request && element === 'rating_label' && !options.switchHtml) {
                    options.switchHtml = renderFieldsList(fieldsByKeys(groups.footer, ['badge_show_rating_label']), config, layout);
                }
                if (request) return renderFeatureChildAccordion(title, body, '', key, { switchHtml: options.switchHtml });
                return renderSectionAccordion(title, body, '', key, options);
            }

            var ratingText = renderFieldsHtml(groups.rating || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            var ratingTypo = renderTypographyRoleBare(typography, 'rating_label', config, layout);
            var ratingSpacing = renderSpacingEntry(takeSpacingLabel(spacingByParent, 'rating', 'Rating Label'), config, layout);
            var leftoverRating = renderSpacingGroupBodies('rating', spacingByParent, config, layout);
            ratingSpacing += leftoverRating.inlineHtml;
            ratingRows += ratingElement(
                'Rating Label',
                leftoverRating.nestedHtml + renderTextTypoSpacingGroups('rating_label', ratingText, ratingTypo, ratingSpacing),
                'rating',
                'rating_label'
            );

            var scoreTypo = renderTypographyRoleBare(typography, 'rating_value', config, layout);
            var scoreSpacing = renderSpacingEntry(takeSpacingLabel(spacingByParent, 'rating_score', 'Rating Score'), config, layout);
            var leftoverScore = renderSpacingGroupBodies('rating_score', spacingByParent, config, layout);
            scoreSpacing += leftoverScore.inlineHtml;
            ratingRows += ratingElement(
                'Rating Score',
                leftoverScore.nestedHtml + renderNestedGroups([
                    { title: 'Typography', html: scoreTypo, key: 'rating_score_typography' },
                    { title: 'Spacing', html: scoreSpacing, key: 'rating_score_spacing' },
                ]),
                'rating_score',
                'rating_value'
            );

            var starsAppearance = renderSingleColorField(colors, 'star_color', config, layout);
            starsAppearance += renderFieldsHtml(groups.star_rating || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            var starsSpacing = renderSpacingEntry(takeSpacingLabel(spacingByParent, 'star_rating', 'Star Rating'), config, layout);
            var leftoverStars = renderSpacingGroupBodies('star_rating', spacingByParent, config, layout);
            starsSpacing += leftoverStars.inlineHtml;
            ratingRows += ratingElement(
                'Star Rating',
                leftoverStars.nestedHtml + renderNestedGroups([
                    { title: 'Appearance', html: starsAppearance, key: 'star_appearance' },
                    { title: 'Spacing', html: starsSpacing, key: 'star_spacing' },
                ]),
                'star_rating',
                'stars'
            );

            var countText = renderFieldsHtml(groups.review_count || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade);
            var countTypo = renderTypographyRoleBare(typography, 'review_count', config, layout);
            var countSpacing = renderSpacingEntry(takeSpacingLabel(spacingByParent, 'review_count', 'Review Count'), config, layout);
            var verifiedHtml = renderSingleColorField(colors, 'verified_badge_color', config, layout);
            verifiedHtml += renderSpacingEntry(takeSpacingLabel(spacingByParent, 'review_count', 'Verified Badge'), config, layout);
            var leftoverCount = renderSpacingGroupBodies('review_count', spacingByParent, config, layout);
            verifiedHtml += leftoverCount.inlineHtml;
            ratingRows += ratingElement(
                'Review Count',
                renderTextTypoSpacingGroups('review_count', countText, countTypo, countSpacing, [
                    { title: 'Verified Badge', html: verifiedHtml, key: 'verified_badge' },
                ]),
                'review_count',
                'review_count'
            );
            accordionHtml += request
                ? renderSectionAccordion('Footer', wrapFeatureChildren(ratingRows), '', 'footer', lockedChrome)
                : ratingRows;
            if (layout === 'badge_pocket_proof') {
                var textBody = renderFieldsList(groups.review_card_text_length, config, layout) +
                    renderTypographyRoleBare(typography, 'review_text', config, layout);
                var authorBody = renderFieldsList(groups.card_reviewer_name, config, layout) +
                    renderTypographyRoleBare(typography, 'review_author', config, layout);
                var dateBody = renderFieldsList(groups.card_review_date, config, layout) +
                    renderTypographyRoleBare(typography, 'review_date', config, layout);
                var reviewRows = child('Review Text', textBody, 'card_review_text', 'review_text') +
                    child('Reviewer Name', authorBody, 'card_reviewer_name', 'author') +
                    child('Review Date', dateBody, 'card_review_date', 'date') +
                    child('Read More Link', '', 'card_read_more', 'read_more');
                accordionHtml += renderSectionAccordion('Review Cards', wrapFeatureChildren(reviewRows), '', 'review_cards', lockedChrome);
            }
        }

        if (!isFeed) {
            accordionHtml += mediaControls;
            if (displayControls) accordionHtml += renderSectionAccordion('Display options', displayControls, '', 'display', lockedChrome);
        }
        accordionHtml += controls.remaining();
        var customizeEditor = Object.assign({}, editor, {builder: Object.assign({}, builder, {fields: customizeFields})});
        accordionHtml = renderUnrepresentedCustomizeControls(accordionHtml, customizeEditor, config, layout, lockedChrome);

        var html = '<div class="grw-style-accordions" data-grwi-section-accordions data-grwi-exclusive-parents="customize">' +
            accordionHtml +
            '</div>';
        if (customizeLocked && !editorIsPreviewFirst()) {
            html = '<div class="grw-customize-panel grw-customize-panel--locked" data-grwi-customize-locked="1" aria-disabled="true">' +
                html +
                '</div>' +
                renderCustomizeTrialCard(editor);
        }
        return html + '<div class="grw-customize-reset" style="margin-top:20px"><button type="button" class="button" data-grwi-reset-appearance>Reset to default styling</button></div>';
    }

    function renderElementOrder(elementOrder, config, options) {
        options = options || {};
        if (!elementOrder || !elementOrder.type || !elementOrder.elements) {
            return '';
        }
        var order = config[elementOrder.key];
        if (!Array.isArray(order)) {
            order = elementOrder.elements.slice();
        }
        var body = '<ul class="grw-order-list">';
        order.forEach(function (item, index) {
            var label = (elementOrder.labels && elementOrder.labels[item] && elementOrder.labels[item].label) || item;
            body += '<li class="grw-order-item" draggable="true" data-order-index="' + index + '" data-order-value="' + escHtml(item) + '">' +
                '<span class="grw-order-item__handle" aria-hidden="true">⋮⋮</span>' +
                '<span class="grw-order-item__label">' + escHtml(label) + '</span></li>';
        });
        body += '</ul><input type="hidden" data-config-key="' + escHtml(elementOrder.key) + '" value="' + escHtml(JSON.stringify(order)) + '" />';
        if (options.asInner) {
            return '<div class="grw-field grw-field--placement-control" data-grwi-element-order="' + escHtml(elementOrder.key) + '">' +
                '<span class="grw-field__label">Element Order</span>' + body + '</div>';
        }
        if (options.asAccordion) {
            return '<div data-grwi-element-order="' + escHtml(elementOrder.key) + '">' +
                renderSectionAccordion('Element Order', body) +
                '</div>';
        }
        return '<div class="grw-card" data-grwi-element-order="' + escHtml(elementOrder.key) + '"><div class="grw-card__body">' +
            renderCardHeading('Element Order') + body + '</div></div>';
    }

    function renderPositionFields(positionFields, config, layout, options) {
        options = options || {};
        var html = '';
        (positionFields || []).forEach(function (field) {
            if (field.layouts && field.layouts.indexOf(layout) < 0) {
                return;
            }
            var body = renderField({ key: field.key, type: 'visual', label: field.label, options: field.options, section: 'settings' }, config, layout, { omitLabel: true });
            if (options.asInner) {
                html += '<div class="grw-field grw-field--placement-control" data-grwi-field="' + escHtml(field.key) + '">' +
                    '<span class="grw-field__label">' + escHtml(field.label) + '</span>' + body + '</div>';
                return;
            }
            if (options.asAccordion) {
                var positionValue = accordionValueFromField({
                    key: field.key,
                    type: 'visual',
                    options: field.options,
                }, config);
                html += renderSectionAccordion(field.label, body, '', '', accordionChromeFromOptions(options, positionValue ? {
                    value: positionValue.label,
                    valueKey: positionValue.key,
                } : {}));
                return;
            }
            html += '<div class="grw-card" data-grwi-group="position"><div class="grw-card__body">' + renderCardHeading(field.label) +
                body +
                '</div></div>';
        });
        return html;
    }

    function renderReviewSyncStatus(editor) {
        var sync = editor.review_sync || {};
        var prompt = (editor.review_limit_prompt) || (sync.review_limit_prompt) || {};
        var hasPrompt = !!(prompt.title || prompt.body);
        if (!sync.show_upgrade || !hasPrompt) {
            return '';
        }
        var eligible = customizeTrialEligibility(editor);
        var plan = String(prompt.plan || 'site');
        var upgradeUrl = customizeCheckoutUrl(editor, eligible === true, plan)
            || sync.upgrade_url
            || editor.upgrade_checkout_url
            || editor.upgrade_url
            || '';
            var cfg = window.grwiCustomize || {};
            var i18n = cfg.i18n || {};
        var title = prompt.title || '';
            var body = prompt.body || '';
        var html = '<div class="grw-reviews-limit-card">';
        html += '<p class="grw-reviews-limit-card__title">' + escHtml(title) + '</p>';
        if (prompt.body_html) {
            // Lines must only contain server-built, escaped content: never business names or review text.
            html += '<p class="grw-reviews-limit-card__body">' + prompt.body_html + '</p>';
        } else if (body) {
            html += '<p class="grw-reviews-limit-card__body">' + escHtml(body) + '</p>';
        }
        if (prompt.primary_label || upgradeUrl) {
            var cta = prompt.primary_label || trialCtaLabel('site', eligible, i18n, editor);
            var supporting = prompt.supporting || trialSupportingCopy('site', eligible, i18n, editor);
            var href = prompt.checkout_url || upgradeUrl;
            var isLinkCta = prompt.mode === 'link';
            html += '<div class="grw-reviews-limit-card__actions">';
            if (isLinkCta) {
                html += '<button type="button" class="button button-primary" data-grwi-connect-account>' +
                    escHtml(cta) + '</button>';
            } else {
                html += '<button type="button" class="button button-primary" data-grwi-trial-cta="1"' +
                    ' data-feature="review_limit" data-plan="' + escHtml(plan) + '"' +
                    ' data-trial-eligible="' + (eligible === null ? '' : (eligible ? '1' : '0')) + '"' +
                    ' data-checkout-url="' + escHtml(href) + '"' +
                    ' data-feature-label="more reviews"' +
                    ' data-modal-title="' + escHtml(title) + '"' +
                    ' data-modal-body="' + escHtml(body) + '"' +
                    ' data-modal-supporting="' + escHtml(supporting) + '">' +
                    escHtml(cta) + '</button>';
            }
            var secondaryLabel = prompt.secondary_label || '';
            var secondaryUrl = prompt.secondary_url || prompt.compare_url || '';
            var stacked = !!prompt.body_html;
            if (!stacked && secondaryLabel && (secondaryUrl || href)) {
                    html += '<button type="button" class="button" data-grwi-trial-cta="1"' +
                        ' data-feature="review_limit" data-plan="' + escHtml(plan) + '"' +
                        ' data-trial-eligible="' + (eligible === null ? '' : (eligible ? '1' : '0')) + '"' +
                    ' data-checkout-url="' + escHtml(secondaryUrl || href) + '"' +
                        ' data-feature-label="Site benefits"' +
                        ' data-modal-title="' + escHtml(title) + '"' +
                        ' data-modal-body="' + escHtml(body) + '"' +
                        ' data-modal-supporting="' + escHtml(supporting) + '">' +
                        escHtml(secondaryLabel) + '</button>';
            }
            html += '</div>';
            if (stacked && supporting) {
                html += '<p class="grw-reviews-limit-card__supporting">' + escHtml(supporting) + '</p>';
            }
            if (stacked && secondaryLabel && secondaryUrl) {
                html += '<p class="grw-reviews-limit-card__compare"><a class="grw-reviews-limit-card__compare-link" href="' +
                    escHtml(secondaryUrl) + '" target="_blank" rel="noopener noreferrer">' +
                    escHtml(secondaryLabel) + '</a></p>';
            }
        }
        html += '</div>';
        return html;
    }

    function renderReviewCurator(editor, options) {
        options = options || {};
        var reviews = editor.cached_reviews || [];
        var curation = editor.review_curation || { review_order: [], hidden_review_ids: [] };
        var body = renderReviewSyncStatus(editor);
        if (!reviews.length) {
            body += '<div class="grw-callout grw-callout--info"><p>Sync reviews from Google to curate which reviews appear in this widget.</p></div>';
        } else {
            body += '<p class="grw-field__label">Synced reviews</p><p class="grw-field__hint">Toggle reviews on or off. Drag to reorder when sort is set to manual.</p>';
            body += '<ul class="grw-review-list" id="grwi-review-list">';
            reviews.forEach(function (review) {
                var id = review.id || '';
                var hidden = (curation.hidden_review_ids || []).indexOf(id) >= 0;
                body += '<li class="grw-review-item" data-review-id="' + escHtml(id) + '" draggable="true">' +
                    '<label class="grw-checkbox-row"><input type="checkbox" class="grw-checkbox grw-review-item__toggle"' + (hidden ? '' : ' checked') + ' /> ' +
                    escHtml(review.author_name || 'Reviewer') + ' — ' + escHtml(review.rating || '') + '★</label></li>';
            });
            body += '</ul>';
            body += '<input type="hidden" data-config-key="review_order" value="' + escHtml(JSON.stringify(curation.review_order || [])) + '" />';
            body += '<input type="hidden" data-config-key="hidden_review_ids" value="' + escHtml(JSON.stringify(curation.hidden_review_ids || [])) + '" />';
        }
        if (options.asAccordion) {
            return '<div id="grwi-reviews-curator" data-grwi-group="review_curation">' +
                renderSectionAccordion(GROUP_LABELS.curation, body, '', 'curation') +
                '</div>';
        }
        return '<div class="grw-card" id="grwi-reviews-curator" data-grwi-group="review_curation"><div class="grw-card__body">' +
            renderCardHeading(GROUP_LABELS.curation) + body + '</div></div>';
    }

    function withAppendedBody(bodyHtml, options) {
        var html = String(bodyHtml || '');
        if (options && options.bodyPrepend) {
            html = String(options.bodyPrepend) + html;
        }
        if (options && options.bodyAppend) {
            html += options.bodyAppend;
        }
        return html;
    }

    function resolvePluginAsset(path) {
        path = String(path || '');
        if (!path) {
            return '';
        }
        if (/^https?:\/\//i.test(path) || path.indexOf('//') === 0) {
            return path;
        }
        var cfg = window.grwiCustomize || {};
        var base = String(cfg.pluginUrl || '').replace(/\/?$/, '/');
        var url = base + path.replace(/^\//, '');
        var ver = String(cfg.pluginAssetVersion || cfg.pluginVersion || '');
        if (ver && url.indexOf('?') === -1) {
            url += '?v=' + encodeURIComponent(ver);
        }
        return url;
    }

    function jsonLdExplainerField(editor) {
        var fields = ((editor && editor.builder) || {}).fields || [];
        var i;
        for (i = 0; i < fields.length; i += 1) {
            if (fields[i] && fields[i].key === 'enable_json_ld') {
                return fields[i];
            }
        }
        return null;
    }

    function jsonLdExplainerFigureHtml(editor, field, options) {
        options = options || {};
        field = field || jsonLdExplainerField(editor);
        var prompt = featurePromptFromEditor(editor, 'json_ld');
        var src = '';
        if (field && field.explainer_image) {
            src = resolvePluginAsset(field.explainer_image);
        }
        if (!src && prompt && prompt.image) {
            src = prompt.image;
        }
        if (!src) {
            src = resolvePluginAsset('assets/google-search-stars-rich-result.svg');
        }
        var alt = (field && field.explainer_image_alt)
            || (prompt && prompt.image_alt)
            || 'Google search result showing a business listing with gold review stars under the title';
        var cls = 'grw-json-ld-explainer' + (options.inCard ? ' grw-json-ld-explainer--card' : '');
        return '<figure class="' + cls + '">' +
            '<img src="' + escHtml(src) + '" alt="' + escHtml(alt) + '" width="960" height="540" loading="lazy" decoding="async">' +
            '</figure>';
    }

    function renderGroupCard(groupKey, fields, config, layout, upgradeUrl, renderedUpgradeFeatures, builderUpgrade, options) {
        options = options || {};
        var asAccordion = !!options.asAccordion;
        var visibleFields = (fields || []).filter(function (field) {
            return fieldVisible(field, config, layout);
        });
        if (!visibleFields.length) {
            return '';
        }

        if (visibleFields.length === 1 && isCompositeFieldType(visibleFields[0].type)) {
            if (asAccordion && visibleFields[0].type === 'outer_spacing') {
                return renderSectionAccordion(
                    options.title || groupCardTitle(groupKey, visibleFields),
                    withAppendedBody(renderOuterSpacingInner(visibleFields[0], config), options),
                    '',
                    groupKey,
                    accordionChromeFromOptions(options)
                );
            }
            if (asAccordion && visibleFields[0].type === 'float_offsets') {
                return renderSectionAccordion(
                    options.title || groupCardTitle(groupKey, visibleFields),
                    withAppendedBody(renderFloatOffsetsInner(visibleFields[0], config), options),
                    '',
                    groupKey,
                    accordionChromeFromOptions(options)
                );
            }
            if (asAccordion && visibleFields[0].type === 'device_visibility') {
                return renderSectionAccordion(
                    options.title || groupCardTitle(groupKey, visibleFields),
                    withAppendedBody(renderDeviceVisibilityInner(visibleFields[0], config), options),
                    '',
                    groupKey,
                    accordionChromeFromOptions(options)
                );
            }
            if (asAccordion) {
                return renderSectionAccordion(
                    options.title || groupCardTitle(groupKey, visibleFields),
                    withAppendedBody(renderSpecialFieldCard(visibleFields[0], config), options),
                    '',
                    groupKey,
                    accordionChromeFromOptions(options)
                );
            }
            return renderSpecialFieldCard(visibleFields[0], config);
        }

        var groupHtml = '';
        visibleFields.forEach(function (field) {
            if (!options.showLockedControls && field.locked && field.upgrade_feature && !isAppearanceUpgradeFeature(field.upgrade_feature)) {
                if (renderedUpgradeFeatures[field.upgrade_feature]) {
                    return;
                }
                renderedUpgradeFeatures[field.upgrade_feature] = true;
                groupHtml += renderUpgradeCard(
                    (builderUpgrade || {})[field.upgrade_feature],
                    upgradeUrl,
                    field.upgrade_feature
                );
                return;
            }
            if (isCompositeFieldType(field.type)) {
                if (asAccordion && field.type === 'outer_spacing') {
                    groupHtml += renderOuterSpacingInner(field, config);
                    return;
                }
                groupHtml += renderSpecialFieldCard(field, config);
                return;
            }
            groupHtml += renderField(field, config, layout);
        });

        if (!groupHtml) {
            return '';
        }

        if (visibleFields.length === 1 && !isCompositeFieldType(visibleFields[0].type)) {
            var singleField = visibleFields[0];
            if (singleField.locked && !options.showLockedControls) {
                return groupHtml;
            }
            var cardTitle = options.title || groupCardTitle(groupKey, visibleFields);
            var cardBody = '';
            if (!asAccordion) {
                cardBody += renderCardHeading(cardTitle);
            }
            if (singleField.hint) {
                cardBody += '<p class="grw-field__hint grw-field__hint--card">' + escHtml(singleField.hint) + '</p>';
            }
            cardBody += renderField(singleField, config, layout, { omitLabel: !options.title, omitHint: true });
            if (asAccordion) {
                var singleValue = accordionValueFromField(singleField, config);
                return renderSectionAccordion(cardTitle, withAppendedBody(cardBody, options), '', groupKey, accordionChromeFromOptions(options, singleValue ? {
                    value: singleValue.label,
                    valueKey: singleValue.key,
                } : {}));
            }
            return '<div class="grw-card" data-grwi-group="' + escHtml(groupKey) + '">' +
                '<div class="grw-card__body">' + withAppendedBody(cardBody, options) + '</div></div>';
        }

        var multiTitle = options.title || groupCardTitle(groupKey, visibleFields);
        if (asAccordion) {
            return renderSectionAccordion(multiTitle, withAppendedBody(groupHtml, options), '', groupKey, accordionChromeFromOptions(options));
        }
        return '<div class="grw-card" data-grwi-group="' + escHtml(groupKey) + '">' +
            '<div class="grw-card__body">' + renderCardHeading(multiTitle) + withAppendedBody(groupHtml, options) + '</div></div>';
    }

    function renderStyleSection(editor) {
        var builder = editor.builder || {};
        var config = editor.config || {};
        var layout = builder.layout || editor.layout || 'badge_card';
        var upgradeUrl = editor.upgrade_url || '';
        var renderedUpgradeFeatures = {};
        var groups = groupFields(builder.fields || [], 'style');
        var html = '<div class="grw-style-accordions" data-grwi-style-accordions data-grwi-exclusive-parents="style">';

        var themeBody = renderFieldsHtml(groups.theme || [], config, layout, upgradeUrl, renderedUpgradeFeatures, builder.upgrade || {}, {
            fieldOptions: { omitLabel: true, omitHint: true },
        });
        if (themeBody) {
            html += '<section class="grw-widget-theme" aria-labelledby="grwi-widget-theme-title">' +
                '<h3 class="grw-widget-theme__title" id="grwi-widget-theme-title">Widget theme</h3>' +
                themeBody + '</section>';
        }

        html += renderGroupCard('layout_spacing', groups.layout_spacing || [], config, layout, upgradeUrl,
            renderedUpgradeFeatures, builder.upgrade || {}, { asAccordion: true, title: 'Layout & Spacing' });
        var placementFields = placementKeys.map(function (key) {
            return fieldByKey(groups.placement, key);
        }).filter(Boolean);
        var mode = fieldByKey(placementFields, 'widget_display_mode');
        if (mode && fieldVisible(mode, config, layout) && supportsFloatingLayout(builder, layout)) {
            if (config.widget_display_mode !== 'floating' && !mode.hint) {
                placementFields[0] = Object.assign({}, mode, { hint: 'Choose Floating to set the screen position and device visibility.' });
            }
            var placementBody = renderFieldsHtml(placementFields, config, layout, upgradeUrl, renderedUpgradeFeatures,
                builder.upgrade || {}, { showLockedControls: true, compositeAsInner: true });
            var display = accordionValueFromField(mode, config);
            html += renderSectionAccordion('Placement & visibility', placementBody, '', 'placement', display ? {
                value: display.label, valueKey: display.key,
            } : {});
        }
        var typographyBasic = renderFieldsHtml(groups.typography || [], config, layout, upgradeUrl, renderedUpgradeFeatures, builder.upgrade || {});
        var fontFamilyLabel = fontFamilySummaryLabel(config, groups.typography || []);
        html += renderSectionAccordion('Font Family', typographyBasic, '', 'typography', accordionChromeFromOptions({
            overflowVisible: true,
        }, fontFamilyLabel ? {
            value: fontFamilyLabel,
            valueKey: 'font_family_summary',
        } : {}));


        html += '</div>';
        return html;
    }

    function renderInstall(widget, editor) {
        var shortcode = widget.shortcode || '';
        var embed = widget.embed_snippet || '';
        var embedWithoutScript = String(embed || '')
            .replace(/<script\b[^>]*\bsrc=(["'])[^"']*grwidget\.js[^"']*\1[^>]*>\s*<\/script>\s*/ig, '')
            .trim();
        var shortcodeBody = '<div class="grw-field">' +
            '<div class="grw-shortcode-field">' +
            '<input type="text" class="grw-shortcode-input" readonly value="' + escHtml(shortcode) + '" />' +
            '<button type="button" class="button button-small grw-copy-btn grw-copy-btn--install" data-copy="' + escHtml(shortcode) + '">Copy</button>' +
            '</div>' +
            '<p class="grw-field__hint">Paste this into the GR Widget block or any shortcode field. The plugin loads grwidget.js automatically.</p>' +
            '</div>';
        var html = '<div class="grw-style-accordions" data-grwi-section-accordions data-grwi-exclusive-parents="install">';
        html += renderSectionAccordion('WordPress Shortcode', shortcodeBody, ' open');
        if (embedWithoutScript) {
            var embedBody = '<div class="grw-field">' +
                '<div class="grw-embed-snippet-wrap">' +
                '<textarea class="grw-embed-snippet" readonly rows="4">' + escHtml(embedWithoutScript) + '</textarea>' +
                '<button type="button" class="button button-small grw-copy-btn grw-copy-btn--install" data-copy="' + escHtml(embedWithoutScript) + '">Copy</button>' +
                '</div>' +
                '<p class="grw-field__hint">For Custom HTML blocks or templates, paste only this container markup. Do not add a script tag.</p>' +
                '</div>';
            html += renderSectionAccordion('HTML Embed', embedBody);
        }
        html += '</div>';
        html += renderInstallCallout((editor && editor.install_prompt) || {}, editor);
        return html;
    }

    function installCalloutIconSvg() {
        return '<svg class="grw-install-callout__icon-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
            '<path stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" ' +
            'd="M2.25 15a4.5 4.5 0 0 0 4.5 4.5h11.25a3.75 3.75 0 0 0 1.332-7.257 3 3 0 0 0-3.758-3.848 5.25 5.25 0 0 0-10.233 2.33A4.502 4.502 0 0 0 2.25 15Z"/>' +
            '</svg>';
    }

    function renderInstallCallout(installPrompt, editor) {
        if (!installPrompt || !installPrompt.body) {
            return '';
        }
        var cfg = window.grwiCustomize || {};
        var i18n = cfg.i18n || {};
        var title = String(installPrompt.title || '').trim();
        var body = String(installPrompt.body || '').trim();
        var mode = String(installPrompt.mode || '').trim();
        var cta = String(installPrompt.primary_label || '').trim();
        var eligible = installPrompt.trial_eligible;
        if (eligible === true || eligible === 1 || eligible === '1') {
            eligible = true;
        } else if (eligible === false || eligible === 0 || eligible === '0') {
            eligible = false;
        } else if (mode === 'link') {
            eligible = null;
        } else {
            eligible = customizeTrialEligibility(editor);
        }
        var plan = String(installPrompt.plan || 'site');
        var href = installPrompt.checkout_url || customizeCheckoutUrl(editor, eligible === true, plan) || '';
        var supporting = '';
        if (mode !== 'link') {
            supporting = installPrompt.supporting || trialSupportingCopy(plan, eligible, i18n, editor);
            if (eligible !== true && supporting.indexOf('$0 today') !== -1) {
                supporting = trialSupportingCopy(plan, eligible, i18n, editor);
            }
            if (eligible !== true) {
                supporting = String(supporting || '').replace(/\$0 today[^.]*\.\s*/g, '');
            }
        }
        if (!cta) {
            cta = mode === 'link'
                ? (i18n.linkLayoutCta || 'Link free account')
                : trialCtaLabel(plan, eligible, i18n, editor);
        }

        var html = '<aside class="grw-install-callout" role="note">';
        html += '<span class="grw-install-callout__icon" aria-hidden="true">' + installCalloutIconSvg() + '</span>';
        html += '<div class="grw-install-callout__content">';
        if (title) {
            html += '<p class="grw-install-callout__title">' + escHtml(title) + '</p>';
        }
        html += '<p class="grw-install-callout__text">' + escHtml(body) + '</p>';
        if (mode === 'link') {
            html += '<button type="button" class="grw-install-callout__btn" data-grwi-connect-account>' +
                escHtml(cta) + '</button>';
        } else if (href || cta) {
            html += '<button type="button" class="grw-install-callout__btn" data-grwi-trial-cta="1"' +
                ' data-feature="review_limit" data-plan="' + escHtml(plan) + '"' +
                ' data-trial-eligible="' + (eligible === null ? '' : (eligible ? '1' : '0')) + '"' +
                ' data-checkout-url="' + escHtml(href) + '"' +
                ' data-feature-label="more reviews"' +
                ' data-modal-title="' + escHtml(title || 'Unlock more reviews') + '"' +
                ' data-modal-body="' + escHtml(body) + '"' +
                ' data-modal-supporting="' + escHtml(supporting) + '">' +
                escHtml(cta) + '</button>';
        }
        html += '</div></aside>';
        return html;
    }

    function normalizeLayoutEntitlement(raw) {
        var value = String(raw || '').toLowerCase();
        if (value === 'link_account') {
            return 'linked_free';
        }
        if (value === 'linked_free' || value === 'site' || value === 'unlinked' || value === 'business') {
            return value;
        }
        return value || 'site';
    }

    function layoutCatalogByKey(editor) {
        var cfg = window.grwiCustomize || {};
        var catalog = (editor.builder && editor.builder.layout_catalog)
            || cfg.layoutCatalog
            || [];
        var map = {};
        (Array.isArray(catalog) ? catalog : []).forEach(function (row) {
            var key = String((row && row.key) || '').trim();
            if (!key) {
                return;
            }
            map[key] = row;
        });
        return map;
    }

    function layoutPickerSections(editor) {
        var cfg = window.grwiCustomize || {};
        var sections = (editor.builder && editor.builder.layout_sections)
            || cfg.layoutSections
            || {};
        if (Array.isArray(sections)) {
            return sections;
        }
        return Object.keys(sections).map(function (key) {
            var section = sections[key] || {};
            return {
                id: key,
                title: section.title || key,
                hint: section.hint || '',
                layouts: section.layouts || [],
            };
        });
    }

    function renderLayoutCardHtml(layoutKey, meta, selectedLayout, theme) {
        var i18nLocal = (window.grwiCustomize && window.grwiCustomize.i18n) || {};
        var label = String((meta && meta.label) || layoutKey);
        var family = String((meta && meta.family) || String(layoutKey).split('_')[0] || 'badge');
        var locked = !!(meta && meta.locked);
        var entitlement = normalizeLayoutEntitlement((meta && meta.entitlement) || (locked ? 'site' : 'unlinked'));
        var selected = selectedLayout === layoutKey;
        var classes = ['grw-layout-card', 'grw-customize-layout-card'];
        var attrs = ' data-grwi-layout-card="1" data-layout="' + escHtml(layoutKey) + '"' +
            ' data-layout-label="' + escHtml(label) + '"' +
            ' data-entitlement="' + escHtml(entitlement) + '"';

        if (locked && !selected) {
            classes.push('grw-layout-card--locked');
            classes.push('grw-layout-card--entitlement-' + entitlement);
            var planName = entitlement === 'linked_free'
                ? (i18nLocal.freeWithAccount || 'FREE WITH ACCOUNT')
                : (entitlement === 'business'
                    ? (i18nLocal.businessPlan || 'BUSINESS PLAN')
                    : (i18nLocal.sitePlan || 'SITE PLAN'));
            attrs += ' role="button" tabindex="0" aria-label="' +
                escHtml(label + ', ' + planName + '. Activating this layout explains how to unlock it.') + '"';
        } else {
            classes.push('grw-layout-card--selectable');
            if (selected) {
                classes.push('grw-layout-card--selected');
            }
            attrs += ' role="button" tabindex="0"';
        }

        var badge = '';
        var icon = '';
        if (locked && !selected) {
            // Entitlement badges only — no duplicate orange UPGRADE pill on Layout cards.
            if (entitlement === 'linked_free') {
                badge = '<span class="grw-layout-card__pill grw-admin-badge grw-admin-badge--free-account">' +
                    escHtml(i18nLocal.freeWithAccount || 'FREE WITH ACCOUNT') + '</span>';
                icon = '<span class="grw-layout-card__icon grw-layout-card__icon--account"></span>';
            } else if (entitlement === 'business') {
                badge = '<span class="grw-layout-card__pill grw-admin-badge grw-admin-badge--site">' +
                    escHtml(i18nLocal.businessPlan || 'BUSINESS PLAN') + '</span>';
                icon = '<span class="grw-layout-card__icon grw-layout-card__icon--lock"></span>';
            } else {
                badge = '<span class="grw-layout-card__pill grw-admin-badge grw-admin-badge--site">' +
                    escHtml(i18nLocal.sitePlan || 'SITE PLAN') + '</span>';
                icon = '<span class="grw-layout-card__icon grw-layout-card__icon--lock"></span>';
            }
        } else if (selected) {
            badge = '<span class="grw-layout-card__selected-pill">' + escHtml(i18nLocal.selected || 'Selected') + '</span>';
        }

        return '<div class="' + classes.join(' ') + '"' + attrs + '>' +
            '<span class="grw-layout-card__header" aria-hidden="true">' + badge + icon + '</span>' +
            '<span class="grw-layout-card__preview grw-layout-card__preview--theme-' + escHtml(theme) +
            ' grw-layout-card__preview--' + escHtml(family) +
            ' grw-layout-card__preview--' + escHtml(layoutKey) + '">' +
            '<span class="grw-layout-card__mock" data-layout="' + escHtml(layoutKey) +
            '" data-preview-theme="' + escHtml(theme) + '" role="img" aria-label="' + escHtml(label) + '">' +
            '<span class="grw-layout-card__stage" data-grw-layout-stage aria-hidden="true">' +
            '<span class="grw-layout-card__target" data-grw-layout-target></span>' +
            '</span></span></span>' +
            '<span class="grw-layout-card__label">' + escHtml(label) + '</span>' +
            '</div>';
    }

    function layoutCategoryIconSvg(key) {
        var paths = {
            badges: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
            carousels: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M2 7v10M22 7v10m-12-7 4 2-4 2Z"/>',
            grids: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
            highlights: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-1 1v-9.5a8.5 8.5 0 0 1 17 0Z"/><path d="M8 9H6v3h3V9m7 0h-2v3h3V9"/>',
            stickers: '<path d="M20 13 13 20a2 2 0 0 1-3 0L3 13V4h9l8 7a1.5 1.5 0 0 1 0 2Z"/><circle cx="7.5" cy="8.5" r="1"/>',
            collect: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 6 9 7 9-7M9 17h6"/>',
        };
        return '<span class="grw-layout-category-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (paths[key] || paths.grids) + '</svg></span>';
    }

    function renderLayoutSection(editor) {
        var builder = editor.builder || {};
        var selectedLayout = builder.layout || editor.layout || 'badge_card';
        var cfg = window.grwiCustomize || {};
        var theme = String(builder.layout_preview_theme || cfg.layoutPreviewTheme || 'light');
        var catalog = layoutCatalogByKey(editor);
        var sections = layoutPickerSections(editor);
        var i18nLocal = cfg.i18n || {};
        var upgradeUrl = editor.upgrade_url || cfg.upgradeUrl || '';
        var html = '<div class="grw-customize-layout grw-style-accordions" data-grwi-layout-picker>';
        var hasLocked = false;

        if (!sections.length) {
            html += '<p class="grw-hint">No layouts available.</p></div>';
            return html;
        }

        sections.forEach(function (section) {
            var layouts = section.layouts || [];
            if (!layouts.length) {
                return;
            }
            var categoryBody = section.hint ? '<p class="grw-field__hint">' + escHtml(section.hint) + '</p>' : '';
            categoryBody += '<div class="grw-layout-picker grw-customize-layout__grid">';
            layouts.forEach(function (layoutKey) {
                var meta = catalog[layoutKey] || { key: layoutKey, label: layoutKey, locked: false, entitlement: 'unlinked' };
                if (meta.locked) {
                    hasLocked = true;
                }
                categoryBody += renderLayoutCardHtml(layoutKey, meta, selectedLayout, theme);
            });
            categoryBody += '</div>';
            html += renderSectionAccordion(section.title || section.id, categoryBody, '', 'layout_category_' + section.id, {iconHtml:layoutCategoryIconSvg(section.id)});
        });

        if (hasLocked) {
            var layoutEligible = customizeTrialEligibility(editor);
            var selectedMeta = catalog[selectedLayout] || {};
            var selectedLocked = !!selectedMeta.locked;
            var layoutFeature = (selectedLocked && LAYOUT_FEATURE_SLUGS[selectedLayout])
                ? LAYOUT_FEATURE_SLUGS[selectedLayout]
                : 'premium_layouts';
            var layoutPrompt = {};
            if (selectedLocked && editor.layout_prompts && editor.layout_prompts[selectedLayout]) {
                layoutPrompt = editor.layout_prompts[selectedLayout];
            } else {
                layoutPrompt = featurePromptFromEditor(editor, 'premium_layouts');
            }
            var selectedEntitlement = normalizeLayoutEntitlement((selectedMeta && selectedMeta.entitlement) || 'site');
            var checkoutPlan = selectedEntitlement === 'business' ? 'business' : 'site';
            var layoutCheckoutUrl = layoutPrompt.checkout_url
                || customizeCheckoutUrl(editor, layoutEligible === true, checkoutPlan)
                || upgradeUrl;
            var hint = editor.layout_upgrade_hint
                || (cfg.layoutUpgradeHint)
                || (layoutEligible === null
                    ? (i18nLocal.layoutUpgradeHintUnlinked || 'Link Free for 17 more layouts · Site unlocks 31')
                    : (i18nLocal.layoutUpgradeHint || 'Unlock 31 layouts with Site'));
            var layoutModalTitle = layoutPrompt.title || 'Unlock more layouts with Site';
            var layoutModalBody = layoutPrompt.body
                || 'Site includes 31 layouts, up to 30 reviews, reviewer photos, filters, bi-weekly syncing and full design control.';
            if (layoutCheckoutUrl || hint) {
                html += '<p class="grw-customize-layout__upgrade-hint"><button type="button" class="button-link" data-grwi-trial-cta="1"' +
                    ' data-feature="' + escHtml(layoutPrompt.feature || layoutFeature) + '" data-plan="' + escHtml(checkoutPlan) + '"' +
                    (selectedLocked ? ' data-layout="' + escHtml(selectedLayout) + '"' : '') +
                    ' data-trial-eligible="' + (layoutEligible === null ? '' : (layoutEligible ? '1' : '0')) + '"' +
                    ' data-checkout-url="' + escHtml(layoutCheckoutUrl) + '"' +
                    ' data-feature-label="more layouts"' +
                    ' data-modal-title="' + escHtml(layoutModalTitle) + '"' +
                    ' data-modal-body="' + escHtml(layoutModalBody) + '"' +
                    ' data-modal-supporting="' + escHtml(trialSupportingCopy(checkoutPlan, layoutEligible, i18nLocal, editor)) + '">' +
                    escHtml(hint) +
                    '</button></p>';
            }
        }

        html += '</div>';
        return html;
    }

    function aiCheckboxDefaultOn(field, config) {
        var key = field && field.key;
        var defaultsOn = {
            ai_summary_typing_animation: true,
            ai_summary_picture_animation: true,
            flyout_show_ai_summary: true
        };
        if (defaultsOn[key] && (config[key] === undefined || config[key] === null || config[key] === '')) {
            return true;
        }
        return config[key] === true || config[key] === 1 || config[key] === '1';
    }

    function renderAiSummaryHiddenFields(config) {
        var pairs = [
            ['ai_summary_text', ''],
            ['ai_summary_language', 'en'],
            ['ai_summary_themes', '[]'],
            ['ai_summary_list', ''],
            ['ai_summary_regenerated_at', ''],
            ['ai_summary_review_count', '0']
        ];
        return pairs.map(function (pair) {
            var val = config[pair[0]];
            if (val == null || val === '') {
                val = pair[1];
            }
            if (Array.isArray(val)) val=JSON.stringify(val);
            return '<input type="hidden" data-config-key="' + escHtml(pair[0]) + '" value="' + escHtml(String(val)) + '" />';
        }).join('');
    }

    function renderAiSummaryFieldsHtml(fields, config, layout, upgradeUrl, renderedUpgradeFeatures, builder) {
        return renderFieldsHtml(fields, config, layout, upgradeUrl, renderedUpgradeFeatures, builder.upgrade || {}, {
            showLockedControls: true,
        });
    }

    function renderAiSummarySection(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures, builder, aiLocked) {
        var fields = {};
        (groups.__order || Object.keys(groups)).forEach(function (group) {
            (groups[group] || []).forEach(function (field) {
                if (!field || !field.key || fields[field.key]) return;
                fields[field.key] = aiLocked && !field.locked
                    ? $.extend({}, field, { locked: true, upgrade_feature: field.upgrade_feature || 'ai_summary' })
                    : field;
            });
        });

        var premiumPreview = fieldIsPremiumPreview({ locked: aiLocked, upgrade_feature: 'ai_summary' });
        var locked = !!aiLocked && !premiumPreview;
        var masterChrome = accordionChromeFromOptions({ locked: locked, premiumPreview: !!premiumPreview, plan: 'business' });

        function takeField(key) {
            var field = fields[key];
            delete fields[key];
            return field;
        }

        function renderKeys(keys) {
            return renderAiSummaryFieldsHtml(keys.map(takeField).filter(Boolean), config, layout, upgradeUrl, renderedUpgradeFeatures, builder);
        }

        function renderToggle(key, label, defaultOn, hint) {
            var field = takeField(key);
            if (!field) return '';
            var value = config[key];
            var checked = value === undefined || value === null || value === ''
                ? !!defaultOn
                : aiCheckboxDefaultOn(field, config);
            return renderField($.extend({}, field, { label: label, hint: hint || field.hint }), config, layout, { checked: checked });
        }

        function renderElementTypography(role) {
            var prefix = 'typo_' + role + '_';
            var keys = [prefix + 'size', prefix + 'color', prefix + 'weight'];
            var roleFields = keys.map(function (key) { return fields[key]; });
            if (!roleFields.every(function (field) { return field && fieldVisible(field, config, layout); })) {
                return renderKeys(keys);
            }
            keys.forEach(takeField);
            var lockedField = roleFields.find(function (field) { return field.locked; });
            var roleMeta = {
                role: role,
                size_key: keys[0],
                color_key: keys[1],
                weight_key: keys[2],
                locked: !!lockedField,
                upgrade_feature: lockedField && lockedField.upgrade_feature || 'ai_summary',
            };
            return renderTypographyRoleRow(roleMeta, builder.typography || {}, config, editor, { bare: true });
        }

        function renderElementMargin(role) {
            var spacing = (builder.spacing_elements || []).find(function (entry) { return entry.element === role; });
            if (!spacing) return '';
            return renderElementMarginGrid($.extend({}, spacing, {
                locked: !premiumPreview && (locked || !!spacing.locked),
            }), config, layout, { omitLabel: true });
        }

        function renderElement(title, key, suffix, body) {
            var switchHtml = renderToggle('ai_summary_show_' + suffix, title, suffix !== 'source' && suffix !== 'update');
            return renderFeatureChildAccordion(title, body || '', '', key, { switchHtml: switchHtml });
        }

        var masterSwitch = renderToggle('ai_summary_enabled', 'Show AI summary', false, 'Appears before your customer reviews');
        var master = renderFeatureGroup('Show AI summary', '', '', 'ai', $.extend({}, masterChrome, { switchHtml: masterSwitch }));

        var elements = renderElement('Card label', 'ai_label', 'label',
            renderKeys(['ai_summary_label']) + renderElementTypography('ai_summary_label') + renderElementMargin('ai_summary_label'));
        elements += renderElement('AI icon', 'ai_icon', 'icon',
            renderKeys(['ai_summary_icon_size', 'ai_summary_icon_color']) + renderElementMargin('ai_summary_icon'));
        elements += renderElement('AI badge', 'ai_pill', 'pill',
            renderKeys(['ai_summary_pill_label']) + renderElementTypography('ai_summary_pill') +
            renderKeys(['ai_summary_pill_bg_color', 'ai_summary_pill_icon_color']) + renderElementMargin('ai_summary_pill'));
        elements += renderElement('Rating stars', 'ai_stars', 'stars',
            renderKeys(['ai_summary_star_color', 'ai_summary_star_size_mode', 'ai_summary_star_size_custom', 'ai_summary_star_spacing']) + renderElementMargin('ai_summary_stars'));
        elements += renderElement('Generated headline', 'ai_headline', 'headline',
            renderElementTypography('ai_summary_headline') + renderElementMargin('ai_summary_headline'));
        elements += renderElement('Summary body', 'ai_body', 'body',
            renderElementTypography('ai_summary_body') + renderElementMargin('ai_summary_body'));
        elements += renderElement('Key themes', 'ai_themes', 'themes',
            renderKeys(['ai_summary_themes_label']) + renderElementTypography('ai_summary_themes_label') +
            renderToggle('ai_summary_show_themes_label', 'Show section heading', false) +
            renderKeys(['ai_summary_theme_limit', 'ai_summary_theme_bg_color', 'ai_summary_theme_icon_color', 'ai_summary_theme_text_color']) +
            renderElementMargin('ai_summary_themes'));
        elements += renderElement('Review source', 'ai_source', 'source');
        elements += renderElement('Automatic update note', 'ai_update', 'update');
        elements += renderElement('Read summary button', 'ai_read_more', 'read_more', renderKeys([
            'ai_summary_read_button_size', 'ai_summary_read_button_padding_x', 'ai_summary_read_button_padding_y',
            'ai_summary_read_button_font_size', 'ai_summary_read_button_border_radius',
        ]));

        var animation = renderToggle('ai_summary_typing_animation', 'Text typing animation', true) +
            renderToggle('ai_summary_picture_animation', 'AI picture animation', true);
        var language = renderKeys(['ai_summary_language_override']);
        var appearance = renderKeys([
            'ai_summary_style', 'ai_summary_length', 'ai_summary_alignment', 'ai_summary_bg_color',
            'ai_summary_border_color', 'ai_summary_border_width', 'ai_summary_border_radius',
        ]) + renderKeys(Object.keys(fields));

        var summary = config.ai_summary_style === 'list' ? config.ai_summary_list || config.ai_summary_text : config.ai_summary_text || config.ai_summary_list;
        var generatedPreview = (aiLocked
            ? '<p class="grw-field__hint">Preview only. Upgrade to generate and publish AI summaries.</p>'
            : summary ? '<p class="grw-field__hint">Using the saved summary.</p>' : '') +
            (summary && !locked ? '<p class="grw-field__hint">' + escHtml(summary) + '</p>' : '') +
            '<p><button type="button" class="button button-secondary" data-grwi-generate-ai-summary' +
                (aiLocked ? ' disabled' : '') + '>Generate summary</button></p>';

        var controls = renderFeatureGroup('Card layout & appearance', appearance, '', 'ai_style');
        controls += renderFeatureGroup('Card elements', wrapFeatureChildren(elements), '', 'ai_elements');
        controls += renderFeatureGroup('Animation', animation, '', 'ai_animation');
        controls += renderFeatureGroup('Generated summary preview', generatedPreview, '', 'ai_generated_preview');
        controls += renderFeatureGroup('Language', language, '', 'ai_language');

        return '<div class="grw-ai-summary-stack">' +
            '<div data-grwi-ai-enable-toggle="1">' + master + '</div>' +
            '<div class="grw-style-accordions' + (locked ? ' grw-customize-panel grw-customize-panel--locked' : '') +
                '" data-grwi-section-accordions data-grwi-exclusive-parents="ai-summary" data-grwi-ai-summary-controls' +
                (locked ? ' data-grwi-ai-summary-locked="1" aria-disabled="true"' : '') + '>' + controls + '</div>' +
            renderAiSummaryHiddenFields(config) + '</div>' +
            (locked ? renderUpgradeCard(builder.upgrade && builder.upgrade.ai_summary, upgradeUrl, 'ai_summary') : '');
    }

    // Match the web form when a widget predates per-element panel settings.
    // Resolve on a copy so opening the editor never overwrites an explicit choice.
    function reviewPanelConfig(config) {
        var result = Object.assign({}, config);
        function inherit(key, fallback) {
            if (result[key] == null || result[key] === '') result[key] = fallback;
        }
        inherit('review_panel_mode', 'popup');
        inherit('flyout_theme', 'light');
        ['flyout_enabled', 'flyout_show_drawer_title', 'flyout_show_business_name', 'flyout_show_address',
            'flyout_show_rating_summary', 'flyout_show_author', 'flyout_show_date', 'flyout_show_review_text',
            'flyout_show_write_review_button', 'show_view_on_google_in_flyout'].forEach(function (key) { inherit(key, true); });
        ['flyout_show_rating_label', 'flyout_show_header_stars', 'flyout_show_review_count'].forEach(function (key) {
            inherit(key, liveBoolValue(result.flyout_show_rating_summary));
        });
        inherit('flyout_header_alignment', result.review_panel_mode === 'flyout' ? 'left' : 'center');
        inherit('flyout_card_alignment', 'left');
        inherit('flyout_ai_summary_alignment', config.ai_summary_alignment || 'left');
        inherit('flyout_rating_display_mode', config.rating_display_mode || 'auto');
        inherit('flyout_rating_custom_label', config.rating_custom_label || '');
        inherit('flyout_review_count_format', config.review_count_format || 'long');
        inherit('flyout_review_count_label_preset', config.review_count_label_preset || 'reviews_on_google');
        inherit('flyout_review_count_label_before', config.review_count_label_before || '');
        inherit('flyout_review_count_label_after', config.review_count_label_after == null ? ' Reviews on Google' : config.review_count_label_after);
        inherit('flyout_star_size_mode', 'middle');
        inherit('flyout_max_reviews_mode', config.max_reviews_mode || 'custom');
        if (!validReviewLimit(result.flyout_max_reviews)) result.flyout_max_reviews = validReviewLimit(config.max_reviews) || 10;
        return result;
    }

    function renderPanelSection(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures) {
        var builder = editor.builder || {};
        var upgrade = builder.upgrade || {};
        var typography = builder.typography || {};
        var fields = (builder.fields || []).filter(function (field) { return field.section === 'panel'; });
        var siteGated = !editor.can_use_builder_customize;
        var typographyGated = !!typography.roles_locked;

        function fieldsHtml(keys) {
            return renderFieldsHtml(fieldsByKeys(fields, keys), config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade, {
                showLockedControls: true,
            });
        }

        function typographyHtml(roles) {
            return (roles || []).map(function (role) {
                return renderTypographyRoleBare(typography, role, config, layout, { ignoreVisibility: true });
            }).join('');
        }

        function planChrome(selectedFields, plan, groupLocked) {
            var locked = groupLocked || selectedFields.some(function (field) { return !!field.locked; });
            var preview = locked && selectedFields.some(fieldIsPremiumPreview);
            return accordionChromeFromOptions({ locked: locked && !preview, premiumPreview: preview, plan: plan });
        }

        function switchHtml(key, chrome) {
            var field = fieldByKey(fields, key);
            if (!field) {
                return '';
            }
            if (chrome && chrome.locked && !field.locked) {
                field = Object.assign({}, field, { locked: true, min_plan: chrome.plan });
            }
            return renderField(field, config, layout, { omitHint: true });
        }

        function row(title, key, body, switchKey, chrome) {
            return renderFeatureChildAccordion(title, body, '', key, Object.assign({}, chrome, {
                switchHtml: switchHtml(switchKey, (chrome && chrome.switchChrome) || chrome),
            }));
        }

        var showSwitch = switchHtml('flyout_enabled');
        var html = '';
        if (showSwitch) {
            html += '<div data-grwi-group="panel_show" data-grwi-panel-enable-toggle>' +
                renderFeatureGroup('Show review panel', '', '', 'panel_show', { switchHtml: showSwitch }) + '</div>';
        }

        var panels = renderFeatureGroup('Review panel style', fieldsHtml(['flyout_use_domain_default']), '', 'panel_style');

        var layoutColors = ['flyout_bg', 'flyout_text', 'flyout_heading', 'flyout_border', 'flyout_muted'];
        var layoutRows = row('Opening style', 'panel_opening_style', fieldsHtml(['review_panel_mode']));
        layoutRows += row('Reviews shown', 'panel_reviews_shown', fieldsHtml(['flyout_max_reviews_mode', 'flyout_max_reviews']));
        layoutRows += row('Alignment', 'panel_alignment', fieldsHtml(['flyout_header_alignment', 'flyout_card_alignment', 'flyout_ai_summary_alignment']));
        layoutRows += row('Theme', 'panel_theme', fieldsHtml(['flyout_theme']));
        layoutRows += row('Panel colours', 'panel_colors', fieldsHtml(layoutColors), null,
            planChrome(fieldsByKeys(fields, layoutColors), 'site', siteGated));
        panels += renderFeatureGroup('Layout & appearance', wrapFeatureChildren(layoutRows), '', 'panel_layout');

        var headerFields = fieldsByKeys(fields, ['flyout_title', 'flyout_show_drawer_title', 'flyout_show_business_name', 'flyout_show_address',
            'flyout_show_rating_label', 'flyout_show_header_stars', 'flyout_show_review_count', 'flyout_show_rating_summary']);
        var headerChrome = planChrome(headerFields, 'site', siteGated || typographyGated);
        var headerRowOptions = { switchChrome: headerChrome };
        var headerRows = row('Panel label', 'panel_label', fieldsHtml(['flyout_title']) + typographyHtml(['flyout_label']), 'flyout_show_drawer_title', headerRowOptions);
        headerRows += row('Business name', 'panel_business_name', typographyHtml(['flyout_heading']), 'flyout_show_business_name', headerRowOptions);
        headerRows += row('Address / location', 'panel_address', '', 'flyout_show_address', headerRowOptions);
        headerRows += row('Rating label', 'panel_rating_label', fieldsHtml(['flyout_rating_display_mode', 'flyout_rating_custom_label']) +
            typographyHtml(['flyout_rating_label']), 'flyout_show_rating_label', headerRowOptions);
        headerRows += row('Rating stars', 'panel_rating_stars', fieldsHtml(['flyout_star_color', 'flyout_star_size_mode', 'flyout_star_size_custom', 'flyout_star_spacing']),
            'flyout_show_header_stars', headerRowOptions);
        headerRows += row('Review count', 'panel_review_count', fieldsHtml(['flyout_review_count_format', 'flyout_review_count_label_preset',
            'flyout_review_count_label_before', 'flyout_review_count_label_after']) + typographyHtml(['flyout_review_count']), 'flyout_show_review_count', headerRowOptions);
        // Modern panels use three independent switches. Keep the legacy aggregate for older services.
        if (fieldByKey(fields, 'flyout_show_rating_label')) {
            headerRows += '<input type="hidden" data-config-key="flyout_show_rating_summary" value="' + (liveBoolValue(config.flyout_show_rating_summary) ? '1' : '0') + '" />';
        } else {
            headerRows += row('Rating summary', 'panel_rating_summary', '', 'flyout_show_rating_summary', headerRowOptions);
        }
        panels += renderFeatureGroup('Header & rating', wrapFeatureChildren(headerRows), '', 'panel_header', headerChrome);

        var authorKeys = ['flyout_show_author'];
        var dateKeys = ['flyout_review_date_display_style', 'flyout_review_date_calendar_format',
            'flyout_review_date_show_google', 'flyout_review_date_google_multicolour'];
        var reviewContentGate = siteGated || typographyGated;
        // Generic review typography belongs to Customize. Duplicating those fields
        // here makes their labels target the controls on the other tab.
        var contentRows = row('Reviewer name', 'panel_reviewer_name', '', 'flyout_show_author',
            planChrome(fieldsByKeys(fields, authorKeys), 'site', reviewContentGate));
        contentRows += row('Review date', 'panel_review_date', fieldsHtml(dateKeys), 'flyout_show_date',
            planChrome(fieldsByKeys(fields, dateKeys.concat('flyout_show_date')), 'site', reviewContentGate));
        contentRows += row('Review text', 'panel_review_text', '', 'flyout_show_review_text',
            planChrome(fieldsByKeys(fields, ['flyout_show_review_text']), 'site', reviewContentGate));
        contentRows += row('AI Summary', 'panel_ai', fieldsHtml(['ai_summary_enabled']), 'flyout_show_ai_summary',
            planChrome(fieldsByKeys(fields, ['flyout_show_ai_summary', 'ai_summary_enabled']), 'business', false));

        var photoFields = fieldsByKeys(fields, ['flyout_show_review_photos', 'flyout_review_image_filter']);
        var photosLocked = photoFields.some(function (field) { return !!field.locked; });
        var photoFilter = fieldByKey(photoFields, 'flyout_review_image_filter');
        var photoBody = photoFilter ? renderField(photosLocked && photoFilter.show_when ? copyFieldForLockedDisplay(photoFilter) : photoFilter, config, layout) : '';
        contentRows += row('Review photos', 'panel_photos', photoBody, 'flyout_show_review_photos', planChrome(photoFields, 'business', false));
        panels += renderFeatureGroup('Review content', wrapFeatureChildren(contentRows), '', 'panel_content');

        var writeReviewKeys = ['flyout_button_bg', 'flyout_button_text', 'panel_button_size', 'panel_button_padding_x', 'panel_button_padding_y',
            'panel_button_font_size', 'panel_button_border_radius', 'typo_flyout_button_size', 'typo_flyout_button_weight', 'typo_flyout_button_color'];
        var linksGate = siteGated || typographyGated;
        var buttonRows = row('Write review button', 'panel_write_review', fieldsHtml(writeReviewKeys), 'flyout_show_write_review_button',
            planChrome(fieldsByKeys(fields, writeReviewKeys.concat('flyout_show_write_review_button')), 'site', linksGate));
        buttonRows += row('View on Google', 'panel_view_on_google', fieldsHtml(['flyout_link']) + typographyHtml(['flyout_google_link']), 'show_view_on_google_in_flyout',
            planChrome(fieldsByKeys(fields, ['flyout_link', 'show_view_on_google_in_flyout']), 'site', linksGate));
        panels += renderFeatureGroup('Buttons & links', wrapFeatureChildren(buttonRows), '', 'panel_buttons');

        if (panels) {
            html += '<div class="grw-style-accordions grw-panel-controls" data-grwi-panel-controls>' + panels + '</div>';
        }
        return wrapSectionAccordions(html, 'panel');
    }

    function isReviewerAvatarField(field) {
        return !!(field && (field.upgrade_feature === 'reviewer_avatars' || /_show_author_avatar$/.test(String(field.key || ''))));
    }

    function isUploadedReviewPhotoField(field) {
        return !!(field && (field.upgrade_feature === 'review_photos' || /_show_review_photos$/.test(String(field.key || '')) || /_review_image_filter$/.test(String(field.key || ''))));
    }

    function copyFieldForLockedDisplay(field) {
        var spec = {};
        Object.keys(field || {}).forEach(function (key) {
            spec[key] = field[key];
        });
        delete spec.show_when;
        return spec;
    }

    function renderLockedFeatureAccordion(title, fields, editor, config, layout, groupKey, featureKey, plan, renderedUpgradeFeatures) {
        if (!fields.length) {
            return '';
        }
        var locked = fields.some(function (field) { return !!field.locked; });
        var body = '';
        fields.forEach(function (field) {
            body += renderField(locked && field.show_when ? copyFieldForLockedDisplay(field) : field, config, layout);
        });
        if (locked && !editorIsPreviewFirst()) {
            renderedUpgradeFeatures[featureKey] = true;
            body += renderUpsellCard(editor, featureKey);
        }
        var accordion = isFeedLayoutKey(layout) ? renderFeatureChildAccordion : renderSectionAccordion;
        return accordion(title, body, '', groupKey, accordionChromeFromOptions({
            locked: locked,
            plan: plan,
        }));
    }

    function renderUploadedPhotosAccordion(title, fields, editor, config, layout, groupKey, featureKey, plan, renderedUpgradeFeatures) {
        if (!fields.length) {
            return '';
        }
        var locked = fields.some(function (field) { return !!field.locked; });
        var showFields = fields.filter(function (field) {
            return /_show_review_photos$/.test(String(field.key || ''));
        });
        var filterFields = fields.filter(function (field) {
            return /_review_image_filter$/.test(String(field.key || ''));
        });
        var leftover = fields.filter(function (field) {
            return showFields.indexOf(field) < 0 && filterFields.indexOf(field) < 0;
        });
        var body = '';
        showFields.concat(leftover).forEach(function (field) {
            body += renderField(locked && field.show_when ? copyFieldForLockedDisplay(field) : field, config, layout);
        });
        var filterHtml = '';
        filterFields.forEach(function (field) {
            filterHtml += renderField(locked && field.show_when ? copyFieldForLockedDisplay(field) : field, config, layout);
        });
        body += renderNestedGroups([{ title: 'Photo Filtering', html: filterHtml, key: 'photo_filtering' }]);
        if (locked && !editorIsPreviewFirst()) {
            renderedUpgradeFeatures[featureKey] = true;
            body += renderUpsellCard(editor, featureKey);
        }
        var accordion = isFeedLayoutKey(layout) ? renderFeatureChildAccordion : renderSectionAccordion;
        return accordion(title, body, '', groupKey, accordionChromeFromOptions({
            locked: locked,
            plan: plan,
        }));
    }

    function renderReviewPhotosAccordion(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures) {
        var avatarFields = (groups.reviewer_avatars || []).filter(function (field) {
            return isReviewerAvatarField(field) && fieldVisible(field, config, layout);
        });
        var photoFields = (groups.review_photos || []).filter(function (field) {
            if (isReviewerAvatarField(field) || !isUploadedReviewPhotoField(field)) {
                return false;
            }
            if (fieldVisible(field, config, layout)) {
                return true;
            }
            return !!field.locked && !!field.show_when && (!field.layouts || !field.layouts.length || field.layouts.indexOf(layout) >= 0);
        });
        return renderLockedFeatureAccordion(
            GROUP_LABELS.reviewer_avatars,
            avatarFields,
            editor,
            config,
            layout,
            'reviewer_avatars',
            'reviewer_avatars',
            'site',
            renderedUpgradeFeatures
        ) + renderUploadedPhotosAccordion(
            GROUP_LABELS.review_photos,
            photoFields,
            editor,
            config,
            layout,
            'review_photos',
            'review_photos',
            'business',
            renderedUpgradeFeatures
        );
    }

    function collectPlacementFields(groups, builder) {
        var placementKeys = ['placement', 'display_mode', 'float_position', 'device_visibility', 'float_offsets'];
        var placementFieldKeys = {
            widget_display_mode: true,
            widget_float_position: true,
            widget_device_visibility: true,
            widget_float_offsets: true,
            widget_align: true
        };
        var fields = [];
        var seen = {};
        placementKeys.forEach(function (key) {
            (groups[key] || []).forEach(function (field) {
                if (!field || !field.key || seen[field.key]) {
                    return;
                }
                seen[field.key] = true;
                fields.push(field);
            });
        });
        (builder.fields || []).forEach(function (field) {
            if (!field || !placementFieldKeys[field.key] || seen[field.key]) {
                return;
            }
            if (field.section && field.section !== 'settings' && field.section !== 'options' && field.section !== 'layout') {
                return;
            }
            seen[field.key] = true;
            fields.push(field);
        });
        return fields;
    }

    function renderSeoSection(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures) {
        var fields = groups.json_ld || [];
        var field = fields[0] || jsonLdExplainerField(editor);
        if (!field) return '';
        var locked = !!field.locked;
        var enabled = config.enable_json_ld !== false && config.enable_json_ld !== '0' && config.enable_json_ld !== 0 && (!locked || editorIsPreviewFirst());
        var shared = window.GrwiSeoContent || {};
        var toggle = Object.assign({}, field, {label:enabled ? 'Active' : 'Disabled',hint:''});
        var body = '<div class="wb-seo-panel' + (enabled ? '' : ' is-off') + '"><section class="wb-seo-control" aria-label="Review and rating schema"><div class="wb-seo-setting">' +
            renderField(toggle, config, layout).replace('class="grw-switch__label"', 'class="grw-switch__label" data-grwi-seo-state').replace('role="switch"', 'role="switch" aria-label="Review &amp; rating schema"') + '</div><p class="wb-seo-lead">' + escHtml(shared.leadText || 'Turn the reviews visitors see into structured data that search engines and AI systems can read.') + '</p>';
        if (locked) {
            body += '<p class="wb-seo-availability">Available with Business and Agency.</p>';
            var prompt = featurePromptFromEditor(editor, 'json_ld') || {};
            var eligibility=customizeTrialEligibility(editor);
            var cta=eligibility===true ? 'Start 7-day Business trial' : 'Get Business';
            var modalBody=shared.upgradeBody || 'Give Google the structured review data it needs to show your rating, stars and review count on eligible pages. Make your business stand out in search, build trust before the click, and attract more customers.';
            var checkout=prompt.checkout_url || customizeCheckoutUrl(editor,eligibility===true,'business') || upgradeUrl;
            if (!prompt.hide_actions) body += '<p class="wb-seo-upgrade-actions"><button type="button" class="grw-customize-trial-card__cta" data-grwi-trial-cta="1" data-feature="json_ld" data-plan="business" data-trial-eligible="' + (eligibility===null ? '' : eligibility ? '1' : '0') + '" data-checkout-url="' + escHtml(checkout) + '" data-feature-label="review structured data" data-modal-title="' + escHtml(shared.upgradeTitle || 'Turn your reviews into stars in Google search') + '" data-modal-body="' + escHtml(modalBody) + '" data-modal-supporting="' + escHtml(trialSupportingCopy('business',eligibility,{},editor)) + '">' + escHtml(cta) + '</button></p>';
        }
        body += '</section>' + (shared.bodyHtml || '') + '</div>';
        return renderSectionAccordion('Review & rating schema', body, ' open', 'json_ld', {locked:locked,plan:'business',pill:'Business',requirementTag:true});
    }

    function renderSettingsSection(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures) {
        var builder = editor.builder || {};
        var upgrade = builder.upgrade || {};
        var html = '';
        var placementFields = collectPlacementFields(groups, builder);
        var placementBody = renderFieldsHtml(placementFields, config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade, {
            showLockedControls: true,
            compositeAsInner: true,
        });
        var positionHtml = renderPositionFields(builder.position_fields, config, layout, { asInner: true });
        var orderHtml = renderElementOrder(builder.element_order, config, { asInner: true });
        if (placementBody || positionHtml || orderHtml) {
            var displayField = placementFields.filter(function (field) {
                return field.key === 'widget_display_mode';
            })[0];
            var displayValue = accordionValueFromField(displayField, config);
            html += renderSectionAccordion('Placement', placementBody + positionHtml + orderHtml, '', 'placement', displayValue ? {
                value: displayValue.label,
                valueKey: displayValue.key,
            } : {});
        }
        html += renderGroupCard('widget_width', groups.widget_width || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade, {
            asAccordion: true,
            title: 'Width',
        });
        html += renderGroupCard('outer_spacing', groups.outer_spacing || [], config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade, {
            asAccordion: true,
        });
        var legacyPhotoFields = groups.photos || [];
        if (legacyPhotoFields.length) {
            var photosLocked = legacyPhotoFields.some(function (field) {
                return !!field.locked && fieldVisible(field, config, layout);
            });
            html += renderGroupCard('photos', legacyPhotoFields, config, layout, upgradeUrl, renderedUpgradeFeatures, upgrade, {
            asAccordion: true,
            showLockedControls: true,
                locked: photosLocked,
            plan: 'business',
                bodyAppend: photosLocked && !editorIsPreviewFirst() ? renderUpsellCard(editor, 'review_photos') : '',
        });
        }
        return wrapSectionAccordions(html, 'settings');
    }

    function extraDisplayLimitKey(layout) {
        if (layout === 'feed_review_ribbon') return 'feed_initial_review_count';
        if (layout === 'badge_review_request') return 'review_request_avatar_count';
        if (['badge_avatar', 'badge_inline_reviews', 'badge_micro_strip', 'badge_stacked'].indexOf(layout) >= 0) return 'badge_avatar_count';
        return '';
    }

    function renderReviewsSection(editor, groups, config, layout) {
        var builder = editor.builder || {};
        var rendered = {};
        var labels = {review_sort: 'Sort by', filter_keywords: 'Must include', filter_exclude_keywords: 'Must not include'};
        var fields = (groups.filters || []).map(function (field) {
            return labels[field.key] ? Object.assign({}, field, {label: labels[field.key]}) : field;
        });
        var locked = fields.some(function (field) { return field.locked && field.upgrade_feature === 'filters'; });
        var chrome = accordionChromeFromOptions({locked: locked, plan: 'site'});
        function controls(items) {
            return renderFieldsHtml(items, config, layout, editor.upgrade_url || '', rendered, builder.upgrade || {}, {showLockedControls:true});
        }
        var sort = controls(fieldsByKeys(fields, ['review_sort', 'review_sort_dir']));
        var filters = renderNestedGroups([
            { title: 'Minimum rating', html: controls(fieldsByKeys(fields, ['min_rating'])), key: 'filter_rating' },
            { title: 'Keywords', html: controls(fieldsExceptKeys(fields, ['review_sort', 'review_sort_dir', 'min_rating', 'filter_reviewers'])), key: 'filter_keywords' },
            { title: 'Reviewer names', html: controls(fieldsByKeys(fields, ['filter_reviewers'])), key: 'filter_reviewers' },
        ]);
        if (locked && !editorIsPreviewFirst()) {
            sort += renderUpsellCard(editor, 'filters');
            filters += renderUpsellCard(editor, 'filters');
        }

        var extraKey = extraDisplayLimitKey(layout);
        var extra = extraKey && fieldByKey(builder.fields || [], extraKey);
        var limits = '';
        if (extra) {
            var ribbon = layout === 'feed_review_ribbon';
            limits += controls([Object.assign({}, extra, {
                label: ribbon ? 'Closed ribbon reviews' : 'Avatar photos',
                hint: ribbon ? 'Reviewer avatars and the short snippet on the closed strip.' : 'How many reviewer photos appear on the ' + (layout === 'badge_review_request' ? 'card.' : 'badge.'),
            })]);
        }
        if (layout !== 'badge_review_request') limits += controls(groups.limits || []);
        return wrapSectionAccordions(
            renderSectionAccordion('Sorting', sort, '', 'sorting', chrome) +
            renderReviewCurator(editor, {asAccordion: true}) +
            renderSectionAccordion(GROUP_LABELS.filters, filters, '', 'filters', chrome) +
            renderSectionAccordion(GROUP_LABELS.limits, limits, '', 'limits'), 'reviews');
    }

    function renderSectionBody(sectionId, editor) {
        editor = editor || {};
        activeEditorRef = editor;
        var builder = editor.builder || {};
        var config = editor.config || {};
        var layout = builder.layout || editor.layout || 'badge_card';
        var upgradeUrl = editor.upgrade_url || '';
        var canCustomize = !!editor.can_use_builder_customize;
        var section = (builder.sections || []).find(function (s) { return s.id === sectionId; }) || {};
        var aiLocked = !!(builder.ai_summary && builder.ai_summary.locked);
        var customizeLocked = sectionId === 'customize' && (!canCustomize || !!section.locked);
        var useAccordions = !!SECTION_ACCORDION_IDS[sectionId];
        if (sectionId === 'style' || SECTION_ACCORDION_IDS[sectionId]) {
            setExclusiveParentDetailsName('grwi-' + sectionId);
        } else {
            setExclusiveParentDetailsName('');
        }

        // Hard-block only non-explore gated sections (filters/customize/AI stay explorative).
        if (section.locked && section.upgrade_feature
            && sectionId !== 'customize'
            && sectionId !== 'ai-summary'
            && sectionId !== 'seo') {
            return renderUpgradeCard(
                (builder.upgrade || {})[section.upgrade_feature],
                upgradeUrl,
                section.upgrade_feature
            );
        }

        if (sectionId === 'reviews' || sectionId === 'panel') normalizeReviewLimit(editor, false);

        if (sectionId === 'install') {
            return renderInstall(editor.widget || {}, editor);
        }

        if (sectionId === 'layout') {
            return renderLayoutSection(editor) + renderSettingsSection(editor, groupFields(builder.fields || [], 'layout'), config, layout, upgradeUrl, {});
        }

        if (sectionId === 'style') {
            return '<div class="grw-panel-accordion-stack">' + renderStyleSection(editor) + '<p class="grw-style-customize-hint">For advanced customisations, <button type="button" class="grw-style-customize-hint__link" data-grwi-open-section="customize">open Customize</button>.</p></div>';
        }

        var html = '';
        var accordionHtml = '';
        if (sectionId === 'options') {
            html += '<div class="grw-callout grw-callout--info"><p><strong>' + escHtml(builder.layout_label || layout) +
                '</strong> — Adjust placement and display options below, then save.</p></div>';
            accordionHtml += renderPositionFields(builder.position_fields, config, layout, { asAccordion: true });
            accordionHtml += renderElementOrder(builder.element_order, config, { asAccordion: true });
        }

        // Track upgrade cards already rendered in this section so a group with several
        // locked fields sharing the same upgrade_feature (e.g. the three "filters" fields:
        // min_rating, filter_keywords, filter_exclude_keywords) renders ONE upgrade card
        // instead of one per locked field.
        var renderedUpgradeFeatures = {};
        var groups = groupFields(builder.fields || [], sectionId);
        var groupOrder = groups.__order || Object.keys(groups).filter(function (key) { return key !== '__order'; });
        var groupOptions = useAccordions ? { asAccordion: true } : {};

        if (sectionId === 'ai-summary') {
            return renderUnrepresentedCustomizeControls(renderAiSummarySection(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures, builder, aiLocked), editor, config, layout, {locked:aiLocked,plan:'business'}, 'ai-summary');
        }

        if (sectionId === 'panel') {
            config = reviewPanelConfig(config);
            return '<div class="grw-panel-accordion-stack">' + renderUnrepresentedCustomizeControls(renderPanelSection(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures), editor, config, layout, {}, 'panel') + '</div>';
        }

        if (sectionId === 'settings') {
            return renderSettingsSection(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures);
        }

        if (sectionId === 'language') {
            var language = fieldByKey(builder.fields || [], 'language');
            if (!language) return '';
            return renderSectionAccordion('Widget Language', renderField(language, config, layout, { omitLabel: true, omitHint: true }),
                ' open', 'language');
        }

        if (sectionId === 'seo') {
            return renderSeoSection(editor, groups, config, layout, upgradeUrl, renderedUpgradeFeatures);
        }

        if (sectionId === 'customize') {
            return renderCustomizeSection(editor);
        }

        if (sectionId === 'reviews') return renderReviewsSection(editor, groups, config, layout);

        groupOrder.forEach(function (groupKey) {
            if (groupKey === 'branding') return;
            var cardOptions = groupOptions;
            accordionHtml += renderGroupCard(
                groupKey,
                groups[groupKey] || [],
                config,
                layout,
                upgradeUrl,
                renderedUpgradeFeatures,
                builder.upgrade || {},
                cardOptions
            );
        });

        if (useAccordions) {
            html += wrapSectionAccordions(accordionHtml, sectionId);
        } else {
            html += accordionHtml;
        }

        return html;
    }

    function uniqueKeys(list) {
        var seen = {};
        var out = [];
        (list || []).forEach(function (key) {
            if (!key || seen[key]) {
                return;
            }
            seen[key] = true;
            out.push(key);
        });
        return out;
    }

    function aiSummaryLockedForEditor(editor) {
        if (editor && editor.builder && editor.builder.ai_summary && typeof editor.builder.ai_summary.locked !== 'undefined') {
            return !!editor.builder.ai_summary.locked;
        }
        if (editor && editor.features && typeof editor.features.ai_summary !== 'undefined') {
            return !editor.features.ai_summary;
        }
        return true;
    }

    function ensureAiSummaryFields(editor, isFeed) {
        if (!editor.builder) {
            editor.builder = {};
        }
        var fields = Array.isArray(editor.builder.fields) ? editor.builder.fields.slice() : [];
        var hasAi = fields.some(function (field) {
            return field && field.key === 'ai_summary_enabled';
        });
        if (isFeed && !hasAi) {
            var locked = aiSummaryLockedForEditor(editor);
            DEFAULT_AI_SUMMARY_FIELDS.forEach(function (field) {
                var copy = $.extend({}, field);
                if (locked) {
                    copy.locked = true;
                    copy.upgrade_feature = 'ai_summary';
                }
                fields.push(copy);
            });
            editor.builder.fields = fields;
        }
        if (!editor.builder.ai_summary || typeof editor.builder.ai_summary !== 'object') {
            editor.builder.ai_summary = {};
        }
        editor.builder.ai_summary.visible = !!isFeed;
        editor.builder.ai_summary.locked = aiSummaryLockedForEditor(editor);
    }

    function syncAiSummarySectionModel(editor, layoutKey) {
        dropLegacyOptionsNav(editor);
        var isFeed = isFeedLayoutKey(layoutKey);
        var sections = Array.isArray(editor.builder && editor.builder.sections)
            ? editor.builder.sections.slice()
            : [];
        var hasAi = sections.some(function (section) {
            return section && section.id === 'ai-summary';
        });
        var locked = aiSummaryLockedForEditor(editor);

        if (isFeed && !hasAi) {
            var aiSection = {
                id: 'ai-summary',
                title: 'AI Features',
                subtitle: 'AI Review Summary and related options',
                locked: locked,
                upgrade_feature: 'ai_summary',
            };
            var installIndex = -1;
            sections.forEach(function (section, index) {
                if (section && section.id === 'install') {
                    installIndex = index;
                }
            });
            if (installIndex >= 0) {
                sections.splice(installIndex, 0, aiSection);
            } else {
                sections.push(aiSection);
            }
        } else if (!isFeed && hasAi) {
            sections = sections.filter(function (section) {
                return !(section && section.id === 'ai-summary');
            });
        } else if (isFeed && hasAi) {
            sections = sections.map(function (section) {
                if (!section || section.id !== 'ai-summary') {
                    return section;
                }
                return $.extend({}, section, {
                    locked: locked,
                    upgrade_feature: 'ai_summary',
                });
            });
        }

        editor.builder.sections = sections;
        ensureAiSummaryFields(editor, isFeed);
        return { isFeed: isFeed, sections: sections, locked: locked };
    }

    function ensureAiSummaryPanelDom(section) {
        var $panels = $('#grwi-customize-panels');
        var $rail = $('#grwi-customize-rail');
        if (!$panels.length || !$rail.length || !section) {
            return;
        }
        if ($panels.find('[data-grwi-panel="ai-summary"]').length) {
            var $btn = $rail.find('[data-grwi-section="ai-summary"]');
            $btn.find('.grw-customize__rail-label').text(section.title || 'AI Features');
            $panels.find('[data-grwi-panel="ai-summary"] .grw-panel__title').text(section.title || 'AI Features');
            if (section.subtitle) {
                $panels.find('[data-grwi-panel="ai-summary"] .grw-panel__subtitle').text(section.subtitle);
            }
            if (section.locked) {
                $btn.attr('data-grwi-locked', '1');
                if (!$btn.find('.grw-customize__rail-lock').length) {
                    $btn.append('<span class="dashicons dashicons-lock grw-customize__rail-lock" aria-hidden="true"></span>');
                }
            } else {
                $btn.removeAttr('data-grwi-locked');
                $btn.find('.grw-customize__rail-lock').remove();
            }
            return;
        }

        var $installBtn = $rail.find('[data-grwi-section="install"]');
        var $installPanel = $panels.find('[data-grwi-panel="install"]');
        var lockHtml = section.locked
            ? '<span class="dashicons dashicons-lock grw-customize__rail-lock" aria-hidden="true"></span>'
            : '';
        var btnHtml = '<button type="button" role="tab" id="grwi-tab-ai-summary" class="grw-customize__rail-btn"' +
            ' data-grwi-section="ai-summary" aria-selected="false" aria-controls="grwi-panel-ai-summary" tabindex="-1"' +
            (section.locked ? ' data-grwi-locked="1"' : '') + '>' +
            '<svg class="grw-customize__rail-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
            '<path stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="' +
            AI_SUMMARY_RAIL_SVG + '"/></svg>' +
            '<span class="grw-customize__rail-label">AI Features</span>' + lockHtml + '</button>';
        var panelHtml = '<section class="grw-customize__section" id="grwi-panel-ai-summary" role="tabpanel"' +
            ' aria-labelledby="grwi-tab-ai-summary" data-grwi-panel="ai-summary" hidden>' +
            '<header class="grw-customize__section-head">' +
            '<h2 class="grw-panel__title">AI Features</h2>' +
            '<p class="grw-panel__subtitle">AI Review Summary and related options</p>' +
            '</header>' +
            '<div class="grw-customize__section-body" data-grwi-section-body="ai-summary"></div>' +
            '</section>';

        if ($installBtn.length) {
            $installBtn.before(btnHtml);
        } else {
            $rail.find('.grw-customize__rail-footer').before(btnHtml);
        }
        if ($installPanel.length) {
            $installPanel.before(panelHtml);
        } else {
            $panels.append(panelHtml);
        }
    }

    function removeAiSummaryPanelDom() {
        $('#grwi-customize-rail [data-grwi-section="ai-summary"]').remove();
        $('#grwi-customize-panels [data-grwi-panel="ai-summary"]').remove();
    }

    function rehydratePreviewMetaForLayout(editor, layoutKey) {
        if (!editor.builder) {
            editor.builder = {};
        }
        if (!editor.builder.preview || typeof editor.builder.preview !== 'object') {
            editor.builder.preview = {};
        }
        var previewMeta = editor.builder.preview;
        var theme = ((editor.config && editor.config.theme) || 'light') === 'dark' ? 'dark' : 'light';
        var byLayout = previewMeta.layout_full_defaults_by_layout || {};
        var colorByLayout = previewMeta.color_picker_defaults_by_layout || {};
        var examplesConfigs = previewMeta.examples_preview_configs || {};
        var examplesPresentations = previewMeta.examples_preview_presentations || {};

        if (byLayout[layoutKey]) {
            previewMeta.layout_full_defaults = {
                light: byLayout[layoutKey].light || byLayout[layoutKey],
                dark: byLayout[layoutKey].dark || byLayout[layoutKey].light || byLayout[layoutKey],
            };
            previewMeta.layout_full_defaults_for = layoutKey;
        } else if (window.GrwiPreviewOpts && typeof GrwiPreviewOpts.layoutPickerDemoConfig === 'function') {
            var demoCfg = GrwiPreviewOpts.layoutPickerDemoConfig(previewMeta, layoutKey, theme);
            previewMeta.layout_full_defaults = { light: demoCfg, dark: demoCfg };
            previewMeta.layout_full_defaults_for = layoutKey;
        }

        if (colorByLayout[layoutKey]) {
            previewMeta.color_picker_defaults = {
                light: colorByLayout[layoutKey].light || colorByLayout[layoutKey],
                dark: colorByLayout[layoutKey].dark || colorByLayout[layoutKey].light || colorByLayout[layoutKey],
            };
        }
        if (examplesConfigs[layoutKey]) {
            previewMeta.examples_preview_config = examplesConfigs[layoutKey];
        }
        if (examplesPresentations[layoutKey]) {
            previewMeta.examples_preview_presentation = examplesPresentations[layoutKey];
        }
        if (previewMeta.layout_picker_demo && previewMeta.layout_picker_demo.configs && previewMeta.layout_picker_demo.configs[layoutKey]) {
            previewMeta.layout_master_defaults = previewMeta.layout_picker_demo.configs[layoutKey];
        }
        editor.builder.preview = previewMeta;
        return previewMeta;
    }

    function rehydrateConfigForLayout(editor, layoutKey) {
        var previewMeta = rehydratePreviewMetaForLayout(editor, layoutKey);
        var theme = ((editor.config && editor.config.theme) || 'light') === 'dark' ? 'dark' : 'light';
        var defaults = {};
        if (window.GrwiPreviewOpts && typeof GrwiPreviewOpts.layoutDefaultsForPreview === 'function') {
            defaults = GrwiPreviewOpts.layoutDefaultsForPreview(previewMeta, layoutKey, theme) || {};
        } else {
            var bundle = (previewMeta.layout_full_defaults_by_layout || {})[layoutKey]
                || previewMeta.layout_full_defaults
                || {};
            defaults = bundle[theme] || bundle.light || bundle || {};
        }

        // The website may publish approved gallery styling separately from the site
        // defaults. Apply only the exact server-matched subset for an explicit new
        // layout selection. Existing live layouts and stored designs remain authoritative.
        var switchByLayout = (window.grwiCustomize || {}).layoutSwitchOverrides || {};
        var switchOverrides = layoutKey !== editor.live_layout && switchByLayout[layoutKey]
            ? (switchByLayout[layoutKey][theme] || {}) : {};
        defaults = $.extend({}, defaults, switchOverrides);
        var keys = uniqueKeys([].concat(
            Object.keys(switchOverrides),
            editor.builder.style_reset_keys || [],
            previewMeta.appearance_keys || [],
            previewMeta.typography_keys || [],
            previewMeta.visibility_keys || [],
            previewMeta.display_keys || [],
            previewMeta.review_photo_keys || [],
            previewMeta.spacing_keys || [],
            [
                'rating_display_mode', 'rating_custom_label', 'review_count_format',
                'badge_show_verified_badge', 'pill_show_verified_badge',
                'google_logo_style', 'google_logo_size', 'badge_logo_position',
                'feed_initial_review_count', 'feed_style', 'showcase_rows',
            ]
        ));

        var next = $.extend({}, editor.config || {});
        keys.forEach(function (key) {
            if (key !== 'custom_css' && Object.prototype.hasOwnProperty.call(defaults, key)) {
                next[key] = defaults[key];
            }
        });
        next.layout = layoutKey;
        applyReviewPhotoEntitlementOnLayoutChange(editor, next, layoutKey, defaults);
        next = hydrateReviewDetailConfig(next, layoutKey, editor);
        editor.config = next;
        return next;
    }

    function liveBoolValue(value) {
        return value === true || value === 1 || value === '1' || value === 'true';
    }

    function applyReviewPhotoEntitlementOnLayoutChange(editor, next, layoutKey, defaults) {
        var catalog = (editor && editor.preview_first_catalog) || {};
        var entitlements = catalog.entitlements || {};
        var liveCfg = editor.live_config || {};
        var family = layoutFamilyFromLayout(layoutKey, editor);
        if (family === 'slider') {
            family = 'showcase';
        }
        var photoFamilies = ['list', 'carousel', 'grid', 'masonry', 'showcase'];
        var photoKeys = ['show_review_photos', 'list_show_review_photos', 'flyout_show_review_photos'].concat(
            photoFamilies.map(function (name) { return name + '_show_review_photos'; })
        );
        photoKeys = uniqueKeys(photoKeys);
        var entitled = !!entitlements.review_photos;
        photoKeys.forEach(function (key) {
            if (liveBoolValue(liveCfg[key])) {
                next[key] = liveCfg[key];
                return;
            }
            if (entitled) {
                if (Object.prototype.hasOwnProperty.call(defaults || {}, key)) {
                    next[key] = defaults[key];
                }
                return;
            }
            var applies = (key === 'flyout_show_review_photos')
                || (key === 'show_review_photos' && photoFamilies.indexOf(family) >= 0)
                || (key === family + '_show_review_photos');
            if (!applies) {
                next[key] = false;
                return;
            }
            next[key] = false;
        });
        var contentKeys = ['enable_json_ld', 'ai_summary_enabled', 'flyout_show_ai_summary'];
        if (family) {
            contentKeys.push(family + '_show_author_avatar');
        }
        contentKeys.forEach(function (key) {
            if (liveBoolValue(liveCfg[key])) {
                next[key] = liveCfg[key];
                return;
            }
            var allowed = true;
            if (key === 'enable_json_ld') allowed = !!entitlements.json_ld;
            else if (key === 'ai_summary_enabled' || key === 'flyout_show_ai_summary') allowed = !!entitlements.ai_summary;
            else if (key.indexOf('_show_author_avatar') >= 0) allowed = !!entitlements.reviewer_avatars;
            if (allowed) {
                if (Object.prototype.hasOwnProperty.call(defaults || {}, key)) {
                    next[key] = defaults[key];
                }
                return;
            }
            next[key] = false;
        });
    }

    function applyLayoutChange(editor, layoutKey, layoutLabel) {
        editor = editor || readEditor();
        layoutKey = String(layoutKey || '').trim() || 'badge_card';
        if (!editor.builder || typeof editor.builder !== 'object') {
            editor.builder = {};
        }

        editor.layout = layoutKey;
        editor.builder.layout = layoutKey;
        editor.builder.layout_label = layoutLabel || layoutKey;
        editor.builder.layout_family = layoutKey.indexOf('sticker_') === 0
            ? 'pill'
            : (layoutKey.indexOf('feed_') === 0 ? layoutKey.replace(/^feed_/, '') : layoutKey.split('_')[0]);

        var visibilityByLayout = editor.builder.visibility_by_layout || {};
        if (visibilityByLayout[layoutKey] && typeof visibilityByLayout[layoutKey] === 'object') {
            try {
                editor.builder.visibility = JSON.parse(JSON.stringify(visibilityByLayout[layoutKey]));
            } catch (err) {
                editor.builder.visibility = visibilityByLayout[layoutKey];
            }
        } else {
        if (!editor.builder.visibility || typeof editor.builder.visibility !== 'object') {
            editor.builder.visibility = {};
        }
        editor.builder.visibility.is_feed = isFeedLayoutKey(layoutKey);
        }

        var orderByLayout = editor.builder.element_order_by_layout || {};
        if (Object.prototype.hasOwnProperty.call(orderByLayout, layoutKey)) {
            editor.builder.element_order = orderByLayout[layoutKey];
        }

        var positionByLayout = editor.builder.position_fields_by_layout || {};
        if (Object.prototype.hasOwnProperty.call(positionByLayout, layoutKey)) {
            editor.builder.position_fields = positionByLayout[layoutKey];
        }

        var sectionState = syncAiSummarySectionModel(editor, layoutKey);
        rehydrateConfigForLayout(editor, layoutKey);

        if (sectionState.isFeed) {
            var aiSection = (editor.builder.sections || []).find(function (section) {
                return section && section.id === 'ai-summary';
            });
            ensureAiSummaryPanelDom(aiSection || {
                id: 'ai-summary',
                locked: sectionState.locked,
            });
        } else {
            removeAiSummaryPanelDom();
        }

        activeEditorRef = editor;
        return editor;
    }

    function applyPanelTabLabel() {
        var $styleDescription = $('#grwi-customize-panels [data-grwi-panel="style"] .grw-panel__subtitle');
        if ($styleDescription.length && /light or dark theme/i.test($styleDescription.text())) {
            $styleDescription.text('Choose Light, Dark or Blend, then set the spacing and font.');
        }
        var title = sectionDisplayTitle({ id: 'panel', title: 'Panel' });
        var $btnLabel = $('#grwi-customize-rail [data-grwi-section="panel"] .grw-customize__rail-label');
        if ($btnLabel.length && ($btnLabel.text().trim() === 'Panel' || $btnLabel.text().trim() === '')) {
            $btnLabel.text(title);
        }
        var $heading = $('#grwi-customize-panels [data-grwi-panel="panel"] .grw-panel__title');
        if ($heading.length && ($heading.text().trim() === 'Panel' || $heading.text().trim() === '')) {
            $heading.text(title);
        }
    }

    function renderAllPanels(editor) {
        activeEditorRef = editor || readEditor();
        applyPanelTabLabel();
        (activeEditorRef.builder && activeEditorRef.builder.sections || []).forEach(function (section) {
            var $body = $('[data-grwi-section-body="' + section.id + '"]');
            if ($body.length) {
                var node = ($body.get && $body.get(0)) || $body[0] || null;
                // Layout selection rebuilds the panel. Preserve the exact open category
                // so customers can compare layouts without repeatedly opening it.
                var picker = section.id === 'layout' && node && node.querySelector('[data-grwi-layout-picker]');
                var captured = picker ? captureOpenAccordionGroups(picker) : null;
                var activeCard = picker && document.activeElement && picker.contains(document.activeElement)
                    ? document.activeElement.closest('[data-grwi-layout-card]') : null;
                var focusedLayout = activeCard ? activeCard.getAttribute('data-layout') : '';
                var previousPending = pendingAccordionOpenGroups;
                if (captured) pendingAccordionOpenGroups = captured;
                try {
                    $body.html(renderSectionBody(section.id, activeEditorRef));
                    disableLockedExploreControls($body.find('.grw-customize-panel--locked, .grw-collapse--locked > .grw-collapse__body'));
                    initExclusiveAccordions(node);
                    if (captured) {
                        var newPicker = node.querySelector('[data-grwi-layout-picker]');
                        restoreOpenAccordionGroups(newPicker, captured);
                        if (newPicker && focusedLayout) {
                            Array.prototype.some.call(newPicker.querySelectorAll('[data-grwi-layout-card]'), function (card) {
                                if (card.getAttribute('data-layout') !== focusedLayout) return false;
                                card.focus({preventScroll: true});
                                return true;
                            });
                        }
                    }
                } finally {
                    pendingAccordionOpenGroups = previousPending;
                }
            }
        });
    }

    function stableReviewId(review) {
        if (review.id) {
            return review.id;
        }
        var payload = [review.author_name || '', review.text || '', review.relative_time || ''].join('|');
        var hash = 0;
        for (var i = 0; i < payload.length; i++) {
            hash = ((hash << 5) - hash) + payload.charCodeAt(i);
            hash |= 0;
        }
        return 'r_' + Math.abs(hash).toString(16);
    }

    function curationReviewHasPhotos(review) {
        var raw = (review && (review.photo_urls || review.photos || review.review_photos)) || [];
        if (!Array.isArray(raw)) {
            return false;
        }
        return raw.some(function (url) { return typeof url === 'string' && url.trim() !== ''; });
    }

    function curationReviewTimestamp(review) {
        if (!review) return 0;
        var ts = review.review_timestamp;
        if (ts != null && !isNaN(parseInt(ts, 10))) return parseInt(ts, 10);
        if (review.review_date) {
            var parsed = Date.parse(review.review_date);
            if (!isNaN(parsed)) return Math.floor(parsed / 1000);
        }
        return 0;
    }

    function applyReviewCuration(reviews, config) {
        var hidden = [];
        try {
            hidden = JSON.parse(config.hidden_review_ids || '[]');
        } catch (e) {
            hidden = Array.isArray(config.hidden_review_ids) ? config.hidden_review_ids : [];
        }
        if (!Array.isArray(hidden)) {
            hidden = [];
        }
        var order = [];
        try {
            order = JSON.parse(config.review_order || '[]');
        } catch (e2) {
            order = Array.isArray(config.review_order) ? config.review_order : [];
        }
        var sort = config.review_sort || 'newest';
        var filtered = (reviews || []).map(function (r) {
            var copy = $.extend({}, r);
            if (!copy.id) {
                copy.id = stableReviewId(copy);
            }
            return copy;
        }).filter(function (r) {
            return hidden.indexOf(r.id) < 0;
        });

        var field = canonicalReviewSortField(sort, order, true);
        var dir = canonicalReviewSortDir(field, sort, config.review_sort_dir);
        if (field === 'manual' && order.length) {
            var byId = {};
            filtered.forEach(function (r) { byId[r.id] = r; });
            var ordered = [];
            order.forEach(function (id) {
                if (byId[id]) {
                    ordered.push(byId[id]);
                }
            });
            filtered.forEach(function (r) {
                if (ordered.indexOf(r) < 0) {
                    ordered.push(r);
                }
            });
            filtered = ordered;
        } else if (field !== 'manual') {
            filtered.sort(function (a, b) {
                if (field === 'rating') {
                    var ratingDiff = (parseInt(b.rating, 10) || 0) - (parseInt(a.rating, 10) || 0);
                    if (dir === 'lowest') ratingDiff = -ratingDiff;
                    if (ratingDiff !== 0) return ratingDiff;
                }
                if (field === 'photos') {
                    var aHas = curationReviewHasPhotos(a) ? 1 : 0;
                    var bHas = curationReviewHasPhotos(b) ? 1 : 0;
                    var photoDiff = bHas - aHas;
                    if (dir === 'photos_last') photoDiff = -photoDiff;
                    if (photoDiff !== 0) return photoDiff;
                }
                var timeDiff = curationReviewTimestamp(b) - curationReviewTimestamp(a);
                if (field === 'date' && dir === 'oldest') timeDiff = -timeDiff;
                if (timeDiff !== 0) return timeDiff;
                return String(a.id || '').localeCompare(String(b.id || ''));
            });
        }

        var mode = String(config.max_reviews_mode || '');
        if (mode === 'max') {
            var limits = ((readEditor() || {}).limits) || {};
            var planMax = parseInt(limits.max_reviews_shown != null ? limits.max_reviews_shown : limits.max_reviews_display, 10);
            if (!isNaN(planMax) && planMax > 0) {
                return filtered.slice(0, planMax);
            }
            return filtered;
        }
        var max = parseInt(config.max_reviews, 10);
        if (!max || max < 1) {
            return filtered;
        }
        return filtered.slice(0, max);
    }

    function mergeHostedOverlay(base, merged, previewMeta) {
        if (window.GrwiPreviewOpts && typeof GrwiPreviewOpts.mergeHostedOverlay === 'function') {
            return GrwiPreviewOpts.mergeHostedOverlay(base, merged, previewMeta);
        }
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
            'font_source',
            'font_family_preset',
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
            'flyout_show_ai_summary',
        ].forEach(function (key) {
            if (Object.prototype.hasOwnProperty.call(merged, key)) {
                out[key] = merged[key];
            }
        });

        return out;
    }

    function layoutPickerDemoConfig(previewMeta, layout, theme) {
        if (window.GrwiPreviewOpts && typeof GrwiPreviewOpts.layoutPickerDemoConfig === 'function') {
            return GrwiPreviewOpts.layoutPickerDemoConfig(previewMeta, layout, theme);
        }
        var configs = previewMeta && previewMeta.layout_picker_demo && previewMeta.layout_picker_demo.configs;
        var base = (configs && configs[layout]) || previewMeta.layout_master_defaults || {};
        return $.extend({}, base, { layout: layout, theme: theme === 'dark' ? 'dark' : 'light' });
    }

    function googleTracerDefaultBorderWidth(layout) {
        layout = String(layout || '').trim();
        return layout === 'badge_card' ? 4 : 3;
    }

    var borderWidthMemory = {
        solid: null,
        google_tracer: null,
    };
    var lastBorderStyleForWidth = null;

    function defaultWidgetBorderWidthForStyle(style, layout) {
        style = String(style || 'solid').trim();
        if (style === 'google_tracer') {
            return googleTracerDefaultBorderWidth(layout);
        }
        return 1;
    }

    function rememberWidgetBorderWidth(style, widthValue) {
        style = String(style || '').trim();
        if (style !== 'solid' && style !== 'google_tracer') {
            return;
        }
        if (widthValue == null || String(widthValue).trim() === '') {
            return;
        }
        borderWidthMemory[style] = widthValue;
    }

    function syncWidgetBorderWidthDefault(config, layout, previousStyle) {
        config = config || {};
        var style = String(config.widget_border_style || 'solid').trim();
        var prev = previousStyle != null ? String(previousStyle).trim() : lastBorderStyleForWidth;

        if (style === 'none') {
            if (prev && prev !== 'none' && prev !== style) {
                rememberWidgetBorderWidth(prev, config.widget_border_width);
            }
            lastBorderStyleForWidth = style;
            return config;
        }

        if (prev && prev !== 'none' && prev !== style) {
            rememberWidgetBorderWidth(prev, config.widget_border_width);
        }

        if (prev !== style) {
            if (borderWidthMemory[style] != null && String(borderWidthMemory[style]).trim() !== '') {
                config.widget_border_width = borderWidthMemory[style];
            } else if (prev == null) {
                var seeded = parseInt(config.widget_border_width, 10);
                if (isNaN(seeded) || seeded < 1) {
                    config.widget_border_width = defaultWidgetBorderWidthForStyle(style, layout);
                }
                rememberWidgetBorderWidth(style, config.widget_border_width);
            } else {
                config.widget_border_width = defaultWidgetBorderWidthForStyle(style, layout);
                rememberWidgetBorderWidth(style, config.widget_border_width);
            }
        } else {
            var current = parseInt(config.widget_border_width, 10);
            if (isNaN(current) || current < 1) {
                config.widget_border_width = defaultWidgetBorderWidthForStyle(style, layout);
            }
            rememberWidgetBorderWidth(style, config.widget_border_width);
        }

        lastBorderStyleForWidth = style;
        return config;
    }

    function refreshConditionalSections(editor, changedKey, activeSectionId) {
        var builder = editor.builder || {};
        if (!fieldDependsOnKey(builderConditionalFields(builder), changedKey)) {
            return false;
        }
        var config = editor.config || {};
        if (changedKey === 'widget_border_style') {
            var layout = builder.layout || editor.layout || 'badge_card';
            // previousStyle is already tracked in lastBorderStyleForWidth when
            // admin-customize.js synced first; fall back to editor value otherwise.
            config = syncWidgetBorderWidthDefault($.extend({}, config), layout);
            editor.config = config;
        }
        var sections = sectionsForConditionalDriver(builder, changedKey);
        if (activeSectionId && sections.indexOf(activeSectionId) < 0) {
            sections.push(activeSectionId);
        }
        sections.forEach(function (sectionId) {
            var $body = $('[data-grwi-section-body="' + sectionId + '"]');
            if ($body.length) {
                var node = ($body.get && $body.get(0)) || $body[0] || null;
                var captured = captureOpenAccordionGroups(node);
                pendingAccordionOpenGroups = captured;
                if (captured) {
                    suppressSummaryToggleUntil = Date.now() + 80;
                }
                try {
                $body.html(renderSectionBody(sectionId, editor));
                    disableLockedExploreControls($body.find('.grw-customize-panel--locked, .grw-collapse--locked > .grw-collapse__body'));
                    initExclusiveAccordions(node);
                    restoreOpenAccordionGroups(node, captured);
                    scheduleAccordionOpenRestore(node, captured);
                } finally {
                    pendingAccordionOpenGroups = null;
                }
            }
        });
        return sections.length > 0;
    }

    window.GrwiBuilder = {
        readEditor: readEditor,
        supportsFloatingLayout: supportsFloatingLayout,
        ensureLanguageSeoTabs: ensureLanguageSeoTabs,
        renderAllPanels: renderAllPanels,
        renderSectionBody: renderSectionBody,
        applyReviewCuration: applyReviewCuration,
        mergeHostedOverlay: mergeHostedOverlay,
        layoutPickerDemoConfig: layoutPickerDemoConfig,
        layoutFullDefaultsForEditor: layoutFullDefaultsForEditor,
        resetAppearanceConfig: resetAppearanceConfig,
        normalizeReviewLimit: normalizeReviewLimit,
        defaultReviewLimit: defaultReviewLimit,
        reviewPanelConfig: reviewPanelConfig,
        applyLayoutChange: applyLayoutChange,
        layoutFamilyFromLayout: layoutFamilyFromLayout,
        syncAiSummarySectionModel: syncAiSummarySectionModel,
        rehydrateConfigForLayout: rehydrateConfigForLayout,
        isFeedLayoutKey: isFeedLayoutKey,
        fieldVisible: fieldVisible,
        fieldDependsOnKey: fieldDependsOnKey,
        builderConditionalFields: builderConditionalFields,
        refreshConditionalSections: refreshConditionalSections,
        syncWidgetBorderWidthDefault: syncWidgetBorderWidthDefault,
        syncFloatOffsetAxisIcons: syncFloatOffsetAxisIcons,
        floatOffsetAxesForPosition: floatOffsetAxesForPosition,
        disableLockedExploreControls: disableLockedExploreControls,
        layoutDefaultColorForField: layoutDefaultColorForField,
        syncColorFieldSwatch: syncColorFieldSwatch,
        syncAllColorFieldSwatches: syncAllColorFieldSwatches,
        resetTypographyRoleFields: resetTypographyRoleFields,
        initExclusiveAccordions: initExclusiveAccordions,
        syncAccordionSummaries: syncAccordionSummaries,
        syncAccordionValueEl: syncAccordionValueEl,
        isExclusiveParentAccordion: isExclusiveParentAccordion,
        closeSiblingExclusiveParents: closeSiblingExclusiveParents,
        captureOpenAccordionGroups: captureOpenAccordionGroups,
        preserveAccordionOpenGroups: preserveAccordionOpenGroups,
        renderFeatureGroup: renderFeatureGroup,
        renderFeatureGroupHeader: renderFeatureGroupHeader,
        renderFeatureChildAccordion: renderFeatureChildAccordion,
        renderPlanBadge: renderPlanBadge,
        renderEntitlementLock: renderEntitlementLock,
        renderSegmentedControl: renderSegmentedControl,
        fieldUsesSegmentedControl: fieldUsesSegmentedControl,
        renderSelectField: renderSelectField,
        renderSwitchField: renderSwitchField,
        sectionDisplayTitle: sectionDisplayTitle,
        applyPanelTabLabel: applyPanelTabLabel,
        renderLayoutCardHtml: renderLayoutCardHtml,
        collectPlacementFields: collectPlacementFields,
        composeWidthCustomValue: composeWidthCustomValue,
    };
})(window, jQuery);
