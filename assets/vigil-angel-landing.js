/* Vigil Angel landing: recipient suggestion, gift message, add to cart with message. */
(() => {
  if (customElements.get('vigil-angel-landing')) return;

  const STORE_KEY = 'helios:vigil-angel:message';

  class VigilAngelLanding extends HTMLElement {
    connectedCallback() {
      this.messageKey = this.dataset.messageKey || 'Lời nhắn';
      this.message = this.querySelector('[data-val-message]');
      this.count = this.querySelector('[data-val-count]');
      this.hint = this.querySelector('[data-val-hint]');

      this.setupMessage();
      this.setupRecipients();
      this.setupForms();
      this.setupPickup();
    }

    setupMessage() {
      if (!this.message) return;
      try {
        const saved = sessionStorage.getItem(STORE_KEY);
        if (saved) this.message.value = saved;
      } catch (e) { /* storage unavailable */ }

      const update = () => {
        if (this.count) this.count.textContent = String(this.message.value.length);
        try { sessionStorage.setItem(STORE_KEY, this.message.value); } catch (e) { /* ignore */ }
      };
      this.message.addEventListener('input', update);
      update();

      this.querySelectorAll('[data-val-sample]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const max = Number(this.message.getAttribute('maxlength')) || 250;
          this.message.value = btn.dataset.valSample.slice(0, max);
          update();
          this.message.focus();
        });
      });
    }

    setupRecipients() {
      const chips = this.querySelectorAll('[data-val-recipient]');
      chips.forEach((chip) => {
        chip.addEventListener('click', () => {
          const pressed = chip.getAttribute('aria-pressed') === 'true';
          chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
          this.querySelectorAll('.val-card.is-suggested').forEach((c) => c.classList.remove('is-suggested'));
          if (this.hint) this.hint.textContent = '';
          if (pressed) return;

          chip.setAttribute('aria-pressed', 'true');
          if (this.hint) this.hint.textContent = chip.dataset.hint || '';
          const card = this.querySelector(`[data-val-card="${chip.dataset.valRecipient}"]`);
          if (!card) return;
          card.classList.add('is-suggested');
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          // Leave the message step in view on large screens; scroll only when the card is off-screen.
          const r = card.getBoundingClientRect();
          if (r.top > window.innerHeight || r.bottom < 0) {
            card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
          }
        });
      });
    }

    setupForms() {
      this.querySelectorAll('[data-val-form]').forEach((form) => {
        form.addEventListener('submit', (evt) => {
          evt.preventDefault();
          this.addToCart(form);
        });
      });
    }

    async addToCart(form) {
      const button = form.querySelector('button[type="submit"]');
      const status = form.querySelector('[data-val-status]');
      const idInput = form.querySelector('[name="id"]');
      if (!button || !idInput || button.disabled) return;

      const label = button.textContent;
      button.disabled = true;
      button.textContent = this.dataset.textAdding || '…';
      if (status) status.textContent = '';

      const item = { id: Number(idInput.value), quantity: 1 };
      const note = this.message ? this.message.value.trim() : '';
      if (note) item.properties = { [this.messageKey]: note };

      const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
      try {
        const res = await fetch(root + 'cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items: [item] })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.description || data.message || '');

        button.textContent = this.dataset.textAdded || label;
        await this.refreshCart();
        setTimeout(() => { button.textContent = label; button.disabled = false; }, 2200);
      } catch (err) {
        button.textContent = label;
        button.disabled = false;
        if (status) status.textContent = err.message || this.dataset.textError || '';
      }
    }

    async refreshCart() {
      const root = (window.Shopify && window.Shopify.routes && window.Shopify.routes.root) || '/';
      try {
        const cart = await (await fetch(root + 'cart.js', { headers: { Accept: 'application/json' } })).json();
        if (typeof window.updateCartItemCounts === 'function') window.updateCartItemCounts(cart.item_count);
        if (typeof window.updateCartDrawer === 'function') await window.updateCartDrawer();
      } catch (e) { /* theme helpers are optional */ }
      document.dispatchEvent(new CustomEvent('theme:cartchanged', { bubbles: true }));
      document.dispatchEvent(new CustomEvent('cart:updated', { bubbles: true }));

      if (typeof window.openCartDrawer === 'function' && document.querySelector('.cart-drawer')) {
        window.openCartDrawer();
      } else if (this.dataset.cartUrl) {
        window.location.href = this.dataset.cartUrl;
      }
    }

    setupPickup() {
      const pickup = this.querySelector('[data-val-pickup]');
      const raw = this.dataset.pickupDate;
      if (!pickup || !/^\d{4}-\d{2}-\d{2}$/.test(raw || '')) return;
      const [y, m, d] = raw.split('-').map(Number);
      const from = new Date(y, m - 1, d); // local midnight
      if (new Date() >= from) pickup.classList.add('is-first');
    }
  }

  customElements.define('vigil-angel-landing', VigilAngelLanding);
})();
