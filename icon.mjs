// Third build step: the site's icon, a white knight on a green tile, for browser tabs, bookmarks and phone home screens.
// The knight's outline is from the Cburnett set the board uses (CC BY-SA 3.0, named in the credits panel).
import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
const out = 'dist/';
const svg = r => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><!-- Knight by Cburnett, CC BY-SA 3.0, changed --><rect width="48" height="48" rx="${r}" fill="#5d9948"/><g transform="translate(-2.2 -1.6) scale(1.14)" fill="#fff" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"><path d="M22 10C32.5 11 38.5 18 38 39L15 39C15 30 25 32.5 23 18z"/><path d="M24 18C24.38 20.91 18.45 25.37 16 27C13 29 13.18 31.34 11 31C9.958 30.06 12.41 27.96 11 28C10 28 11.19 29.23 10 30C9 30 5.997 31 6 26C6 24 12 14 12 14C12 14 13.89 12.1 14 10.5C13.27 9.506 13.5 8.5 13.5 7.5C14.5 6.5 16.5 10 16.5 10L18.5 10C18.5 10 19.28 8.008 21 7C22 7 22 10 22 10z"/><circle cx="15.2" cy="16" r="1.5" fill="#262421" stroke="none"/></g></svg>`;
const png = (r, size) => new Resvg(svg(r), { fitTo: { mode: 'width', value: size } }).render().asPng();
fs.writeFileSync(out + 'icon.svg', svg(10));
fs.writeFileSync(out + 'apple-touch-icon.png', png(0, 180)); // phones round the corners themselves
// favicon.ico holding one 48 px PNG, for browsers that do not take the SVG
const p = png(10, 48), head = Buffer.alloc(22);
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = head[7] = 48; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(p.length, 14); head.writeUInt32LE(22, 18);
fs.writeFileSync(out + 'favicon.ico', Buffer.concat([head, p]));
const page = fs.readFileSync(out + 'index.html', 'utf8'), at = '<meta name="viewport"';
if (page.split(at).length !== 2) throw Error('page head not found');
fs.writeFileSync(out + 'index.html', page.replace(at, '<link rel="icon" href="favicon.ico" sizes="48x48">\n<link rel="icon" href="icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<meta name="theme-color" content="#302e2b">\n' + at));
