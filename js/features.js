const shopSpace = (() => {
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
  const listeners = new Set();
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
        if (button.closest('[data-react-shop]')) return;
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
  function render() {
    renderReviews();
    renderProfile();
    syncButtons();
    listeners.forEach(listener => listener());
  }
  render();

  document.addEventListener('click', event => {
    const removeReview = event.target.closest('[data-remove-review]');
    if (removeReview && save({ ...space, reviews: space.reviews.filter(review => review.productId !== removeReview.dataset.removeReview) })) { notice('Отзыв удалён.'); (document.getElementById('my-reviews')?.querySelector('h2') || document.getElementById('your-review-title'))?.focus(); }
  });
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

  return {
    getSnapshot: () => space,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update: changes => save({ ...space, ...changes }),
  };
})();
