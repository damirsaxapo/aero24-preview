'use strict';
const symbols = {
  gallery:'<rect x="5.5" y="3" width="16" height="14.5" rx="3"/><path d="M2.5 7v11A3 3 0 0 0 5.5 21H18M6 14l4.7-4.4a1.8 1.8 0 0 1 2.4 0l3.2 3 1.3-1.1a1.8 1.8 0 0 1 2.4 0l1 1"/><circle cx="16.8" cy="7.2" r="1" fill="currentColor" stroke="none"/>',
  pin:'<path d="M20 10c0 5.2-8 12-8 12S4 15.2 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  'arrow-up':'<path d="M5 19 19 5M6.5 5H19v12.5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  next:'<path d="m9 6 6 6-6 6"/>',
  prev:'<path d="m15 6-6 6 6 6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  plus:'<path d="M4 12h16M12 4v16"/>',
  minus:'<path d="M4 12h16"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  expand:'<path d="M14 4h6v6M10 20H4v-6m16-10-6 6M4 20l6-6"/>',
  phone:'<path d="M5.5 3.2 8 2.8c.7-.1 1.2.3 1.5 1l1.2 3.6a2 2 0 0 1-.7 2l-1.6 1.1a14 14 0 0 0 5.1 5.1l1.1-1.6a2 2 0 0 1 2-.7l3.6 1.2c.7.3 1.1.8 1 1.5l-.4 2.5a3 3 0 0 1-3.1 2.6C10 20.6 3.4 14 2.9 6.3a3 3 0 0 1 2.6-3.1Z"/>',
  wallet:'<rect x="2.5" y="6.5" width="19" height="14" rx="3"/><path d="M18 6.5V5c0-1.3-.9-2-2-1.8L5.5 5A3.5 3.5 0 0 0 2.6 8M21 11h-4a2.5 2.5 0 0 0 0 5h4"/>',
  van:'<path d="M4.6 18H2V7a2 2 0 0 1 2-2h10a3 3 0 0 1 2.3 1.1l4.8 5.6c.6.7.9 1.4.9 2.4V18h-2.2M9.3 18h5.9M2 12h19M9 5v7m5-7v7"/><circle cx="7" cy="18" r="2.1"/><circle cx="17.5" cy="18" r="2.1"/>',
  park:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M10 17V7.5h3a3 3 0 0 1 0 6h-3"/>',
  calendar:'<rect x="3" y="4.5" width="18" height="16.5" rx="3.5"/><path d="M3 10h18M7.5 2.5v4m9-4v4"/>',
  shield:'<path d="M12 2c3 2.1 5.5 3 8 3.5v6.2C20 16 16.9 19.8 12 22c-4.9-2.2-8-6-8-10.3V5.5C6.5 5 9 4.1 12 2Z"/><path d="m8.6 11.6 2.6 2.6 4.6-4.8"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11.5v5M12 7.3v.2"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  nav:'<path d="M3.3 10.1 20 3.4a.6.6 0 0 1 .8.8L14 21l-2.7-8.1-8-2.8Z"/>',
  plane:'<path d="m2 14 2 1.3L10 11 4 5l2-1 8 4 5.4-4.7c2.4-2 4-.1 1.7 2.1l-5 5.1 3.1 8.3-1.5 1.5-5.3-6.1L8 19l.6 3-1.3.4-2.2-4-4-3Z" fill="currentColor" stroke="none"/>',
  edit:'<path d="m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5Zm10-10 4 4"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3h8a2 2 0 0 1 2 2"/>',
  photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 4-5 5 5"/>'
};
function icon(name){
  return '<svg class="ic ic-'+name+'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+symbols[name]+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
