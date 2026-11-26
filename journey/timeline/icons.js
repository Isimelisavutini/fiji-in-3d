/* Line icons used on milestone cards and the reading panel (24 x 24 SVG paths). */
export const ICONS = {
arrive: 'M3 17l2 4h14l2-4H3zM12 3v14M12 4l6 9h-6',
school: 'M2 9l10-5 10 5-10 5-10-5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5',
book: 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z',
radio: 'M4 9h16v11H4zM8 9l8-5M6 15a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 13h3M14 16h3',
mission: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
care: 'M3 11l9-7 9 7M5 10v10h14V10M12 17s-3-1.8-3-3.6A1.7 1.7 0 0 1 12 12a1.7 1.7 0 0 1 3 1.4c0 1.8-3 3.6-3 3.6z',
build: 'M4 21V8l8-5 8 5v13M9 21v-6h6v6M3 21h18',
people: 'M9 11a3 3 0 1 0 0-6a3 3 0 1 0 0 6zM3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M16 5.5a3 3 0 0 1 0 5.5M18 15c2 .6 3 2.2 3 5',
star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'
};
export const icon = (k, col, w) => '<svg viewBox="0 0 24 24" width="' + w + '" height="' + w + '" fill="none" stroke="' + col + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[k] + '"/></svg>';
