import React, { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';

const byId = id => shopProducts.find(product => product.id === id);
const useSpace = () => useSyncExternalStore(shopSpace.subscribe, shopSpace.getSnapshot);

function remember(id) {
  const { recent } = shopSpace.getSnapshot();
  if (recent[0] !== id) {
    shopSpace.update({ recent: [id, ...recent.filter(item => item !== id)].slice(0, 4) });
  }
}

function toggle(key, id) {
  const product = byId(id);
  if (!product) return;
  const items = shopSpace.getSnapshot()[key];
  const removing = items.includes(id);
  const next = removing ? items.filter(item => item !== id) : [...items, id];
  if (!shopSpace.update({ [key]: next })) return;
  const list = key === 'favorites' ? ['в избранное', 'из избранного'] : ['в сравнение', 'из сравнения'];
  notice(product.name + (removing ? ' убран ' + list[1] : ' добавлен ' + list[0]) + '.');
}

function Tools({ product }) {
  const { favorites, comparison } = useSpace();
  const saved = favorites.includes(product.id);
  const compared = comparison.includes(product.id);
  return <div className="product-tools">
    <button className="tool-button" data-favorite={product.id} aria-pressed={saved}
      aria-label={(saved ? 'Убрать из избранного — ' : 'В избранное — ') + product.name}>
      {saved ? 'Сохранено' : 'В избранное'}
    </button>
    <button className="tool-button" data-compare={product.id} aria-pressed={compared}
      aria-label={(compared ? 'Убрать из сравнения — ' : 'Сравнить — ') + product.name}>
      {compared ? 'В сравнении' : 'Сравнить'}
    </button>
  </div>;
}

function Card({ product }) {
  return <article className="product-card" data-product-id={product.id}>
    <a href={product.page} className="product-card__image-link">
      <img className="product-card__image" src={product.image} alt={productImageAlt(product)} width="900" height="675" loading="lazy"/>
    </a>
    <p className="product-card__category">{product.category}</p>
    <h3 className="product-card__title"><a className="product-title-link" href={product.page}>{product.name}</a></h3>
    <p className="product-card__description">{product.description}</p>
    <p className="product-card__price">{formatPrice(product.price)}</p>
    <div className="product-card__actions">
      <a className="button button--secondary product-card__button" href={product.page}>Подробнее</a>
      <button className="button product-card__button" data-add-cart={product.id}>В корзину</button>
    </div>
    <button className="quick-view-button" data-quick-view={product.id}>Быстрый просмотр</button>
    <Tools product={product}/>
  </article>;
}

function Heading({ title, id, list, clear, message, visible }) {
  const heading = useRef(null);
  function clearList() {
    if (shopSpace.update({ [list]: [] })) {
      heading.current.focus();
      notice(message);
    }
  }
  return <div className="section__header">
    <h2 className="section__title" ref={heading} tabIndex={-1} id={id}>{title}</h2>
    {visible && <button className="text-button" onClick={clearList}
      {...{['data-clear-' + (list === 'recent' ? 'history' : list)]: ''}}>{clear}</button>}
  </div>;
}

function Favorites() {
  const { favorites } = useSpace();
  return <>
    <Heading title="Сохранённые товары" id="favorites-title" list="favorites" visible={favorites.length > 0}
      clear="Очистить избранное" message="Избранное очищено."/>
    <div id="favorites-products" className="products-grid">
      {favorites.map(id => <Card key={id} product={byId(id)}/>)}
    </div>
    {!favorites.length && <div id="favorites-empty" className="empty-state">
      <span className="empty-state__symbol" aria-hidden="true">♡</span>
      <h2>Пока ничего не сохранено</h2>
      <p>Нажмите на сердечко в карточке товара — он появится здесь.</p>
      <a className="button" href="catalog.html">Выбрать в каталоге</a>
    </div>}
  </>;
}

function ComparisonTable({ products, differences }) {
  if (!products.length) return <div className="empty-state">
    <h3>Что будем сравнивать?</h3><p>Добавьте товары кнопками выше или в каталоге.</p>
  </div>;
  const rows = ['Цена', 'Категория', ...Object.keys(shopProducts[0].specs)];
  function value(product, label) {
    if (label === 'Цена') return formatPrice(product.price);
    if (label === 'Категория') return product.category;
    return product.specs[label];
  }
  return <div className="table-wrap" tabIndex={0} role="region" aria-label="Сравнение выбранных товаров">
    <table className="spec-table interactive-comparison">
      <caption className="spec-table__caption">Характеристики выбранных товаров</caption>
      <thead><tr><th className="spec-table__cell" scope="col">Параметр</th>
        {products.map(p => <th key={p.id} className="spec-table__cell" scope="col">
          <img src={p.image} alt="" width="120" height="90"/>
          <a className="text-link" href={p.page}>{p.name}</a>
          <button className="text-button" data-select-compare={p.id}>Убрать</button>
        </th>)}
      </tr></thead>
      <tbody>{rows.map(label => {
        const values = products.map(p => value(p, label));
        const different = new Set(values).size > 1;
        if (differences && !different) return null;
        return <tr key={label} className={different ? 'comparison-different' : ''}>
          <th className="spec-table__cell" scope="row">{label}</th>
          {values.map((item, i) => <td className="spec-table__cell" key={products[i].id}>{item}</td>)}
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

function Comparison() {
  const { comparison } = useSpace();
  const [differences, setDifferences] = useState(false);
  const enough = comparison.length >= 2;
  return <>
    <Heading title="Ваш набор" id="compare-title" list="comparison" visible={comparison.length > 0}
      clear="Очистить сравнение" message="Сравнение очищено."/>
    <div id="compare-picker" className="compare-picker">{shopProducts.map(p => {
      const selected = comparison.includes(p.id);
      return <button key={p.id} className="compare-chip" data-select-compare={p.id} aria-pressed={selected}
        aria-label={(selected ? 'Убрать из сравнения — ' : 'Добавить в сравнение — ') + p.name}>{p.name}</button>;
    })}</div>
    <div className="compare-controls">
      <label className="check-label"><input id="compare-differences" type="checkbox" disabled={!enough}
        checked={differences} onChange={event => setDifferences(event.target.checked)}/> Только различия</label>
      <p id="compare-help" role="status">{enough
        ? 'Выбрано товаров — ' + comparison.length + '. Таблицу можно прокручивать по горизонтали.'
        : 'Выберите минимум два товара, чтобы сравнить различия.'}</p>
    </div>
    <div id="compare-table"><ComparisonTable products={comparison.map(byId)} differences={enough && differences}/></div>
  </>;
}

function History({ container }) {
  const { recent } = useSpace();
  const account = container.id === 'history';
  const products = recent.filter(id => id !== document.body.dataset.currentProduct).map(byId);
  useLayoutEffect(() => {
    container.hidden = !account && products.length === 0;
  }, [account, container, products.length]);
  return <>
    <Heading title={account ? 'Недавно смотрели' : 'Вы недавно смотрели'} id="recent-title" list="recent"
      visible={products.length > 0} clear="Очистить историю" message="История просмотров очищена."/>
    {account ? <div id="account-history" className="history-list">
      {!products.length && <p className="muted">История пока пуста. Откройте любой товар в каталоге.</p>}
      {products.map(p => <div key={p.id} className="history-item">
        <img src={p.image} alt="" width="96" height="72"/>
        <div><a className="text-link" href={p.page}>{p.name}</a><p className="muted">{formatPrice(p.price)}</p></div>
        <button className="text-button" data-quick-view={p.id}>Посмотреть</button>
      </div>)}
    </div> : <div id="recent-products" className="products-grid products-grid--recent">
      {products.map(p => <Card key={p.id} product={p}/>)}
    </div>}
  </>;
}

function QuickView() {
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState('');
  const dialog = useRef(null);
  const trigger = useRef(null);
  useLayoutEffect(() => {
    function handleClick(event) {
      const button = event.target.closest('[data-quick-view]');
      if (button) {
        const item = byId(button.dataset.quickView);
        if (!item) return;
        trigger.current = button;
        setStatus('');
        setProduct(item);
        remember(item.id);
      }
      const add = event.target.closest('[data-add-cart]');
      if (add && dialog.current?.open) {
        const id = add.dataset.addCart;
        setStatus(shoppingCart[id] ? byId(id).name + ' в корзине — ' + shoppingCart[id] + ' шт.' : 'Добавить товар не удалось.');
      }
    }
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);
  useLayoutEffect(() => {
    if (product) dialog.current.showModal();
  }, [product]);
  if (!product) return null;
  function close() {
    setProduct(null);
    if (trigger.current?.isConnected) trigger.current.focus();
    else document.getElementById('main')?.focus();
  }
  function backdrop(event) {
    if (event.target !== dialog.current) return;
    const rect = dialog.current.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.current.close();
  }
  const specs = Object.entries(product.specs)
    .filter(([, value]) => value !== 'Не применимо' && !value.startsWith('Не указан')).slice(0, 4);
  return <dialog ref={dialog} className="quick-dialog" aria-labelledby="quick-title" onClose={close} onClick={backdrop}>
    <button className="dialog-close" aria-label="Закрыть быстрый просмотр" onClick={() => dialog.current.close()}>×</button>
    <div className="quick-content">
      <img className="quick-image" src={product.image} alt={productImageAlt(product)} width="900" height="675"/>
      <div className="quick-copy">
        <p className="eyebrow">{product.category}</p><h2 id="quick-title">{product.name}</h2>
        <p className="muted">{product.description}</p>
        <dl className="quick-specs">{specs.map(([label, value]) =>
          <React.Fragment key={label}><dt>{label}</dt><dd>{value}</dd></React.Fragment>)}</dl>
        <p className="product-detail__price">{formatPrice(product.price)}</p>
        <div className="form-actions">
          <button className="button" data-add-cart={product.id}>Добавить в корзину</button>
          <a className="button button--secondary" href={product.page}>Все характеристики</a>
        </div>
        <Tools product={product}/>
        <p className="inline-status" id="quick-status" role="status">{status}</p>
      </div>
    </div>
  </dialog>;
}

export function mountShopping() {
  const current = document.body.dataset.currentProduct;
  if (byId(current)) remember(current);
  const components = { favorites: Favorites, compare: Comparison, history: History, recent: History, quick: QuickView };
  document.querySelectorAll('[data-react-shop]').forEach(container => {
    const Component = components[container.dataset.reactShop];
    createRoot(container).render(<Component container={container}/>);
  });
  // Кнопки каталога и подбора находятся за пределами React.
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-favorite], [data-compare], [data-select-compare]');
    if (!button) return;
    const { favorite, compare, selectCompare } = button.dataset;
    toggle(favorite ? 'favorites' : 'comparison', favorite || compare || selectCompare);
    if (!button.isConnected) document.getElementById(favorite ? 'favorites-title' : 'compare-title')?.focus();
  });
}
