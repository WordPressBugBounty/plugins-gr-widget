<?php
/**
 * Shared first-widget progress. Recovery shows the brand without a fresh setup sequence.
 *
 * @var int $grwi_setup_step 0 for recovery, 1 for consent, 2 for business search.
 */
defined('ABSPATH') || exit;
?>
<header class="grwi-setup__header">
    <img class="grwi-setup__brand" src="<?php echo esc_url(GRWI_PLUGIN_URL . 'assets/logo.webp'); ?>" alt="GR Widget" width="360" height="109" />
    <?php if ($grwi_setup_step > 0) : ?>
        <ol class="grwi-progress" aria-label="<?php echo esc_attr(__('Widget setup', 'gr-widget')); ?>">
            <li <?php echo $grwi_setup_step === 1 ? 'aria-current="step"' : 'class="is-done"'; ?>><?php esc_html_e('Connect site', 'gr-widget'); ?></li>
            <li<?php if ($grwi_setup_step === 2) : ?> aria-current="step"<?php endif; ?>><?php esc_html_e('Find business', 'gr-widget'); ?></li>
            <li><?php esc_html_e('Choose layout', 'gr-widget'); ?></li>
            <li><?php esc_html_e('Create widget', 'gr-widget'); ?></li>
        </ol>
    <?php endif; ?>
</header>
