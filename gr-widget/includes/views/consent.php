<?php
/**
 * Local-only setup screen. Do not load the hosted renderer or remote fonts here.
 */
defined('ABSPATH') || exit;

$grwi_recovery = GRWI_API_Client::has_existing_setup();
$grwi_site_host = (string) wp_parse_url(home_url('/'), PHP_URL_HOST);
?>
<div class="wrap grw-admin grwi-setup">
    <div class="grwi-setup__panel">
        <?php
        $grwi_setup_step = $grwi_recovery ? 0 : 1;
        require GRWI_PLUGIN_DIR . 'includes/views/setup-header.php';
        ?>

        <div class="grwi-setup__intro">
            <div>
                <h1><?php echo $grwi_recovery ? esc_html__('Reconnect GR Widget', 'gr-widget') : esc_html__('Set up GR Widget', 'gr-widget'); ?></h1>
                <?php if ($grwi_recovery) : ?>
                    <p><?php esc_html_e('Your saved widgets and settings are still available. Reconnect this website to resume the hosted service and display your reviews.', 'gr-widget'); ?></p>
                <?php else : ?>
                    <p><?php esc_html_e('Connect your website to find your business and show your Google reviews.', 'gr-widget'); ?></p>
                    <p class="grwi-setup__free">
                        <span class="dashicons dashicons-yes-alt" aria-hidden="true"></span>
                        <?php esc_html_e('Start free without a GR Widget account.', 'gr-widget'); ?>
                    </p>
                <?php endif; ?>
            </div>
            <div class="grwi-setup__art" aria-hidden="true">
                <div class="grwi-setup__window">
                    <span><?php esc_html_e('Example widget', 'gr-widget'); ?></span>
                </div>
                <div class="grwi-setup__sample">
                    <svg viewBox="0 0 48 48" width="42" height="42">
                        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"/>
                        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"/>
                        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
                        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.5 5.7-6.5 7.1l6.2 5.2C37.4 38.4 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"/>
                    </svg>
                    <div>
                        <div class="grwi-setup__score">4.8 <span>★★★★★</span></div>
                        <div class="grwi-setup__people">
                            <?php foreach ([1, 2, 3, 4] as $grwi_avatar) : ?>
                                <img src="<?php echo esc_url(GRWI_PLUGIN_URL . 'assets/demo/avatars/avatar-' . $grwi_avatar . '.webp'); ?>" alt="" width="22" height="22" />
                            <?php endforeach; ?>
                            <span><?php esc_html_e('Google reviews', 'gr-widget'); ?></span>
                        </div>
                    </div>
                </div>
                <svg class="grwi-setup__sparks" width="38" height="40" viewBox="0 0 38 40" fill="none">
                    <path d="M13 0Q14 12 26 13Q14 14 13 26Q12 14 0 13Q12 12 13 0" fill="#3772ED"/>
                    <path d="M30 20Q31 27 38 28Q31 29 30 36Q29 29 22 28Q29 27 30 20" fill="#FFB318"/>
                </svg>
            </div>
        </div>

        <div class="grwi-setup__body">
            <h2><?php esc_html_e('Before you connect', 'gr-widget'); ?></h2>
            <ul class="grwi-setup__facts">
                <li>
                    <span class="grwi-setup__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                            <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
                        </svg>
                    </span>
                    <div>
                        <h3><?php esc_html_e('Register this website', 'gr-widget'); ?></h3>
                        <p><?php esc_html_e('Connecting sends your website URL and plugin version to GRWidget.com, operated by EXTHUS LTD.', 'gr-widget'); ?></p>
                    </div>
                </li>
                <li>
                    <span class="grwi-setup__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                            <circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>
                        </svg>
                    </span>
                    <div>
                        <h3><?php esc_html_e('Sync your reviews', 'gr-widget'); ?></h3>
                        <p><?php esc_html_e('GRWidget.com uses your search and selected business details to fetch Google reviews and saves your widget settings.', 'gr-widget'); ?></p>
                    </div>
                </li>
                <li>
                    <span class="grwi-setup__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                            <rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M3 9h18M6 6.5h.1M9 6.5h.1"/>
                        </svg>
                    </span>
                    <div>
                        <h3><?php esc_html_e('Display reviews on your site', 'gr-widget'); ?></h3>
                        <p><?php esc_html_e('Visitors load a script and reviews from GRWidget.com on pages with a widget. Optional Google Fonts and photos share their IP address and browser details with Google.', 'gr-widget'); ?></p>
                    </div>
                </li>
            </ul>

            <div class="grwi-setup__privacy">
                <details class="grwi-setup__details">
                    <summary><?php esc_html_e('More about data sharing', 'gr-widget'); ?></summary>
                    <div>
                        <p><?php esc_html_e('Activating the plugin alone does not contact GRWidget.com. Connecting is optional, but required for business search, review sync and hosted widgets.', 'gr-widget'); ?></p>
                        <p><?php esc_html_e('WordPress stores the site credentials issued by GRWidget.com and uses them with your site address for service requests. Plan limits may refresh twice daily. Linking an account later uses an API token. Your WordPress password is never sent.', 'gr-widget'); ?></p>
                        <p><?php esc_html_e('GRWidget.com sends search terms and place IDs to Google to retrieve listings and reviews. It hosts and synchronises your reviews and receives the referring domain when visitors load a widget.', 'gr-widget'); ?></p>
                        <p><?php esc_html_e('Previews and published widgets can request fonts and images from Google. These requests send the browser’s IP address and user agent to the provider. Choose the inherited font and turn off reviewer avatars and customer photos to avoid these requests.', 'gr-widget'); ?></p>
                        <p><?php esc_html_e('Once you have a widget, the dashboard may request public install and review counts from WordPress.org using the plugin name and version.', 'gr-widget'); ?></p>
                    </div>
                </details>
                <div class="grwi-setup__links">
                    <a href="<?php echo esc_url('https://grwidget.com/privacy'); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Privacy policy', 'gr-widget'); ?></a>
                    <a href="<?php echo esc_url('https://grwidget.com/terms'); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Terms of service', 'gr-widget'); ?></a>
                    <a href="<?php echo esc_url('https://policies.google.com/privacy'); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Google privacy policy', 'gr-widget'); ?></a>
                </div>
            </div>
        </div>
        <?php if (! empty($_GET['grwi_connect_error'])) : // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only error state. ?>
            <p class="grwi-setup__error" role="alert"><?php esc_html_e('Could not connect to GRWidget.com. Check your website’s connection and try again.', 'gr-widget'); ?></p>
        <?php endif; ?>
        <form class="grwi-setup__actions" method="post" action="<?php echo esc_url(self::admin_page_url()); ?>">
            <?php wp_nonce_field('grwi_admin_action'); ?>
            <input type="hidden" name="grwi_action" value="enable_service" />
            <div class="grwi-setup__site">
                <span class="dashicons dashicons-wordpress" aria-hidden="true"></span>
                <span><small><?php esc_html_e('Your website', 'gr-widget'); ?></small><bdi><?php echo esc_html($grwi_site_host); ?></bdi></span>
            </div>
            <button type="submit" class="grwi-setup__connect">
                <?php esc_html_e('Connect this website to GRWidget.com', 'gr-widget'); ?>
                <span class="dashicons dashicons-arrow-right-alt2" aria-hidden="true"></span>
            </button>
        </form>
    </div>
</div>
