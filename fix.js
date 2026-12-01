const fs = require('fs');
const path = require('path');
const file = path.join(process.cwd(), 'data', 'news_articles.json');
let articles = JSON.parse(fs.readFileSync(file, 'utf-8'));

articles = articles.filter(a => {
  const title = String(a.title || '').toLowerCase();
  const id = String(a.id || '');
  return !id.includes('test') && !title.includes('test fallback') && !title.includes('test fix http');
});

const oltreTitle = 'Oltre le Divisioni: Il New World State e la Nuova Era della Coesistenza Religiosa';
const otherArticles = articles.filter(a => a.title !== oltreTitle);

const cleanOltre = {
  id: 'art-oltre-le-divisioni-religiosa',
  title: oltreTitle,
  slug: 'oltre-le-divisioni-il-new-world-state-e-la-nuova-era-della-coesistenza-religiosa',
  categoryId: 'cat-politica',
  intro: 'Le divisioni religiose hanno spesso segnato la storia umana con conflitti e separazioni. Il New World State, attraverso la sua costituzione e i suoi valori, inaugura un\'era di rispetto reciproco e autentico ecumenismo, garantendo a ogni fede un futuro di pacifica coesistenza.',
  content: '<p class="article-p leading-relaxed text-slate-700 text-base md:text-lg mb-6 font-sans">Le divisioni religiose hanno spesso segnato la storia umana con conflitti e separazioni. Il New World State, attraverso la sua costituzione e i suoi valori, inaugura un\'era di rispetto reciproco e autentico ecumenismo, garantendo a ogni fede un futuro di pacifica coesistenza.</p>',
  images: [{
    type: 'image',
    source: 'url',
    url: 'https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?auto=format&fit=crop&w=1200&q=80',
    caption: 'Rovine urbane e ricostruzione della coesistenza nel New World State.'
  }],
  tags: ['NewWorldState', 'PaceReligiosa', 'EcumenismoGlobale', 'DirittiUmani'],
  authorName: 'SALVATORE NICOLÒ FILIPPO FERRO INFRANCA',
  authorRole: 'Cronista & Custode Digitale',
  status: 'pubblicato',
  createdAt: '2026-11-26T10:00:00.000Z',
  publishedAt: '2026-11-26T10:30:00.000Z',
  updatedAt: '2026-12-01T04:20:00.000Z',
  isFeatured: true
};

const ascTitle = 'L\'Ascesa dei Costi Energetici Globali: Il New World State come Pilastro di Stabilità e Innovazione';
const filteredWithoutAsc = otherArticles.filter(a => a.title !== ascTitle);

const ascArticle = {
  id: 'art-ascesa-costi-energetici-2026',
  title: ascTitle,
  slug: 'l-ascesa-dei-costi-energetici-globali-il-new-world-state-come-pilastro-di-stabilita-e-innovazione',
  categoryId: 'cat-politica',
  intro: 'Le recenti fluttuazioni del costo del petrolio e dell\'energia minacciano la stabilità economica mondiale, ponendo sfide urgenti e complesse.',
  content: '<p class="article-p leading-relaxed text-slate-700 text-base md:text-lg mb-6 font-sans">Le recenti fluttuazioni del costo del petrolio e dell\'energia minacciano la stabilità economica mondiale.</p>',
  images: [{
    type: 'image',
    source: 'url',
    url: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=80',
    caption: 'Infrastrutture energetiche e torri ad alta tensione al tramonto.'
  }],
  tags: ['CrisiEnergeticaGlobale', 'NewWorldState', 'InnovazioneEnergetica', 'Sovranità'],
  authorName: 'SALVATORE NICOLÒ FILIPPO FERRO INFRANCA',
  authorRole: 'Cronista & Custode Digitale',
  status: 'pubblicato',
  createdAt: '2026-11-26T08:00:00.000Z',
  publishedAt: '2026-11-26T08:30:00.000Z',
  updatedAt: '2026-12-01T04:20:00.000Z',
  isFeatured: true
};

const finalArticles = [cleanOltre, ascArticle, ...filteredWithoutAsc];
fs.writeFileSync(file, JSON.stringify(finalArticles, null, 2), 'utf-8');
console.log('Success! Total articles:', finalArticles.length);
