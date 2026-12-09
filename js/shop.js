const shopProducts = [
  { id: 'studybook', name: 'StudyBook 14', price: 59990, category: 'Ноутбуки', page: 'product.html' },
  { id: 'notetab', name: 'NoteTab 11', price: 34990, category: 'Планшеты', page: 'product-notetab.html' },
  { id: 'focussound', name: 'FocusSound', price: 8990, category: 'Аксессуары', page: 'product-focussound.html' },
  { id: 'codekeys', name: 'CodeKeys', price: 6490, category: 'Аксессуары', page: 'product-codekeys.html' },
];
const cartKey = 'shopproject-cart-v1';
function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey));
    return Object.fromEntries(shopProducts.map(product => [product.id,
      Number.isInteger(saved?.[product.id]) && saved[product.id] > 0 ? Math.min(saved[product.id], 99) : 0]));
  } catch { return {}; }
}
let shoppingCart = readCart();
const shopNotice = document.getElementById('shop-notice');
function notice(message) { shopNotice.textContent = message; }

function renderCart() {
  const panel = document.getElementById('cart-items');
  const count = shopProducts.reduce((sum, product) => sum + (shoppingCart[product.id] || 0), 0);
  document.getElementById('cart-count').textContent = count;
  if (!panel) return;
  panel.replaceChildren();
  let total = 0;
  for (const product of shopProducts) {
    const quantity = shoppingCart[product.id] || 0;
    if (!quantity) continue;
    total += quantity * product.price;
    const row = document.createElement('li');
    const title = document.createElement('a');
    title.href = product.page;
    title.textContent = product.name;
    const amount = document.createElement('span');
    amount.textContent = formatPrice(product.price * quantity);
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '1';
    input.max = '99';
    input.value = quantity;
    input.dataset.cartQuantity = product.id;
    input.setAttribute('aria-label', 'Количество ' + product.name);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'button button--secondary';
    remove.dataset.removeCart = product.id;
    remove.textContent = 'Удалить';
    remove.setAttribute('aria-label', 'Удалить ' + product.name);
    row.append(title, input, amount, remove);
    panel.append(row);
  }
  document.getElementById('cart-empty').hidden = count > 0;
  document.getElementById('cart-total').textContent = formatPrice(total);
}
function saveCart(next) {
  try {
    localStorage.setItem(cartKey, JSON.stringify(next));
    shoppingCart = next;
    renderCart();
    return true;
  } catch {
    notice('Не удалось сохранить корзину. Проверьте доступ к хранилищу браузера.');
    return false;
  }
}
document.addEventListener('click', event => {
  const add = event.target.closest('[data-add-cart]');
  if (add) {
    const id = add.dataset.addCart;
    const product = shopProducts.find(item => item.id === id);
    if (!product) return;
    if ((shoppingCart[id] || 0) >= 99) { notice('Максимум 99 единиц одного товара.'); return; }
    if (saveCart({ ...shoppingCart, [id]: (shoppingCart[id] || 0) + 1 })) notice(product.name + ' добавлен в корзину.');
  }
  const remove = event.target.closest('[data-remove-cart]');
  if (remove && saveCart({ ...shoppingCart, [remove.dataset.removeCart]: 0 })) {
    document.getElementById('cart-heading').focus();
    notice('Товар удалён из корзины.');
  }
});
document.addEventListener('change', event => {
  const input = event.target.closest('[data-cart-quantity]');
  if (!input) return;
  if (!input.checkValidity() || !Number.isInteger(Number(input.value))) {
    input.reportValidity();
    return;
  }
  const id = input.dataset.cartQuantity;
  if (saveCart({ ...shoppingCart, [id]: Number(input.value) })) {
    document.querySelector('[data-cart-quantity="' + id + '"]').focus();
  }
});
window.addEventListener('storage', event => {
  if (event.key === cartKey) { shoppingCart = readCart(); renderCart(); }
});
renderCart();

const catalogForm = document.getElementById('catalog-tools');
if (catalogForm) {
  const grid = document.getElementById('catalog-grid');
  const cards = [...grid.querySelectorAll('.product-card')];
  const initialCategory = new URLSearchParams(location.search).get('category');
  const categorySelect = catalogForm.elements.category;
  if ([...categorySelect.options].some(option => option.value === initialCategory)) {
    categorySelect.value = initialCategory;
  }
  function updateCatalog() {
    const { query, category, minimum, maximum, sort } = catalogForm.elements;
    const low = minimum.value === '' ? 0 : Number(minimum.value);
    const high = maximum.value === '' ? Infinity : Number(maximum.value);
    const invalid = low > high;
    document.getElementById('filter-error').hidden = !invalid;
    const term = query.value.trim().toLocaleLowerCase('ru');
    const ordered = cards.map(card => ({
      card, product: shopProducts.find(product => product.id === card.dataset.productId),
    }));
    if (sort.value === 'price-asc') ordered.sort((a,b) => a.product.price - b.product.price);
    if (sort.value === 'price-desc') ordered.sort((a,b) => b.product.price - a.product.price);
    if (sort.value === 'name') ordered.sort((a,b) => a.product.name.localeCompare(b.product.name, 'ru'));
    let count = 0;
    for (const { card, product } of ordered) {
      const shown = !invalid && (!category.value || category.value === product.category)
        && product.price >= low && product.price <= high && card.textContent.toLocaleLowerCase('ru').includes(term);
      card.hidden = !shown;
      count += shown ? 1 : 0;
      grid.append(card);
    }
    document.getElementById('catalog-count').textContent = 'Найдено товаров: ' + count;
    document.getElementById('catalog-empty').hidden = count > 0;
  }
  catalogForm.addEventListener('input', updateCatalog);
  catalogForm.addEventListener('submit', event => { event.preventDefault(); updateCatalog(); });
  catalogForm.addEventListener('reset', () => setTimeout(updateCatalog, 0));
  updateCatalog();
}
