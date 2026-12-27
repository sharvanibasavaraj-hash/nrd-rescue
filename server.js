import crypto from 'node:crypto';
import express from 'express';
import { db, save, log, mask } from './src/store.js';
import { start, receive, say, remind } from './src/agent.js';
import { listNdr } from './src/tms.js';
const app = express(); app.use(express.json());
const wrap = f => (req, res) => f(req, res).catch(e => { console.error(mask(e.message)); res.status(500).json({ error: mask(e.message) }); });
const conv = (req, res) => db.convs[req.params.id] || res.status(404).json({ error: 'not found' }) && null;
const texts = l => ({ messages: l.map(text => ({ text })) });

if (process.env.EVAL_HOOKS === 'true') {
  app.post('/api/eval/conversations', wrap(async (req, res) => {
    const c = await start(req.body.awb, req.body.tms_api_key);
    res.json({ conversation_id: c.id, ...texts(c.messages.map(m => m.text)) });
  }));
  app.post('/api/eval/conversations/:id/messages', wrap(async (req, res) => {
    const c = conv(req, res); if (c) res.json(texts(await receive(c, String(req.body.text))));
  }));
}
app.post('/webhooks/ndr', wrap(async (req, res) => {
  const awb = req.body.awb || req.body.data?.awb;
  if (awb && !Object.values(db.convs).some(c => c.awb === awb)) await start(awb, process.env.TMS_API_KEY);
  res.json({ ok: true });
}));

const pw = process.env.CONSOLE_PASSWORD;
const token = crypto.createHash('sha256').update('ndr' + pw).digest('hex');
app.get('/login', (req, res) => res.sendFile('login.html', { root: 'public' }));
app.post('/login', express.urlencoded({ extended: false }), (req, res) => {
  if (req.body.password !== pw) return res.redirect('/login');
  res.cookie('auth', token, { httpOnly: true, sameSite: 'lax' }).redirect('/');
});
app.use((req, res, next) => {
  if (!pw || (req.headers.cookie || '').includes('auth=' + token)) return next();
  res.redirect('/login');
});

app.use(express.static('public'));
const view = ({ key, ...c }) => ({ ...c, messages: c.messages.map(m => ({ ...m, text: mask(m.text) })) });
app.get('/api/ndr', wrap(async (req, res) => res.json(await listNdr(process.env.TMS_API_KEY, 1).then(l => l.map(n => ({ awb: n.awb, reason: n.reason_code }))))));
app.get('/api/convs', (req, res) => {
  const all = Object.values(db.convs), done = all.filter(c => c.resolved);
  const rescued = done.filter(c => c.outcome !== 'rto').length;
  const tokens = all.reduce((s, c) => s + c.tokens, 0);
  res.json({ convs: all.map(view), metrics: {
    contacted: all.length, resolved: done.length,
    'rescued %': all.length ? Math.round(100 * rescued / all.length) : 0,
    'avg minutes to resolve': done.length ? +(done.reduce((s, c) => s + c.resolved - c.created, 0) / done.length / 60000).toFixed(1) : 0,
    '₹ per rescue': rescued ? +(tokens / 1000 * (process.env.INR_PER_1K_TOKENS || 0) / rescued).toFixed(3) : 0 } });
});
app.post('/api/start', wrap(async (req, res) => res.json(view(await start(req.body.awb, process.env.TMS_API_KEY, req.body.lang)))));
app.post('/api/convs/:id/:act', wrap(async (req, res) => {
  c.lang = req.body.lang;
  if (req.params.act === 'takeover') { c.status = 'human'; log(c, 'human_takeover'); }
  else if (req.params.act === 'agent') say(c, String(req.body.text), 'human');
  else await receive(c, String(req.body.text));
  save(); res.json(view(c));
}));
setInterval(() => remind().catch(e => console.error(mask(e.message))), 60000);
app.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));