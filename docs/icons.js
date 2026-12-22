// Ikony obrysowe (24 × 24) dla przycisków tworzonych w JS. Te same ścieżki są wpisane w HTML.
const paths={
 flower:'<circle cx="12" cy="12" r="3"/><path d="M9 6a3 3 0 1 1 6 0 3 3 0 1 1 4 5 3.5 3.5 0 1 1-4 6 3.2 3.2 0 1 1-6 0 3.5 3.5 0 1 1-4-6 3 3 0 1 1 4-5Z"/>',
 cube:'<path d="M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10"/>',
 letter:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
 file:'<path d="M5 2h9l5 5v15H5zM14 2v6h5M9 13h6M9 17h4"/>',
 arrowLeft:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
 arrowRight:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 rotate:'<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/>',
 replay:'<path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/>',
 play:'<path d="M7 5l12 7-12 7z"/>',
 share:'<path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/>',
 link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 download:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 close:'<path d="M6 6l12 12M18 6L6 18"/>',
 expand:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
 collapse:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
 menu:'<path d="M4 8h16M4 16h16"/>',
 spiral:'<path d="M24 21.5a2.5 2.5 0 1 1-2.5 2.5a5 5 0 0 1 5-5a7.5 7.5 0 0 1 7.5 7.5a10 10 0 0 1-10 10a12.5 12.5 0 0 1-12.5-12.5"/>'
}
export function icon(name){
 const box=name==='spiral'?'0 0 48 48':'0 0 24 24'
 return '<svg class="icon" viewBox="'+box+'" fill="none" stroke="currentColor" stroke-width="'+(name==='spiral'?3:1.8)+
  '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>'
}
