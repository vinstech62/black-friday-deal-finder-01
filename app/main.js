// Black Friday Radar — the app. Hash routes, no build step, no network: the deals
// live in data.js and the page is rendered from them.
//
//   #/            the deal list, with search, filters and sorting
//   #/deal/<id>   one deal, with its verdict, evidence and cross-store prices
//
// Filtering and sorting run in the browser over the same data the list shows, so
// the count line always matches the cards on screen. window.__shotReady is false
// while a page renders and true once it is on screen, so a screenshot script
// knows when to capture.

import { deals } from './data.js';
import { dealPage, listPage, missingPage, rows } from './views.js';

const app = document.getElementById('app');

const VERDICT_RANK = { 'NEW LOW': 0, STRONG: 1, ROUTINE: 2, INFLATED: 3 };
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);

function readState() {
  const params = new URLSearchParams(location.hash.split('?')[1] ?? '');
  return {
    q: params.get('q') ?? '',
    cat: params.get('cat') ?? '',
    store: params.get('store') ?? '',
    minoff: Number(params.get('minoff') ?? 0),
    sort: params.get('sort') ?? 'discount',
  };
}

export function applyFilters(all, state) {
  const q = state.q.trim().toLowerCase();
  let shown = all.filter(
    (d) =>
      (q === '' || `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) &&
      (state.cat === '' || d.category === state.cat) &&
      (state.store === '' || d.store === state.store) &&
      percentOff(d) >= state.minoff,
  );
  const by = {
    discount: (a, b) => percentOff(b) - percentOff(a) || a.price - b.price,
    saving: (a, b) => b.was - b.price - (a.was - a.price),
    price: (a, b) => a.price - b.price,
    verdict: (a, b) => VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || percentOff(b) - percentOff(a),
  };
  return [...shown].sort(by[state.sort] ?? by.discount);
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.cat) params.set('cat', state.cat);
  if (state.store) params.set('store', state.store);
  if (state.minoff) params.set('minoff', String(state.minoff));
  if (state.sort !== 'discount') params.set('sort', state.sort);
  const query = params.toString();
  history.replaceState(null, '', `#/${query ? `?${query}` : ''}`);
}

function bindControls(state) {
  const update = () => {
    state.q = document.getElementById('q').value;
    state.cat = document.getElementById('cat').value;
    state.store = document.getElementById('store').value;
    state.minoff = Number(document.getElementById('minoff').value);
    state.sort = document.getElementById('sort').value;
    const shown = applyFilters(deals, state);
    document.getElementById('results').innerHTML = rows(shown);
    document.getElementById('count').textContent = `${shown.length} of ${deals.length} deals`;
    writeState(state);
  };
  for (const id of ['q', 'cat', 'store', 'minoff', 'sort']) {
    const el = document.getElementById(id);
    el.addEventListener(id === 'q' ? 'input' : 'change', update);
  }
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : 'Not found'} | Black Friday Radar`;
    if (found) {
      const siblings = deals.filter((d) => d.category === found.category);
      app.innerHTML = dealPage(found, siblings);
    } else {
      app.innerHTML = missingPage();
    }
  } else {
    const state = readState();
    const shown = applyFilters(deals, state);
    document.title = 'Black Friday Radar — real Black Friday deals, checked today';
    app.innerHTML = listPage(deals, state, { shown: shown.length, total: deals.length, shownList: shown });
    bindControls(state);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
