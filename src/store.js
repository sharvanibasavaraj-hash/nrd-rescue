import fs from 'node:fs';
export const db = fs.existsSync('data.json') ? JSON.parse(fs.readFileSync('data.json')) : { convs: {}, optout: {} };
export const save = () => fs.writeFileSync('data.json', JSON.stringify(db));
export const mask = s => String(s).replace(/(\+?91[\s-]?)?\b[6-9]\d{9}\b/g, '<PHONE>').replace(/[\w.+-]+@[\w-]+\.\w+/g, '<EMAIL>');
export function log(c, type, detail = '') { c.timeline.push({ at: new Date().toISOString(), type, detail: mask(detail) }); save(); }