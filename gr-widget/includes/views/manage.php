<?php
defined('ABSPATH') || exit;
$edit = GRWI_Admin::customize_url($key);
$icon = static function (string $name): void {
    echo '<span aria-hidden="true" class="dashicons dashicons-' . esc_attr($name) . '"></span>';
};
$links = [
    'overview' => [__('Overview', 'gr-widget'), 'screenoptions'],
    'install' => [__('Install', 'gr-widget'), 'editor-code'],
    'check' => [__('Live check', 'gr-widget'), 'yes-alt'],
    'upgrade' => [in_array($plan, ['business', 'agency'], true) ? __('Plan details', 'gr-widget') : __('Upgrade', 'gr-widget'), 'star-filled'],
    'support' => [__('Support', 'gr-widget'), 'editor-help'],
];
if (! $published) {
    unset($links['install'], $links['check']);
}
$badge = $linked ? ($caps['plan_name'] ?? $caps['account']['plan_name'] ?? __('Linked', 'gr-widget')) : __('Unlinked', 'gr-widget');
?>
<div class="wrap grw-admin grwm" id="grwi-manage" data-widget-id="<?php echo absint($widget['id'] ?? 0); ?>" data-key="<?php echo esc_attr($key); ?>" data-plan="<?php echo esc_attr($plan); ?>" data-linked="<?php echo $linked ? '1' : '0'; ?>">
    <div class="gm-top">
        <a href="<?php echo esc_url(GRWI_Admin::admin_page_url()); ?>"><?php $icon('arrow-left-alt2'); esc_html_e('All widgets', 'gr-widget'); ?></a>
        <span aria-hidden="true">/</span> <?php esc_html_e('Manage widget', 'gr-widget'); ?>
        <img src="<?php echo esc_url(GRWI_PLUGIN_URL . 'assets/logo.webp'); ?>" alt="GR Widget" />
    </div>
    <div class="gm-head">
        <div class="gm-title">
            <h1><?php echo esc_html($name); ?></h1>
            <div class="gm-meta">
                <span data-gm-state data-verified="<?php esc_attr_e('Verified live', 'gr-widget'); ?>" class="gm-state <?php echo $published ? 'gm-active' : ''; ?>"><?php echo esc_html($published ? __('Published', 'gr-widget') : __('Draft', 'gr-widget')); ?></span>
                <?php if ($business && $name !== $business) : ?><span><?php echo esc_html($business); ?></span><?php endif; ?>
                <span data-gm-layout><?php echo esc_html($label); ?></span>
                <span><?php echo esc_html($badge); ?></span>
            </div>
        </div>
        <div class="gm-actions">
            <?php if ($published) : ?><a href="#install" class="gm-btn" data-gm-install><?php $icon('editor-code'); esc_html_e('Install widget', 'gr-widget'); ?></a><?php endif; ?>
            <a class="gm-btn gm-primary" href="<?php echo esc_url($edit); ?>"><?php $icon('edit'); echo esc_html($published ? __('Edit widget', 'gr-widget') : __('Continue editing', 'gr-widget')); ?></a>
        </div>
    </div>
    <nav class="gm-nav" aria-label="<?php esc_attr_e('Manage widget', 'gr-widget'); ?>">
        <?php foreach ($links as $id => $item) : ?>
            <a href="#<?php echo esc_attr($id); ?>" <?php if ($id === 'overview') { echo 'aria-current="page"'; } ?>><?php $icon($item[1]); echo esc_html($item[0]); ?></a>
        <?php endforeach; ?>
    </nav>
    <div class="gm-workspace">
    <div class="gm-body">
    <div data-gm-page="overview">
        <div data-gm-slot="overview"></div>
        <?php /* The same two mounted previews move between sections. */ ?>
        <div class="gm-shared" data-gm-shared>
        <div class="gm-message" data-gm-draft hidden><?php echo esc_html($published ? __('You’re previewing a saved draft. Visitors still see your published version.', 'gr-widget') : __('This is a draft. Publish it in the editor to install it on your website.', 'gr-widget')); ?></div>
        <div class="gm-comparison" data-gm-grid>
            <section class="gm-card gm-current">
                <div class="gm-card-head">
                    <h2 data-gm-current><?php esc_html_e('Your widget', 'gr-widget'); ?></h2>
                    <span class="gm-draft" hidden data-gm-tag><?php esc_html_e('Saved draft', 'gr-widget'); ?></span>
                </div>
                <div class="gm-stage">
                    <div class="gm-load" role="status"><?php esc_html_e('Loading your widget…', 'gr-widget'); ?></div>
                    <div class="gm-frame wb-preview-root"><div data-gm-mount="current" data-wb-builder-preview></div></div>
                </div>
                <div class="gm-card-foot">
                    <span data-gm-rating></span>
                    <span class="gm-small"><?php echo esc_html($label); ?></span>
                    <?php if ($published) : ?>
                        <button class="gm-copy grw-copy-btn" type="button" aria-live="polite" data-copy="<?php echo esc_attr($shortcode); ?>"><?php esc_html_e('Copy shortcode', 'gr-widget'); ?></button>
                    <?php endif; ?>
                </div>
            </section>
            <section class="gm-card gm-premium" data-gm-paid hidden>
                <div class="gm-card-head">
                    <h2><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M9.5 2 12 9l7 2.5-7 2.5-2.5 7L7 14l-7-2.5L7 9zM19 0l1.3 3.7L24 5l-3.7 1.3L19 10l-1.3-3.7L14 5l3.7-1.3z"/></svg><?php esc_html_e('Styled for your site', 'gr-widget'); ?></h2>
                    <span class="gm-includes" data-gm-includes hidden><?php esc_html_e('Site & Business', 'gr-widget'); ?></span>
                    <div class="gm-switch" role="group" aria-label="<?php esc_attr_e('Preview plan', 'gr-widget'); ?>">
                        <?php foreach (['site' => 'Site', 'business' => 'Business'] as $tier => $title) : ?>
                            <button type="button" data-gm-tier="<?php echo esc_attr($tier); ?>" aria-pressed="false"><?php echo esc_html($title); ?></button>
                        <?php endforeach; ?>
                    </div>
                </div>
                <div class="gm-stage">
                    <div class="gm-frame wb-preview-root"><div data-gm-mount="paid" data-wb-builder-preview></div></div>
                </div>
                <div class="gm-card-foot">
                    <span class="gm-match"><span class="gm-swatch"></span><span data-gm-host></span></span>
                    <div class="gm-colour">
                        <label for="gm-colour"><?php esc_html_e('Stars', 'gr-widget'); ?></label>
                        <input type="color" id="gm-colour" value="#fbbf24" />
                        <button type="button" data-gm-reset aria-label="<?php esc_attr_e('Reset star colour', 'gr-widget'); ?>" title="<?php esc_attr_e('Reset star colour', 'gr-widget'); ?>"><?php $icon('undo'); ?></button>
                    </div>
                </div>
            </section>
        </div>
        <div role="status" class="gm-small gm-status" data-gm-status>
            <span data-gm-failed hidden><?php esc_html_e('Preview unavailable. Your saved widget is unchanged.', 'gr-widget'); ?></span>
            <span data-gm-nomatch hidden><?php esc_html_e('We couldn’t match the website style this time. You can still edit your design.', 'gr-widget'); ?></span>
            <span data-gm-sample hidden><?php esc_html_e('Reviews are still loading. This is a sample preview.', 'gr-widget'); ?></span>
            <span data-gm-preview-only hidden><?php esc_html_e('Preview only. Your saved design stays the same.', 'gr-widget'); ?></span>
        </div>
        </div>
        <?php foreach ($checkout as $tier => $offer) : ?>
            <section class="gm-offer" hidden data-gm-offer="<?php echo esc_attr($tier); ?>">
                <div>
                    <h2><?php echo esc_html($tier === 'site' ? __('Make it yours with Site', 'gr-widget') : __('More ways to share reviews with Business', 'gr-widget')); ?></h2>
                    <p><?php echo esc_html($tier === 'site' ? __('Fine-tune colours, fonts and spacing to match your website.', 'gr-widget') : __('Get daily review updates and show customer photos on supported layouts when available.', 'gr-widget')); ?></p>
                    <p class="gm-benefit" data-gm-benefit hidden></p>
                </div>
                <a href="#upgrade" class="gm-btn gm-primary" data-gm-cta><?php esc_html_e('Compare plans', 'gr-widget'); ?> <?php $icon('arrow-right-alt2'); ?></a>
            </section>
        <?php endforeach; ?>
        <?php if ($linked) : ?>
            <div class="gm-account" hidden data-gm-account>
                <span data-gm-trial hidden><?php esc_html_e('Your trial is active.', 'gr-widget'); ?></span>
                <a href="https://grwidget.com/dashboard/account?source=wordpress#billing" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Manage plan and billing', 'gr-widget'); ?> <?php $icon('external'); ?></a>
            </div>
        <?php endif; ?>
        <div class="gm-quick">
            <?php if ($published) : ?>
                <a href="#check" class="gm-quick-link"><span class="gm-square"><?php $icon('yes-alt'); ?></span><span><strong><?php esc_html_e('Check installation', 'gr-widget'); ?></strong><span data-gm-install-label><?php esc_html_e('See if your widget is showing on a page.', 'gr-widget'); ?></span></span><?php $icon('arrow-right-alt2'); ?></a>
            <?php else : ?>
                <a href="<?php echo esc_url($edit); ?>" class="gm-quick-link"><span class="gm-square"><?php $icon('edit'); ?></span><span><strong><?php esc_html_e('Finish your draft', 'gr-widget'); ?></strong><span><?php esc_html_e('Review your changes before publishing.', 'gr-widget'); ?></span></span><?php $icon('arrow-right-alt2'); ?></a>
            <?php endif; ?>
            <?php if (! $linked) : ?>
                <button type="button" class="gm-quick-link" data-grwi-connect-account><span class="gm-square"><?php $icon('admin-links'); ?></span><span><strong><?php esc_html_e('Link a free account', 'gr-widget'); ?></strong><span><?php esc_html_e('Unlock more layouts and manage widgets online.', 'gr-widget'); ?></span></span><?php $icon('arrow-right-alt2'); ?></button>
                <span data-grwi-connect-status role="status"></span>
            <?php else : ?>
                <a href="#support" class="gm-quick-link"><span class="gm-square"><?php $icon('editor-help'); ?></span><span><strong><?php esc_html_e('Widget help', 'gr-widget'); ?></strong><span><?php esc_html_e('Find guides and get support.', 'gr-widget'); ?></span></span><?php $icon('arrow-right-alt2'); ?></a>
            <?php endif; ?>
        </div>
    </div>
    <?php if ($published) : ?>
        <section class="gm-card gm-section" data-gm-page="install">
            <h2><?php esc_html_e('Add your widget to WordPress', 'gr-widget'); ?></h2>
            <h3 class="gm-method"><?php $icon('block-default'); esc_html_e('Use the GR Widget block', 'gr-widget'); ?></h3>
            <p><?php esc_html_e('Edit a page or post, add the GR Widget block and select this widget. Save your changes, then open the public page.', 'gr-widget'); ?></p>
            <h3 class="gm-method"><?php $icon('editor-code'); esc_html_e('Or paste this shortcode', 'gr-widget'); ?></h3>
            <p><?php esc_html_e('Add a Shortcode block or an Elementor Shortcode widget and paste the code below.', 'gr-widget'); ?></p>
            <div class="gm-code"><code><?php echo esc_html($shortcode); ?></code><button type="button" class="gm-btn grw-copy-btn" data-copy="<?php echo esc_attr($shortcode); ?>"><?php esc_html_e('Copy shortcode', 'gr-widget'); ?></button></div>
            <div class="gm-actions gm-install-actions">
                <?php if (current_user_can('edit_pages')) : ?>
                    <a class="gm-btn" href="<?php echo esc_url(admin_url('edit.php?post_type=page')); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Open Pages', 'gr-widget'); ?> <?php $icon('external'); ?></a>
                <?php endif; ?>
                <a class="gm-btn gm-primary" href="#check"><?php esc_html_e('Check installation', 'gr-widget'); ?> <?php $icon('arrow-right-alt2'); ?></a>
            </div>
        </section>
        <section class="gm-card gm-section" data-gm-page="check"><?php include GRWI_PLUGIN_DIR . 'includes/views/install-check.php'; ?></section>
    <?php endif; ?>
    <section data-gm-page="upgrade" hidden>
        <div class="gm-up-head">
            <div>
            <h2><?php esc_html_e('Compare plans for your widget', 'gr-widget'); ?></h2>
            <p data-gm-context
                data-rating="<?php /* translators: 1: rating, 2: Google reviews, 3: display allowance. */ esc_attr_e('Your %1$s rating reflects all %2$s Google reviews. Your plan can show up to %3$s individual reviews per widget.', 'gr-widget'); ?>"
                data-room="<?php /* translators: %s: number of current reviews. */ esc_attr_e('Room for all %s of your current Google reviews as they sync.', 'gr-widget'); ?>"
                data-allowance="<?php /* translators: %s: number of reviews permitted by Site. */ esc_attr_e('Show up to %s synced reviews in each widget.', 'gr-widget'); ?>"
                data-daily="<?php esc_attr_e('Keep your rating and reviews up to date with daily sync.', 'gr-widget'); ?>"
                data-site="<?php esc_attr_e('Keep your current design tools and review filters.', 'gr-widget'); ?>"
            ><?php esc_html_e('See how your design and review options change. Your saved widget stays as it is.', 'gr-widget'); ?></p>
            </div>
            <button type="button" class="gm-jump" data-gm-jump hidden><?php esc_html_e('See prices', 'gr-widget'); ?> <?php $icon('arrow-down-alt2'); ?></button>
        </div>
        <div data-gm-slot="upgrade"></div>
        <div class="gm-plans" role="region" aria-label="<?php esc_attr_e('Compare monthly plans', 'gr-widget'); ?>" tabindex="-1" data-gm-plans hidden>
            <?php foreach ($checkout as $tier => $offer) : ?>
                <article class="gm-plan" data-gm-plan="<?php echo esc_attr($tier); ?>">
                    <div class="gm-plan-heading">
                        <h3><span class="gm-plan-icon"><?php $icon($tier === 'site' ? 'admin-site-alt3' : 'building'); ?></span><?php echo esc_html($tier === 'site' ? 'Site' : 'Business'); ?></h3>
                        <?php if ($tier === 'business') : ?>
                            <span class="gm-recommended" hidden><?php esc_html_e('Recommended', 'gr-widget'); ?></span>
                        <?php endif; ?>
                        <span data-gm-current-plan hidden><?php esc_html_e('Your plan', 'gr-widget'); ?></span>
                        <span class="gm-price" hidden><strong></strong> <?php esc_html_e('/ month', 'gr-widget'); ?></span>
                    </div>
                    <p class="gm-plan-note" data-gm-note></p>
                    <dl class="gm-facts">
                        <div>
                            <dt><?php esc_html_e('Reviews per widget', 'gr-widget'); ?></dt>
                            <dd data-gm-cap data-unlimited="<?php esc_attr_e('Unlimited', 'gr-widget'); ?>"></dd>
                        </div>
                        <div>
                            <dt><?php esc_html_e('Google review sync', 'gr-widget'); ?></dt>
                            <dd data-gm-sync data-daily="<?php esc_attr_e('Daily', 'gr-widget'); ?>" data-fortnight="<?php esc_attr_e('Every 2 weeks', 'gr-widget'); ?>"></dd>
                        </div>
                    </dl>
                    <ul class="gm-list"></ul>
                    <a class="gm-btn gm-primary" href="<?php echo esc_url($offer['url']); ?>" target="_blank" rel="noopener noreferrer" data-gm-review-label="<?php echo esc_attr($tier === 'site' ? __('Review Site design', 'gr-widget') : __('Review Business design', 'gr-widget')); ?>" data-gm-checkout="<?php echo esc_attr($tier); ?>"><span data-gm-label><?php echo esc_html($offer['label']); ?></span> <?php $icon('external'); ?></a>
                    <?php if ($offer['plan_only']) : ?>
                        <small class="gm-terms" id="gm-scope-<?php echo esc_attr($tier); ?>" data-gm-scope hidden><?php
                            echo esc_html($plan === 'site'
                                ? __('Choose Business in billing. This preview won’t be applied.', 'gr-widget')
                                : __('Plan only. This preview won’t be applied.', 'gr-widget'));
                        ?></small>
                    <?php endif; ?>
                </article>
            <?php endforeach; ?>
            <p class="gm-terms" data-gm-terms><?php
                if ($plan === 'site') {
                    esc_html_e('Prices are monthly in US dollars. Review changes to your subscription in billing.', 'gr-widget');
                } elseif ($linked && ($caps['trial_eligible'] ?? null) === true) {
                    esc_html_e('Monthly prices in US dollars. If you start a trial, cancel before it ends to avoid a charge.', 'gr-widget');
                } else {
                    esc_html_e('Monthly prices in US dollars. Review the terms before confirming payment.', 'gr-widget');
                    if (! $linked || !isset($caps['trial_eligible'])) {
                        echo ' ';
                        esc_html_e('Trial eligibility is confirmed when you sign in.', 'gr-widget');
                    }
                }
            ?></p>
        </div>
        <div class="gm-card gm-section" data-gm-unavailable hidden>
            <p data-gm-explain><?php esc_html_e('A personalised plan comparison is unavailable right now. Your widget is unchanged.', 'gr-widget'); ?></p>
            <a class="gm-btn" href="#overview"><?php esc_html_e('Back to overview', 'gr-widget'); ?></a>
            <?php if ($linked) : ?>
                <a class="gm-btn" href="https://grwidget.com/dashboard/account?source=wordpress#billing" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Plan and billing', 'gr-widget'); ?> <?php $icon('external'); ?></a>
            <?php endif; ?>
        </div>
        <?php if (in_array($plan, ['wordpress', 'free', 'site'], true)) : ?>
            <p class="gm-terms" data-gm-compare>
                <a class="gm-btn" href="https://grwidget.com/pricing#compare" target="_blank" rel="noopener noreferrer" aria-label="<?php esc_attr_e('Compare all plans (opens in a new tab)', 'gr-widget'); ?>"><?php esc_html_e('Compare all plans', 'gr-widget'); ?> <?php $icon('external'); ?></a>
            </p>
        <?php endif; ?>
    </section>
    <section class="gm-card gm-section" data-gm-page="support">
        <h2><?php esc_html_e('Get help with your widget', 'gr-widget'); ?></h2>
        <p><?php esc_html_e('Follow the illustrated setup guide for WordPress, Elementor and other page builders, or ask us a question.', 'gr-widget'); ?></p>
        <div class="gm-actions">
            <a class="gm-btn gm-primary" href="https://grwidget.com/blog/embed-google-reviews-wordpress" target="_blank" rel="noopener noreferrer"><?php esc_html_e('WordPress guide', 'gr-widget'); ?> <?php $icon('external'); ?></a>
            <a class="gm-btn" href="https://grwidget.com/community/c/wordpress-plugin" target="_blank" rel="noopener noreferrer"><?php esc_html_e('Plugin support', 'gr-widget'); ?> <?php $icon('external'); ?></a>
        </div>
    </section>
    </div>
    <aside class="gm-aside" hidden aria-label="<?php esc_attr_e('Widget preview', 'gr-widget'); ?>">
        <div data-gm-slot="task"></div>
        <a class="gm-btn" href="#upgrade" data-gm-compact-cta>
            <span></span> <?php $icon('arrow-right-alt2'); ?>
        </a>
    </aside>
    </div>
</div>
