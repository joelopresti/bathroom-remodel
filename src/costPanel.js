// Cost estimate panel. Loaded only in dev (see main.js), so no pricing ships to production.
import { estimate, REGIONS } from './cost.js';

/** Wires up the cost panel; returns renderCost() to call whenever the remodel options change. */
export function initCostPanel(state, params) {
  document.getElementById('cost').innerHTML = `
    <h2>Estimated remodel cost</h2>
    <div class="total" id="costTotal"></div>
    <div class="sub">For the options selected in Remodel finishes</div>
    <label>Pricing</label><select id="o-region"></select>
    <div id="costItems"></div>
    <div class="fine">Richmond / Chesterfield prices, sourced Dec 2026 from local installers, cost guides and Home Depot listings (sources in <code>src/cost.js</code>). Planning ranges only: get 2-3 local itemized quotes.</div>`;
  const money = (v) => '$' + (Math.round(v / 50) * 50).toLocaleString('en-US');
  let region = params.get('region') && REGIONS[params.get('region')] ? params.get('region') : Object.keys(REGIONS)[0];
  const regionSel = document.getElementById('o-region');
  for (const k of Object.keys(REGIONS)) regionSel.add(new Option(k, k));
  regionSel.value = region;
  regionSel.addEventListener('change', () => { region = regionSel.value; renderCost(); });
  function renderCost() {
    const est = estimate(state.opts, region);
    document.getElementById('costTotal').textContent = `${money(est.low)} – ${money(est.high)}`;
    const groups = {};
    for (const it of est.items) (groups[it.group] ||= []).push(it);
    const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    document.getElementById('costItems').innerHTML = Object.entries(groups).map(([g, its]) => {
      const lo = its.reduce((a, i) => a + i.low, 0), hi = its.reduce((a, i) => a + i.high, 0);
      return `<h3><span>${esc(g)}</span><span>${money(lo)} – ${money(hi)}</span></h3><table>` +
        its.map((i) => `<tr><td>${esc(i.item)}${i.note ? `<small>${esc(i.note)}</small>` : ''}</td><td class="n">${money(i.low)} – ${money(i.high)}</td></tr>`).join('') + '</table>';
    }).join('');
  }
  const costEl = document.getElementById('cost'), costBtn = document.getElementById('costBtn');
  costBtn.onclick = () => { costEl.classList.toggle('show'); costBtn.classList.toggle('on', costEl.classList.contains('show')); };
  if (params.has('cost')) { costEl.classList.add('show'); costBtn.classList.add('on'); }
  renderCost();
  return renderCost;
}
