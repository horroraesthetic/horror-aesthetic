(() => {
  const base = '/horror-aesthetic/';
  const origin = 'https://horroraesthetic.github.io';
  const stylesheet = base + 'journeys.css?v=1';
  if (!document.querySelector('link[href$="journeys.css?v=1"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = stylesheet;
    document.head.append(link);
  }

  function localUrl(value) {
    if (!value) return null;
    const url = new URL(value, location.href);
    if (![location.origin, origin].includes(url.origin) || !url.pathname.startsWith(base)) return null;
    url.searchParams.delete('from');
    return new URL(url.pathname + url.search + url.hash, origin);
  }

  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-ha-share]');
    if (!trigger) return;
    const url = localUrl(trigger.dataset.haShare);
    if (!url) return;
    event.preventDefault();
    const root = document.documentElement;
    const t = (ru, en) => (root.dataset.l || root.lang).startsWith('ru') ? ru : en;
    const title = trigger.dataset.shareTitle || document.querySelector('h1')?.innerText.trim() || 'HORROR AESTHETIC';
    const source = localUrl(trigger.dataset.shareImage);
    const triggerIsHidden = !trigger.getClientRects().length;
    const dialog = document.createElement('dialog');
    dialog.className = 'ha-share-dialog';
    dialog.setAttribute('aria-labelledby', 'ha-share-title');
    dialog.innerHTML = '<header><h2 id="ha-share-title"></h2><button class="ha-share-close" type="button">×</button></header>' +
      '<div class="ha-share-preview"><strong></strong><small>HORROR AESTHETIC</small></div>' +
      '<div class="ha-share-actions"><button type="button" class="ha-share-copy"></button><button type="button" class="ha-share-send"></button></div>' +
      '<input class="ha-share-url" type="url" readonly hidden><p role="status"></p>';
    dialog.querySelector('h2').textContent = t('Поделиться', 'Share');
    dialog.querySelector('strong').textContent = title;
    const imageLabel = dialog.querySelector('.ha-share-preview');
    if (source) {
      const image = new Image(48, 65);
      image.alt = '';
      image.src = source.pathname + source.search;
      image.addEventListener('error', () => image.remove(), {once: true});
      imageLabel.prepend(image);
    }

    const close = dialog.querySelector('.ha-share-close');
    const copy = dialog.querySelector('.ha-share-copy');
    const send = dialog.querySelector('.ha-share-send');
    const input = dialog.querySelector('input');
    const status = dialog.querySelector('[role="status"]');
    const native = window.HAShareNative;
    close.setAttribute('aria-label', t('Закрыть', 'Close'));
    copy.textContent = t('Скопировать ссылку', 'Copy link');
    send.textContent = t('Отправить', 'Send');
    send.hidden = !native && !navigator.share;
    input.value = url.href;
    input.setAttribute('aria-label', t('Ссылка для отправки', 'Link to share'));
    function selectLink() {
      input.hidden = false;
      input.focus();
      input.select();
      status.textContent = t('Скопируйте выделенную ссылку.', 'Copy the selected link.');
    }
    if (native) native.onmessage = selectLink;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url.href);
        status.textContent = t('Ссылка скопирована.', 'Link copied.');
      } catch {
        selectLink();
      }
    });
    send.addEventListener('click', async () => {
      try {
        if (native) native.postMessage(JSON.stringify({title, url: url.href}));
        else await navigator.share({title, url: url.href});
      } catch (error) {
        if (error.name !== 'AbortError') selectLink();
      }
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (native) native.onmessage = null;
      dialog.remove();
      const opener = triggerIsHidden ? document.querySelector('.ha-route-open') : trigger;
      opener?.focus({preventScroll: true});
    });
    document.body.append(dialog);
    dialog.showModal();
    copy.focus();
  });
})();
