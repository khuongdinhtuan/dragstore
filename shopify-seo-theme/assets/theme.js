/**
 * Base theme JS — variant selection, cart AJAX, accessibility helpers.
 */

// Variant selector → update URL, price, availability without page reload
(function () {
  const productForm = document.querySelector('form[action="/cart/add"]');
  if (!productForm) return;

  const selects = productForm.querySelectorAll('select[name^="options"]');
  const addBtn = productForm.querySelector('[name="add"]');
  const priceEl = document.querySelector('.product__price--current');
  const comparePriceEl = document.querySelector('.product__price--compare');

  if (!selects.length) return;

  selects.forEach(sel => sel.addEventListener('change', syncVariant));

  function syncVariant() {
    const selected = Array.from(selects).map(s => s.value);
    const variant = findVariant(selected);
    if (!variant) return;

    // Update hidden input
    const idInput = productForm.querySelector('input[name="id"]');
    if (idInput) idInput.value = variant.id;

    // Update price display
    if (priceEl) priceEl.textContent = formatMoney(variant.price);
    if (comparePriceEl) {
      if (variant.compare_at_price > variant.price) {
        comparePriceEl.textContent = formatMoney(variant.compare_at_price);
        comparePriceEl.hidden = false;
      } else {
        comparePriceEl.hidden = true;
      }
    }

    // Update add-to-cart button
    if (addBtn) {
      addBtn.disabled = !variant.available;
      addBtn.textContent = variant.available
        ? addBtn.dataset.addText || 'Add to cart'
        : addBtn.dataset.soldOutText || 'Sold out';
    }

    // Update URL without reload
    const url = new URL(window.location.href);
    url.searchParams.set('variant', variant.id);
    window.history.replaceState({}, '', url.toString());
  }

  function findVariant(selectedOptions) {
    if (!window.__variants) return null;
    return window.__variants.find(v =>
      v.options.every((opt, i) => opt === selectedOptions[i])
    );
  }

  function formatMoney(cents) {
    return new Intl.NumberFormat(document.documentElement.lang || 'en', {
      style: 'currency',
      currency: window.__currency || 'USD',
      minimumFractionDigits: 2
    }).format(cents / 100);
  }
})();

// Cart count badge update after AJAX add-to-cart
(function () {
  const form = document.querySelector('form[action="/cart/add"]');
  if (!form) return;

  form.addEventListener('submit', async function (e) {
    const addBtn = form.querySelector('[name="add"]');
    if (!addBtn || addBtn.disabled) return;

    e.preventDefault();
    addBtn.disabled = true;

    try {
      const formData = new FormData(form);
      const res = await fetch('/cart/add.js', {
        method: 'POST',
        body: formData
      });

      if (!res.ok) throw new Error('Add to cart failed');

      const cartRes = await fetch('/cart.js');
      const cart = await cartRes.json();

      const badge = document.querySelector('.cart-icon__count');
      if (badge) {
        badge.textContent = cart.item_count;
        badge.hidden = cart.item_count === 0;
      }

      addBtn.textContent = addBtn.dataset.addedText || 'Added!';
      setTimeout(() => {
        addBtn.textContent = addBtn.dataset.addText || 'Add to cart';
        addBtn.disabled = false;
      }, 1500);
    } catch {
      addBtn.disabled = false;
    }
  });
})();
