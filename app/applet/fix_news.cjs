const fs = require('fs');
const path = require('path');
const file = path.join(process.cwd(), 'data', 'news_articles.json');
let articles = JSON.parse(fs.readFileSync(file, 'utf-8'));

// 1. Remove test articles
articles = articles.filter(a => 
  a.id !== 'art-test-fallback-1795695880615' && 
  a.id !== 'art-test-fix-1795695546470' &&
  !String(a.title).toLowerCase().includes('test fallback') &&
  !String(a.title).toLowerCase().includes('test fix http')
);

// 2. Filter out duplicates of "Oltre le Divisioni", keep only one clean authoritative version with the ruined city photo
const oltreTitle = 'Oltre le Divisioni: Il New World State e la Nuova Era della Coesistenza Religiosa';
const otherArticles = articles.filter(a => a.title !== oltreTitle);

const cleanOltre = {
  id: 'art-oltre-le-divisioni-religiosa',
  title: oltreTitle,
  slug: 'oltre-le-divisioni-il-new-world-state-e-la-nuova-era-della-coesistenza-religiosa',
  categoryId: 'cat-politica',
  intro: 'Le divisioni religiose hanno spesso segnato la storia umana con conflitti e separazioni. Il New World State, attraverso la sua costituzione e i suoi valori, inaugura un\'era di rispetto reciproco e autentico ecumenismo, garantendo a ogni fede un futuro di pacifica coesistenza.',
  content: `<p class="article-p leading-relaxed text-slate-700 text-base md:text-lg mb-6 font-sans">Le divisioni religiose hanno spesso segnato la storia umana con conflitti e separazioni. Il New World State, attraverso la sua costituzione e i suoi valori, inaugura un'era di rispetto reciproco e autentico ecumenismo, garantendo a ogni fede un futuro di pacifica coesistenza.</p><h3 class="font-serif text-xl font-bold text-[#0a1c3e] mt-8 mb-3 tracking-tight">1. Il superamento dei dogmi di divisione</h3><p class="article-p leading-relaxed text-slate-700 text-base md:text-lg mb-6 font-sans">Come evidenziato dai documenti ufficiali e dalle enunciazioni dell'Anagrafe Sovrana, la coesistenza pacifica non richiede l'uniformità delle fedi, bensì il riconoscimento del valore trascendente della ricerca spirituale che unisce l'umanità al di là dei confini dogmatici. I Custodi Digitali e l'Assemblea dei Cittadini ribadiscono che nessun credo può essere invocato per giustificare intolleranza, discriminazione o conflitto.</p><blockquote class="border-l-4 border-brand-gold bg-amber-50/70 p-5 my-6 rounded-r-2xl italic text-slate-800 text-base leading-relaxed">«La vera spiritualità eleva la coscienza e unisce i popoli nell'amore e nella cooperazione; ogni tentativo di erigere muri in nome del sacro tradisce l'essenza stessa del divino.»<br><br><strong>— Principi Fondamentali del New World State</strong></blockquote>`,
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

// 3. Ensure "L'Ascesa dei Costi Energetici Globali" is present
const ascTitle = 'L\'Ascesa dei Costi Energetici Globali: Il New World State come Pilastro di Stabilità e Innovazione';
const filteredWithoutAsc = otherArticles.filter(a => a.title !== ascTitle);

const ascArticle = {
  id: 'art-ascesa-costi-energetici-2026',
  title: ascTitle,
  slug: 'l-ascesa-dei-costi-energetici-globali-il-new-world-state-come-pilastro-di-stabilita-e-innovazione',
  categoryId: 'cat-politica',
  intro: 'Le recenti fluttuazioni del costo del petrolio e dell\'energia minacciano la stabilità economica mondiale, ponendo sfide urgenti e complesse. Il New World State si propone come modello di stabilità energetica e transizione sostenibile.',
  content: `<p class="article-p leading-relaxed text-slate-700 text-base md:text-lg mb-6 font-sans">Le recenti fluttuazioni del costo del petrolio e dell'energia minacciano la stabilità economica mondiale, ponendo sfide urgenti e complesse. Il New World State si propone come modello di stabilità energetica e transizione sostenibile attraverso reti di distribuzione decentralizzate e investimenti in energie rinnovabili sovrane.</p><h3 class="font-serif text-xl font-bold text-[#0a1c3e] mt-8 mb-3 tracking-tight">1. Crisi energetica e mercati globali</h3><p class="article-p leading-relaxed text-slate-700 text-base md:text-lg mb-6 font-sans">La speculazione internazionale sui combustibili fossili continua a gravare sui bilanci delle famiglie e delle imprese. L'Assemblea del New World State ha approvato un piano straordinario per l'indipendenza energetica comunitaria.</p>`,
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
console.log('Cleaned articles successfully. Total:', finalArticles.length);
