const art={
  link:'<path d="M10 13a4.5 4.5 0 0 0 6 .3l4-4a4.5 4.5 0 1 0-6.4-6.4l-2.3 2.4M14 11a4.5 4.5 0 0 0-6-.3l-4 4a4.5 4.5 0 1 0 6.4 6.4l2.3-2.4"/>',
  list:'<rect x="4" y="4" width="16" height="18" rx="2"/><rect x="8" y="2" width="8" height="4" rx="1.7" fill="currentColor"/><path d="M8 11h8m-8 4h8m-8 4h4"/>',
  map:'<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/>',
  plus:'<path d="M12 4v16M4 12h16" stroke-width="3"/>',
  minus:'<path d="M4 12h16" stroke-width="3"/>',
  gallery:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m4 17 5-4 3 2 4-5 5 5"/>',
  home:'<path d="m2 11 10-9 10 9m-18 0v10h6v-7h4v7h6V11"/>',
  save:'<path d="M12 2v13M6 9l6 6 6-6m-15 6v6h18v-6"/>',
  gear:'<circle cx="12" cy="12" r="4"/><path d="m9 4 1-2h4l1 2 3 2 2-.1 2 3-2 3 2 3-2 3-2-.1-3 2-1 2h-4l-1-2-3-2-2 .1-2-3 2-3-2-3 2-3 2 .1Z"/>',
  moon:'<path fill="currentColor" d="M20.8 14.4A9.3 9.3 0 0 1 9.5 3.2a9.36 9.36 0 1 0 11.3 11.2Z"/><path d="M17 3v5m-2.5-2.5h5"/>',
  time:'<circle cx="12" cy="14" r="8.2"/><path d="M10 2h4m-2 0v3m6.5 2.6 2-2M12 14l3.3-4.3"/><circle cx="12" cy="14" r=".85" fill="currentColor"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8.6a5 5 0 0 1 0 6.8M19 5.7a9 9 0 0 1 0 12.6"/>',
  mute:'<path d="M2 9h4l5-4v14l-5-4H2z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  pause:'<rect x="5" y="3.5" width="5.2" height="17" rx="1.4" fill="currentColor" stroke="none"/><rect x="13.8" y="3.5" width="5.2" height="17" rx="1.4" fill="currentColor" stroke="none"/>',
  play:'<path fill="currentColor" d="M6 4.5a1 1 0 0 1 1.5-.8L20 11.1q1 .9 0 1.8L7.5 20.3A1 1 0 0 1 6 19.5Z"/>',
  book:'<path d="M12 6C8.9 4 5 3.7 2 4.7v14A13 13 0 0 1 12 20c3-1.7 7-2.3 10-1.3v-14A12 12 0 0 0 12 6Zm0 0v14"/><path d="m17.2 7.3.91 2.24 2.18.12-1.62 1.45.52 2.17-2-1.16-1.92 1.16.56-2.17-1.7-1.45 2.31-.12z" stroke="none" fill="currentColor"/><path d="M5 9h3m-3 3h3" stroke-width="1.4"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  check:'<path stroke-width="3" d="m4 12.3 5.2 5.2L20 6.8"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  up:'<path d="m5 14 7-7 7 7m-14 6 7-7 7 7"/>',
  next:'<path stroke-width="3.5" d="m4 5 6 7-6 7m9-14 6 7-6 7"/>',
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7" stroke-width="2.7"/>',
  back:'<path d="M21 12H4m7-7-7 7 7 7" stroke-width="2.5"/>',
  anchor:'<circle cx="12" cy="5" r="3"/><path d="M12 8v13m-4-10h8m-14 3q2 6 10 7 8-1 10-7m-20 4v-4l4 1m12 0 4-1v4"/>',
  box:'<path d="M3 7 12 2l9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M7.4 4.5l9.1 5.1v4.5"/>',
  auction:'<g fill="currentColor" stroke-width="1.2"><path d="M8 4.4 10.2 2l8.7 8.2-2.3 2.4zM3.4 9.7l2.2-2.4 8.7 8.1-2.3 2.4zM6.4 6.6l1.1-1.3 8.3 7.8-1 1.3zM13 10l1.9-2.1L23 16l-2.1 2.1zM2 19.1h10.5l1.4 2.9H1z"/></g>',
  paddle:'<path d="M6 3h12q3 0 3 3v7q0 3-3 3h-5v6h-2v-6H6q-3 0-3-3V6q0-3 3-3Z" fill="currentColor"/><path d="M10 10h4m-2-2v4" stroke="var(--ink,#152234)"/>',
  zoom:'<circle cx="10.4" cy="10.4" r="7.35"/><path d="m16 16 5 5" stroke-width="3.4"/><path d="M6.5 10a4 4 0 0 1 3.2-3.5" stroke-width="1.5"/>',
  light:'<path d="m2.7 17.8 8.2-8.2 4.1 4.1-8.2 8.1z" fill="currentColor"/><path d="m9.7 10.3.3-4.9 1.5-1.5 9 9-1.5 1.5-4.8.4z" stroke-width="1.6" fill="currentColor"/><path d="m16 4 .4-2.6m2.5 4.3L21 3.6M20.5 9l2.3-.3" stroke-width="1.6"/>',
  bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7l1-8z" fill="currentColor"/>',
  eye:'<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>',
  flag:'<path d="M4 22V4M4 4q4-2 8 0t8 0v10q-4 2-8 0t-8 0" fill="currentColor"/>',
  star:'<path d="m12 2 3 6.86 7.4.7-5.57 4.89 1.63 7.28L12 18l-6.46 3.73 1.63-7.28L1.6 9.56l7.4-.7z" fill="currentColor" stroke-width=".6"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  spark:'<path d="M9 2Q10 12 18 13 10 14 9 23 8 14 0 13 8 12 9 2M19 0Q19.5 5 24 5.5 19.5 6 19 11 18 6 14 5.5 18 5 19 0" stroke="none" fill="currentColor"/>',
  coin:'<ellipse cx="10" cy="6.3" rx="7.5" ry="3.3"/><path d="M2.5 6v5c0 2 5 3.4 9 3.3M2.5 11v5.5c0 1.9 4.3 3 8 3M17.5 6v3.6"/><circle cx="17.4" cy="16.6" r="4.8"/>',
  info:'<circle cx="12" cy="12" r="9.4"/><path d="M12 8h.1M12 11v5.7" stroke-width="2.7"/>',
  crown:'<path d="M5 19h14M4 16h16l2-11-6 5-4-7-4 7-6-5z" fill="currentColor"/>',
  medal:'<path d="M7 3h10v5.5c0 5-3.1 7-5 7s-5-2-5-7V3Zm0 2H2c0 5 3 7 5.5 7M17 5h5c0 5-3 7-5.5 7M12 16v4m-5 1h10"/>',
  repeat:'<path d="M3 9a9.5 9.5 0 1 1 1.5 9M3 4v6h6"/>',
  copy:'<rect x="8" y="7" width="13" height="15" rx="2"/><path d="M4.75 17H3V4q0-2 2-2h11v2"/>',
  lock:'<rect x="5" y="10" width="14" height="12" rx="2.8"/><path d="M8 10V6a4 4 0 1 1 8 0v4m-4 5v2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 2v5m8-5v5M3 10h18M8 15h.5m3.5 0h.5m3.5 0h.5"/>',
  rotate:'<path d="M17 15h5v-5M2 14a9.9 6.5 0 1 1 20 0M7 9H2v5m20-4a9.9 6.5 0 1 1-20 0"/>',
  mark:'<path d="m12 1 2.9 3.1 4.2-.2.1 4.2 3.1 3-3.1 3-.1 4.2-4.2-.1-2.9 3-2.9-3-4.2.1-.1-4.2-3.1-3 3.1-3 .1-4.2 4.2.2z"/><path d="m8.2 11 2.5 2.5 5-5"/>',
  caret:'<path d="m8 4 8 8-8 8" stroke-width="3"/>'
}
export const svg=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${art[name]??art.medal}</svg>`
export const cashIcon=`<svg class="bills cp-seal" viewBox="0 0 44 44" fill="none" aria-hidden="true">
  <polygon points="22,3 39,12.5 39,31.5 22,41 5,31.5 5,12.5" fill="#d9941e" stroke="#182430" stroke-width="2.6" stroke-linejoin="round"/>
  <polygon points="22,7 35,14.5 35,29.5 22,37 9,29.5 9,14.5" fill="#f5bd42" stroke="#fff0b5" stroke-width="1.4" stroke-linejoin="round"/>
  <text x="22" y="26.5" text-anchor="middle" fill="#2c1d08" font-family="system-ui,-apple-system,sans-serif" font-weight="900" font-size="13.5" letter-spacing="0.4">CP</text>
</svg>`
export const brand=`<div class="brand" aria-label="货柜猎人 CRATE BID">
  <svg class="emblem" viewBox="0 0 68 66" fill="none" stroke-linejoin="round" aria-hidden="true">
  <path d="M31 2v8q-4 6 3 8 6 0 6-6M34 17 6 31h56z" stroke="#112333" stroke-width="8"/><path d="M31 2v8q-4 6 3 8 6 0 6-6M34 17 6 31h56z" stroke="#ffce3d" stroke-width="3.3"/>
  <path stroke="#102133" stroke-width="5" d="M4 28h60v32H4z" fill="#ffaf16"/><path stroke="#ffeb80" stroke-width="3" d="M6 56V30h56"/>
  <path stroke="#754314" stroke-width="4.2" d="M14 34v19m10-19v19m10-19v19m10-19v19m10-19v19"/>
  <path stroke="#fff29e" stroke-width="1.7" d="M17 34v19m10-19v19m10-19v19m10-19v19m10-19v19"/>
  </svg>
  <div><strong>货柜<em>猎人</em></strong><small>CRATE <b>BID</b></small></div>
</div>`
