(() => {
  'use strict';
  const key = 'forma-space-v1';
  const byId = id => shopProducts.find(product => product.id === id);
  document.querySelectorAll('img[alt]:not([alt=""])[src^="images/store-"]').forEach(image => {
    const product = shopProducts.find(item => item.image === image.getAttribute('src'));
    if (product) image.alt = productImageAlt(product);
  });
  const text = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
  const ids = value => Array.isArray(value) ? [...new Set(value.filter(id => byId(id)))].slice(0, 4) : [];
  function readSpace() {
    let value;
    try { value = JSON.parse(localStorage.getItem(key)) || {}; } catch { value = {}; }
    return {
      favorites: ids(value.favorites), comparison: ids(value.comparison), recent: ids(value.recent),
      profile: { name: text(value.profile?.name, 60), email: text(value.profile?.email, 120), city: text(value.profile?.city, 80) },
      reviews: Array.isArray(value.reviews) ? value.reviews.filter(r => r && byId(r.productId) && Number.isInteger(r.rating) && r.rating >= 1 && r.rating <= 5 && typeof r.date === 'string' && !Number.isNaN(Date.parse(r.date))).slice(0, 4).map(r => ({ productId: r.productId, rating: r.rating, title: text(r.title, 80), body: text(r.body, 1200), author: text(r.author, 60), date: r.date })) : [],
    };
  }
  let space = readSpace();
  function rememberView(id) {
    const recent = [id, ...space.recent.filter(value => value !== id)].slice(0, 4);
    try { localStorage.setItem(key, JSON.stringify({ ...space, recent })); space.recent = recent; }
    catch { /* Просмотр товара не требует доступа к хранилищу. */ }
  }
  function save(next) {
    try { localStorage.setItem(key, JSON.stringify(next)); }
    catch { notice('Не удалось сохранить изменения. Проверьте доступ к хранилищу браузера.'); return false; }
    space = next;
    render();
    return true;
  }
  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function link(label, href, className = 'text-link') {
    const node = element('a', className, label); node.href = href; return node;
  }
  function action(label, attribute, id, className = 'tool-button') {
    const node = element('button', className, label); node.type = 'button'; node.setAttribute(attribute, id); return node;
  }
  function card(product, recommendation = false) {
    const article = element('article', 'product-card'); article.dataset.productId = product.id;
    const imageLink = link('', product.page, 'product-card__image-link');
    const image = element('img', 'product-card__image'); image.src = product.image; image.alt = productImageAlt(product); image.width = 900; image.height = 675; image.loading = 'lazy'; imageLink.append(image);
    const title = element('h3', 'product-card__title'); title.append(link(product.name, product.page, 'product-title-link'));
    article.append(imageLink, element('p', 'product-card__category', product.category), title, element('p', 'product-card__description', recommendation ? product.reason : product.description), element('p', 'product-card__price', formatPrice(product.price)));
    const actions = element('div', 'product-card__actions');
    actions.append(link('Подробнее', product.page, 'button button--secondary product-card__button'), action('В корзину', 'data-add-cart', product.id, 'button product-card__button'));
    const tools = element('div', 'product-tools');
    tools.append(action('В избранное', 'data-favorite', product.id), action('Сравнить', 'data-compare', product.id));
    article.append(actions, action('Быстрый просмотр', 'data-quick-view', product.id, 'quick-view-button'), tools);
    return article;
  }
  function syncButtons() {
    for (const [name, list, add, remove] of [['favorite', space.favorites, 'В избранное', 'Сохранено'], ['compare', space.comparison, 'Сравнить', 'В сравнении']]) {
      document.querySelectorAll(`[data-${name}]`).forEach(button => {
        const product = byId(button.dataset[name]); if (!product) return;
        const selected = list.includes(product.id);
        button.setAttribute('aria-pressed', String(selected));
        button.setAttribute('aria-label', (selected ? (name === 'favorite' ? 'Убрать из избранного' : 'Убрать из сравнения') : add) + ' — ' + product.name);
        const label = button.querySelector(`[data-${name}-label]`);
        if (label) label.textContent = selected ? remove : add;
        else button.textContent = selected ? remove : add;
      });
      document.querySelectorAll(`[data-${name}-count]`).forEach(node => { node.textContent = list.length; });
    }
    document.querySelectorAll('.header-tool[href="favorites.html"]').forEach(node => node.setAttribute('aria-label', `Избранное, товаров ${space.favorites.length}`));
    document.querySelectorAll('.header-tool[href="compare.html"]').forEach(node => node.setAttribute('aria-label', `Сравнение, товаров ${space.comparison.length}`));
  }
  function renderFavorites() {
    const grid = document.getElementById('favorites-products'); if (!grid) return;
    grid.replaceChildren(...space.favorites.map(id => card(byId(id))));
    document.getElementById('favorites-empty').hidden = space.favorites.length > 0;
    document.querySelector('[data-clear-favorites]').hidden = !space.favorites.length;
  }
  function renderCompare() {
    const picker = document.getElementById('compare-picker'); if (!picker) return;
    picker.replaceChildren(...shopProducts.map(product => {
      const button = action(product.name, 'data-select-compare', product.id, 'compare-chip');
      button.setAttribute('aria-pressed', String(space.comparison.includes(product.id)));
      button.setAttribute('aria-label', (space.comparison.includes(product.id) ? 'Убрать из сравнения — ' : 'Добавить в сравнение — ') + product.name);
      return button;
    }));
    const selected = space.comparison.map(byId);
    const toggle = document.getElementById('compare-differences');
    toggle.disabled = selected.length < 2;
    const root = document.getElementById('compare-table'); root.replaceChildren();
    document.querySelector('[data-clear-comparison]').hidden = !selected.length;
    document.getElementById('compare-help').textContent = selected.length < 2 ? 'Выберите минимум два товара, чтобы сравнить различия.' : `Выбрано товаров — ${selected.length}. Таблицу можно прокручивать по горизонтали.`;
    if (!selected.length) {
      const empty = element('div', 'empty-state'); empty.append(element('h3', '', 'Что будем сравнивать?'), element('p', '', 'Добавьте товары кнопками выше или в каталоге.')); root.append(empty); return;
    }
    const wrap = element('div', 'table-wrap'); wrap.tabIndex = 0; wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', 'Сравнение выбранных товаров');
    const table = element('table', 'spec-table interactive-comparison');
    table.append(element('caption', 'spec-table__caption', 'Характеристики выбранных товаров'));
    const head = element('thead'); const heading = element('tr'); const first = element('th', 'spec-table__cell', 'Параметр'); first.scope = 'col'; heading.append(first);
    selected.forEach(product => {
      const cell = element('th', 'spec-table__cell'); cell.scope = 'col';
      const image = element('img'); image.src = product.image; image.alt = ''; image.width = 120; image.height = 90;
      cell.append(image, link(product.name, product.page), action('Убрать', 'data-select-compare', product.id, 'text-button')); heading.append(cell);
    });
    head.append(heading); table.append(head);
    const body = element('tbody');
    const rows = ['Цена', 'Категория', ...Object.keys(shopProducts[0].specs)];
    rows.forEach(label => {
      const values = selected.map(product => label === 'Цена' ? formatPrice(product.price) : label === 'Категория' ? product.category : product.specs[label]);
      const different = new Set(values).size > 1;
      if (toggle.checked && selected.length > 1 && !different) return;
      const row = element('tr', different ? 'comparison-different' : '');
      const th = element('th', 'spec-table__cell', label); th.scope = 'row'; row.append(th);
      values.forEach(value => row.append(element('td', 'spec-table__cell', value)));
      body.append(row);
    });
    table.append(body); wrap.append(table); root.append(wrap);
  }
  function renderRecent() {
    const current = document.body.dataset.currentProduct;
    const visible = space.recent.filter(id => id !== current);
    const root = document.getElementById('recent-products');
    if (root) { root.replaceChildren(...visible.map(id => card(byId(id)))); document.getElementById('recent-section').hidden = !visible.length; }
    const history = document.getElementById('account-history');
    if (history) {
      history.replaceChildren();
      if (!space.recent.length) history.append(element('p', 'muted', 'История пока пуста. Откройте любой товар в каталоге.'));
      space.recent.forEach(id => {
        const product = byId(id), item = element('div', 'history-item');
        const image = element('img'); image.src = product.image; image.alt = ''; image.width = 96; image.height = 72;
        const copy = element('div'); copy.append(link(product.name, product.page), element('p', 'muted', formatPrice(product.price)));
        item.append(image, copy, action('Посмотреть', 'data-quick-view', product.id, 'text-button')); history.append(item);
      });
      history.closest('section').querySelector('[data-clear-history]').hidden = !space.recent.length;
    }
  }
  function reviewArticle(review, editable = true) {
    const article = element('article', 'saved-review');
    const product = byId(review.productId);
    article.append(link(product.name, product.page), element('p', 'review-stars', '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating)), element('h3', '', review.title), element('p', 'review-body', review.body));
    const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(review.date));
    article.append(element('p', 'field-hint', `${review.author} · ${date} · ${review.rating} из 5`));
    if (editable) { const actions = element('div', 'form-actions'); actions.append(link('Редактировать', `review.html?product=${product.id}`), action('Удалить отзыв', 'data-remove-review', product.id, 'text-button')); article.append(actions); }
    return article;
  }
  function renderReviews() {
    const account = document.getElementById('account-reviews');
    if (account) { account.replaceChildren(...space.reviews.map(review => reviewArticle(review))); if (!space.reviews.length) account.append(element('p', 'empty-caption', 'Вы ещё не оставляли отзывов. Начните с товара, которым пользуетесь.')); }
    const product = document.getElementById('product-review');
    if (product) {
      const review = space.reviews.find(r => r.productId === document.body.dataset.currentProduct);
      product.replaceChildren();
      if (review) product.append(reviewArticle(review));
      else { const empty = element('div', 'feature-panel'); empty.append(element('p', 'muted', 'Поделитесь впечатлениями и сохраните личный отзыв об этом товаре.'), link('Открыть мастер отзыва ↗', `review.html?product=${document.body.dataset.currentProduct}`)); product.append(empty); }
    }
  }
  function renderProfile() {
    const greeting = document.getElementById('profile-greeting');
    if (greeting) {
      greeting.textContent = space.profile.name ? `Привет, ${space.profile.name}!` : 'Рады знакомству';
      document.getElementById('profile-avatar').textContent = space.profile.name ? [...space.profile.name][0].toLocaleUpperCase('ru') : 'К';
    }
  }
  function render() { renderFavorites(); renderCompare(); renderRecent(); renderReviews(); renderProfile(); syncButtons(); }
  const current = document.body.dataset.currentProduct;
  if (byId(current)) rememberView(current);
  render();

  // Быстрый просмотр использует нативный dialog с возвратом фокуса к исходной кнопке.
  const quick = element('dialog', 'quick-dialog'); quick.setAttribute('aria-labelledby', 'quick-title');
  const close = element('button', 'dialog-close', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Закрыть быстрый просмотр');
  const quickContent = element('div', 'quick-content'); quick.append(close, quickContent); document.body.append(quick);
  close.addEventListener('click', () => quick.close());
  let quickTrigger;
  quick.addEventListener('close', () => { renderRecent(); syncButtons(); if (quickTrigger?.isConnected) quickTrigger.focus(); else document.getElementById('main').focus(); });
  quick.addEventListener('click', event => { if (event.target === quick) { const rect = quick.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) quick.close(); } });
  function openQuick(id, trigger) {
    const product = byId(id); if (!product) return;
    quickTrigger = trigger;
    rememberView(id);
    const image = element('img', 'quick-image'); image.src = product.image; image.alt = productImageAlt(product); image.width = 900; image.height = 675;
    const content = element('div', 'quick-copy');
    const title = element('h2', '', product.name); title.id = 'quick-title';
    const specs = element('dl', 'quick-specs');
    Object.entries(product.specs).filter(([, value]) => value !== 'Не применимо' && !value.startsWith('Не указан')).slice(0, 4).forEach(([label, value]) => { specs.append(element('dt', '', label), element('dd', '', value)); });
    const buttons = element('div', 'form-actions'); buttons.append(action('Добавить в корзину', 'data-add-cart', id, 'button'), link('Все характеристики', product.page, 'button button--secondary'));
    const tools = element('div', 'product-tools'); tools.append(action('В избранное', 'data-favorite', id), action('Сравнить', 'data-compare', id));
    const status = element('p', 'inline-status'); status.id = 'quick-status'; status.setAttribute('role', 'status');
    content.append(element('p', 'eyebrow', product.category), title, element('p', 'muted', product.description), specs, element('p', 'product-detail__price', formatPrice(product.price)), buttons, tools, status);
    quickContent.replaceChildren(image, content); syncButtons(); quick.showModal();
  }
  document.addEventListener('click', event => {
    const favorite = event.target.closest('[data-favorite]');
    const compare = event.target.closest('[data-compare], [data-select-compare]');
    if (favorite || compare) {
      const button = favorite || compare;
      const id = favorite ? button.dataset.favorite : button.dataset.compare || button.dataset.selectCompare;
      if (!byId(id)) return;
      const property = favorite ? 'favorites' : 'comparison';
      const selected = space[property].includes(id);
      const list = selected ? space[property].filter(value => value !== id) : [...space[property], id];
      if (save({ ...space, [property]: list })) {
        notice(`${byId(id).name} ${selected ? 'убран' : 'добавлен'} ${favorite ? (selected ? 'из избранного.' : 'в избранное.') : (selected ? 'из сравнения.' : 'в сравнение.')}`);
        if (!button.isConnected) document.getElementById(favorite ? 'favorites-title' : 'compare-title')?.focus();
      }
    }
    const quickButton = event.target.closest('[data-quick-view]'); if (quickButton) openQuick(quickButton.dataset.quickView, quickButton);
    const add = event.target.closest('[data-add-cart]');
    if (add && quick.open) document.getElementById('quick-status').textContent = shoppingCart[add.dataset.addCart] ? `${byId(add.dataset.addCart).name} в корзине — ${shoppingCart[add.dataset.addCart]} шт.` : 'Добавить товар не удалось.';
    if (event.target.closest('[data-clear-favorites]') && save({ ...space, favorites: [] })) { document.getElementById('favorites-title').focus(); notice('Избранное очищено.'); }
    if (event.target.closest('[data-clear-comparison]') && save({ ...space, comparison: [] })) { document.getElementById('compare-title').focus(); notice('Сравнение очищено.'); }
    if (event.target.closest('[data-clear-history]') && save({ ...space, recent: [] })) notice('История просмотров очищена.');
    const removeReview = event.target.closest('[data-remove-review]');
    if (removeReview && save({ ...space, reviews: space.reviews.filter(review => review.productId !== removeReview.dataset.removeReview) })) { notice('Отзыв удалён.'); (document.getElementById('my-reviews')?.querySelector('h2') || document.getElementById('your-review-title'))?.focus(); }
  });
  document.getElementById('compare-differences')?.addEventListener('change', renderCompare);
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) { space = readSpace(); render(); } });
  // Имя корзины сохраняет актуальный счётчик для скринридера.
  const count = document.getElementById('cart-count');
  const updateCartLabel = () => count?.closest('a').setAttribute('aria-label', `Корзина, товаров ${count.textContent}`);
  if (count) new MutationObserver(updateCartLabel).observe(count, { childList: true, characterData: true, subtree: true });
  updateCartLabel();

  const profile = document.getElementById('profile-form');
  if (profile) {
    for (const name of ['name', 'email', 'city']) profile.elements[name].value = space.profile[name];
    profile.addEventListener('submit', event => {
      event.preventDefault();
      const name = profile.elements.name;
      name.setCustomValidity(name.value.trim().length < 2 ? 'Введите имя из двух или более символов.' : '');
      if (!profile.reportValidity()) return;
      const next = Object.fromEntries(['name', 'email', 'city'].map(field => [field, profile.elements[field].value.trim()]));
      if (save({ ...space, profile: next })) document.getElementById('profile-status').textContent = 'Профиль сохранён. Данные будут подставлены в форму заявки.';
    });
    profile.elements.name.addEventListener('input', () => profile.elements.name.setCustomValidity(''));
    document.getElementById('profile-clear').addEventListener('click', () => {
      if (save({ ...space, profile: { name: '', email: '', city: '' } })) { profile.reset(); for (const field of ['name', 'email', 'city']) profile.elements[field].value = ''; profile.elements.name.setCustomValidity(''); document.getElementById('profile-status').textContent = 'Данные профиля удалены.'; }
    });
  }
  for (const [id, value] of [['customer-name', space.profile.name], ['customer-email', space.profile.email]]) {
    const input = document.getElementById(id); if (input && !input.value) input.value = value;
  }

  const reviewForm = document.getElementById('review-form');
  if (reviewForm) {
    let step = 0;
    const titles = ['Выберите товар и оцените его', 'Расскажите о впечатлениях', 'Проверьте ваш отзыв'];
    const productInput = reviewForm.elements.productId;
    const selected = new URLSearchParams(location.search).get('product');
    if (byId(selected)) productInput.value = selected;
    function loadReview() {
      const existing = space.reviews.find(review => review.productId === productInput.value);
      reviewForm.elements.title.value = existing?.title || '';
      reviewForm.elements.body.value = existing?.body || '';
      reviewForm.elements.author.value = existing?.author || space.profile.name;
      reviewForm.querySelectorAll('[name="rating"]').forEach(radio => { radio.checked = Number(radio.value) === existing?.rating; });
      document.getElementById('review-length').textContent = reviewForm.elements.body.value.length;
    }
    loadReview(); productInput.addEventListener('change', loadReview);
    function renderPreview() {
      const draft = { productId: productInput.value, rating: Number(reviewForm.elements.rating.value), title: reviewForm.elements.title.value.trim(), body: reviewForm.elements.body.value.trim(), author: reviewForm.elements.author.value.trim() || 'Ваше имя', date: new Date().toISOString() };
      document.getElementById('review-preview').replaceChildren(reviewArticle(draft, false));
    }
    const fields = [() => [productInput, ...reviewForm.querySelectorAll('[name="rating"]')], () => [reviewForm.elements.title, reviewForm.elements.body], () => [reviewForm.elements.author]];
    function validate() {
      for (const input of fields[step]()) {
        input.setCustomValidity('');
        if (['title','body','author'].includes(input.name) && input.value.trim().length < Number(input.minLength)) input.setCustomValidity(`Введите минимум ${input.minLength} символов.`);
        if (!input.reportValidity()) return false;
      }
      return true;
    }
    function setStep(next) {
      step = next;
      reviewForm.querySelectorAll('[data-review-step]').forEach((panel, index) => { panel.hidden = index !== step; });
      document.querySelectorAll('[data-progress-step]').forEach((node, index) => { node.toggleAttribute('data-complete', index < step); if (index === step) node.setAttribute('aria-current', 'step'); else node.removeAttribute('aria-current'); });
      const title = document.getElementById('review-step-title'); title.textContent = titles[step];
      document.getElementById('review-back').hidden = step === 0;
      document.getElementById('review-next').hidden = step === 2;
      document.getElementById('review-save').hidden = step !== 2;
      if (step === 2) {
        renderPreview();
      }
      title.focus();
    }
    document.getElementById('review-next').addEventListener('click', () => { if (validate()) setStep(step + 1); });
    document.getElementById('review-back').addEventListener('click', () => setStep(step - 1));
    reviewForm.addEventListener('input', event => { if (event.target.setCustomValidity) event.target.setCustomValidity(''); document.getElementById('review-length').textContent = reviewForm.elements.body.value.length; if (step === 2) renderPreview(); });
    reviewForm.addEventListener('submit', event => {
      event.preventDefault();
      if (!validate()) return;
      if (step < 2) { setStep(step + 1); return; }
      const review = { productId: productInput.value, rating: Number(reviewForm.elements.rating.value), title: reviewForm.elements.title.value.trim(), body: reviewForm.elements.body.value.trim(), author: reviewForm.elements.author.value.trim(), date: new Date().toISOString() };
      if (save({ ...space, reviews: [review, ...space.reviews.filter(item => item.productId !== review.productId)] })) {
        reviewForm.hidden = true; const success = document.getElementById('review-saved'); success.hidden = false;
        document.getElementById('review-product-link').href = byId(review.productId).page; success.querySelector('h2').focus();
      } else document.getElementById('review-error').textContent = 'Отзыв не сохранён. Разрешите браузеру сохранять данные и попробуйте ещё раз.';
    });
  }

  const finder = document.getElementById('finder-form');
  if (finder) {
    const budget = finder.elements.budget;
    const updateBudget = () => { document.getElementById('finder-budget-value').textContent = formatPrice(Number(budget.value)); };
    updateBudget(); budget.addEventListener('input', updateBudget);
    let submitted = false;
    function recommend() {
      const matched = shopProducts.filter(product => product.tasks.includes(finder.elements.task.value));
      const affordable = matched.filter(product => product.price <= Number(budget.value)).sort((a,b) => a.price - b.price);
      document.getElementById('finder-products').replaceChildren(...affordable.map(product => card(product, true)));
      const message = affordable.length ? `Под ваш запрос подходит товаров — ${affordable.length}. Каждый товар укладывается в бюджет ${formatPrice(Number(budget.value))}.` : `Для этой задачи в каталоге нет товара до ${formatPrice(Number(budget.value))}. Ближайший вариант стоит ${formatPrice(Math.min(...matched.map(product => product.price)))}. Можно увеличить бюджет или выбрать другую задачу.`;
      document.getElementById('finder-message').textContent = message;
      document.getElementById('finder-all').hidden = false; syncButtons();
    }
    finder.addEventListener('submit', event => { event.preventDefault(); submitted = true; recommend(); document.getElementById('finder-title').focus(); });
    finder.addEventListener('input', () => { if (submitted) recommend(); });
  }
})();
