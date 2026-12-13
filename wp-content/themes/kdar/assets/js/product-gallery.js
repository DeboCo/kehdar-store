/* Product page photos: one photo at a time, with Previous / Next arrows, a row of thumbnails and an Enlarge button
   that opens the current photo full screen. Without this script the photos stay a one-photo swipe row (product.css).
   Everything added here sits in space product.css reserves beforehand, so nothing moves when it starts.
   A product with one photo gets only Enlarge; a product without a photo (the brand slot) gets nothing. */
(function () {
	var L = window.kdarGallery || {};
	var label = function (key, fallback) { return L[key] || fallback; };
	var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var CHEVRON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
	var ZOOM = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
	var CLOSE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

	function button(cls, name, icon) {
		var b = document.createElement('button');
		b.type = 'button';
		b.className = cls;
		b.setAttribute('aria-label', name);
		b.innerHTML = icon;
		return b;
	}

	function init(gallery) {
		var track = gallery.querySelector('.kdar-product__media');
		if (!track || !track.querySelector('.kdar-has-photo img')) return;
		var slides = Array.prototype.filter.call(track.children, function (el) { return el.querySelector('img'); });
		var current = 0;

		var zoom = button('kdar-gallery__zoom', label('zoom', 'Enlarge photo'), ZOOM);
		gallery.appendChild(zoom);
		var dialog = null;
		zoom.addEventListener('click', function () {
			if (!dialog) {
				dialog = document.createElement('dialog');
				dialog.className = 'kdar-gallery__dialog';
				dialog.setAttribute('aria-label', label('zoom', 'Enlarge photo'));
				var close = button('kdar-gallery__close', label('close', 'Close'), CLOSE);
				close.addEventListener('click', function () { dialog.close(); });
				dialog.appendChild(close);
				dialog.addEventListener('close', function () { zoom.focus(); });
				// A click on the backdrop area (the dialog itself, not the photo) closes it too.
				dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
				gallery.appendChild(dialog);
			}
			var old = dialog.querySelector('img');
			if (old) old.remove();
			var src = slides[current].querySelector('img');
			var img = document.createElement('img');
			if (src.getAttribute('srcset')) img.setAttribute('srcset', src.getAttribute('srcset'));
			img.setAttribute('sizes', '100vw');
			img.src = src.currentSrc || src.src;
			img.alt = src.alt || '';
			dialog.appendChild(img);
			dialog.showModal();
		});

		if (slides.length < 2) return;

		var rtl = function () { return getComputedStyle(track).direction === 'rtl'; };
		var prev = button('kdar-gallery__prev', label('prev', 'Previous photo'), CHEVRON);
		var next = button('kdar-gallery__next', label('next', 'Next photo'), CHEVRON);
		var thumbs = document.createElement('div');
		thumbs.className = 'kdar-gallery__thumbs';
		var thumbButtons = slides.map(function (slide, i) {
			var src = slide.querySelector('img');
			var name = label('photoOf', 'Photo %1$s of %2$s').replace('%1$s', i + 1).replace('%2$s', slides.length);
			var b = button('kdar-gallery__thumb', name, '');
			var img = document.createElement('img');
			if (src.getAttribute('srcset')) img.setAttribute('srcset', src.getAttribute('srcset'));
			img.setAttribute('sizes', '72px');
			img.loading = 'lazy';
			img.decoding = 'async';
			img.src = src.getAttribute('src');
			img.alt = '';
			b.appendChild(img);
			b.addEventListener('click', function () { go(i); });
			thumbs.appendChild(b);
			return b;
		});
		gallery.appendChild(prev);
		gallery.appendChild(next);
		gallery.appendChild(thumbs);

		function show(i) {
			current = i;
			// aria-disabled, not disabled: a disabled button would drop keyboard focus to the page (as in carousel.js).
			prev.setAttribute('aria-disabled', i === 0 ? 'true' : 'false');
			next.setAttribute('aria-disabled', i === slides.length - 1 ? 'true' : 'false');
			thumbButtons.forEach(function (b, k) {
				if (k === i) b.setAttribute('aria-current', 'true');
				else b.removeAttribute('aria-current');
			});
		}
		function go(i) {
			i = Math.max(0, Math.min(slides.length - 1, i));
			show(i);
			track.scrollTo({ left: (rtl() ? -1 : 1) * i * track.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
		}
		prev.addEventListener('click', function () { if (prev.getAttribute('aria-disabled') !== 'true') go(current - 1); });
		next.addEventListener('click', function () { if (next.getAttribute('aria-disabled') !== 'true') go(current + 1); });

		// A swipe (or the arrows' smooth scroll) settles on a photo: follow it.
		var queued = false;
		track.addEventListener('scroll', function () {
			if (queued) return;
			queued = true;
			requestAnimationFrame(function () {
				queued = false;
				var w = track.clientWidth;
				if (w) show(Math.max(0, Math.min(slides.length - 1, Math.round(Math.abs(track.scrollLeft) / w))));
			});
		}, { passive: true });

		// Arrow keys follow the reading direction: in Arabic the next photo is to the left.
		track.addEventListener('keydown', function (e) {
			if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
			e.preventDefault();
			var forward = (e.key === 'ArrowRight') !== rtl();
			go(current + (forward ? 1 : -1));
		});

		show(0);
	}

	document.querySelectorAll('.kdar-product__gallery').forEach(init);
})();
