<?php

defined('ABSPATH') || exit;

/** Navigation only. The site/account API remains the authority for every widget. */
final class GRWI_Manage
{
    public static function url(string $key): string
    {
        return $key === '' ? GRWI_Admin::admin_page_url()
            : add_query_arg('grwi_manage', rawurlencode($key), GRWI_Admin::admin_page_url());
    }

    public static function requested(): bool
    {
        // Read-only navigation, no state change.
        return isset($_GET['grwi_manage']);
    }

    public static function retry(string $message): void
    {
        $key = isset($_GET['grwi_manage']) && is_string($_GET['grwi_manage'])
            ? sanitize_text_field(wp_unslash($_GET['grwi_manage'])) : '';
        echo '<div class="wrap grwm"><section class="gm-card gm-section" role="alert">';
        echo '<h2>' . esc_html__('We couldn’t load your widget', 'gr-widget') . '</h2>';
        echo '<p>' . esc_html($message) . '</p><div class="gm-actions">';
        echo '<a class="gm-btn gm-primary" data-gm-retry href="' . esc_url(self::url($key)) . '">' . esc_html__('Try again', 'gr-widget') . '</a>';
        echo '<a class="gm-btn" href="' . esc_url(GRWI_Admin::admin_page_url()) . '">' . esc_html__('All widgets', 'gr-widget') . '</a>';
        echo '</div></section></div>';
    }

    public static function render(array $widgets, array $labels, array $caps, bool $linked): void
    {
        if (! current_user_can('manage_options')) {
            return;
        }
        $key = isset($_GET['grwi_manage']) && is_string($_GET['grwi_manage'])
            ? sanitize_text_field(wp_unslash($_GET['grwi_manage'])) : '';
        foreach ($widgets as $widget) {
            if (! is_array($widget) || $key === '' || ($widget['embed_key'] ?? '') !== $key) {
                continue;
            }
            $layout = sanitize_key($widget['layout'] ?? '');
            $label = $labels[$layout] ?? $layout;
            $business = sanitize_text_field($widget['business_name'] ?? '');
            $name = sanitize_text_field($widget['name'] ?? '');
            if ($business && (! $name || $name === $business . ' — ' . $label)) {
                $name = $business;
            }
            $name = $name ?: $label;
            $plan = $linked ? sanitize_key($caps['plan'] ?? '') : 'wordpress';
            $published = !empty($widget['is_active']);
            $shortcode = '[grwi_widget id="' . $key . '"]';
            $widgets = [$widget];
            $checkout = [];
            foreach (['site', 'business'] as $tier) {
                $checkout[$tier] = self::offer($caps, $linked, $plan, $tier);
            }
            include GRWI_PLUGIN_DIR . 'includes/views/manage.php';
            return;
        }
        echo '<div class="wrap"><div class="notice notice-warning inline"><p>';
        esc_html_e('This widget is unavailable for the current connection.', 'gr-widget');
        echo ' <a href="' . esc_url(GRWI_Admin::admin_page_url()) . '">' . esc_html__('All widgets', 'gr-widget') . '</a></p></div></div>';
    }

    public static function offer(array $caps, bool $linked, string $plan, string $tier): array
    {
        $fallback = add_query_arg(['source' => 'wordpress', 'plan' => $tier], 'https://grwidget.com/pricing');
        $prefix = $tier === 'site' ? '' : 'business_';
        $trial = $linked && $plan === 'free' && ($caps['trial_eligible'] ?? null) === true;
        $url = $fallback;
        $label = $tier === 'site' ? __('Explore Site', 'gr-widget') : __('Explore Business', 'gr-widget');
        if ($linked && $plan === 'site' && $tier === 'business') {
            $url = 'https://grwidget.com/dashboard/account?source=wordpress#billing';
            $label = __('Upgrade to Business', 'gr-widget');
        } elseif ($linked && $plan === 'free' && is_bool($caps['trial_eligible'] ?? null)) {
            $value = $caps[$prefix . ($trial ? 'trial_url' : 'upgrade_checkout_url')] ?? '';
            $parts = is_string($value) ? wp_parse_url($value) : false;
            // Only promise a trial or upgrade for the matching monthly confirmation page.
            parse_str($parts['query'] ?? '', $query);
            if (is_array($parts) && ($parts['scheme'] ?? '') === 'https'
                && in_array($parts['host'] ?? '', ['grwidget.com', 'www.grwidget.com'], true)
                && !isset($parts['user']) && !isset($parts['pass']) && !isset($parts['port']) && !isset($parts['fragment'])
                && ($parts['path'] ?? '') === '/billing/checkout/confirm'
                && count($query) === count(explode('&', $parts['query'] ?? ''))
                && ($query['plan'] ?? '') === $tier && ($query['cycle'] ?? '') === 'monthly'
                && ($trial ? !isset($query['upgrade']) : ($query['upgrade'] ?? '') === '1')) {
                $url = $value;
                if ($trial) {
                    $label = $tier === 'site' ? __('Start 7-day Site trial', 'gr-widget') : __('Start 7-day Business trial', 'gr-widget');
                } else {
                    $label = $tier === 'site' ? __('Upgrade to Site', 'gr-widget') : __('Upgrade to Business', 'gr-widget');
                }
            }
        }
        return [
            'label' => $label,
            'plan_only' => $url !== $fallback,
            'url' => add_query_arg([
                'source' => 'wordpress',
                'utm_source' => 'wordpress',
                'utm_medium' => 'plugin',
                'utm_campaign' => 'manage_widget',
                'utm_content' => ($linked ? 'linked_' : 'guest_') . $tier,
            ], $url),
        ];
    }
}
