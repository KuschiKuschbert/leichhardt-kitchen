import { read, numbers, onChange } from './view.js';
const go = document.getElementById('go');
let pip = null;
async function draw() { if (!pip) return; const b = await read(); if (pip) pip.document.getElementById('nums').replaceChildren(...numbers(b)); }
go.onclick = async () => {
  if (!('documentPictureInPicture' in window)) { document.getElementById('tip').textContent = 'This browser cannot float a window. Use Edge or Chrome, up to date.'; return; }
  if (pip) { pip.close(); return; }
  pip = await documentPictureInPicture.requestWindow({ width: 620, height: 64 });
  const d = pip.document, css = d.createElement('link'), nums = d.createElement('div');
  css.rel = 'stylesheet'; css.href = chrome.runtime.getURL('view.css'); nums.id = 'nums';
  d.title = 'Bookings'; d.body.className = 'pip'; d.head.append(css); d.body.append(nums);
  go.textContent = 'Close the floating numbers';
  pip.addEventListener('pagehide', () => { pip = null; go.textContent = 'Float the numbers now'; });
  draw();
};
onChange(draw);
setInterval(draw, 30000);   // moves to the new day at midnight, reads nothing from SevenRooms
