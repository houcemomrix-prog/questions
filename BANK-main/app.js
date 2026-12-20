{
const BANK = (window.BANK || []).slice().sort((a, b) => a.grade - b.grade || a.sem - b.sem || (a.track || '').localeCompare(b.track || ''));
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app');
const LEVEL = { 5: 'GSE 30–41', 6: 'GSE 33–42', 7: 'GSE 34–44', 8: 'GSE 41–50', 9: 'GSE 43–55' };
const SEC = { LST: 'الاستماع', RDG: 'القراءة', WRT: 'الكتابة', GRM: 'القواعد', VCB: 'المفردات', GRMVCB: 'القواعد والمفردات' };
const EN = { LST: 'Listening', RDG: 'Reading', WRT: 'Writing', GRM: 'Grammar', VCB: 'Vocabulary', GRMVCB: 'Grammar / Vocabulary' };
const WORDS = { 5: 'FIVE', 6: 'SIX', 7: 'SEVEN', 8: 'EIGHT', 9: 'NINE', 10: 'TEN', 11: 'ELEVEN', 12: 'TWELVE' };
const TYPES = { mcq: 'اختيار من متعدد', tf: 'صح / خطأ', pic: 'مطابقة صور', picq: 'اختيار صورة', match: 'مطابقة', cloze: 'نص بفراغات (اختيار)', short: 'إجابة قصيرة', fill: 'إكمال فراغ / ملاحظات', spell: 'كتابة الكلمة', write: 'كتابة' };
const GCOL = { 5: '#16a05a', 6: '#1c94dc', 7: '#ef5a3c', 8: '#7b5cf0', 9: '#e59a00', 10: '#0e9f9a', 11: '#e0457b', 12: '#0c5a45' };
const paperName = p => `الصف ${p.grade} · الفصل ${p.sem === 1 ? 'الأول' : 'الثاني'}`;
const parts = t => t.parts || [t];
let state = { mode: 'practice', ans: {}, rate: {}, done: false };
let timerId = null;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } } };
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200) };
const norm = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const words = s => (String(s).trim().match(/[A-Za-z0-9'’-]+/g) || []).length;

/* ---------- rubric for writing (SAH five-level rating scale) ---------- */
const CRIT = g => [
  ['Task fulfilment & content', 'تحقيق المهمة وتغطية جميع النقاط المطلوبة'],
  ['Meaning is clear', 'وضوح المعنى'],
  ['Grammar & vocabulary', 'دقة القواعد وملاءمة المفردات'],
  ['Spelling & punctuation', 'الإملاء وعلامات الترقيم'],
  ['Organisation & layout for the text type', 'التنظيم والشكل المناسب لنوع النص' + (g >= 7 ? ' وأدوات الربط' : '')]
];

/* ---------- official marking notes and rating scales (MoE marking guides) ---------- */
const MARKNOTE = {
  objective: 'One mark each. Responses must be indicated clearly.',
  short: 'One mark each. Complete accuracy in grammar and spelling is not required, but answers must be clearly and convincingly correct. In general, apply the "not more than four words" rule; however, use common sense for slightly longer but obviously correct answers.',
  notes: 'One mark each. Accept notes that give the key information; complete sentences are not required.',
  exact: 'One mark each. Spelling must be correct.'
};
const markNote = part => part.type === 'short' ? (/heading/.test(part.rubric) ? MARKNOTE.notes : MARKNOTE.short) : part.type === 'fill' || part.type === 'spell' ? MARKNOTE.exact : MARKNOTE.objective;
const SCALES = {
  opinion: [
    'Expresses opinions in a lively, convincing way. Supports all points effectively with relevant evidence and detail. Very well-organised, clear and coherent. A varied range of grammar and vocabulary with a very good level of accuracy.',
    'Expresses opinions in a reasonably convincing way. Supports most points with relevant evidence and detail. Generally well-organised, mostly clear and coherent. A fair range of grammar and vocabulary with a good level of accuracy.',
    'Expresses opinions in a somewhat limited way. Inconsistent in supporting points with evidence. Poorly organised, but still reasonably clear. A limited range of grammar and vocabulary with a reasonable level of accuracy.',
    'Expresses opinions, but the result is clearly inadequate. Generally weak in supporting points. Lacks organisation and is sometimes unclear. A very limited range of grammar and vocabulary with frequent errors.',
    'Only a very feeble attempt to express opinions. No relevant support. Incoherent and confusing. Extremely limited grammar and vocabulary with frequent serious errors.'
  ],
  narrative: [
    'Tells the story fully and clearly, in a lively, interesting way, with appropriate detail. Very well-structured and coherent. A varied range of grammar and vocabulary with a very good level of accuracy.',
    'Tells the story clearly and is reasonably engaging. Generally good use of detail. Generally well-structured and mostly coherent. A fair range of grammar and vocabulary with a good level of accuracy.',
    'Conveys the main outline of the story, but only in a limited way. Somewhat limited detail. Language is limited in range and/or contains quite frequent errors.',
    'An attempt is made to tell the story, but important points are missing or unclear. Often poorly structured. A very limited range of language with many errors.',
    'A very feeble attempt to tell the story, with very little relevant content. Incoherent. Extremely limited or seriously distorted language.'
  ],
  general: [
    'Completes the task fully, in a clear and interesting way, covering all the required points. Very well-organised with an appropriate layout for the text type. A varied range of grammar and vocabulary with a very good level of accuracy.',
    'Completes the task well and covers most points. Generally well-organised and mostly clear. A fair range of grammar and vocabulary with a good level of accuracy.',
    'Completes the task in a limited way; some points are missing or unclear. Organisation is only partly effective. Noticeable errors in grammar and vocabulary.',
    'An attempt at the task, but the result is inadequate. Weak organisation makes it hard to follow. Frequent serious errors.',
    'A very feeble attempt with very little relevant content. Confused and disjointed. Extremely limited language.'
  ]
};
const genre = t => /^(Opinion|For and against)/i.test(t.title) ? 'opinion' : /^(Picture story|Narrative)/i.test(t.title) ? 'narrative' : 'general';
const scaleHTML = t => { const g = genre(t), m = t.marks; return `<div class="teach note q"><b>Rating scale (${g === 'opinion' ? 'opinion / argument' : g === 'narrative' ? 'narrative' : 'general task'}) – ${m} marks</b><div class="scroll"><table class="bp scale"><tbody>${SCALES[g].map((d, i) => `<tr><td class="m">${+(m * (5 - i) / 5).toFixed(1)}</td><td>${esc(d)}</td></tr>`).join('')}<tr><td class="m">0</td><td>No attempt at the task: irrelevant, hardly any writing, not in English, or complete nonsense.</td></tr></tbody></table></div><span class="wc">Two markers score independently; the final mark is the average.</span></div>` };

/* ---------- tolerant matching for short answers (spelling need not be perfect) ---------- */
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length] };
const near = (s, w) => { w = norm(w); if (s.includes(w)) return true; if (w.includes(' ') || w.length < 5 || /\d/.test(w)) return false; const tol = w.length >= 9 ? 2 : 1; return s.trim().split(' ').some(x => Math.abs(x.length - w.length) <= tol && lev(x, w) <= tol || (x.length > w.length && lev(x.slice(0, w.length), w) <= tol && w.length >= 6)) };

/* ---------- speech for listening ---------- */
const speech = window.speechSynthesis;
let voices = [];
const loadVoices = () => { try { voices = (speech?.getVoices() || []).filter(v => /^en/i.test(v.lang)) } catch { } };
loadVoices(); try { speech?.addEventListener?.('voiceschanged', loadVoices) } catch { }
function play(script, btn) {
  if (!speech) { toast('القراءة الصوتية غير متاحة في هذا المتصفح، اطلب من المعلم قراءة النص'); return }
  if (speech.speaking) { speech.cancel(); btn.textContent = '▶ استمع (مرتين)'; return }
  const lines = String(script).split('\n').filter(Boolean);
  const who = {}; let n = 0;
  const seq = [];
  for (let r = 0; r < 2; r++) {
    lines.forEach(l => {
      const m = l.match(/^([A-Z][A-Za-z .]{0,20}):\s*(.*)$/);
      const sp = m ? m[1] : '_'; if (!(sp in who)) who[sp] = n++;
      seq.push({ t: m ? m[2] : l, v: who[sp] });
    });
    seq.push({ t: '', v: 0, pause: 1 });
  }
  btn.textContent = '■ إيقاف';
  let i = 0;
  const next = () => {
    if (i >= seq.length) { btn.textContent = '▶ استمع (مرتين)'; return }
    const s = seq[i++];
    if (s.pause) { setTimeout(next, i >= seq.length ? 0 : 2500); return }
    const u = new SpeechSynthesisUtterance(s.t);
    u.lang = 'en-GB'; u.rate = 0.9;
    if (voices.length) u.voice = voices[s.v % voices.length];
    u.pitch = s.v % 2 ? 0.8 : 1.1;
    u.onend = next; u.onerror = () => { btn.textContent = '▶ استمع (مرتين)' };
    speech.speak(u);
  };
  next();
}

/* ---------- renderers ---------- */
const passage = (tx, cls = '') => {
  if (!tx) return '';
  if (typeof tx === 'string') tx = { p: tx.split(/\n\n+/) };
  return `<div class="passage q ${cls}">${tx.title ? `<h4>${esc(tx.title)}</h4>` : ''}${tx.p.map((p, i) => `<p>${tx.num ? `<span class="pn">${tx.num[i] ?? ''}</span>` : ''}${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
};
const listenBox = (script, id) => `<div class="listen"><span class="lb">Listening</span><button class="btn" data-play="${id}" type="button">▶ استمع (مرتين)</button><button class="btn ghost" data-trans="${id}" type="button">النص المسموع</button><div class="trans q" id="tr-${id}">${esc(script)}</div></div>`;
const letter = i => 'ABCDEFGHIJ'[i];

function itemHTML(p, part, it, id, n) {
  const a = state.ans[id];
  const sel = (v) => a === v ? 'true' : 'false';
  let body = '';
  const own = (it.script ? listenBox(it.script, id) : '') + (it.text ? passage(it.text) : '');
  switch (part.type) {
    case 'mcq': body = `${own}<p class="stem"><span class="n">${n}</span>${esc(String(it.q).replace(/^\d+\.\s*/, ''))}</p><div class="opts ${it.o.join('').length > 60 ? 'col' : ''}">${it.o.map((o, i) => `<button class="opt" type="button" data-id="${id}" data-v="${i}" aria-pressed="${sel(i)}">${letter(i)}) ${esc(o)}</button>`).join('')}</div>`; break;
    case 'picq': body = `${own}<p class="stem"><span class="n">${n}</span>${esc(String(it.q).replace(/^\d+\.\s*/, ''))}</p><div class="opts">${it.o.map((o, i) => `<button class="opt picopt" type="button" data-id="${id}" data-v="${i}" aria-pressed="${sel(i)}"><span class="e" aria-hidden="true">${o.e}</span><span>${letter(i)}) ${esc(o.l)}</span></button>`).join('')}</div>`; break;
    case 'tf': body = `${own}<p class="stem"><span class="n">${n}</span>${esc(it.s)}</p><div class="opts">${[['T', 'True'], ['F', 'False']].map(([v, l]) => `<button class="opt" type="button" data-id="${id}" data-v="${v}" aria-pressed="${sel(v)}">${l}</button>`).join('')}</div>`; break;
    case 'pic': case 'match': body = `${own}${it.t ? `<p class="stem"><span class="n">${n}</span>${esc(it.t)}</p>` : `<p class="stem"><span class="n">${n}</span>${it.e ? `<span style="font-size:44px" aria-hidden="true">${it.e}</span>` : ''}</p>`}<div class="opts">${part.opts.map(o => `<button class="opt" type="button" data-id="${id}" data-v="${o.k}" aria-pressed="${sel(o.k)}">${o.e ? `<span aria-hidden="true">${o.e}</span> ` : ''}${esc(o.k)}</button>`).join('')}</div>`; break;
    case 'short': body = `${own}<p class="stem"><span class="n">${n}</span>${esc(String(it.q).replace(/^\d+\.\s*/, ''))}</p><input class="tx" id="in-${id}" data-id="${id}" value="${esc(a || '')}" autocomplete="off" aria-label="Answer ${n}">`; break;
    case 'fill': body = `${own}<p class="stem"><span class="n">${n}</span>${esc(it.s).replace('___', `<input class="tx gapin" id="in-${id}" data-id="${id}" value="${esc(a || '')}" autocomplete="off" aria-label="Gap ${n}">`)}</p>`; break;
    case 'spell': body = `<p class="stem"><span class="n">${n}</span><span class="e" style="font-size:44px" aria-hidden="true">${it.e}</span> <span class="teach">(${esc(it.hint || '')})</span></p><div class="letters" data-spell="${id}">${[...it.a].map((c, i) => `<input id="in-${id}-${i}" maxlength="1" value="${esc((a || '')[i] || '')}" aria-label="letter ${i + 1}" autocomplete="off">`).join('')}</div>`; break;
  }
  const key = keyText(part, it);
  const acc = part.type === 'short' && it.k ? `<br><b>Marking guide:</b> accept any answer that contains ${it.k.map(g => '(' + g.map(esc).join(' / ') + ')').join(' + ')}` : part.type === 'fill' && it.a.length > 1 ? `<br><b>Marking guide:</b> accept any 1 of these.` : '';
  return `<div class="it" id="it-${id}">${body}<div class="fb"><span class="res-l"></span> ${it.why ? `<span>${esc(it.why)}</span>` : ''}</div><div class="teach note q"><b>Answer:</b> ${esc(key)}${acc}</div></div>`;
}
function keyText(part, it) {
  switch (part.type) {
    case 'mcq': return letter(it.a) + ') ' + it.o[it.a];
    case 'picq': return letter(it.a) + ') ' + it.o[it.a].l;
    case 'tf': return it.a === 'T' ? 'True' : 'False';
    case 'pic': case 'match': { const o = part.opts.find(o => o.k === it.a); return it.a + (o && o.t ? ' – ' + o.t : o && o.l ? ' – ' + o.l : '') }
    case 'short': return it.a;
    case 'fill': return it.a.join(' / ');
    case 'spell': return it.a;
  }
  return '';
}
function clozeHTML(part, base) {
  let k = 0;
  const html = esc(part.text).replace(/\[(\d+)\]/g, () => {
    const i = k++, it = part.items[i], id = `${base}-${i}`, a = state.ans[id];
    return `<span class="it" id="it-${id}" style="display:inline;padding:2px 4px;border-radius:8px"><span class="gn">(${i + 1})</span> <select class="gs" data-id="${id}" id="in-${id}" aria-label="Gap ${i + 1}"><option value="">……</option>${it.o.map((o, j) => `<option value="${j}" ${a === j ? 'selected' : ''}>${letter(j)}) ${esc(o)}</option>`).join('')}</select></span>`;
  }).replace(/\n/g, '<br>');
  const key = part.items.map((it, i) => `${i + 1}. ${it.o[it.a]}`).join('   ');
  const why = part.items.filter(i => i.why).map((it, i) => `<li>${esc(it.why)}</li>`).join('');
  return `<div class="passage q cloze">${html}</div>${why ? `<div class="fb q"><ol>${why}</ol></div>` : ''}<div class="teach note q"><b>Answer key:</b> ${esc(key)}</div>`;
}
function writeHTML(p, t, part, id) {
  const a = state.ans[id] || '';
  const r = state.rate[id] || {};
  const crit = CRIT(p.grade);
  return `<div class="q">
  ${part.input ? passage(part.input) : ''}
  ${part.prompt ? `<div class="passage"><p><b>${esc(part.prompt)}</b></p>${part.points ? `<ul>${part.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${part.data ? (part.chart ? chartHTML(part.data) : dataTable(part.data)) : ''}${part.vocab ? `<p><b>Useful words:</b> ${part.vocab.map(esc).join(' · ')}</p>` : ''}${part.pics ? `<div class="pics">${part.pics.map((x, i) => `<div class="pic"><div class="e" aria-hidden="true">${x.e}</div><div class="k">${i + 1}</div><div class="l">${esc(x.l)}</div></div>`).join('')}</div>` : ''}${part.min ? `<p>Write at least <b>${part.min}</b> words.</p>` : ''}</div>` : ''}
  <textarea class="tx" id="in-${id}" data-id="${id}" aria-label="Your writing" placeholder="Write your answer here…">${esc(a)}</textarea>
  <div class="wc" id="wc-${id}">${words(a)}${part.min ? ' / ' + part.min : ''} words</div>
  ${part.tips ? `<div class="note" dir="rtl"><b>نصائح:</b> <span dir="ltr">${part.tips.map(esc).join(' · ')}</span></div>` : ''}
  <div class="chk"><button class="btn ghost" type="button" data-model="${id}">نموذج إجابة</button></div>
  <div class="model passage" id="md-${id}"><h4>Model answer (${words(part.model)} words)</h4><p>${esc(part.model)}</p></div>
  <div class="rate" dir="rtl"><p style="margin:12px 0 0"><b>التقييم الذاتي وفق مقياس التقدير الخماسي (1–5)</b> — قيّم كتابتك بعد مقارنتها بالنموذج. الدرجة من ${t.marks}.</p>
  ${crit.map(([en, ar], ci) => `<div class="row"><div><div>${ar}</div><div class="wc">${en}</div></div><div class="lv">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-rate="${id}" data-c="${ci}" data-v="${v}" aria-pressed="${r[ci] === v}" aria-label="${en} ${v}">${v}</button>`).join('')}</div></div>`).join('')}
  <div class="score" id="ws-${id}"></div></div></div>`;
}
const chartHTML = d => {
  const num = s => parseFloat(String(s).replace(/[,%]/g, '')) || 0;
  const rows = d.slice(1).filter(r => !/^total$/i.test(r[0])), heads = d[0].slice(1);
  const cols = heads.map((h, j) => j).filter(j => !/percent/i.test(heads[j]) || heads.length === 1);
  const max = Math.max(...rows.flatMap(r => cols.map(j => num(r[j + 1]))));
  const C = ['#1c94dc', '#e59a00', '#7b5cf0'];
  return `<figure class="chart" dir="ltr"><figcaption>${esc(d[0][0])}</figcaption>${cols.length > 1 ? `<p class="key">${cols.map((j, k) => `<span><i style="background:${C[k]}"></i>${esc(heads[j])}</span>`).join('')}</p>` : ''}
  ${rows.map(r => `<div class="grp"><b>${esc(r[0])}</b>${cols.map((j, k) => `<div class="br"><span style="width:${num(r[j + 1]) / max * 100}%;background:${C[k]}"></span><em>${esc(r[j + 1])}${heads.length > cols.length && k === 0 ? ' (' + esc(r[r.length - 1]) + ')' : ''}</em></div>`).join('')}</div>`).join('')}${d.slice(1).filter(r => /^total$/i.test(r[0])).map(r => `<p class="tot">${esc(r[0])}: ${r.slice(1).map((v, j) => esc(heads[j]) + ' = ' + esc(v)).join(' · ')}</p>`).join('')}</figure>`;
};
const dataTable = d => `<div class="scroll"><table class="bp"><thead><tr>${d[0].map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${d.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

function partHTML(p, t, ti, part, pi) {
  const base = `${p.id}-${ti}-${pi}`;
  let h = `<div class="part" data-part="${base}"><p class="rubric q">${t.parts && part.label ? `${esc(part.label)}: ` : ''}${part.type === 'write' ? 'Read the task carefully and write your answer.' : esc(part.rubric)}${part.ar ? `<span class="ar">${esc(part.ar)}</span>` : ''}</p>`;
  if (part.script) h += listenBox(part.script, base);
  if (part.text && part.type !== 'cloze') h += passage(part.text);
  if (part.type === 'pic' || part.type === 'match') {
    if (part.opts.some(o => o.e && !o.t)) h += `<div class="pics q">${part.opts.map(o => `<div class="pic"><div class="e" aria-hidden="true">${o.e}</div><div class="k">${o.k}</div><div class="l">${esc(o.l || '')}</div></div>`).join('')}</div>`;
    else h += `<div class="passage q">${part.opts.map(o => `<p><span class="pn">${o.k}</span>${esc(o.t)}</p>`).join('')}</div>`;
  }
  if (part.type === 'cloze') h += clozeHTML(part, base);
  else if (part.type === 'write') h += writeHTML(p, t, part, base);
  else h += `<div class="items q">${part.items.map((it, ii) => itemHTML(p, part, it, `${base}-${ii}`, (part.start || 1) + ii)).join('')}</div>`;
  if (part.type !== 'write') h += `<div class="teach note q mnote"><b>Marking guide:</b> ${markNote(part)}</div>`;
  else h += scaleHTML(t);
  if (part.type !== 'write') h += `<div class="chk"><button class="btn" type="button" data-check="${base}">تحقّق من الإجابات</button><span class="score" id="sc-${base}"></span><button class="btn ghost" type="button" data-reset="${base}">إعادة</button></div>`;
  return h + '</div>';
}
function heading(t) {
  const n = (String(t.label || '').match(/\((\d)\)/) || [])[1], ps = parts(t), first = ps[0].start || 1;
  const count = ps.reduce((a, x) => a + (x.items ? x.items.length : 0), 0);
  return `${EN[t.sec] || t.sec}${n ? ' ' + n : ''}${count ? ` (Items ${first}–${first + count - 1})` : ''}`;
}
function taskHTML(p, t, ti) {
  return `<article class="task ${t.sec}" id="${p.id}-t${ti + 1}"><header><span class="sk">${esc(heading(t))}</span><h3>${esc(t.title)}</h3><span class="mk">(${t.marks} marks)</span></header>
  <p class="spec">SAH spec: ${esc(t.spec)}</p>
  ${t.unit ? `<p class="unit"><span>الموضوع</span> <bdi dir="ltr">${esc(t.unit)}</bdi></p>` : ''}
  ${t.parts && t.script ? listenBox(t.script, `${p.id}-${ti}`) : ''}
  ${t.parts && t.text ? passage(t.text) : ''}
  ${parts(t).map((part, pi) => partHTML(p, t, ti, part, pi)).join('')}
  ${t.assess || t.next ? `<div class="note"><b>ما يقيسه السؤال:</b> <bdi dir="ltr">${esc(t.assess || '')}</bdi>${t.next ? `<br><b>خطوة تالية للمعلم:</b> <bdi dir="ltr">${esc(t.next)}</bdi>` : ''}</div>` : ''}
  <div class="tools"><button class="btn ghost" type="button" data-similar="${ti}">مهام مشابهة في البنك</button><button class="btn ghost" type="button" data-print="${ti}">طباعة هذه المهمة</button></div>
  </article>`;
}

/* ---------- scoring ---------- */
function checkItem(part, it, id) {
  const a = state.ans[id];
  switch (part.type) {
    case 'mcq': case 'picq': case 'cloze': return a === it.a;
    case 'tf': case 'pic': case 'match': return a === it.a;
    case 'short': { const s = ' ' + norm(a) + ' '; return !!a && it.k.every(g => g.some(w => near(s, w))) }
    case 'fill': return !!a && it.a.some(x => norm(x) === norm(a));
    case 'spell': return norm(a) === norm(it.a);
  }
  return false;
}
function scorePart(p, t, part, base, reveal) {
  if (part.type === 'write') {
    const r = state.rate[base] || {}, vals = Object.values(r);
    const sc = vals.length === 5 ? Math.round(vals.reduce((x, y) => x + y, 0) / 25 * t.marks * 2) / 2 : null;
    const el = $(`#ws-${base}`); if (el) el.textContent = sc == null ? 'قيّم المعايير الخمسة لتحصل على درجتك.' : `درجتك التقديرية: ${sc} / ${t.marks}`;
    return { s: sc || 0, m: t.marks, rated: sc != null };
  }
  let s = 0;
  part.items.forEach((it, ii) => {
    const id = `${base}-${ii}`, ok = checkItem(part, it, id), el = $(`#it-${id}`);
    s += ok ? 1 : 0;
    if (reveal && el) {
      el.classList.toggle('ok', ok); el.classList.toggle('bad', !ok); el.classList.add('show');
      const l = el.querySelector('.res-l'); if (l) l.innerHTML = ok ? '<b class="okt">✓ صحيح</b>' : `<b class="not">✗ الإجابة الصحيحة:</b> <span class="q" style="display:inline">${esc(keyText(part, it) || (it.o ? it.o[it.a] : ''))}</span>`;
      el.querySelectorAll('.opt').forEach(b => { const v = b.dataset.v; b.classList.toggle('right', String(v) === String(it.a)) });
    }
  });
  if (reveal) { const e = $(`#sc-${base}`); if (e) e.textContent = `${s} / ${part.items.length}`; const pe = document.querySelector(`[data-part="${base}"]`); pe?.querySelector('.fb.q')?.classList.add('show'); pe?.classList.add('show') }
  return { s, m: part.items.length };
}
function resetPart(base) {
  Object.keys(state.ans).filter(k => k.startsWith(base + '-') || k === base).forEach(k => delete state.ans[k]);
  delete state.rate[base]; save(); const y = scrollY; render(); scrollTo(0, y);
}

/* ---------- views ---------- */
function home(sub) {
  const gs = [...new Set(BANK.map(p => p.grade))];
  const NAMES = { 5: 'الخامس', 6: 'السادس', 7: 'السابع', 8: 'الثامن', 9: 'التاسع', 10: 'العاشر', 11: 'الحادي عشر', 12: 'الثاني عشر' };
  const semName = s => 'الفصل ' + (s === 1 ? 'الأول' : 'الثاني');
  const links = g =>
    BANK.filter(p => p.grade === g).map(p => `<a href="#${p.id}"><span>${semName(p.sem)}</span><small dir="ltr">${p.time} min</small></a>`).join('');
  const ICON = {
    practice: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16a05a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    exam: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#1c94dc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
    teacher: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#e59a00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V2.5h6V4M8.5 11h7M8.5 15h4.5"/></svg>' };
  const hero = `<section class="hero band"><div class="wrap"><div>
  <h1>تدرّب على اختبارك النهائي</h1>
  <p class="lead">أوراق اختبار تجريبية مبنية على جدول مواصفات الاختبار النهائي في وثيقة تقويم التعلّم (SAH) وموضوعات الوحدات الدراسية، مع تصحيح فوري ومفتاح إجابة للمعلم.</p>
  <div class="cta">${sub ? '<a class="chunk" href="#home">تصفّح أوراق الإنجليزية</a>' : `<a class="chunk" href="#grades">اختر صفّك</a><a class="chunk alt" href="#bank">تصفّح كل المهام</a>`}</div>
  <nav class="subj" aria-label="المواد"><a href="#home"${sub ? '' : ' aria-current="page"'}>اللغة الإنجليزية</a><a href="#ar"${sub ? ' aria-current="page"' : ''}>اللغة العربية<small>قريبًا</small></a></nav>
  </div><div><figure class="photo"><img src="img/student.jpg" width="1344" height="756" alt="طالب عُماني يدرس على مكتبه أمام حاسوب محمول ودفتر"><div class="dscore" aria-hidden="true"><b>38</b>/40<small>Grade 9 · Semester 1</small></div></figure></div></div></section>`;
  if (sub) {
    app.innerHTML = hero + `<section class="band"><div class="wrap"><div class="soonbox"><div class="ic" style="width:64px;height:64px;border-radius:20px;background:var(--gold);display:grid;place-items:center;font-size:30px;font-weight:700;color:#3b2a00">ع</div><div><h2 class="sec" style="margin-bottom:6px">اللغة العربية قريبًا</h2><p style="margin:0;color:var(--soft)">ستُضاف أوراق اللغة العربية بالطريقة نفسها: جدول المواصفات، والتدريب، والاختبار التجريبي، ووضع المعلم.</p></div></div></div></section>`;
    return;
  }
  app.innerHTML = hero + `<section class="band" id="grades"><div class="wrap">
  <h2 class="sec">اختر صفّك</h2>
  <div class="grades">${gs.map(g => `<div class="gc" style="--c:${GCOL[g]}"><div class="top"><span class="num">${g}</span><div><h3>الصف ${NAMES[g]}</h3><span class="lvl" dir="ltr">${esc(LEVEL[g] || '')}</span></div></div><div class="ps">${links(g)}</div></div>`).join('')}</div>
  </div></section>
  <section class="band" style="padding-top:0"><div class="wrap"><h2 class="sec">ثلاث طرق لاستخدام كل ورقة</h2>
  <div class="feat">
  <div><span class="ic">${ICON.practice}</span><h3>تدريب</h3><p>أجب عن كل مهمة واضغط «تحقّق» لترى الصحيح والخطأ مع سبب كل إجابة.</p></div>
  <div><span class="ic">${ICON.exam}</span><h3>اختبار تجريبي</h3><p>مؤقّت بزمن الاختبار الرسمي، والنتيجة في النهاية موزّعة على المهارات.</p></div>
  <div><span class="ic">${ICON.teacher}</span><h3>وضع المعلم</h3><p>مفتاح الإجابة، والنصوص المسموعة، وملاحظات التصحيح وسلالم تقدير الكتابة، ونسخ الورقة للطباعة.</p></div>
  </div></div></section>`;
}
function paper(p, focus) {
  clearInterval(timerId);
  const saved = store.get('qb-' + p.id) || {};
  state.ans = saved.ans || {}; state.rate = saved.rate || {}; state.done = false;
  const secs = [...new Set(p.tasks.map(t => t.sec))];
  const COL = { LST: 'var(--lst)', RDG: 'var(--rdg)', WRT: 'var(--wrt)', GRM: 'var(--grm)', VCB: 'var(--grm)', GRMVCB: 'var(--grm)' };
  const sheet = secs.map(s => [EN[s] || s, p.tasks.filter(t => t.sec === s).reduce((a, t) => a + t.marks, 0), COL[s] || '#ccc']);
  document.body.classList.toggle('ar-subj', p.subject === 'ar');
  app.innerHTML = `<section class="ph band" style="--c:${GCOL[p.grade]}"><div class="wrap cover"><div>
  <div class="head"><span class="num">${p.grade}</span><div><p class="eng" dir="ltr" style="text-align:right">${p.subject === 'ar' ? 'Arabic' : 'English'} language test · Grade ${p.grade} · Semester ${p.sem}</p>
  <h1>${esc(paperName(p))}</h1></div></div>
  <div class="meta"><span><b>${p.time}</b> دقيقة</span><span><b>${p.tasks.length}</b> مهام</span>${LEVEL[p.grade] ? `<span dir="ltr">${esc(LEVEL[p.grade])}</span>` : ''}</div>
  <div class="modes" role="group" aria-label="mode"><button type="button" data-mode="practice">تدريب</button><button type="button" data-mode="exam">اختبار تجريبي</button><button type="button" data-mode="teacher">وضع المعلم</button></div>
  </div>
  <div class="mix" aria-label="Marks by skill">${sheet.map(([k, m, c]) => `<div class="sk" style="--k:${c}"><i></i><div><span>${k}</span><b>${m}</b></div></div>`).join('')}<div class="tot"><span>Total</span><span>${p.marks} marks</span></div></div>
  </div></section>
  <div class="bar"><div class="wrap"><div class="scroll">${p.tasks.map((t, i) => `<a href="#${p.id}-t${i + 1}">${esc(t.label || t.sec)}</a>`).join('')}</div>
  <span class="timer" id="timer"></span><button class="btn" id="finish" type="button" hidden>إنهاء وتصحيح</button>
  <button class="btn ghost teach" id="copyP" type="button" style="display:none">نسخ الورقة</button><button class="btn ghost teach" id="copyK" type="button" style="display:none">نسخ مفتاح الإجابة</button></div></div>
  <section class="band"><div class="wrap">
  <div class="res" id="results"></div>
  <details class="bpbox" ${focus ? '' : 'open'}><summary><b>جدول المواصفات (Blueprint) — من وثيقة SAH</b></summary>
  <div class="scroll" style="margin-top:10px"><table class="bp stack"><thead><tr><th>المهارة</th><th>المادة والمهمة</th><th>نوع السؤال</th><th>الدرجة</th></tr></thead><tbody>
  ${p.tasks.map((t, i) => `<tr><td><span class="tag ${t.sec}">${esc(t.label || t.sec)}</span></td><td class="q"><a href="#${p.id}-t${i + 1}">${esc(t.title)}</a><br><span style="color:var(--soft);font-size:14px">${esc(t.spec)}</span></td><td>${parts(t).map(x => TYPES[x.type]).join(' + ')}</td><td class="m">${t.marks}</td></tr>`).join('')}
  </tbody></table></div>
  </details>
  ${p.tasks.map((t, i) => taskHTML(p, t, i)).join('')}
  <p class="spec">Sample content written for this bank. Themes follow the grade's coursebook topics; texts are unseen, as the SAH requires.</p>
  </div></section>`;
  setMode(state.mode, p);
  wire(p);
  $$('textarea.tx').forEach(updWC);
  p.tasks.forEach((t, ti) => parts(t).forEach((part, pi) => { if (part.type === 'write') scorePart(p, t, part, `${p.id}-${ti}-${pi}`, false) }));
  if (focus) setTimeout(() => document.getElementById(focus)?.scrollIntoView(), 30); else scrollTo(0, 0);
}
function setMode(m, p) {
  state.mode = m; store.set('qb-mode', m);
  document.body.classList.toggle('teacher', m === 'teacher');
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  $$('[data-check],[data-reset]').forEach(b => b.style.display = m === 'exam' ? 'none' : '');
  $('#finish').hidden = m !== 'exam';
  $$('#copyP,#copyK').forEach(b => b.style.display = m === 'teacher' ? '' : 'none');
  $$('.trans').forEach(e => e.classList.toggle('on', m === 'teacher'));
  clearInterval(timerId); $('#timer').textContent = '';
  if (m === 'exam') {
    let left = p.time * 60;
    const tick = () => { const mm = Math.floor(left / 60), ss = left % 60; $('#timer').textContent = `${mm}:${String(ss).padStart(2, '0')}`; if (left-- <= 0) { clearInterval(timerId); finish(p) } };
    tick(); timerId = setInterval(tick, 1000);
  }
}
function finish(p) {
  clearInterval(timerId);
  const by = {}; let tot = 0, unrated = 0;
  p.tasks.forEach((t, ti) => parts(t).forEach((part, pi) => {
    const r = scorePart(p, t, part, `${p.id}-${ti}-${pi}`, true);
    if (part.type === 'write' && !r.rated) unrated++;
    const k = t.sec; by[k] = by[k] || { s: 0, m: 0 }; by[k].s += r.s; by[k].m += part.type === 'write' ? t.marks : r.m; tot += r.s;
  }));
  const el = $('#results');
  el.innerHTML = `<div class="passage" style="max-width:none;margin-bottom:24px"><div class="big">${tot} / ${p.marks}</div><p>${Math.round(tot / p.marks * 100)}% ${unrated ? `— لم تُقيَّم ${unrated} مهمة كتابة بعد؛ قيّمها بمقياس التقدير لتكتمل الدرجة.` : ''}</p>
  ${Object.entries(by).map(([k, v]) => `<div class="rbar"><span>${k}</span><span class="tr"><span class="fl" style="display:block;width:${v.m ? v.s / v.m * 100 : 0}%"></span></span><span>${v.s}/${v.m}</span></div>`).join('')}</div>`;
  el.classList.add('on'); el.scrollIntoView();
  $('#timer').textContent = 'انتهى';
}
const save = () => { const p = cur(); if (p) store.set('qb-' + p.id, { ans: state.ans, rate: state.rate }) };
function updWC(ta) {
  const id = ta.dataset.id, p = cur(); if (!p) return;
  const [, ti, pi] = id.slice(p.id.length).split('-');
  const part = parts(p.tasks[+ti])[+pi], w = words(ta.value), e = $(`#wc-${id}`);
  if (e) { e.textContent = part.min ? `${w} / ${part.min} words${w >= part.min ? ' ✓' : ''}` : `${w} words`; e.classList.toggle('met', !!part.min && w >= part.min) }
}
function wire(p) {
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.mode) { setMode(d.mode, p); return }
    if (d.play) { const t = locate(p, d.play); play(t, b); return }
    if (d.trans) { $(`#tr-${d.trans}`).classList.toggle('on'); return }
    if (d.model) { $(`#md-${d.model}`).classList.toggle('on'); return }
    if (d.check) { const [t, part] = partOf(p, d.check); scorePart(p, t, part, d.check, true); return }
    if (d.reset) { resetPart(d.reset); return }
    if (d.similar) { const t = p.tasks[+d.similar]; store.set('qb-filter', { fs: t.sec, ft: parts(t)[0].type, fg: '', fu: '', fth: '', fq: '' }); location.hash = '#bank'; return }
    if (d.print) { const a = b.closest('.task'); a.classList.add('printing'); document.body.classList.add('print-one'); const done = () => { a.classList.remove('printing'); document.body.classList.remove('print-one'); removeEventListener('afterprint', done) }; addEventListener('afterprint', done); print(); return }
    if (d.rate) { state.rate[d.rate] = state.rate[d.rate] || {}; state.rate[d.rate][d.c] = +d.v; b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); const [t, part] = partOf(p, d.rate); scorePart(p, t, part, d.rate, false); save(); return }
    if (d.id) {
      let v = d.v; if (/^\d+$/.test(v)) v = +v;
      state.ans[d.id] = v; b.parentNode.querySelectorAll('.opt').forEach(x => x.setAttribute('aria-pressed', x === b)); save();
    }
  };
  app.oninput = e => {
    const el = e.target;
    if (el.closest('[data-spell]')) { const box = el.closest('[data-spell]'); state.ans[box.dataset.spell] = [...box.querySelectorAll('input')].map(i => i.value || ' ').join('').trimEnd(); if (el.value && el.nextElementSibling) el.nextElementSibling.focus(); save(); return }
    if (el.dataset.id) { state.ans[el.dataset.id] = el.tagName === 'SELECT' ? (el.value === '' ? undefined : +el.value) : el.value; if (el.tagName === 'TEXTAREA') updWC(el); save() }
  };
  app.onchange = app.oninput;
  $('#finish').onclick = () => finish(p);
  $('#copyP').onclick = () => copy(paperText(p, false));
  $('#copyK').onclick = () => copy(paperText(p, true));
}
function locate(p, id) {
  const [ti, pi, ii] = id.slice(p.id.length + 1).split('-').map(Number);
  const t = p.tasks[ti]; if (pi === undefined || isNaN(pi)) return t.script;
  const part = parts(t)[pi]; if (ii === undefined || isNaN(ii)) return part.script || t.script;
  return part.items[ii].script;
}
function partOf(p, base) { const [ti, pi] = base.slice(p.id.length + 1).split('-').map(Number); const t = p.tasks[ti]; return [t, parts(t)[pi]] }
async function copy(s) { try { await navigator.clipboard.writeText(s); toast('تم النسخ') } catch { toast('تعذّر النسخ') } }
function paperText(p, key) {
  const L = [`ENGLISH — GRADE ${p.grade} — SEMESTER ${p.sem}`, `Time: ${p.time} minutes   Total: ${p.marks} marks`, ''];
  const tx = t => !t ? '' : typeof t === 'string' ? t : (t.title ? t.title + '\n' : '') + t.p.map((x, i) => (t.num ? t.num[i] + ' ' : '') + x).join('\n\n');
  p.tasks.forEach((t, ti) => {
    L.push(`${'='.repeat(10)} ${t.label || t.sec}: ${t.title} (${t.marks} marks)`);
    if (t.script) L.push(key ? `[TRANSCRIPT]\n${t.script}` : '[Audio — read twice]');
    if (t.text) L.push(tx(t.text));
    parts(t).forEach(part => {
      L.push('', (part.label ? part.label + ': ' : '') + part.rubric);
      if (part.script) L.push(key ? `[TRANSCRIPT]\n${part.script}` : '[Audio — read twice]');
      if (part.text && part.type !== 'cloze') L.push(tx(part.text));
      if (part.opts) L.push(part.opts.map(o => `${o.k}) ${o.t || o.l}`).join('\n'));
      if (part.type === 'cloze') { let k = 0; L.push(part.text.replace(/\[\d+\]/g, () => `(${++k}) ______`)); part.items.forEach((it, i) => L.push(`${i + 1}. ${it.o.map((o, j) => letter(j) + ') ' + o).join('   ')}${key ? '   → ' + it.o[it.a] : ''}`)) }
      else if (part.type === 'write') { if (part.input) L.push(tx(part.input)); L.push(part.prompt || ''); (part.points || []).forEach(x => L.push('• ' + x)); if (part.data) L.push(part.data.map(r => r.join(' | ')).join('\n')); if (part.vocab) L.push('Useful words: ' + part.vocab.join(', ')); if (part.pics) L.push(part.pics.map((x, i) => `Picture ${i + 1}: ${x.l}`).join('\n')); L.push(part.min ? `Write at least ${part.min} words.` : 'Include all the information.'); if (key) L.push('[MODEL ANSWER]\n' + part.model) }
      else part.items.forEach((it, i) => {
        const n = (part.start || 1) + i;
        if (it.script) L.push(key ? `[${n} transcript] ${it.script}` : `[Audio ${n}]`);
        if (it.text) L.push(tx(it.text));
        const stem = it.q || it.s || it.t || (it.hint ? `Picture: ${it.hint}` : '');
        let line = `${n}. ${stem}`;
        if (it.o) line += '\n   ' + it.o.map((o, j) => letter(j) + ') ' + (o.l || o)).join('   ');
        if (part.type === 'tf') line += '   ( T / F )';
        if (key) line += `\n   → ${keyText(part, it)}`;
        L.push(line);
      });
    });
    L.push('');
  });
  return L.join('\n');
}
function bank() {
  const all = [];
  BANK.forEach(p => p.tasks.forEach((t, i) => all.push({ p, t, i })));
  const themes = [...new Set(all.map(x => x.t.theme).filter(Boolean))].sort();
  const uname = t => t.unit ? t.unit.replace(/ \(.*\)$/, '') : '';
  const units = [...new Set(all.map(x => uname(x.t)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  app.innerHTML = `<section class="ph band"><div class="wrap"><h1>تصفّح البنك</h1><div class="meta"><span><b>${BANK.length}</b> ورقة</span><span><b>${all.length}</b> مهمة</span><span><b>${all.reduce((a, x) => a + parts(x.t).reduce((b, q) => b + (q.items ? q.items.length : 1), 0), 0)}</b> سؤالًا</span></div></div></section>
  <section class="band"><div class="wrap">
  <div class="filters"><select id="fg" aria-label="grade"><option value="">كل الصفوف</option>${[...new Set(BANK.map(p => p.grade))].map(g => `<option value="${g}">الصف ${g}</option>`).join('')}</select>
  <select id="fs" aria-label="skill"><option value="">كل المهارات</option>${Object.entries(SEC).filter(([k]) => all.some(x => x.t.sec === k)).map(([k, v]) => `<option value="${k}">${v} · ${k}</option>`).join('')}</select>
  <select id="ft" aria-label="type"><option value="">كل الأنواع</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
  <select id="fu" aria-label="unit"><option value="">كل الوحدات</option>${units.map(u => `<option>${esc(u)}</option>`).join('')}</select>
  <select id="fth" aria-label="theme"><option value="">كل الموضوعات</option>${themes.map(t => `<option>${esc(t)}</option>`).join('')}</select>
  <input id="fq" placeholder="بحث… (search)" aria-label="search"></div>
  <div class="scroll"><table class="bp stack" id="bt"><thead><tr><th>الصف</th><th>المهارة</th><th>المهمة</th><th>الموضوع / الوحدة</th><th>الدرجة</th></tr></thead><tbody></tbody></table></div>
  </div></section>`;
  const f = store.get('qb-filter') || {};
  ['fg', 'fs', 'ft', 'fu', 'fth', 'fq'].forEach(k => { if (f[k]) $('#' + k).value = f[k] });
  const draw = () => {
    const v = k => $('#' + k).value, q = norm(v('fq'));
    store.set('qb-filter', Object.fromEntries(['fg', 'fs', 'ft', 'fu', 'fth', 'fq'].map(k => [k, v(k)])));
    const rows = all.filter(({ p, t }) => (!v('fg') || p.grade == v('fg')) && (!v('fs') || t.sec === v('fs')) && (!v('ft') || parts(t).some(x => x.type === v('ft'))) && (!v('fu') || uname(t) === v('fu')) && (!v('fth') || t.theme === v('fth')) && (!q || norm(JSON.stringify(t)).includes(q)));
    $('#bt tbody').innerHTML = rows.map(({ p, t, i }) => `<tr><td>${p.grade} · ف${p.sem}</td><td><span class="tag ${t.sec}">${esc(t.label || t.sec)}</span></td><td class="q"><a href="#${p.id}-t${i + 1}">${esc(t.title)}</a><br><span style="color:var(--soft);font-size:13px">${parts(t).map(x => TYPES[x.type]).join(' + ')}</span></td><td class="q">${esc(t.theme || '')}${t.unit ? `<br><span style="color:var(--soft);font-size:13px">${esc(t.unit)}</span>` : ''}</td><td class="m">${t.marks}</td></tr>`).join('') || '<tr><td colspan="5">لا توجد نتائج</td></tr>';
  };
  app.oninput = app.onchange = draw; app.onclick = null; draw();
}
function about() {
  app.onclick = app.oninput = app.onchange = null;
  const w = [['Listening', '5%', '10%', '15%', '15%'], ['Speaking', '15% (CA)', '—', '15%', '20%'], ['Reading', '15%', '10%', '25%', '25%'], ['Writing', '15%', '10%', '25%', '25%'], ['Grammar & Vocabulary', '10%', '10%', '20%', '15%']];
  app.innerHTML = `<section class="ph band"><div class="wrap"><h1>عن المواصفات</h1><p style="max-width:65ch">كل ورقة في البنك تتبع جدول المواصفات التفصيلي للاختبار النهائي في الملحق الرابع من وثيقة SAH للصفوف 5–10، والملحقين الثالث والرابع من وثيقة الصفوف 11–12.</p></div></section>
  <section class="band"><div class="wrap cols">
  <div><h2 class="sec">ما الذي نلتزم به</h2><ul>
  <li>نفس المهارات وترتيب المهام ونوع المهمة لكل صف وفصل.</li>
  <li>عدد البنود والدرجات كما في المواصفات، بدرجة واحدة لكل بند موضوعي.</li>
  <li>طول النصوص ضمن المدى المحدّد (مثل 100–125 كلمة للصف الخامس).</li>
  <li>عدد الخيارات كما هو محدّد: خياران للقواعد، وثلاثة أو أربعة للمفردات حسب الصف.</li>
  <li>نصوص الاستماع تُقرأ مرتين، والكتابة تُقيَّم بمقياس التقدير الخماسي.</li>
  <li>نصوص غير مرئية وغير منسوخة من الكتاب، بموضوعات قريبة من وحداته.</li></ul>
</div>
  <div><h2 class="sec">أوزان المهارات (الصفوف 5–9 / الصف 10)</h2><div class="scroll"><table class="bp stack"><thead><tr><th>المهارة</th><th>التقويم المستمر والاختبارات القصيرة</th><th>الاختبار النهائي</th><th>المجموع 5–9</th><th>المجموع 10</th></tr></thead><tbody>${w.map(r => `<tr>${r.map((c, i) => `<td class="${i ? 'm' : 'q'}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="spec" style="text-align:right;direction:rtl">المصدر: وثيقة تقويم التعلّم، اللغة الإنجليزية، الصفوف 5–10، سبتمبر 2026، ص 5.</p></div>
  </div></section>`;
}
const cur = () => { const m = location.hash.slice(1).match(/^(g\d+-s\d(?:-core)?)/); return m && BANK.find(p => p.id === m[1]) };
function render() {
  try { speech?.cancel() } catch { }
  const h = location.hash.slice(1) || 'home';
  $$('header.top nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + (h === 'ar' || h === 'grades' ? 'home' : h)));
  const p = cur();
  if (p) { app.onclick = app.oninput = app.onchange = null; paper(p, h !== p.id ? h : null); return }
  clearInterval(timerId);
  document.body.classList.remove('ar-subj');
  if (h === 'bank') bank(); else if (h === 'about') about(); else if (h === 'ar') { app.onclick = app.oninput = app.onchange = null; home(true) } else { app.onclick = app.oninput = app.onchange = null; home() }
  if (h === 'grades') document.getElementById('grades')?.scrollIntoView(); else scrollTo(0, 0);
}
state.mode = store.get('qb-mode') || 'practice';
let last = '';
addEventListener('hashchange', () => { const p = cur(), was = last; last = p ? p.id : location.hash; if (p && was === p.id) { document.getElementById(location.hash.slice(1))?.scrollIntoView(); return } render() });
last = (cur() || {}).id || location.hash;
render();
}
