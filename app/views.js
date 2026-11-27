// Black Friday Radar — HTML for every page, built from the deal data in data.js.
// Every value that comes from the data is escaped before it goes into the page,
// so a deal title or source can never break the markup.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;
const day = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
const verdictClass = (v) => `verdict verdict-${v.toLowerCase().replace(/ /g, '-')}`;

export function verdictBadge(d) {
  return `<span class="${verdictClass(d.verdict)}" title="${escape(d.evidence)}">${escape(d.verdict)}</span>`;
}

export function dealCard(d) {
  return `<article class="card">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">−${percentOff(d)}%</span></p>
  <p class="save">You save ${usd(saved(d))}</p>
  <p>${verdictBadge(d)}</p>
  <p class="checked">Checked ${day(d.checked)}</p>
  <p class="actions"><a class="btn" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a> <a href="#/deal/${encodeURIComponent(d.id)}">Details</a></p>
</article>`;
}

export function rows(shown) {
  if (shown.length === 0) {
    return '<p class="empty">No deal matches those filters. Try clearing the search or lowering the minimum discount.</p>';
  }
  return `<div class="grid">${shown.map(dealCard).join('')}</div>`;
}

export function listPage(deals, state, counts) {
  const categories = [...new Set(deals.map((d) => d.category))].sort();
  const stores = [...new Set(deals.map((d) => d.store))].sort();
  const best = deals.reduce((a, b) => (percentOff(a) >= percentOff(b) ? a : b));
  const newLows = deals.filter((d) => d.verdict === 'NEW LOW').length;
  const totalSaved = deals.reduce((sum, d) => sum + saved(d), 0);
  return `<section class="hero">
  <h1>Black Friday Radar</h1>
  <p class="tagline">36 real Black Friday and Cyber Monday deals, each found and price-checked by hand on 27 November 2026 — with an honest verdict on whether it is really a deal.</p>
  <ul class="stats">
    <li><strong>${deals.length}</strong> deals checked</li>
    <li><strong>${newLows}</strong> new lows</li>
    <li><strong>−${percentOff(best)}%</strong> deepest cut</li>
    <li><strong>${usd(totalSaved)}</strong> total savings</li>
  </ul>
  <p class="method">How a deal earns its badge: <strong>NEW LOW</strong> — the source reports the lowest price it has seen. <strong>STRONG</strong> — a deep cut on a current model against the store’s own list price. <strong>ROUTINE</strong> — a small or recurring cut. Prices move fast on Black Friday, so always confirm the price at the store before you buy.</p>
</section>
<section class="controls" aria-label="Search and filter deals">
  <label>Search <input id="q" type="search" placeholder="Try “AirPods”, “TV”, “Dyson”…" value="${escape(state.q)}"></label>
  <label>Category <select id="cat"><option value="">All categories</option>${categories
    .map((c) => `<option${c === state.cat ? ' selected' : ''}>${escape(c)}</option>`)
    .join('')}</select></label>
  <label>Store <select id="store"><option value="">All stores</option>${stores
    .map((s) => `<option${s === state.store ? ' selected' : ''}>${escape(s)}</option>`)
    .join('')}</select></label>
  <label>Min. discount <select id="minoff"><option value="0">Any discount</option>${[20, 30, 40, 50, 60]
    .map((n) => `<option value="${n}"${state.minoff === n ? ' selected' : ''}>${n}% off or more</option>`)
    .join('')}</select></label>
  <label>Sort <select id="sort">
    <option value="discount"${state.sort === 'discount' ? ' selected' : ''}>Biggest discount</option>
    <option value="saving"${state.sort === 'saving' ? ' selected' : ''}>Biggest saving ($)</option>
    <option value="price"${state.sort === 'price' ? ' selected' : ''}>Lowest price</option>
    <option value="verdict"${state.sort === 'verdict' ? ' selected' : ''}>Best verdict first</option>
  </select></label>
</section>
<p class="count" id="count">${counts.shown} of ${counts.total} deals</p>
<div id="results">${rows(counts.shownList)}</div>`;
}

export function dealPage(d, siblings) {
  const cross =
    d.alsoAt && d.alsoAt.length
      ? `<h2>Same product elsewhere</h2><ul>${d.alsoAt
          .map((a) => `<li>${escape(a.store)} — <strong>${usd(a.price)}</strong>${a.price < d.price ? ' (cheaper)' : a.price > d.price ? ' (more)' : ' (same price)'}</li>`)
          .join('')}</ul>`
      : `<h2>Same product elsewhere</h2><p>No other store price was verified for this product today.</p>`;
  const related = siblings
    .filter((s) => s.id !== d.id)
    .slice(0, 3)
    .map((s) => `<li><a href="#/deal/${encodeURIComponent(s.id)}">${escape(s.title)}</a> — ${escape(s.store)}, ${usd(s.price)} (${percentOff(s)}% off)</li>`)
    .join('');
  return `<p><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
  <h1>${escape(d.title)}</h1>
  <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">−${percentOff(d)}%</span></p>
  <p class="save">You save ${usd(saved(d))} off the usual price of ${usd(d.was)}.</p>
  <p>${verdictBadge(d)}</p>
  <h2>Why this verdict</h2>
  <p>${escape(d.evidence)}</p>
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Checked</dt><dd>${day(d.checked)}</dd>
    <dt>Price read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  ${cross}
  <p><a class="btn" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a></p>
  <p class="note">Prices change during Black Friday week and stock runs out. The link opens the store’s search for this product — confirm the price at checkout before you buy.</p>
</article>
<h2>More in ${escape(d.category)}</h2>
<ul class="related">${related}</ul>`;
}

export function missingPage() {
  return `<h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
