'use strict';

const designs = {A:{name:'Closing ticket'}, B:{name:'Section board'}, C:{name:'Book trail'}, D:{name:'Stock walk'}, M:{name:'Guided section close'}};
const sections = ['Grill','Pans','Hot larder'];
const steps = ['Pack down','Cleaning','Wastage','Tomorrow’s prep','Order requests'];
const books = ['Cleaning','Cleaning','Wastage','Prep','Orders'];
const stepIcons = ['pack','clean','waste','prep','orders'];
const paths = {
  arrow:'M4 12h15m-6-6 6 6-6 6',back:'M20 12H5m6-6-6 6 6 6',down:'m6 9 6 6 6-6',check:'m4 12 5 5L20 6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  book:'M12 5c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v14',
  moon:'M20 15.2A8.8 8.8 0 0 1 8.8 4 8.8 8.8 0 1 0 20 15.2Z',
  list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  steps:'M3 19h6v-6h6V7h6',clean:'m3 17 10-10 4 4L7 21zM14 6l3-3 4 4-3 3M3 4v4M1 6h4',
  pack:'M2 9h20l-2 11H4zM1 6h22M8 6V4h8v2',waste:'M4 6h16M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  prep:'M4 19h16M4 15l12-12 3 3-9 10-6 1z',orders:'M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8M8 12h6',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  monitor:'M2 4h20v14H2zM8 21h8m-4-3v3',phone:'M7 2h10c1 0 1 1 1 2v16q0 2-1 2H7q-1 0-1-2V4q0-2 1-2ZM10 18h4',
  settings:'M2 6h8m4 0h8M2 17h12m4 0h4M10 3v6m6 5v6',close:'m5 5 14 14M19 5 5 19',plus:'M12 4v16M4 12h16',home:'m2 11 10-8 10 8M5 10v11h14V10',
  pen:'m3 16 12-12 5 5L8 21H3zM13 6l5 5',checkcircle:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM7 12l3 3 7-7',
  plate:'M2 16h20M4 14a8 8 0 0 1 16 0M11 5h2M7 20h10',section:'M2 20V7l7-3 6 3 7-3v13l-7 3-6-3-7 3ZM9 4v13m6-10v13',
  route:'M6 6h11a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h12m-3-3 3 3-3 3',note:'M5 2h14v20H5zM8 7h8M8 11h8M8 15h4',
  clipboard:'M8 4H4v18h16V4h-4M9 2h6v4H9zM8 11h8M8 15h6',fork:'M4 3v6q3 4 6 0V3M7 3v18M18 21V3q-5 6-4 10h4'
};
function icon(name,size=20) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || paths.book}"/></svg>`;
}
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function storeRead(storage,key,fallback) { try {const value=storage.getItem(key);return value ? JSON.parse(value) : fallback;} catch {return fallback;} }
function storePut(storage,key,value) { try {storage.setItem(key,JSON.stringify(value));} catch { /* A private window can still run the in-memory study. */ } }

