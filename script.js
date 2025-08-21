// Utilities
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

const state = {
  all: [],
  filtered: [],
  query: '',
  category: 'all'
};

function debounce(fn, ms=250){
  let t; return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args), ms) }
}

async function loadData(){
  const res = await fetch('components.json');
  const data = await res.json();
  state.all = data;
  populateCategories();
  applyFilters();
}

function populateCategories(){
  const select = $('#categorySelect');
  const cats = Array.from(new Set(state.all.map(c => c.category).filter(Boolean))).sort();
  cats.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    select.appendChild(opt);
  });
}

function applyFilters(){
  const q = state.query.toLowerCase().trim();
  const cat = state.category;
  const list = state.all.filter(item => {
    const inCat = (cat === 'all') || (item.category === cat);
    if(!inCat) return false;
    if(!q) return true;
    const hay = [
      item.component_name, item.alt_names, item.description,
      item.typical_uses, item.example_parts, item.subcategory, item.manufacturers
    ].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  });
  state.filtered = list;
  render();
}

function tagify(obj){
  if(!obj || typeof obj !== 'object') return [];
  return Object.entries(obj).map(([k,v]) => `${k}: ${v}`);
}

function render(){
  const grid = $('#grid');
  grid.innerHTML = '';
  $('#stats').textContent = `${state.filtered.length} of ${state.all.length} components shown`;

  if(state.filtered.length === 0){
    $('#emptyState').hidden = false;
    return;
  } else {
    $('#emptyState').hidden = true;
  }

  state.filtered.forEach(item => {
    const card = document.createElement('article');
    card.className = 'card';
    card.setAttribute('tabindex','0');
    card.innerHTML = `
      <span class="chip">${item.category || ''}</span>
      <div class="body">
        <h3>${item.component_name}</h3>
        <div class="muted">${item.subcategory ?? ''}${item.alt_names ? ' • ' + item.alt_names : ''}</div>
        <div class="details">
          <p>${item.description || ''}</p>
          <div class="kv">
            ${(tagify(item.key_params) || []).concat(
              item.common_values ? [String(item.common_values)] : []
            ).slice(0,8).map(t => `<span class="tag">${t}</span>`).join('')}
          </div>
          <div class="meta">
            ${[item.package_types, item.pin_count ? (item.pin_count + ' pins') : null, item.mounting, item.polarity].filter(Boolean).map(m => `<span>${m}</span>`).join(' • ')}
          </div>
          <div class="meta">
            ${[item.typical_uses, item.example_parts].filter(Boolean).map(m => `<span>${m}</span>`).join(' • ')}
          </div>
        </div>
      </div>
    `;
    // show only name by default; toggle to show details
    const body = card.querySelector('.body');
    card.addEventListener('click', () => card.classList.toggle('expanded'));
    card.addEventListener('keypress', (e) => { if(e.key==='Enter' || e.key===' ') { e.preventDefault(); card.click(); } });
    grid.appendChild(card);
  });
}

function bindUI(){
  $('#searchInput').addEventListener('input', debounce(e => {
    state.query = e.target.value; applyFilters();
  }, 200));
  $('#categorySelect').addEventListener('change', e => {
    state.category = e.target.value; applyFilters();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindUI();
  loadData();
});
