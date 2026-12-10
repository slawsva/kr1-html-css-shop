import { mountShopping } from './shopping.jsx';
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';

const catalog = shopProducts;
const tools = ['Комплект', 'План накоплений', 'Словарь', 'Чек-лист'];
const headings = ['Соберите рабочий комплект', 'Рассчитайте срок покупки', 'Разберитесь в характеристиках', 'Подготовьте рабочее место'];
const photos = ['forma-workspace.jpg', 'store-tablet.jpg', 'store-headphones.jpg', 'store-keyboard.jpg'];

function Bundle() {
  const [selected, setSelected] = useState([]);
  const [status, setStatus] = useState('');
  function toggle(id) {
    setStatus('');
    setSelected(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]);
  }
  function add() {
    const next = readCart();
    if (selected.some(id => next[id] >= 99)) {
      setStatus('В корзине уже есть 99 единиц одной из моделей. Измените комплект.');
      return;
    }
    selected.forEach(id => { next[id] = (next[id] || 0) + 1; });
    if (saveCart(next)) setStatus('Комплект добавлен в корзину.');
    else setStatus('Не удалось сохранить корзину.');
  }
  const total = catalog.filter(p => selected.includes(p.id)).reduce((sum,p) => sum + p.price, 0);
  return <><p>Отметьте устройства, которые хотите купить вместе.</p><div className="kit-list">{catalog.map(p =>
    <label key={p.id}><input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggle(p.id)}/><img src={p.image} alt="" width="50" height="38"/><strong>{p.name}</strong><span>{formatPrice(p.price)}</span></label>
  )}</div><div className="total-line">Стоимость комплекта <strong>{formatPrice(total)}</strong></div><button className="button" disabled={!selected.length} onClick={add}>Добавить комплект в корзину</button><p role="status">{status} {status.startsWith('Комплект добавлен') && <a href="cart.html">Открыть корзину</a>}</p></>;
}

function Savings() {
  const [id, setId] = useState(catalog[0].id);
  const [saved, setSaved] = useState('0');
  const [monthly, setMonthly] = useState('5000');
  const product = catalog.find(p => p.id === id);
  const left = Math.max(0, product.price - Number(saved));
  const valid = saved !== '' && Number(saved) >= 0 && monthly !== '' && Number(monthly) > 0;
  return <><p>Выберите устройство и укажите, сколько можете откладывать каждый месяц.</p><label>Цель<select value={id} onChange={e => setId(e.target.value)}>{catalog.map(p => <option value={p.id} key={p.id}>{p.name} · {formatPrice(p.price)}</option>)}</select></label>
  <div className="money-fields"><label>Уже накоплено, ₽<input type="number" min="0" value={saved} onChange={e => setSaved(e.target.value)}/></label><label>В месяц, ₽<input type="number" min="1" value={monthly} onChange={e => setMonthly(e.target.value)}/></label></div>
  <output className="calc-result">{valid ? (left ? <>Осталось {formatPrice(left)}<strong>{Math.ceil(left / Number(monthly))} мес.</strong></> : 'Сумма на покупку уже собрана.') : 'Введите сумму накоплений и положительный ежемесячный взнос.'}</output></>;
}

const terms = [
  ['SSD', 'Твердотельный накопитель. На нём хранятся программы, документы и другие файлы.'],
  ['Оперативная память (RAM)', 'Временная память для открытых программ. Больший объём помогает работать с несколькими приложениями одновременно.'],
  ['Bluetooth', 'Беспроводное соединение на небольшом расстоянии, например между ноутбуком и наушниками.'],
  ['USB-C', 'Форма симметричного разъёма. Поддержка зарядки, передачи данных и видео зависит от устройства и кабеля.'],
  ['Активное шумоподавление (ANC)', 'Микрофоны улавливают внешний шум, а наушники создают сигнал, который частично его компенсирует.'],
  ['Диагональ экрана', 'Расстояние между противоположными углами дисплея. Один дюйм равен 2,54 см.'],
  ['Механические переключатели', 'Отдельный механизм под каждой клавишей. Тип переключателя влияет на усилие нажатия и звук.']
];
function Glossary() {
  const [query, setQuery] = useState('');
  const found = terms.filter(entry => entry.join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <><label>Поиск по терминам<input type="search" placeholder="Например, SSD или шум" value={query} onChange={e => setQuery(e.target.value)}/></label><div className="term-list">{found.map(([term, definition]) => <details key={term}><summary>{term}</summary><p>{definition}</p></details>)}</div>{!found.length && <p role="status">Совпадений нет. <button className="text-button" onClick={() => setQuery('')}>Показать все термины</button></p>}</>;
}

const tasks = ['Измерить свободное место на столе', 'Проверить порты и кабели для подключения', 'Выбрать удобное положение экрана', 'Проверить освещение и блики', 'Оставить место для мыши и клавиатуры'];
function Checklist() {
  const [done, setDone] = useState(() => {
    try {
      const value = JSON.parse(localStorage.getItem('kontur-desk-list'));
      return Array.isArray(value) ? tasks.filter(item => value.includes(item)) : [];
    } catch { return []; }
  });
  const [error,setError] = useState('');
  function update(next) {
    setDone(next);
    try { localStorage.setItem('kontur-desk-list', JSON.stringify(next)); setError(''); }
    catch { setError('В этом браузере прогресс сохранится только до закрытия страницы.'); }
  }
  return <><p>Отмечайте пункты по мере подготовки рабочего места.</p><progress aria-label="Готовность рабочего места" value={done.length} max={tasks.length}/><p role="status">{done.length === tasks.length ? 'Рабочее место готово' : 'Готово'} · {done.length} из {tasks.length}</p><div className="desk-tasks">{tasks.map(item => <label key={item}><input type="checkbox" checked={done.includes(item)} onChange={() => update(done.includes(item) ? done.filter(t => t !== item) : [...done,item])}/>{item}</label>)}</div><button className="text-button" disabled={!done.length} onClick={() => update([])}>Сбросить отметки</button><p role="status">{error}</p></>;
}

function Studio({ initial }) {
  const [active, setActive] = useState(initial);
  return <><div className="studio-nav" role="group" aria-label="Инструменты магазина">{tools.map((name,i) => <button key={name} onClick={() => setActive(i)} aria-pressed={i===active}>{name}</button>)}</div>
  <div className="studio-layout"><div className="studio-photo"><img loading="lazy" src={'images/'+photos[active]} alt=""/></div><div className="studio-panel"><h3>{headings[active]}</h3>{[Bundle,Savings,Glossary,Checklist].map((Panel,i) => <div key={i} hidden={i!==active}><Panel/></div>)}</div></div></>;
}

const mount = document.getElementById('studio-root');
if (mount) createRoot(mount).render(<Studio initial={Number(mount.dataset.initial) || 0}/>);

mountShopping();
