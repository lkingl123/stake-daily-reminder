(function () {
  function findClaimCandidates() {
    const textSelectors = ['claim', 'daily bonus', 'daily reward', 'collect', 'get reward'];
    const candidates = [];
    const allButtons = Array.from(document.querySelectorAll('button, a, div[role="button"]'));
    for (const el of allButtons) {
      const text = (el.innerText || el.textContent || '').trim().toLowerCase();
      if (!text) continue;
      for (const t of textSelectors) {
        if (text.includes(t)) {
          candidates.push(el);
          break;
        }
      }
    }
    return candidates;
  }

  function highlight(el) {
    el.style.outline = '3px dashed #FF6A00';
  }

  function unhighlightAll(list) {
    for (const el of list) {
      el.style.outline = '';
    }
  }

  function showShortTimer() {
    const overlay = document.createElement('div');
    overlay.id = '__stake_reminder_timer';
    overlay.style.position = 'fixed';
    overlay.style.top = '12px';
    overlay.style.right = '12px';
    overlay.style.background = '#111';
    overlay.style.color = '#fff';
    overlay.style.padding = '10px 14px';
    overlay.style.borderRadius = '10px';
    overlay.style.zIndex = 9999999;
    overlay.style.boxShadow = '0 6px 18px rgba(0,0,0,0.4)';
    overlay.style.fontSize = '14px';
    overlay.textContent = 'Detecting claim… 10s';

    document.body.appendChild(overlay);

    let t = 10;
    const iv = setInterval(() => {
      t -= 1;
      overlay.textContent = `Detecting claim… ${t}s`;
      if (t <= 0) {
        clearInterval(iv);
        overlay.remove();
      }
    }, 1000);
  }

  let candidates = findClaimCandidates();
  if (candidates.length) {
    candidates.forEach(highlight);

    const hint = document.createElement('div');
    hint.id = '__stake_reminder_hint';
    hint.style.position = 'fixed';
    hint.style.bottom = '16px';
    hint.style.right = '16px';
    hint.style.background = '#FF6A00';
    hint.style.color = '#fff';
    hint.style.padding = '8px 12px';
    hint.style.borderRadius = '8px';
    hint.style.zIndex = 999999;
    hint.style.boxShadow = '0 6px 18px rgba(0,0,0,0.2)';
    hint.textContent = 'Reminder: click the daily bonus to claim. Extension will detect your click.';
    document.body.appendChild(hint);

    candidates.forEach((el) => {
      const handler = () => {
        showShortTimer();
        chrome.runtime.sendMessage({ type: "mark-claimed" });
        unhighlightAll(candidates);
        const h = document.getElementById('__stake_reminder_hint');
        if (h) h.remove();
        el.removeEventListener('click', handler);
      };
      el.addEventListener('click', handler);
    });
  }
})();
