/* One observer per screen. Only a confirmed missing job or explicit retry can start work. */
(function ($) {
    'use strict';
    window.GrwiReviewSync = function (cfg, handlers) {
        var timer, current, inflight, waiting;
        var nonce = cfg.adminNonce || cfg.nonce;

        function stop() {
            current = null;
            clearTimeout(timer);
            waiting = null;
            if (inflight) inflight.abort();
            inflight = null;
        }
        function finish(job, state, data) {
            if (current !== job) return;
            stop();
            handlers[state](data || {});
        }
        function later(job) {
            if (current !== job) return;
            if (job.count >= 34) {
                finish(job, 'paused');
                return;
            }
            var delay = job.count < 4 ? 3000 : job.count < 11 ? 6000 : job.count < 18 ? 15000 : 30000;
            timer = window.setTimeout(function () { check(job); }, delay);
        }
        function rejected(job, xhr, submitting) {
            if (current !== job) return;
            var data = (xhr.responseJSON || {}).data || {};
            if (data.reconnect || xhr.status === 401 || xhr.status === 403) {
                finish(job, 'blocked', data);
            } else if (submitting && [400, 402, 409, 422].indexOf(xhr.status) !== -1) {
                finish(job, 'failed', data);
            } else {
                // A lost response cannot tell us whether the service accepted a job.
                if (++job.errors >= 4) finish(job, 'paused');
                else later(job);
            }
        }
        function submit(job) {
            job.start = false;
            job.retry = false;
            var p = job.place;
            $.ajax({ url: cfg.ajaxUrl, method: 'POST', timeout: 25000, data: {
                action: 'grwi_sync_place', nonce: nonce, place_id: p.place_id,
                business_name: p.business_name || p.name || '', formatted_address: p.formatted_address || '',
                rating: p.rating != null ? p.rating : '', review_count: p.review_count != null ? p.review_count : ''
            } }).done(function (response) {
                if (current !== job) return;
                if (response && response.success) job.accepted = true;
                later(job);
            }).fail(function (xhr) { rejected(job, xhr, true); });
        }
        function check(job) {
            if (current !== job) return;
            if (document.hidden) {
                waiting = job;
                return;
            }
            waiting = null;
            job.count++;
            inflight = $.ajax({
                url: cfg.ajaxUrl, cache: false, timeout: 20000,
                data: { action: 'grwi_place_sync_status', nonce: nonce, place_id: job.place.place_id }
            }).done(function (response) {
                if (current !== job) return;
                inflight = null;
                var data = response && response.success && response.data;
                if (!data || !data.status || (data.place && data.place.place_id !== job.place.place_id)) {
                    rejected(job, {}, false);
                    return;
                }
                job.errors = 0;
                if (data.status === 'failed') {
                    if (job.retry) return submit(job);
                    return finish(job, 'failed', data);
                }
                if (data.status === 'complete') return finish(job, 'complete', data);
                if (data.status === 'not_started') {
                    if (job.start || job.retry) return submit(job);
                    if (!job.accepted && ++job.missing >= 3) return finish(job, 'missing');
                } else {
                    job.accepted = true;
                    job.retry = false;
                    job.start = false;
                    if (handlers.cached && data.has_cached_reviews) handlers.cached(data);
                }
                later(job);
            }).fail(function (xhr) { rejected(job, xhr, false); });
        }
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden && waiting) check(waiting);
        });
        return {
            stop: stop,
            watch: function (place, mode) {
                if (!place || !place.place_id) return;
                if (current && current.place.place_id === place.place_id) return;
                stop();
                current = { place: place, count: 0, errors: 0, missing: 0, start: mode === 'select', retry: mode === 'retry' };
                check(current);
            }
        };
    };
})(jQuery);
