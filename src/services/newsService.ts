import { NewsArticle, NewsCategory, NewsMedia, ArticleStatus, ArticleTranslation, NewsLanguage, ArticleSourceReference } from '../types/news';
import { Language } from '../constants/translations';
import { triggerNotification } from './notifications';
import { safeFetch } from './api';
import { FULL_ARTICLE_TRANSLATIONS } from '../data/fullArticleContentTranslations';

const ARTICLES_STORAGE_KEY = 'nws_news_articles_v1';
const ARTICLES_BACKUP_KEY = 'nws_news_articles_backup_v1';
const CATEGORIES_STORAGE_KEY = 'nws_news_categories_v1';
const KNOWN_SERVER_IDS_KEY = 'nws_known_server_article_ids_v1';
const DELETED_ARTICLE_IDS_KEY = 'nws_deleted_article_ids_v1';

export const DEFAULT_CATEGORIES: NewsCategory[] = [
  {
    id: 'cat-politica',
    name: 'Politica & Sovranità',
    slug: 'politica-sovranita',
    description: 'Notizie ufficiali su riforme istituzionali, democrazia diretta e stato di diritto.',
    color: '#0a1c3e',
    icon: 'Landmark',
    isSystem: true
  },
  {
    id: 'cat-economia',
    name: 'Economia & Finanza',
    slug: 'economia-finanza',
    description: 'Progetti di sostenibilità, fondi comunitari e sistemi monetari equo-solidali.',
    color: '#c5a880',
    icon: 'TrendingUp',
    isSystem: true
  },
  {
    id: 'cat-diritti',
    name: 'Diritti & Costituzione',
    slug: 'diritti-costituzione',
    description: 'Garanzie dei cittadini, privacy digitale, libertà fondamentali e tutela legale.',
    color: '#10b981',
    icon: 'ShieldCheck',
    isSystem: true
  },
  {
    id: 'cat-tecnologia',
    name: 'Tecnologia & Innovazione',
    slug: 'tecnologia-innovazione',
    description: 'Tecnologie decentralizzate, intelligenza artificiale etica e infrastrutture sovrane.',
    color: '#6366f1',
    icon: 'Cpu',
    isSystem: true
  },
  {
    id: 'cat-cultura',
    name: 'Cultura & Società',
    slug: 'cultura-societa',
    description: 'Eventi comunitari, arte, istruzione libera e patrimonio della comunità sovrana.',
    color: '#ec4899',
    icon: 'Globe',
    isSystem: true
  }
];

export const INITIAL_ARTICLES: NewsArticle[] = [
  {
    id: 'art-111',
    title: "Il Flagello Silente: La Piaga dello Sfruttamento Minorile e l'Impegno Globale del New World State",
    slug: 'il-flagello-silente-la-piaga-dello-sfruttamento-minorile-e-limpegno-globale-del-new-world-state',
    categoryId: 'cat-diritti',
    intro: "Un'inchiesta approfondita sulle drammatiche dinamiche del lavoro forzato e dello sfruttamento minorile nel mondo, con il manifesto d'azione e le tutele universali promosse dal New World State per restituire futuro e dignità all'infanzia.",
    content: `Oltre 160 milioni di bambini nel mondo sono oggi intrappolati nelle maglie del lavoro minorile, costretti a sacrificare istruzione, salute e dignità in contesti di estrema vulnerabilità economica e geopolitica. Dalle miniere di cobalto e coltan dell'Africa subsahariana alle filiere tessili del Sud-Est asiatico, fino alle piantagioni agricole dell'America Latina e alle periferie invisibili delle metropoli occidentali, lo sfruttamento dell'infanzia rappresenta una delle ferite più profonde e intollerabili dell'ordine economico contemporaneo.

## La dimensione invisibile dell'emergenza globale

I dati delle organizzazioni internazionali certificano una battuta d'arresto senza precedenti nella lotta globale allo sfruttamento dei minori. Quasi la metà dei bambini impiegati nel lavoro forzato si trova in condizioni di lavoro pericoloso, esposta a sostanze tossiche, macchinari pesanti e orari disumani. Non si tratta di una fatalità geografica o culturale, ma della conseguenza diretta di catene di fornitura globalizzate strutturate sulla compressione spietata dei costi di produzione e sulla deregolamentazione selvaggia.

> "Un modello economico che fonda il proprio profitto o la propria competitività industriale sul lavoro forzato di un solo bambino è un modello intrinsecamente fallimentare e moralmente illegittimo. La sovranità dei popoli inizia dalla tutela incondizionata dell'infanzia."
> — Manifesto per la Dignità Umana, Assemblea Generale New World State

## Catene di fornitura opache e la responsabilità delle multinazionali

Mentre le grandi multinazionali tecnologiche, energetiche e dell'alta moda presentano bilanci di sostenibilità patinati, le materie prime essenziali per batterie, smartphone e abbigliamento low-cost continuano a essere estratte e lavorate da mani infantili lungo catene di subappalto intenzionalmente frammentate per eludere responsabilità penali e civili.

I meccanismi di certificazione volontaria e di audit aziendale si sono dimostrati inadeguati:
* Mancanza di ispezioni indipendenti senza preavviso nei siti estrattivi e manifatturieri remoti.
* Complice connivenza dei governi locali in cerca di investimenti esteri a qualsiasi costo sociale.
* Assenza di tracciabilità inviolabile dal punto di estrazione della materia prima al prodotto finito al consumo.
* Impunità giuridica transnazionale favorita dalla frammentazione giurisdizionale degli stati tradizionali.

## La Carta dei Diritti dell'Infanzia e l'Azione Diretta del New World State

Di fronte all'inerzia delle diplomazie convenzionali, il New World State 1.0 dichiara lo sfruttamento minorile un crimine contro la famiglia umana universale e attiva una serie di misure vincolanti per la propria comunità sovrana:

1. **Tracciabilità Crittografica Sovrana delle Filiere**: Ogni bene scambiato o certificato all'interno della rete economica del New World State deve disporre di un passaporto digitale con attestazione notarile decentralizzata che certifichi l'assoluta assenza di manodopera minorile lungo tutti i livelli della filiera.
2. **Fondo Sovrano di Riscatto e Istruzione Libera**: Stanziamento immediato di risorse a sostegno di borse di studio, centri educativi comunitari e reddito di dignità per le famiglie a basso reddito, per consentire ai minori di abbandonare il lavoro e rientrare stabilmente nei percorsi formativi.
3. **Blacklist Internazionale Pubblica delle Corporation Complici**: Istituzione di un registro pubblico immutabile accessibile ai cittadini globali in cui vengono segnalate e boicottate le aziende che beneficiano direttamente o indirettamente del lavoro forzato minorile.
4. **Accademia dei Custodi dell'Infanzia**: Una rete permanente di volontari, cronisti investigativi e giuristi sovrani impegnata sul campo nella documentazione e nel soccorso tempestivo di minori in condizioni di schiavitù o tratta.

## Un Patto Fondativo per il Futuro delle Nuove Generazioni

Proteggere i bambini non è un atto di carità, ma il pilastro irrinunciabile su cui costruire un nuovo ordine sociale basato sulla giustizia, sull'armonia universale e sulla pace duratura. La Costituzione Fondativa del New World State sancisce il diritto di ogni fanciullo a giocare, studiare, sognare e crescere libero da ogni forma di violenza e ricatto economico. Invitiamo tutti i cittadini, le comunità indipendenti e le organizzazioni etiche a unire le forze in questa battaglia di civiltà.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1200&q=80',
        caption: "Tutela dell'infanzia, diritto all'istruzione e dignità inviolabile nel New World State.",
        credit: "Foto: Ben White (Unsplash) / Licenza Editoriale Libera"
      }
    ],
    videos: [],
    tags: ['#DirittiUmani', '#Infanzia', '#GiustiziaSociale', '#NewWorldState', '#Solidarietà'],
    relatedArticleIds: ['art-102', 'art-101'],
    authorId: 1004,
    authorName: 'Elenor Vance (Cronista Capo)',
    authorRole: 'Cronista Diritti Umani',
    status: 'pubblicato',
    createdAt: '2026-08-26T09:00:00.000Z',
    publishedAt: '2026-08-26T10:00:00.000Z',
    updatedAt: '2026-08-26T10:00:00.000Z',
    isFeatured: true,
    viewsCount: 2180,
    sources: [
      {
        title: "Global Estimates of Child Labour: Results and Trends",
        publisher: "ILO & UNICEF Global Report",
        url: "https://www.ilo.org/global/topics/child-labour",
        date: "2024",
        notes: "Dati statistici sui 160 milioni di minori nel lavoro minorile e 79 milioni in occupazioni a rischio."
      },
      {
        title: "Convenzione Internazionale sui Diritti dell'Infanzia e dell'Adolescenza",
        publisher: "Nazioni Unite / UNICEF",
        url: "https://www.unicef.org/child-rights-convention",
        date: "2026",
        notes: "Principi fondativi sul diritto alla crescita protetta e divieto di sfruttamento economico."
      },
      {
        title: "Investigation into Mineral Supply Chains and Human Rights Protection",
        publisher: "Reuters & Associated Press Special Inquiry",
        url: "https://www.reuters.com",
        date: "2025",
        notes: "Dossier investigativo sulla tracciabilità delle filiere di estrazione mineraria."
      }
    ],
    referenceNotes: "Inchiesta giornalistica redatta previa consultazione diretta dei rapporti congiunti ILO/UNICEF, delle risoluzioni dell'Assemblea Generale NWS e dei dossier investigativi delle agenzie di stampa internazionali accreditate. I dati sono stati verificati con rigorosi criteri di fact-checking editoriale.",
    photoCredits: "Fotografia di copertina: Ben White / Unsplash (Licenza Libera). Grafica e schemi: Archivio Ufficio Stampa New World State.",
    translations: {
      en: {
        title: "The Silent Scourge: The Plague of Child Labour and the Global Commitment of the New World State",
        intro: "An in-depth investigation into the tragic dynamics of forced child labour around the world, presenting the manifesto of action and universal safeguards promoted by the New World State to restore dignity and a future to children.",
        content: `Over 160 million children worldwide are currently trapped in child labour, forced to sacrifice education, health, and human dignity in contexts of severe economic and geopolitical vulnerability. From the cobalt and coltan mines of sub-Saharan Africa to the textile sweatshops of South-East Asia, from agricultural plantations across Latin America to the invisible peripheries of Western metropolises, the exploitation of childhood remains one of the deepest and most intolerable wounds of the contemporary global economy.

## The Invisible Dimension of the Global Emergency

Data from international organizations confirm an unprecedented setback in the global fight against child exploitation. Nearly half of all children engaged in forced labour endure hazardous conditions, exposed to toxic chemicals, heavy machinery, and inhumane working hours. This is not a geographical or cultural inevitability, but the direct consequence of globalized supply chains engineered for ruthless cost compression and deregulation.

> "An economic model that builds its profit or industrial competitiveness on the forced labour of a single child is an inherently bankrupt and morally illegitimate model. People's sovereignty begins with the unconditional protection of childhood."
> — Manifesto for Human Dignity, New World State General Assembly

## Opaque Supply Chains and Corporate Responsibility

While major multinational technology, energy, and fast-fashion corporations publish glossy sustainability reports, essential raw materials for batteries, smartphones, and low-cost apparel continue to be extracted and processed by children's hands along subcontracting chains intentionally fragmented to evade criminal and civil liability.

Voluntary corporate certification and auditing mechanisms have proven thoroughly inadequate:
* Lack of unannounced, independent inspections in remote mining and manufacturing hubs.
* Complicity of local authorities seeking foreign investments at any social cost.
* Absence of tamper-proof traceability from the raw material extraction point to final retail consumption.
* Transnational legal impunity enabled by the jurisdictional fragmentation of traditional nation-states.

## The Charter of Children's Rights and Direct Action by the New World State

Faced with the inertia of conventional diplomacies, New World State 1.0 declares child exploitation a crime against the universal human family and enacts binding measures for its sovereign community:

1. **Sovereign Cryptographic Supply Chain Traceability**: Every good exchanged or certified within the New World State economic network must hold a digital passport with decentralized notarization certifying the complete absence of child labour across every supply tier.
2. **Sovereign Redemption and Free Education Fund**: Immediate allocation of resources to fund scholarships, community educational centers, and dignity allowances for low-income families, enabling children to leave hazardous work and return permanently to education.
3. **Public International Blacklist of Complicit Corporations**: Establishment of an immutable, publicly accessible registry alerting citizens to corporations directly or indirectly benefiting from forced child labour.
4. **Academy of Childhood Custodians**: A permanent network of volunteers, investigative journalists, and sovereign jurists dedicated to documenting violations and securing immediate rescue for children in conditions of slavery or trafficking.

## A Foundational Pact for the Future of Rising Generations

Protecting children is not an act of charity, but the essential cornerstone upon which to build a new social order founded on justice, universal harmony, and lasting peace. The Foundational Constitution of the New World State guarantees every child the right to play, learn, dream, and grow free from violence and economic extortion. We invite all sovereign citizens, independent communities, and ethical organizations to unite in this historic civil battle.`
      },
      fr: {
        title: "Le Fléau Silencieux : Le Ravage du Travail des Enfants et l'Engagement Mondial du New World State",
        intro: "Une enquête approfondie sur les dynamiques dramatiques du travail forcé des enfants dans le monde, avec le manifeste d'action et les protections universelles du New World State.",
        content: `Plus de 160 millions d'enfants dans le monde sont aujourd'hui pris au piège du travail forcé, contraints de sacrifier éducation, santé et dignité humaine dans des contextes d'extrême vulnérabilité économique et géopolitique. Des mines de cobalt et de coltan d'Afrique subsaharienne aux ateliers textiles d'Asie du Sud-Est, des plantations agricoles d'Amérique latine aux périphéries invisibles des métropoles occidentales, l'exploitation de l'enfance demeure l'une des blessures les plus intolérables de l'économie mondiale contemporaine.

## La dimension invisible de l'urgence mondiale

Les données des organisations internationales confirment un recul sans précédent dans la lutte contre l'exploitation des mineurs. Près de la moitié des enfants astreints au travail forcé subissent des conditions dangereuses, exposés à des produits chimiques toxiques, à des machines lourdes et à des horaires inhumains. Il ne s'agit pas d'une fatalité géographique, mais de la conséquence directe de chaînes d'approvisionnement mondialisées conçues pour la compression impitoyable des coûts.

> "Un modèle économique qui fonde son profit ou sa compétitivité industrielle sur le travail forcé d'un seul enfant est un modèle intrinsèquement en faillite et moralement illégitime. La souveraineté des peuples commence par la protection inconditionnelle de l'enfance."
> — Manifeste pour la Dignité Humaine, Assemblée Générale du New World State

## Chaînes d'approvisionnement opaques et responsabilité des multinationales

Alors que les grandes multinationales de la technologie, de l'énergie et de la mode rapide publient des rapports de durabilité soignés, les matières premières indispensables continuent d'être extraites et transformées par des mains d'enfants le long de filières de sous-traitance fragmentées pour échapper aux poursuites civiles et pénales.

Les mécanismes d'audit d'entreprise et de certification volontaire ont démontré leur inefficacité totale :
* Absence d'inspections indépendantes et inopinées sur les sites isolés.
* Complicité des gouvernements locaux en quête d'investissements à tout prix.
* Absence de traçabilité infalsifiable du point d'extraction au consommateur final.
* Impunité juridique transnationale favorisée par le morcellement juridictionnel.

## La Charte des Droits de l'Enfance et l'Action Directe du New World State

Face à l'inertie des diplomaties traditionnelles, New World State 1.0 déclare l'exploitation infantile crime contre l'humanité universelle et adopte des mesures contraignantes :

1. **Traçabilité Cryptographique Souveraine des Filières** : Passeport numérique décentralisé obligatoire certifiant l'absence absolue de travail des enfants à chaque échelon de production.
2. **Fonds Souverain de Rachat et Éducation Gratuite** : Allocation directe de bourses et d'un revenu de dignité pour permettre aux enfants de quitter le travail et de retrouver l'école.
3. **Blacklist Internationale Publique des Entreprises Complices** : Registre public immuable signalant et boycottant les firmes tirant profit du travail des enfants.
4. **Académie des Gardiens de l'Enfance** : Réseau permanent de juristes, volontaires et journalistes d'investigation pour le secours immédiat des mineurs exploités.

## Un Pacte Fondateur pour l'Avenir des Nouvelles Générations

Protéger les enfants n'est pas un acte de charité, mais le pilier fondamental d'un nouvel ordre social fondé sur la justice et la paix. La Constitution du New World State garantit à chaque enfant le droit de jouer, d'apprendre, de rêver et de grandir à l'abri de toute violence.`
      },
      es: {
        title: "El Flagelo Silente: La Plaga del Trabajo Infantil y el Compromiso Global del New World State",
        intro: "Una investigación profunda sobre la dramática realidad del trabajo infantil forzado en el mundo, con el manifiesto de acción y garantías universales del New World State.",
        content: `Más de 160 millones de niños en el mundo están hoy atrapados en las redes del trabajo infantil, obligados a sacrificar educación, salud y dignidad humana en contextos de extrema vulnerabilidad económica y geopolítica. Desde las minas de cobalto y coltán del África subsahariana hasta los talleres textiles del Sudeste Asiático, las plantaciones agrícolas de América Latina y las periferias invisibles de las metrópolis occidentales, la explotación de la infancia representa una de las heridas más profundas e intolerables de la economía global contemporánea.

## La dimensión invisible de la emergencia global

Los datos de los organismos internacionales certifican un retroceso sin precedentes en la lucha contra la explotación de menores. Casi la mitad de los niños sometidos a trabajos forzados sufren condiciones de alto riesgo, expuestos a sustancias tóxicas, maquinaria pesada y jornadas extenuantes. No es una fatalidad cultural, sino la consecuencia directa de cadenas de suministro globales diseñadas para abaratar costes sin escrúpulos.

> "Un modelo económico que basa su beneficio o su competitividad en el trabajo forzado de un solo niño es intrínsecamente ilegítimo y moralmente quebrado. La soberanía de los pueblos comienza con la protección incondicional de la infancia."
> — Manifiesto por la Dignidad Humana, Asamblea General del New World State

## Cadenas de suministro opacas y responsabilidad corporativa

Mientras grandes corporaciones publican lujosos informes de sostenibilidad, las materias primas fundamentales para baterías, teléfonos móviles y moda rápida siguen extrayéndose y procesándose con manos infantiles mediante cadenas de subcontratación fragmentadas para evadir responsabilidades legales.

Los sistemas tradicionales de auditoría voluntaria han fracasado:
* Carencia de inspecciones independientes e imprevistas en áreas mineras remotas.
* Complicidad de autoridades locales interesadas en captar inversiones a cualquier coste.
* Inexistencia de trazabilidad inmutable desde el yacimiento hasta el consumidor.
* Impunidad jurídica transnacional propiciada por la división de fronteras convencionales.

## La Carta de Derechos de la Infancia y la Acción Directa del New World State

Ante la inacción de la diplomacia tradicional, New World State 1.0 declara la explotación infantil un crimen contra la familia humana universal e instaura medidas de obligado cumplimiento:

1. **Trazabilidad Criptográfica Soberana de la Cadena de Suministro**: Pasaporte digital inmutable que certifica el origen limpio de cualquier producto dentro del circuito económico soberano.
2. **Fondo Soberano de Rescate y Educación Gratuita**: Recursos directos para becas, comedores escolares y rentas de dignidad para apartar a los menores del trabajo.
3. **Lista Negra Internacional de Corporaciones Cómplices**: Registro público accesible a toda la ciudadanía mundial para boicotear a las empresas infractoras.
4. **Academia de Custodios de la Infancia**: Red de juristas, periodistas y voluntarios dedicada al rescate e integración de menores en situación de esclavitud.

## Un Pacto Fundacional para el Futuro de las Nuevas Generaciones

Proteger a la infancia no es caridad, sino el cimiento indispensable de un orden mundial justo y fraterno. La Constitución del New World State garantiza el derecho de cada niño a educarse, jugar y soñar libre de violencia.`
      },
      pt: {
        title: "O Flagelo Silencioso: A Chaga do Trabalho Infantil e o Compromisso Global do New World State",
        intro: "Uma investigação aprofundada sobre a exploração infantil no mundo, com o manifesto de ação e salvaguardas universais do New World State para devolver dignidade às crianças.",
        content: `Mais de 160 milhões de crianças no mundo estão hoje encurraladas no trabalho infantil forçado, sacrificando educação, saúde e dignidade humana. Desde as minas de cobalto na África até os setores têxteis na Ásia e lavouras na América Latina, a exploração infantil é uma chaga intolerável da economia contemporânea.

## A dimensão invisível da emergência global

Organizações internacionais apontam um retrocesso alarmante. Metade dessas crianças trabalham em condições perigosas, manipulando químicos tóxicos e maquinários pesados sob jornadas desumanas. Isso decorre diretamente da precarização das cadeias globais de suprimentos.

> "Um modelo produtivo que obtém lucro com o trabalho forçado de uma única criança é falho e moralmente ilegítimo."
> — Manifesto da Dignidade Humana, New World State

## Cadeias de suprimento opacas e ação soberana

Grandes corporações continuam a usar subcontratações obscuras para escapar da fiscalização e da responsabilidade jurídica.

O New World State 1.0 estabelece medidas diretas e irrevogáveis:
1. **Rastreabilidade Criptográfica Soberana**: Passaportes digitais auditáveis via blockchain para certificar a ausência total de mão de obra infantil.
2. **Fundo Soberano de Educação Gratuita**: Rendas de dignidade para as famílias e bolsas de estudo para garantir o regresso das crianças à escola.
3. **Lista Pública de Boicote a Empresas Cúmplices**: Registro aberto para transparência global.
4. **Guardiões da Infância**: Força-tarefa jurídica e humanitária de proteção ativa aos menores.`
      },
      ru: {
        title: "Безмолвное бедствие: бремя детского труда и глобальные обязательства New World State",
        intro: "Глубокое расследование проблемы детского труда и эксплуатации в мире, с манифестом действий и универсальными гарантиями New World State.",
        content: `Более 160 миллионов детей по всему миру вовлечены в принудительный детский труд, лишаясь права на образование, здоровье и человеческое достоинство. От кобальтовых шахт Африки до швейных производств Азии и плантаций Латинской Америки — эксплуатация детей остается одной из самых тяжелых ран мировой экономики.

## Невидимый масштаб кризиса

Почти половина работающих детей трудятся в опасных условиях: с токсичными веществами, тяжелой техникой и изнурительным графиком. Это прямой результат погони транснациональных корпораций за снижением издержек.

> "Экономическая система, строящая свою прибыль на принудительном труде хотя бы одного ребенка, является банкротом и морально нелегитимна."
> — Манифест человеческого достоинства, New World State

## План прямого действия New World State 1.0

1. **Криптографическая суверенная прослеживаемость**: Цифровые паспорта продукции, гарантирующие отсутствие детского труда по всей цепочке поставок.
2. **Суверенный фонд бесплатного образования**: Выплата стипендий и пособий семьям для возвращения детей в школы.
3. **Международный публичный реестр корпораций-нарушителей**: Открытый реестр для гражданского бойкота недобросовестных компаний.
4. **Академия защитников детства**: Сеть юристов и волонтеров для оперативного спасения детей из рабства.`
      },
      hi: {
        title: "मूक विपत्ति: बाल श्रम का अभिशाप और New World State की वैश्विक प्रतिबद्धता",
        intro: "दुनिया भर में बाल श्रम के शोषण पर गहन जांच और बच्चों के भविष्य व सम्मान की रक्षा के लिए New World State का वैश्विक घोषणापत्र।",
        content: `विश्व भर में 16 करोड़ से अधिक बच्चे बाल श्रम में फंसे हुए हैं, जो अत्यधिक आर्थिक और भू-राजनीतिक संकट के बीच शिक्षा, स्वास्थ्य और मानवीय गरिमा का त्याग करने को मजबूर हैं। अफ्रीका की खदानों से लेकर एशिया के कपड़ा कारखानों और लैटिन अमेरिका के खेतों तक, बाल शोषण आधुनिक वैश्विक अर्थव्यवस्था का एक असहनीय घाव है।

## वैश्विक आपातकाल का अनदेखा पहलू

जबरन श्रम में लगे लगभग आधे बच्चे खतरनाक परिस्थितियों में काम करते हैं, जहां वे जहरीले रसायनों और अमानवीय कामकाजी घंटों के शिकार होते हैं। यह लागत कम करने के लिए बनाई गई अनियंत्रित आपूर्ति श्रृंखलाओं का सीधा परिणाम है।

> "जो आर्थिक मॉडल एक भी बच्चे के बंधुआ श्रम पर अपना लाभ खड़ा करता है, वह नैतिक रूप से अवैध है।"
> — मानव गरिमा घोषणापत्र, New World State महासभा

## New World State 1.0 की प्रत्यक्ष कार्ययोजना

1. **संप्रभु क्रिप्टोग्राफिक आपूर्ति श्रृंखला ट्रैकिंग**: आपूर्ति श्रृंखला में बाल श्रम की पूर्ण अनुपस्थिति प्रमाणित करने के लिए विकेंद्रीकृत डिजिटल पासपोर्ट।
2. **मुफ्त शिक्षा एवं गरिमा कोष**: बच्चों को श्रम से मुक्त कर स्कूल वापस लाने हेतु परिवारों के लिए छात्रवृत्ति और वित्तीय सहायता।
3. **दोषी बहुराष्ट्रीय कंपनियों की सार्वजनिक ब्लैकलिस्ट**: बाल श्रम से लाभ कमाने वाली कंपनियों के खिलाफ खुला वैश्विक रजिस्टर।
4. **बाल संरक्षक अकादमी**: बाल तस्करी और शोषण के खिलाफ कानूनी और मानवीय सुरक्षा नेटवर्क।`
      },
      bn: {
        title: "নীরব সংকট: শিশুশ্রমের অভিশাপ এবং New World State-এর বৈশ্বিক অঙ্গীকার",
        intro: "বিশ্বজুড়ে জবরদস্তিমূলক শিশুশ্রম এবং চরম শোষণের বিরুদ্ধে একটি গভীর অনুসন্ধানী প্রতিবেদন, যাতে শিশুদের মর্যাদা ও ভবিষ্যৎ পুনরুদ্ধারে New World State-এর সার্বজনীন কর্মপরিকল্পনা ও সুরক্ষা রূপরেখা তুলে ধরা হয়েছে।",
        content: `বর্তমানে বিশ্বজুড়ে ১৬ কোটিরও বেশি শিশু জোরপূর্বক শ্রমে নিযুক্ত রয়েছে, যারা চরম অর্থনৈতিক ও ভূ-রাজনৈতিক ঝুঁকির মুখে শিক্ষা, স্বাস্থ্য এবং মৌলিক মানবিক মর্যাদা বিসর্জন দিতে বাধ্য হচ্ছে। সাব-সাহারান আফ্রিকার কোবাল্ট ও কোল্টান খনি থেকে শুরু করে দক্ষিণ-পূর্ব এশিয়ার পোশাক কারখানা, ল্যাটিন আমেরিকার কৃষিখামার থেকে পশ্চিমা মহানগরীর অদৃশ্য বস্তি এলাকা পর্যন্ত—শিশুদের এই শোষণ সমসাময়িক বৈশ্বিক অর্থনীতির সবচেয়ে বেদনাদায়ক ও অসহনীয় ক্ষতগুলোর একটি।

## বৈশ্বিক জরুরি পরিস্থিতির অদৃশ্য রূপ

আন্তর্জাতিক সংস্থাগুলোর সাম্প্রতিক তথ্য নিশ্চিত করে যে শিশুশ্রম নির্মূলে বৈশ্বিক লড়াইয়ে অভূতপূর্ব স্থবিরতা নেমে এসেছে। জবরদস্তিমূলক শ্রমে নিয়োজিত শিশুদের প্রায় অর্ধেকেরও বেশি বিপজ্জনক পরিবেশে কাজ করে, যেখানে তারা বিষাক্ত রাসায়নিক, ভারী যন্ত্রপাতি এবং অমানবিক কর্মঘণ্টার শিকার হয়। এটি কোনো ভৌগোলিক বা সাংস্কৃতিক নিয়তি নয়, বরং উৎপাদন খরচ কমানো এবং অনিয়ন্ত্রিত বাণিজ্যের জন্য নির্মিত বৈশ্বিক সরবরাহ শৃঙ্খলের সরাসরি পরিণতি।

> "যে অর্থনৈতিক ব্যবস্থা একটি একক শিশুর জবরদস্তিমূলক শ্রমের ওপর ভিত্তি করে মুনাফা বা শিল্প প্রতিযোগিতা গড়ে তোলে, তা নীতিগতভাবে দেউলিয়া এবং নৈতিকভাবে অবৈধ। জনগণের প্রকৃত সার্বভৌমত্ব শুরু হয় শৈশবের নিঃশর্ত সুরক্ষার মধ্য দিয়ে।"
> — মানব মর্যাদার ঘোষণাপত্র, New World State সাধারণ পরিষদ

## অস্বচ্ছ সরবরাহ শৃঙ্খল এবং বহুজাতিক কর্পোরেশনের দায়

যদিও শীর্ষস্থানীয় প্রযুক্তি, জ্বালানি ও ফ্যাশন কর্পোরেশনগুলো চকচকে টেকসই প্রতিবেদন প্রকাশ করে, তবুও ব্যাটারি, স্মার্টফোন এবং সস্তা পোশাক তৈরির কাঁচামাল শিশুদের হাতেই উত্তোলিত ও প্রক্রিয়াজাত হচ্ছে। আইনি দায় এড়াতে উপ-চুক্তিগুলোর শৃঙ্খল ইচ্ছাকৃতভাবে খণ্ড-বিখণ্ড করে রাখা হয়েছে।

কর্পোরেট স্বেচ্ছাসেবী নিরীক্ষা এবং সার্টিফিকেশন ব্যবস্থা সম্পূর্ণ ব্যর্থ প্রমাণিত হয়েছে:
* প্রত্যন্ত খনি ও উৎপাদন কেন্দ্রে পূর্বঘোষণা ছাড়া স্বাধীন পরিদর্শনের চরম অভাব।
* যে কোনো মূল্যে বিদেশি বিনিয়োগ আকর্ষণের জন্য স্থানীয় কর্তৃপক্ষের পরোক্ষ যোগসাজশ।
* কাঁচামাল উত্তোলন থেকে চূড়ান্ত ভোক্তা পর্যন্ত অপরিবর্তনীয় ডিজিটাল ট্র্যাকিং ব্যবস্থার অনুপস্থিতি।
* ঐতিহ্যবাহী রাষ্ট্রগুলোর আঞ্চলিক সীমানার কারণে সৃষ্ট আন্তর্জাতিক আইনি দায়মুক্তি।

## শিশুদের অধিকার সনদ এবং New World State-এর প্রত্যক্ষ পদক্ষেপ

প্রচলিত কূটনৈতিক নিষ্ক্রিয়তার মুখে, New World State 1.0 শিশুশ্রম ও শোষণকে সমগ্র মানবজাতির বিরুদ্ধে অপরাধ হিসেবে ঘোষণা করেছে এবং নিজস্ব সার্বভৌম নাগরিক সমাজের জন্য বাধ্যতামূলক পদক্ষেপ গ্রহণ করেছে:

1. **সার্বভৌম ক্রিপ্টোগ্রাফিক সরবরাহ শৃঙ্খল নজরদারি**: New World State অর্থনৈতিক নেটওয়ার্কের আওতায় সমস্ত পণ্যের জন্য বিকেন্দ্রীভূত ডিজিটাল পাসপোর্ট থাকা বাধ্যতামূলক, যা সরবরাহ শৃঙ্খলের প্রতিটি ধাপে শিশুশ্রমের সম্পূর্ণ অনুপস্থিতি নিশ্চিত করবে।
2. **সার্বভৌম মুক্তি ও অবৈতনিক শিক্ষা তহবিল**: নিম্ন আয়ের পরিবারগুলোর জন্য বৃত্তি, সামাজিক শিক্ষা কেন্দ্র এবং মর্যাদা ভাতা প্রদানের লক্ষ্যে তাৎক্ষণিক তহবিল বরাদ্দ, যাতে শিশুরা বিপজ্জনক কাজ ছেড়ে স্থায়ীভাবে বিদ্যালয়ে ফিরতে পারে।
3. **জড়িত বহুজাতিক প্রতিষ্ঠানের আন্তর্জাতিক গণ-তালিকা (Blacklist)**: একটি অপরিবর্তনীয় উন্মুক্ত পাবলিক রেজিস্ট্রি, যা শিশুশ্রম থেকে প্রত্যক্ষ বা পরোক্ষভাবে লাভবান হওয়া সংস্থাগুলোর বিরুদ্ধে বিশ্ববাসীকে সতর্ক ও সচেতন করবে।
4. **শৈশব রক্ষক একাডেমি (Custodians of Childhood)**: স্বেচ্ছাসেবক, অনুসন্ধানী সাংবাদিক এবং আন্তর্জাতিক আইনবিদদের একটি স্থায়ী নেটওয়ার্ক, যা দাসত্ব বা পাচারের শিকার শিশুদের তাৎক্ষণিক উদ্ধার ও আইনি সহায়তা প্রদানে নিবেদিত।

## নতুন প্রজন্মের ভবিষ্যতের জন্য একটি মৌলিক চুক্তি

শিশুদের সুরক্ষা প্রদান কোনো করুণার বিষয় নয়, বরং ন্যায়বিচার, সার্বজনীন সম্প্রীতি এবং স্থায়ী শান্তির ওপর ভিত্তি করে একটি নতুন সামাজিক ব্যবস্থা গড়ে তোলার অপরিহার্য ভিত্তিস্তম্ভ। New World State-এর সংবিধান প্রতিটি শিশুর খেলাধুলা, শিক্ষা, স্বপ্ন দেখা এবং সহিংসতা ও অর্থনৈতিক শোষণমুক্ত পরিবেশে বেড়ে ওঠার অধিকার নিশ্চিত করে। আমরা সমস্ত সার্বভৌম নাগরিক, মুক্ত সম্প্রদায় ও নৈতিক সংস্থাকে এই ঐতিহাসিক মানবিক সংগ্রামে ঐক্যবদ্ধ হওয়ার আহ্বান জানাই।`
      },
      zh: {
        title: "无声的祸患：童工剥削问题与新世界国家的全球承诺",
        intro: "关于全球童工与强迫劳动现状的深入调查报告，以及新世界国家为捍卫儿童权益所采取的全球行动宣言。",
        content: `全球有超过1.6亿儿童被迫卷入童工劳动，在严酷的地缘政治与经济环境下失去了接受教育、保障健康和基本尊严的权利。从非洲的矿区到亚洲的制衣厂和拉美的农田，童工剥削依然是当代全球经济中最沉痛的伤疤。

## 隐蔽的全球危机

被迫劳动的儿童中，近半数处于高危工作环境，面临有毒有害化学品和非人道工时的折磨。这并非自然宿命，而是跨国企业为压缩成本而构建的全球供应链所造成的恶果。

> “任何将利润建立在强迫童工基础之上的经济模式，在道德上都是非法的。”
> — 新世界国家人权宣言

## 新世界国家的直接行动举措

1. **主权加密供应链溯源**：强制推行去中心化数字护照，确保认证产品全链条无童工参与。
2. **主权教育救援基金**：为贫困家庭提供尊严补贴和全额助学金，让孩子们彻底重返校园。
3. **涉事跨国企业全球公开黑名单**：设立不可篡改的公共登记册，抵制从童工劳动中获利的企业。
4. **儿童守护者学院**：由法学家和志愿者组成的常设救援网络。`
      },
      ja: {
        title: "静かなる災禍：児童労働の惨禍と新世界国家のグローバルな誓約",
        intro: "世界的な児童労働の過酷な現実に迫る徹底調査と、子どもの尊厳と未来を守るための新世界国家の行動指針。",
        content: `現在、世界で1億6千万人を超える子どもたちが児童労働を強いられ、教育、健康、そして人間の尊厳を奪われています。鉱山から縫製工場、農園に至るまで、子どもの搾取は現代のグローバル経済における最も許されざる悲劇です。

## 新世界国家の主権的アクションプラン

1. **主権的暗号化サプライチェーン追跡**：児童労働の完全な不在を保証する分散型デジタル証明。
2. **教育支援と救済基金**：子どもたちが労働から解放され学校へ復帰するための無償支援。
3. **加担企業のグローバル・ブラックリスト**：児童労働から利益を得る企業を公表しボイコット。
4. **児童守護団ネットワーク**：法学者と有志による緊急救出・保護体制。`
      },
      ar: {
        title: "الكارثة الصامتة: آفة عمالة الأطفال والالتزام العالمي لـ New World State",
        intro: "تحقيق معمق حول الاستغلال والعمل القسري للأطفال حول العالم، مع ميثاق العمل والضمانات الشاملة التي ترعاها New World State.",
        content: `يعاني أكثر من 160 مليون طفل حول العالم من العمل القسري، حيث يُحرمون من التعليم والصحة والكرامة الإنسانية. من مناجم الكوبالت في إفريقيا إلى مصانع النسيج في آسيا ومزارع أمريكا اللاتينية، يبقى استغلال الطفولة وصمة عار في جبين الاقتصاد العالمي.

## خطة عمل New World State 1.0

1. **التتبع الرقمي السيادي لسلاسل الإمداد**: اعتماد جوازات سفر رقمية لا مركزية تضمن خلو المنتجات تماماً من عمالة الأطفال.
2. **صندوق الفداء السيادي والتعليم المجاني**: منح دراسية ومساعدات كرامة للأسر لتمكين الأطفال من العودة الدائمة إلى المدارس.
3. **القائمة السوداء الدولية للشركات المتورطة**: سجل عام لحظر ومقاطعة المؤسسات المستفيدة من استغلال الأطفال.
4. **أكاديمية حماة الطفولة**: شبكة دائمة من الحقوقيين والإعلاميين لإغاثة الأطفال ضحايا الاستعباد والاتجار.`
      }
    }
  },
  {
    id: 'art-104',
    title: 'L\'Impotenza Strategica: Analisi delle Cause Profonde della Paralisi ONU nei Conflitti Attuali',
    slug: 'limpotenza-strategica-analisi-delle-cause-profonde-della-paralisi-onu-nei-conflitti-attuali',
    categoryId: 'cat-politica',
    intro: 'Analisi di approfondimento geopolitico sulla paralisi del Consiglio di Sicurezza ONU nei conflitti contemporanei e sulla necessità di nuove strutture di governance globale decentralizzata.',
    content: `Il sistema di sicurezza collettiva nato nel 1945 mostra crepe strutturali non più rinviabili. Di fronte all'escalation delle crisi internazionali e al ricorso sistematico al diritto di veto da parte dei membri permanenti del Consiglio di Sicurezza, le Nazioni Unite si trovano in uno stato di sostanziale paralisi operativa.

Questo reportage speciale del Giornale Sovrano New World State analizza le ragioni storiche, giuridiche e diplomatiche del blocco istituzionale, proponendo la transizione verso un modello federale di democrazia diretta digitale e risoluzione pacifica delle controversie.

"Senza una riforma radicale che superi i privilegi del dopoguerra," sottolinea il centro studi NWS, "la diplomazia tradizionale continuerà ad arrestarsi di fronte agli interessi particolari delle grandi potenze."`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
        caption: 'Assemblea e Consiglio di Sicurezza delle Nazioni Unite',
        credit: 'Foto: NASA / Unsplash (Pubblico Dominio)'
      }
    ],
    videos: [],
    tags: ['#ONU', '#Geopolitica', '#Diplomazia', '#Pace', '#Sovranità'],
    relatedArticleIds: ['art-101'],
    authorId: 1004,
    authorName: 'Elenor Vance (Cronista Capo)',
    authorRole: 'Cronista Ufficiale',
    status: 'pubblicato',
    createdAt: '2026-08-25T09:09:23.871Z',
    publishedAt: '2026-08-25T09:09:23.871Z',
    updatedAt: '2026-08-25T09:09:23.871Z',
    isFeatured: true,
    viewsCount: 1420,
    sources: [
      {
        title: "Statuto delle Nazioni Unite e Regolamento del Consiglio di Sicurezza",
        publisher: "Nazioni Unite (UN Treaty Collection)",
        url: "https://www.un.org/en/about-us/un-charter",
        date: "1945/2024",
        notes: "Articoli 27 e capitolo VII relativi al potere di veto dei membri permanenti."
      },
      {
        title: "Security Council Report: Monthly Forecast and Veto Analysis",
        publisher: "Security Council Report Research",
        url: "https://www.securitycouncilreport.org",
        date: "2025",
        notes: "Archivio storico dei veti incrociati nelle risoluzioni su teatri di crisi globale."
      }
    ],
    referenceNotes: "Studio geopolitico comparato basato sui bollettini del Consiglio di Sicurezza ONU e sulle direttive di sovranità deliberativa del New World State.",
    photoCredits: "Foto: NASA Archive / Unsplash. Archivio Grafico: New World State Press Authority."
  },
  {
    id: 'art-103',
    title: 'Infrastrutture Decentralizzate: Test del Nodo di Rete e Ridondanza dei Server',
    slug: 'infrastrutture-decentralizzate-test-nodo-rete-ridondanza',
    categoryId: 'cat-tecnologia',
    intro: 'Test di resilienza completato con successo su 12 nodi distribuiti globalmente per garantire l\'operatività ininterrotta del portale.',
    content: `Nelle ultime 48 ore la squadra di tecnici e custodi della rete ha condotto uno stress test sulle infrastrutture di calcolo e memoria distribuita. Il sistema ha dimostrato una tolleranza ai guasti del 99.98%, mantenendo attiva la sincronizzazione dei dati anche durante picchi di affluenza contemporanea.

Il piano di espansione prevede l'integrazione di ulteriori 8 nodi comunitari gestiti direttamente dalle delegazioni regionali con protocolli crittografici a chiave asimmetrica.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
        caption: 'Rete di nodi e connettività globale dello Stato Sovrano.',
        credit: 'Foto: Unsplash Contributor / Licenza Editoriale'
      }
    ],
    videos: [],
    tags: ['#Tecnologia', '#ReteDecentralizzata', '#Cloud', '#Resilienza'],
    relatedArticleIds: ['art-101', 'art-102'],
    authorId: 1003,
    authorName: 'Sophia Chen',
    authorRole: 'Cronista Tecnologico',
    status: 'pubblicato',
    createdAt: '2026-08-24T09:09:23.871Z',
    publishedAt: '2026-08-25T09:09:23.871Z',
    updatedAt: '2026-08-25T09:09:23.871Z',
    isFeatured: false,
    viewsCount: 615,
    sources: [
      {
        title: "Benchmark Report on Distributed Fault Tolerance and P2P Protocols",
        publisher: "NWS Tech Custodians & IEEE",
        url: "https://www.ieee.org",
        date: "2026",
        notes: "Parametri di latenza e test di carico su rete distribuita."
      }
    ],
    referenceNotes: "Dati operativi estratti dai log di monitoraggio della rete decentralizzata dei Custodi Digitali NWS.",
    photoCredits: "Foto: Stock Network Archive / Unsplash."
  },
  {
    id: 'art-102',
    title: 'Protocollo di Trasparenza Finanziaria e Tutela della Privacy dei Cittadini',
    slug: 'protocollo-trasparenza-finanziaria-tutela-privacy',
    categoryId: 'cat-diritti',
    intro: 'Approvato a maggioranza qualificata il nuovo disciplinare a protezione dei dati biometrici e per la riservatezza delle transazioni comunitarie.',
    content: `Il Corpo dei Custodi Digitali ha ratificato il nuovo Protocollo di Trasparenza Finanziaria e Protezione della Riservatezza. Questo regolamento garantisce che nessuna informazione personale sensibile venga ceduta o profilata da soggetti terzi.

Tutti i registri di voto e le transazioni amministrative impiegano firme crittografiche asimmetriche, assicurando che l'identità del singolo cittadino rimanga tutelata e protetta da ingerenze esterne.

I cronisti e i cittadini possono verificare autonomamente i registri di audit tramite il pannello di controllo della rete sovrana.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80',
        caption: 'Crittografia e protezione della privacy nel sistema New World State.',
        credit: 'Foto: Unsplash Tech Collection / Licenza Editoriale'
      }
    ],
    videos: [],
    tags: ['#Privacy', '#Crittografia', '#Sicurezza', '#CustodiDigitali'],
    relatedArticleIds: ['art-101'],
    authorId: 1002,
    authorName: 'Marcus Thorne',
    authorRole: 'Cronista di Stato',
    status: 'pubblicato',
    createdAt: '2026-08-22T09:09:23.871Z',
    publishedAt: '2026-08-23T09:09:23.871Z',
    updatedAt: '2026-08-23T09:09:23.871Z',
    isFeatured: false,
    viewsCount: 890,
    sources: [
      {
        title: "Regolamento Generale sulla Protezione dei Dati e Sovranità Crittografica",
        publisher: "Corpo dei Custodi Digitali NWS",
        url: "https://eur-lex.europa.eu",
        date: "2026",
        notes: "Standard crittografici di riservatezza e audit pubblico."
      }
    ],
    referenceNotes: "Atto legislativo e disciplinare ratificato dal Consiglio dei Custodi Digitali.",
    photoCredits: "Foto: Unsplash Privacy Series / Libera Licenza."
  },
  {
    id: 'art-101',
    title: 'Inaugurazione del Registro Globale e del Portale di Democrazia Diretta 1.0',
    slug: 'inaugurazione-registro-globale-democrazia-diretta-10',
    categoryId: 'cat-politica',
    intro: 'L\'Assemblea Fondativa annuncia l\'apertura del portale sovrano decentralizzato. Tutti i cittadini hanno ora diritto di voto diretto sui referendum federali.',
    content: `Oggi segna una tappa fondamentale nella storia della governance sovrana contemporanea. Con il lancio ufficiale del Registro Globale della Cittadinanza e del Portale di Democrazia Diretta, la nostra comunità digitale stabilisce un nuovo punto di riferimento per l'autodeterminazione, la trasparenza istituzionale e la partecipazione popolare diretta.

I cittadini registrati hanno la facoltà di consultare la Costituzione Fondativa, votare sui referendum attivi e proporre nuove leggi d'iniziativa popolare con tracciabilità crittografica e verifica d'identità in tempo reale.

"La sovranità appartiene alla comunità dei cittadini organizzati in rete," dichiara la nota congiunta del Consiglio di Presidenza e del Corpo dei Custodi Digitali. "Ogni decisione legislativa sarà da oggi discussa apertamente con audit pubblici trasparenti."`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80',
        caption: 'Sessione di apertura dell\'Assemblea Fondativa e del Registro Globale.',
        credit: 'Foto: Archivio Ufficiale New World State / Licenza Sovrana'
      }
    ],
    videos: [
      {
        type: 'video',
        source: 'url',
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        caption: 'Video di presentazione del Registro Sovrano della Cittadinanza.',
        credit: 'Video: Produzione Ufficio Audiovisivi NWS'
      }
    ],
    tags: ['#Democrazia', '#Sovranità', '#Assemblea', '#Costituzione'],
    relatedArticleIds: [],
    authorId: 1001,
    authorName: 'Elenor Vance (Cronista Capo)',
    authorRole: 'Cronista Ufficiale',
    status: 'pubblicato',
    createdAt: '2026-08-20T09:09:23.871Z',
    publishedAt: '2026-08-21T09:09:23.871Z',
    updatedAt: '2026-08-21T09:09:23.871Z',
    isFeatured: true,
    viewsCount: 1240,
    sources: [
      {
        title: "Atto Costitutivo e Proclamazione della Democrazia Diretta Sovrana",
        publisher: "Gazzetta Ufficiale NWS",
        url: "/constitution",
        date: "2026",
        notes: "Documento istituzionale di apertura del Registro Mondiale."
      }
    ],
    referenceNotes: "Comunicato stampa emesso congiuntamente dalla Presidenza dell'Assemblea e dai Custodi del Registro Mondiale.",
    photoCredits: "Foto: Archivio Assembleare Sovrano / New World State."
  },
  {
    id: 'art-105',
    title: 'Fondo Sovrano di Sostegno Comunitario e Finanza Etica Distribuita',
    slug: 'fondo-sovrano-sostegno-comunitario-finanza-etica-distribuita',
    categoryId: 'cat-economia',
    intro: 'Istituito il Fondo Sovrano d\'Investimento Solidale per finanziare progetti di autosufficienza energetica e sviluppo agroalimentare sostenibile.',
    content: `L'Assemblea Federale ha approvato il primo stanziamento programmatico per il Fondo Sovrano di Sostegno Comunitario. Il fondo, gestito con trasparenza su registri crittografici aperti, destina risorse a tasso zero per lo sviluppo di comunità autosufficienti, cooperative di lavoro e infrastrutture ad energia rinnovabile.

Ogni spesa e rendicontazione trimestrale è soggetta ad approvazione diretta da parte dei cittadini attraverso il Portale di Democrazia Diretta, eliminando intermediazioni bancarie speculative e garantendo un impatto sociale reale.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80',
        caption: 'Finanza etica e modelli economici comunitari sostenibili.'
      }
    ],
    videos: [],
    tags: ['#Economia', '#FinanzaEtica', '#FondoSovrano', '#Sostenibilita'],
    relatedArticleIds: ['art-101'],
    authorId: 1002,
    authorName: 'Marcus Thorne',
    authorRole: 'Cronista di Stato',
    status: 'pubblicato',
    createdAt: '2026-08-23T11:00:00.000Z',
    publishedAt: '2026-08-24T08:00:00.000Z',
    updatedAt: '2026-08-24T08:00:00.000Z',
    isFeatured: true,
    viewsCount: 750
  },
  {
    id: 'art-106',
    title: 'Accademia dei Custodi e Diritto Naturale: Programma Educativo Universale',
    slug: 'accademia-dei-custodi-diritto-naturale-programma-educativo-universale',
    categoryId: 'cat-cultura',
    intro: 'Aperte le iscrizioni per i corsi internazionali liberi su sovranità personale, diritti inalienabili e autodeterminazione dei popoli.',
    content: `La Sovrintendenza Culturale di New World State annuncia l'avvio dell'Accademia dei Custodi, un polo didattico aperto e gratuito dedicato alla divulgazione del diritto naturale, della filosofia politica della sovranità e delle pratiche di democrazia partecipativa.

I moduli formativi sono tradotti in 11 lingue ufficiali e guidati da giuristi, filosofi e studiosi indipendenti per fornire ad ogni cittadino gli strumenti teorici e pratici per esercitare consapevolmente la propria sovranità civica.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1200&q=80',
        caption: 'Insegnamento e cultura della sovranità condivisa.'
      }
    ],
    videos: [],
    tags: ['#Cultura', '#Educazione', '#DirittoNaturale', '#Accademia'],
    relatedArticleIds: ['art-101', 'art-102'],
    authorId: 1001,
    authorName: 'Elenor Vance (Cronista Capo)',
    authorRole: 'Cronista Ufficiale',
    status: 'pubblicato',
    createdAt: '2026-08-22T14:30:00.000Z',
    publishedAt: '2026-08-23T10:00:00.000Z',
    updatedAt: '2026-08-23T10:00:00.000Z',
    isFeatured: false,
    viewsCount: 580
  },
  {
    id: 'art-107',
    title: 'Carta dei Diritti Digitali e Inviolabilità della Sovranità Individuale',
    slug: 'carta-diritti-digitali-inviolabilita-sovranita-individuale',
    categoryId: 'cat-diritti',
    intro: 'Risoluzione fondamentale approvata dal Consiglio dei Garanti sulla tutela dell\'integrità biologica e dell\'identità digitale sovrana.',
    content: `La Carta dei Diritti Digitali sancisce il principio di inviolabilità dell'essere umano di fronte all'ingerenza tecnologica incontrollata e al controllo biometrico centralizzato. Nessuna entità esterna ha il diritto di confiscare, profilare o monetizzare l'identità o i dati essenziali dei cittadini sovrani.

Questo testo fondamentale costituisce il pilastro su cui si fonda ogni applicazione e servizio sviluppato all'interno della rete New World State.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80',
        caption: 'Tutela costituzionale e garanzie dei diritti fondamentali.'
      }
    ],
    videos: [],
    tags: ['#Diritti', '#Costituzione', '#CartaDeiDiritti', '#Liberta'],
    relatedArticleIds: ['art-102'],
    authorId: 1002,
    authorName: 'Marcus Thorne',
    authorRole: 'Cronista di Stato',
    status: 'pubblicato',
    createdAt: '2026-08-21T09:00:00.000Z',
    publishedAt: '2026-08-22T08:00:00.000Z',
    updatedAt: '2026-08-22T08:00:00.000Z',
    isFeatured: false,
    viewsCount: 920
  },
  {
    id: 'art-108',
    title: 'Economia Circolare e Moneta di Comunità: Superare l\'Usura Bancaria Tradizionale',
    slug: 'economia-circolare-moneta-comunita-superare-usura-bancaria',
    categoryId: 'cat-economia',
    intro: 'Reportage economico sui circuiti di credito reciproco e sull\'adozione di unità di scambio ancorate al valore del lavoro reale.',
    content: `In un panorama globale dominato da bolle debitorie e svalutazione monetaria, New World State promuove l'adozione di modelli di credito reciproco privi di interesse usuraio. Basati sulla reale capacità produttiva dei membri e su accordi di mutuo soccorso, i circuiti di scambio sovrani proteggono le piccole economie locali dalle oscillazioni speculative internazionali.

L'esperienza pilota ha dimostrato una crescita della fiducia commerciale e una riduzione dell'indebitamento tra le comunità aderenti.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80',
        caption: 'Circuiti di credito reciproco ed economia sovrana.'
      }
    ],
    videos: [],
    tags: ['#Economia', '#CreditoReciproco', '#MonetaSovrana', '#Lavoro'],
    relatedArticleIds: ['art-105'],
    authorId: 1003,
    authorName: 'Sophia Chen',
    authorRole: 'Cronista Tecnologico',
    status: 'pubblicato',
    createdAt: '2026-08-20T16:00:00.000Z',
    publishedAt: '2026-08-21T12:00:00.000Z',
    updatedAt: '2026-08-21T12:00:00.000Z',
    isFeatured: false,
    viewsCount: 670
  },
  {
    id: 'art-109',
    title: 'Intelligenza Artificiale Etica e Sovranità dei Dati nell\'Assemblea Digitale',
    slug: 'intelligenza-artificiale-etica-sovranita-dati-assemblea-digitale',
    categoryId: 'cat-tecnologia',
    intro: 'Linee guida per l\'impiego di modelli linguistici aperti al servizio della sintesi legislativa e della trasparenza amministrativa.',
    content: `L'innovazione tecnologica deve rimanere uno strumento al servizio dell'essere umano e mai un organo di governo non eletto. Nel portale New World State, l'intelligenza artificiale viene impiegata unicamente per la traduzione istantanea, la generazione di bozze di proposte popolari e la trascrizione accessibile degli atti legislativi.

Tutti gli algoritmi impiegati sono aperti a verifica pubblica per garantire l'assenza di filtri ideologici e pregiudizi informativi.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
        caption: 'Trasparenza algoritmica e intelligenza artificiale etica.'
      }
    ],
    videos: [],
    tags: ['#Tecnologia', '#IntelligenzaArtificiale', '#Etica', '#Trasparenza'],
    relatedArticleIds: ['art-103'],
    authorId: 1003,
    authorName: 'Sophia Chen',
    authorRole: 'Cronista Tecnologico',
    status: 'pubblicato',
    createdAt: '2026-08-19T10:00:00.000Z',
    publishedAt: '2026-08-20T09:00:00.000Z',
    updatedAt: '2026-08-20T09:00:00.000Z',
    isFeatured: true,
    viewsCount: 1100
  },
  {
    id: 'art-110',
    title: 'Patrimonio Culturale Mondiale e Rete delle Biblioteche Sovrane Aperte',
    slug: 'patrimonio-culturale-mondiale-rete-biblioteche-sovrane-aperte',
    categoryId: 'cat-cultura',
    intro: 'Iniziativa per la conservazione digitale permanente dei testi storici, filosofici e scientifici liberi da copyright restrittivo.',
    content: `La salvaguardia del sapere universale richiede infrastrutture decentralizzate immuni a censura e revisionismo storico. La Rete delle Biblioteche Sovrane Aperte mette a disposizione della comunità globale decine di migliaia di trattati, manoscritti costituzionali e documenti storici liberamente consultabili e scaricabili in formato aperto.

La cultura è un bene comune inalienabile della famiglia umana e come tale viene protetta e tramandata alle future generazioni.`,
    images: [
      {
        type: 'image',
        source: 'url',
        url: 'https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1200&q=80',
        caption: 'Conservazione della memoria storica e del patrimonio universale.'
      }
    ],
    videos: [],
    tags: ['#Cultura', '#PatrimonioMondiale', '#Biblioteche', '#ConoscenzaLibera'],
    relatedArticleIds: ['art-106'],
    authorId: 1001,
    authorName: 'Elenor Vance (Cronista Capo)',
    authorRole: 'Cronista Ufficiale',
    status: 'pubblicato',
    createdAt: '2026-08-18T12:00:00.000Z',
    publishedAt: '2026-08-19T08:00:00.000Z',
    updatedAt: '2026-08-19T08:00:00.000Z',
    isFeatured: false,
    viewsCount: 830
  }
];

// Helper to generate clean slugs from title
export function generateSlug(title: string): string {
  if (!title) return '';
  return title
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-z0-9\s-]/g, '') // Remove non-alphanumeric chars
    .replace(/\s+/g, '-') // Replace spaces with hyphen
    .replace(/-+/g, '-') // Replace multiple hyphens
    .replace(/^-+|-+$/g, ''); // Trim hyphens
}

// LocalStorage helpers
export function getCategories(): NewsCategory[] {
  try {
    const saved = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('[NEWS-SERVICE] Error reading categories:', e);
  }
  // Save defaults
  saveCategories(DEFAULT_CATEGORIES);
  return DEFAULT_CATEGORIES;
}

export function saveCategories(categories: NewsCategory[], syncToServer = false): void {
  try {
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    window.dispatchEvent(new CustomEvent('nws_news_categories_updated'));
    if (syncToServer) {
      safeFetch('/api/news/categories/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories })
      }).catch(err => console.warn('[NEWS-SERVICE] Category sync error:', err));
    }
  } catch (e) {
    console.error('[NEWS-SERVICE] Error saving categories:', e);
  }
}

let inFlightCatSync: Promise<NewsCategory[]> | null = null;
let lastCatSyncTimestamp = 0;

export async function syncCategoriesWithServer(force = false): Promise<NewsCategory[]> {
  const now = Date.now();
  if (!force && now - lastCatSyncTimestamp < 15000) {
    return getCategories();
  }
  if (inFlightCatSync) return inFlightCatSync;

  inFlightCatSync = (async () => {
    try {
      lastCatSyncTimestamp = Date.now();
      const res = await safeFetch('/api/news/categories');
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.categories)) {
          const defaultById = new Map(DEFAULT_CATEGORIES.map(c => [c.id, c]));
          const serverCats: NewsCategory[] = data.categories.map((c: any) => ({
            ...c,
            icon: c.icon || defaultById.get(c.id)?.icon || 'Tag'
          }));
          const localCats = getCategories();

          if (serverCats.length === 0 && localCats.length > 0) {
            await safeFetch('/api/news/categories/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ categories: localCats })
            }).catch(() => {});
            return localCats;
          }

          const mergedMap = new Map<string, NewsCategory>();
          serverCats.forEach(c => mergedMap.set(c.id, c));

          // Preserve any custom categories created locally that aren't in DB yet
          let hasNewLocalCustom = false;
          for (const lc of localCats) {
            if (!mergedMap.has(lc.id) && !lc.isSystem) {
              mergedMap.set(lc.id, lc);
              hasNewLocalCustom = true;
            }
          }

          const merged = Array.from(mergedMap.values());
          saveCategories(merged, hasNewLocalCustom);
          return merged;
        }
      }
    } catch (e) {
      // Quiet offline fallback
    } finally {
      inFlightCatSync = null;
    }
    return getCategories();
  })();

  return inFlightCatSync;
}

export function addCategory(category: Omit<NewsCategory, 'id' | 'slug'>): NewsCategory {
  const current = getCategories();
  const slug = generateSlug(category.name);
  const newCat: NewsCategory = {
    ...category,
    id: `cat-custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    slug: slug || `categoria-${Date.now()}`
  };
  const updated = [newCat, ...current];
  saveCategories(updated, true);
  return newCat;
}

export function updateCategory(id: string, updates: Partial<NewsCategory>): void {
  const current = getCategories();
  const updated = current.map(cat => {
    if (cat.id === id) {
      const newName = updates.name !== undefined ? updates.name : cat.name;
      return {
        ...cat,
        ...updates,
        slug: generateSlug(newName)
      };
    }
    return cat;
  });
  saveCategories(updated, true);
}

export function deleteCategory(id: string): void {
  const current = getCategories();
  const filtered = current.filter(cat => cat.id !== id || cat.isSystem);
  saveCategories(filtered, true);
}

// Normalizza lo stato dell'articolo in uno dei valori ufficiali del New World State
export function normalizeArticleStatus(status?: string): ArticleStatus {
  if (!status) return 'bozza';
  const s = String(status).toLowerCase().trim();
  if (s === 'pubblicato' || s === 'published' || s === 'approvato' || s === 'approved') return 'pubblicato';
  if (s === 'in_moderazione' || s === 'pending' || s === 'in_attesa' || s === 'moderation') return 'in_moderazione';
  if (s === 'in_revisione' || s === 'revision' || s === 'changes_requested') return 'in_revisione';
  if (s === 'rifiutato' || s === 'rejected' || s === 'respinto') return 'rifiutato';
  return 'bozza';
}

function getBackupArticles(): NewsArticle[] {
  try {
    const raw = localStorage.getItem(ARTICLES_BACKUP_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(a => a && a.id && !String(a.id).startsWith('art-synth-')).map((a: NewsArticle) => ({
          ...a,
          status: normalizeArticleStatus(a.status)
        }));
      }
    }
  } catch {}
  return [];
}

function saveBackupArticles(articles: NewsArticle[], deletedIdsOverride?: Set<string>): void {
  try {
    const deletedIds = deletedIdsOverride || getDeletedArticleIds();
    const existingBackup = getBackupArticles();
    const seedIds = new Set(INITIAL_ARTICLES.map(a => String(a.id)));
    const map = new Map<string, NewsArticle>();

    for (const a of existingBackup) {
      if (a && a.id && !deletedIds.has(String(a.id)) && !seedIds.has(String(a.id))) {
        map.set(String(a.id), a);
      }
    }
    for (const a of articles) {
      if (a && a.id && !deletedIds.has(String(a.id)) && !String(a.id).startsWith('art-synth-')) {
        if (!seedIds.has(String(a.id))) {
          map.set(String(a.id), { ...a, status: normalizeArticleStatus(a.status) });
        }
      }
    }
    const list = Array.from(map.values()).sort(
      (a, b) => new Date(b.updatedAt || b.publishedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.publishedAt || a.createdAt || 0).getTime()
    );
    localStorage.setItem(ARTICLES_BACKUP_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors on backup snapshot
  }
}

function removeArticleFromBackup(id: string): void {
  try {
    const targetId = String(id);
    const filtered = getBackupArticles().filter(a => String(a.id) !== targetId);
    localStorage.setItem(ARTICLES_BACKUP_KEY, JSON.stringify(filtered));
  } catch {}
}

// Articles Management
function isTestArticle(id?: string, title?: string): boolean {
  const s = String(id || '').toLowerCase().trim();
  const t = String(title || '').toLowerCase().trim();
  return (
    s.startsWith('art-test-') ||
    s.startsWith('art-verify-') ||
    s.startsWith('art-synth-') ||
    t.startsWith('test fallback') ||
    t.startsWith('test fix') ||
    t.includes('articolo di test diagnostico')
  );
}

export function getArticles(): NewsArticle[] {
  const deletedIds = getDeletedArticleIds();
  let primary: NewsArticle[] = [];
  try {
    const saved = localStorage.getItem(ARTICLES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        primary = parsed
          .filter((a: NewsArticle) => a && a.id && !deletedIds.has(String(a.id)) && !isTestArticle(String(a.id), a.title))
          .map((a: NewsArticle) => ({
            ...a,
            status: normalizeArticleStatus(a.status)
          }));
      }
    }
  } catch (e) {
    console.error('[NEWS-SERVICE] Error reading articles:', e);
  }

  const backup = getBackupArticles().filter(a => !deletedIds.has(String(a.id)) && !isTestArticle(String(a.id), a.title));
  if (primary.length > 0) {
    if (backup.length > 0) {
      const existingIds = new Set(primary.map(a => String(a.id)));
      const recovered = backup.filter(b => !existingIds.has(String(b.id)) && !isTestArticle(String(b.id), b.title));
      if (recovered.length > 0) {
        return [...recovered, ...primary];
      }
    }
    return primary;
  }

  const seeds = INITIAL_ARTICLES
    .filter(a => !deletedIds.has(String(a.id)) && !isTestArticle(String(a.id), a.title))
    .map(a => ({
      ...a,
      status: normalizeArticleStatus(a.status)
    }));
  return backup.length > 0 ? [...backup, ...seeds] : seeds;
}

function getKnownServerArticleIds(): Set<string> {
  try {
    const raw = localStorage.getItem(KNOWN_SERVER_IDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed.map(String));
    }
  } catch {}
  return new Set();
}

function setKnownServerArticleIds(ids: string[]): void {
  try {
    localStorage.setItem(KNOWN_SERVER_IDS_KEY, JSON.stringify(Array.from(new Set(ids.map(String)))));
  } catch {}
}

function addKnownServerArticleId(id: string): void {
  const set = getKnownServerArticleIds();
  set.add(String(id));
  setKnownServerArticleIds(Array.from(set));
}

export function getDeletedArticleIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_ARTICLE_IDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed.map(String));
    }
  } catch {}
  return new Set();
}

function addDeletedArticleId(id: string): void {
  try {
    const set = getDeletedArticleIds();
    set.add(String(id));
    localStorage.setItem(DELETED_ARTICLE_IDS_KEY, JSON.stringify(Array.from(set).slice(-500)));
  } catch {}
}

export function removeDeletedArticleId(id: string): void {
  try {
    const set = getDeletedArticleIds();
    if (set.delete(String(id))) {
      localStorage.setItem(DELETED_ARTICLE_IDS_KEY, JSON.stringify(Array.from(set)));
    }
  } catch {}
}

export function saveLocalArticlesOnly(articles: NewsArticle[]): NewsArticle[] {
  const clean = articles.filter(a => a && !isTestArticle(String(a.id), a.title));
  const normalized = clean.map(a => ({
    ...a,
    status: normalizeArticleStatus(a.status)
  }));
  saveBackupArticles(normalized);
  try {
    localStorage.setItem(ARTICLES_STORAGE_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent('nws_news_articles_updated'));
  } catch (e) {
    console.error('[NEWS-SERVICE] Error saving local articles:', e);
  }
  return normalized;
}

export function upsertLocalArticleOnly(article: NewsArticle): NewsArticle[] {
  removeDeletedArticleId(article.id);
  const current = getArticles();
  const normalized: NewsArticle = {
    ...article,
    id: String(article.id),
    slug: article.slug || generateSlug(article.title) || String(article.id),
    status: normalizeArticleStatus(article.status),
    updatedAt: article.updatedAt || new Date().toISOString()
  };
  const idx = current.findIndex(a => a && String(a.id) === String(normalized.id));
  const updated = idx >= 0
    ? current.map((a, i) => (i === idx ? normalized : a))
    : [normalized, ...current];
  return saveLocalArticlesOnly(updated);
}

export function saveArticles(articles: NewsArticle[]): void {
  const normalized = saveLocalArticlesOnly(articles);
  // Safe merge sync (never replaceAll: true to avoid clobbering newer articles on DB)
  safeFetch('/api/news/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ articles: normalized, replaceAll: false })
  }).catch(err => console.warn('[NEWS-SERVICE] Server sync error:', err));
}

function isRealApiResponse(data: any): boolean {
  if (!data || !data.success) return false;
  if (typeof data.message === 'string' && data.message.trim().toLowerCase() === 'fallback ok') {
    return false;
  }
  return true;
}

export async function upsertArticleToServer(article: NewsArticle): Promise<{ success: boolean; article?: NewsArticle; message?: string }> {
  removeDeletedArticleId(article.id);
  const cleanArticle: NewsArticle = {
    ...article,
    id: String(article.id),
    slug: article.slug || generateSlug(article.title) || String(article.id),
    status: normalizeArticleStatus(article.status),
    updatedAt: article.updatedAt || new Date().toISOString()
  };

  let primaryErrorMsg = '';
  try {
    const res = await safeFetch('/api/news/article', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ article: cleanArticle })
    });
    const data = await res.json().catch(() => ({}));
    const explicitDbOk = data?.savedToDb === true || (data?.savedToDb === undefined && data?.fallback !== true && data?.article && String(data.article.id) === String(cleanArticle.id));
    if (res.ok && isRealApiResponse(data) && data?.savedToDb !== false && data?.fallback !== true && explicitDbOk) {
      if (Array.isArray(data?.replacedDuplicateIds) && data.replacedDuplicateIds.length > 0) {
        const dupSet = new Set<string>(data.replacedDuplicateIds.map((x: any) => String(x)));
        dupSet.forEach(dupId => {
          addDeletedArticleId(dupId);
          removeArticleFromBackup(dupId);
        });
        const remaining = getArticles().filter(a => a && !dupSet.has(String(a.id)));
        saveLocalArticlesOnly(remaining);
      }
      const confirmedArt: NewsArticle = {
        ...(data.article || cleanArticle),
        status: normalizeArticleStatus((data.article || cleanArticle).status)
      };
      addKnownServerArticleId(cleanArticle.id);
      upsertLocalArticleOnly(confirmedArt);
      return { success: true, article: confirmedArt };
    }
    primaryErrorMsg = data?.message || data?.warning || `HTTP ${res.status}`;
  } catch (err: any) {
    primaryErrorMsg = err?.message || 'Errore /api/news/article';
  }

  try {
    const syncRes = await safeFetch('/api/news/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ articles: [cleanArticle], replaceAll: false })
    });
    const syncData = await syncRes.json().catch(() => ({}));
    const confirmedInArray = Array.isArray(syncData.articles) && syncData.articles.some((a: any) => String(a?.id) === String(cleanArticle.id));
    const confirmedCount = Number(syncData.count) > 0 && !syncData.warning;

    if (syncRes.ok && isRealApiResponse(syncData) && syncData?.savedToDb !== false && syncData?.fallback !== true && (confirmedInArray || confirmedCount)) {
      addKnownServerArticleId(cleanArticle.id);
      const returnedArt = Array.isArray(syncData.articles)
        ? syncData.articles.find((a: any) => String(a?.id) === String(cleanArticle.id))
        : undefined;
      const confirmedArt: NewsArticle = {
        ...(returnedArt || cleanArticle),
        status: normalizeArticleStatus((returnedArt || cleanArticle).status)
      };
      upsertLocalArticleOnly(confirmedArt);
      return { success: true, article: confirmedArt };
    }
    return {
      success: false,
      message: syncData.warning || syncData.message || primaryErrorMsg || `Salvataggio non confermato dal database (HTTP ${syncRes.status})`
    };
  } catch (err: any) {
    return { success: false, message: err?.message || primaryErrorMsg || 'Errore di rete durante il salvataggio sul server.' };
  }
}

export async function fetchSingleArticleFromServer(slugOrId: string): Promise<NewsArticle | null> {
  if (!slugOrId) return null;
  try {
    const res = await safeFetch(`/api/news/articles/${encodeURIComponent(slugOrId)}`);
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (isRealApiResponse(data) && data.article && data.article.id) {
        const serverArt: NewsArticle = {
          ...data.article,
          status: normalizeArticleStatus(data.article.status)
        };
        addKnownServerArticleId(serverArt.id);
        const current = getArticles();
        const idx = current.findIndex(a => a && String(a.id) === String(serverArt.id));
        const updated = idx >= 0
          ? current.map((a, i) => (i === idx ? serverArt : a))
          : [serverArt, ...current];
        saveLocalArticlesOnly(updated);
        return serverArt;
      }
    }
  } catch (err) {
    console.warn('[NEWS-SERVICE] Single article fetch failed:', err);
  }

  // Fallback for workers that expose GET /api/news/articles without /:slugOrId
  try {
    const all = await syncArticlesWithServer(true);
    const target = decodeURIComponent(String(slugOrId)).toLowerCase().trim();
    const matched = all.find(a =>
      a && (
        String(a.id).toLowerCase().trim() === target ||
        String(a.slug || '').toLowerCase().trim() === target ||
        generateSlug(a.title || '').toLowerCase().trim() === target
      )
    );
    return matched || null;
  } catch {
    return null;
  }
}

export interface LocalArticleScanEntry {
  article: NewsArticle;
  sourceKey: string;
  isLocallyDeleted: boolean;
}

export interface RemoteArticlesSnapshot {
  ok: boolean;
  status: number;
  endpoint: string;
  articles: NewsArticle[];
  deletedIds: string[];
  error?: string;
  fetchedAt: string;
}

export interface VerifiedSyncResult {
  success: boolean;
  verifiedRemote: boolean;
  article: NewsArticle;
  remoteArticle?: NewsArticle;
  message: string;
}

function extractArticleCandidatesFromParsed(parsed: any): any[] {
  const candidates: any[] = [];
  if (!parsed) return candidates;
  if (Array.isArray(parsed)) {
    return parsed;
  }
  if (typeof parsed === 'object') {
    candidates.push(parsed);
    if (parsed.article && typeof parsed.article === 'object') candidates.push(parsed.article);
    if (Array.isArray(parsed.articles)) candidates.push(...parsed.articles);
    if (parsed.data) {
      if (Array.isArray(parsed.data)) candidates.push(...parsed.data);
      else if (typeof parsed.data === 'object') candidates.push(parsed.data);
    }
  }
  return candidates;
}

export function scanAllLocalArticlesForComparison(): LocalArticleScanEntry[] {
  const deletedIds = getDeletedArticleIds();
  const entryMap = new Map<string, LocalArticleScanEntry>();

  const scanStorage = (storage: Storage | undefined, prefix: string, priorityKeys: string[]) => {
    if (!storage) return;
    const keys: string[] = [];
    for (const pk of priorityKeys) {
      if (storage.getItem(pk) !== null) keys.push(pk);
    }
    try {
      for (let i = 0; i < storage.length; i++) {
        const k = storage.key(i);
        if (k && !priorityKeys.includes(k)) keys.push(k);
      }
    } catch {}

    for (const key of keys) {
      try {
        const raw = storage.getItem(key);
        if (!raw || (!raw.includes('title') && !raw.includes('content') && !raw.includes('intro'))) continue;
        const parsed = JSON.parse(raw);
        const candidates = extractArticleCandidatesFromParsed(parsed);
        for (const c of candidates) {
          if (c && typeof c === 'object' && c.id && c.title && (c.content !== undefined || c.intro !== undefined)) {
            const id = String(c.id);
            if (isTestArticle(id, c.title)) continue;
            const art: NewsArticle = {
              ...c,
              id,
              slug: c.slug || generateSlug(c.title) || id,
              status: normalizeArticleStatus(c.status),
              updatedAt: c.updatedAt || c.publishedAt || c.createdAt || new Date().toISOString()
            };
            const existing = entryMap.get(id);
            if (!existing) {
              entryMap.set(id, {
                article: art,
                sourceKey: `${prefix}${key}`,
                isLocallyDeleted: deletedIds.has(id)
              });
            } else {
              const existingTime = new Date(existing.article.updatedAt || existing.article.createdAt || 0).getTime();
              const nextTime = new Date(art.updatedAt || art.createdAt || 0).getTime();
              if (nextTime > existingTime) {
                entryMap.set(id, {
                  article: art,
                  sourceKey: `${prefix}${key}`,
                  isLocallyDeleted: deletedIds.has(id)
                });
              }
            }
          }
        }
      } catch {}
    }
  };

  try {
    scanStorage(window.localStorage, '', [ARTICLES_STORAGE_KEY, ARTICLES_BACKUP_KEY]);
  } catch {}
  try {
    scanStorage(window.sessionStorage, 'session:', []);
  } catch {}

  if (entryMap.size === 0) {
    for (const a of getArticles()) {
      if (a && a.id && !isTestArticle(String(a.id), a.title)) {
        const id = String(a.id);
        entryMap.set(id, {
          article: { ...a, status: normalizeArticleStatus(a.status) },
          sourceKey: 'seed/memory',
          isLocallyDeleted: deletedIds.has(id)
        });
      }
    }
  }

  return Array.from(entryMap.values()).sort(
    (a, b) =>
      new Date(b.article.updatedAt || b.article.publishedAt || b.article.createdAt || 0).getTime() -
      new Date(a.article.updatedAt || a.article.publishedAt || a.article.createdAt || 0).getTime()
  );
}

export async function fetchRawRemoteArticlesSnapshot(): Promise<RemoteArticlesSnapshot> {
  const fetchedAt = new Date().toISOString();
  const path = `/api/news/articles?_t=${Date.now()}`;
  try {
    const res = await safeFetch(path, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache'
      }
    });
    const endpoint = res.url || path;
    const data = await res.json().catch(() => ({}));

    if (!res.ok || !isRealApiResponse(data) || !Array.isArray(data.articles)) {
      return {
        ok: false,
        status: res.status,
        endpoint,
        articles: [],
        deletedIds: Array.isArray(data?.deletedIds) ? data.deletedIds.map(String) : [],
        error: data?.message || data?.warning || `Risposta non valida dal server (HTTP ${res.status})`,
        fetchedAt
      };
    }

    const remoteArticles: NewsArticle[] = data.articles
      .filter((a: any) => a && a.id && !isTestArticle(String(a.id), a.title))
      .map((a: any) => ({
        ...a,
        id: String(a.id),
        status: normalizeArticleStatus(a.status)
      }));

    return {
      ok: true,
      status: res.status,
      endpoint,
      articles: remoteArticles,
      deletedIds: Array.isArray(data.deletedIds) ? data.deletedIds.map(String) : [],
      fetchedAt
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      endpoint: path,
      articles: [],
      deletedIds: [],
      error: err?.message || 'Impossibile contattare il database remoto.',
      fetchedAt
    };
  }
}

export async function forceSyncArticleAndVerifyRemote(
  article: NewsArticle,
  targetStatus?: ArticleStatus
): Promise<VerifiedSyncResult> {
  removeDeletedArticleId(article.id);
  const nextStatus = targetStatus ? normalizeArticleStatus(targetStatus) : normalizeArticleStatus(article.status);
  const nextArticle: NewsArticle = {
    ...article,
    id: String(article.id),
    slug: article.slug || generateSlug(article.title) || String(article.id),
    status: nextStatus,
    publishedAt: nextStatus === 'pubblicato' ? (article.publishedAt || new Date().toISOString()) : article.publishedAt,
    updatedAt: new Date().toISOString()
  };

  // Persist immediately in primary & backup localStorage
  upsertLocalArticleOnly(nextArticle);

  const upRes = await upsertArticleToServer(nextArticle);
  if (!upRes.success) {
    return {
      success: false,
      verifiedRemote: false,
      article: nextArticle,
      message: upRes.message || 'Salvataggio sul database remoto fallito.'
    };
  }

  // Verify live presence in Remote DB (uncached GET)
  const snapshot = await fetchRawRemoteArticlesSnapshot();
  let remoteFound = snapshot.ok
    ? snapshot.articles.find(a => String(a.id) === String(nextArticle.id))
    : undefined;

  if (!remoteFound) {
    try {
      const singleRes = await safeFetch(`/api/news/articles/${encodeURIComponent(nextArticle.id)}?_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store'
      });
      if (singleRes.ok) {
        const singleData = await singleRes.json().catch(() => ({}));
        if (isRealApiResponse(singleData) && singleData.article && String(singleData.article.id) === String(nextArticle.id)) {
          remoteFound = {
            ...singleData.article,
            id: String(singleData.article.id),
            status: normalizeArticleStatus(singleData.article.status)
          };
        }
      }
    } catch {}
  }

  if (!remoteFound) {
    const isBlockedByRemoteTombstone = snapshot.deletedIds.includes(String(nextArticle.id));
    return {
      success: false,
      verifiedRemote: false,
      article: upRes.article || nextArticle,
      message: isBlockedByRemoteTombstone
        ? 'L\'ID risulta ancora bloccato nei tombstone remoti del server.'
        : 'Scrittura accettata ma articolo non ancora confermato nella lettura pubblica /api/news/articles.'
    };
  }

  if (targetStatus === 'pubblicato' && normalizeArticleStatus(remoteFound.status) !== 'pubblicato') {
    return {
      success: false,
      verifiedRemote: false,
      article: remoteFound,
      remoteArticle: remoteFound,
      message: `L'articolo è presente sul server ma con stato "${remoteFound.status}" invece di "pubblicato".`
    };
  }

  upsertLocalArticleOnly(remoteFound);
  addKnownServerArticleId(remoteFound.id);

  return {
    success: true,
    verifiedRemote: true,
    article: remoteFound,
    remoteArticle: remoteFound,
    message: nextStatus === 'pubblicato'
      ? 'Articolo pubblicato e verificato sul database remoto.'
      : 'Articolo salvato e verificato sul database remoto.'
  };
}

export function recoverAllOrphanedLocalArticles(): NewsArticle[] {
  const recovered: NewsArticle[] = [];
  for (const entry of scanAllLocalArticlesForComparison()) {
    if (!entry.isLocallyDeleted && !isTestArticle(entry.article.id, entry.article.title)) {
      recovered.push(entry.article);
    }
  }

  if (recovered.length > 0) {
    const current = getArticles();
    const currentMap = new Map(current.map(a => [String(a.id), a]));
    let addedNew = false;
    for (const r of recovered) {
      if (!currentMap.has(String(r.id)) && !String(r.id).startsWith('art-synth-')) {
        currentMap.set(String(r.id), r);
        addedNew = true;
        upsertArticleToServer(r).catch(() => {});
      }
    }
    if (addedNew) {
      const updated = Array.from(currentMap.values());
      saveLocalArticlesOnly(updated);
      return updated;
    }
  }
  return getArticles();
}

let inFlightSync: Promise<NewsArticle[]> | null = null;
let lastSyncTimestamp = 0;

export async function syncArticlesWithServer(force = false): Promise<NewsArticle[]> {
  recoverAllOrphanedLocalArticles();
  const now = Date.now();
  if (!force && now - lastSyncTimestamp < 15000) {
    return getArticles();
  }

  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = (async () => {
    try {
      lastSyncTimestamp = Date.now();
      const res = await safeFetch('/api/news/articles');
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (isRealApiResponse(data) && Array.isArray(data.articles)) {
          const serverArticles: NewsArticle[] = data.articles.map((a: any) => ({
            ...a,
            status: normalizeArticleStatus(a.status)
          }));
          const serverMap = new Map<string, NewsArticle>();
          serverArticles.forEach(a => { if (a && a.id) serverMap.set(String(a.id), a); });

          const localDeletedIds = getDeletedArticleIds();
          const serverDeletedIds = new Set<string>(
            Array.isArray(data.deletedIds) ? data.deletedIds.map(String) : []
          );
          const allDeletedIds = new Set<string>([...localDeletedIds, ...serverDeletedIds]);

          // Sync any server tombstones into local tombstones (unless resurrected on server)
          if (serverDeletedIds.size > 0) {
            const nextLocalDeleted = new Set<string>([...localDeletedIds]);
            serverDeletedIds.forEach(id => {
              if (!serverMap.has(id)) nextLocalDeleted.add(id);
            });
            try {
              localStorage.setItem(DELETED_ARTICLE_IDS_KEY, JSON.stringify(Array.from(nextLocalDeleted).slice(-500)));
            } catch {}
          }

          const currentLocal = getArticles();
          const localMap = new Map<string, NewsArticle>();
          currentLocal.forEach(a => {
            if (a && a.id && !allDeletedIds.has(String(a.id))) {
              localMap.set(String(a.id), a);
            }
          });
          // Recover any non-tombstoned items from backup storage if missing from primary storage
          getBackupArticles().forEach(b => {
            if (b && b.id && !allDeletedIds.has(String(b.id)) && !localMap.has(String(b.id))) {
              localMap.set(String(b.id), b);
            }
          });

          const articlesToUpload: NewsArticle[] = [];
          const merged: NewsArticle[] = [];
          const confirmedServerIds = new Set<string>(serverArticles.map(a => String(a.id)));

          for (const sArt of serverArticles) {
            if (!sArt || !sArt.id) continue;
            const id = String(sArt.id);
            if (localDeletedIds.has(id)) continue;

            const lArt = localMap.get(id);
            if (!lArt) {
              merged.push(sArt);
            } else {
              localMap.delete(id);
              const sStatus = normalizeArticleStatus(sArt.status);
              const lStatus = normalizeArticleStatus(lArt.status);

              if (lStatus === 'pubblicato' && sStatus !== 'pubblicato') {
                const upgraded = {
                  ...sArt,
                  ...lArt,
                  status: 'pubblicato' as ArticleStatus,
                  translations: { ...(sArt.translations || {}), ...(lArt.translations || {}) }
                };
                merged.push(upgraded);
                articlesToUpload.push(upgraded);
                continue;
              }

              const serverTime = new Date(sArt.updatedAt || sArt.publishedAt || sArt.createdAt || 0).getTime();
              const localTime = new Date(lArt.updatedAt || lArt.publishedAt || lArt.createdAt || 0).getTime();

              if (localTime > serverTime) {
                const mergedArt = {
                  ...sArt,
                  ...lArt,
                  translations: { ...(sArt.translations || {}), ...(lArt.translations || {}) }
                };
                merged.push(mergedArt);
                articlesToUpload.push(mergedArt);
              } else {
                const mergedArt = {
                  ...lArt,
                  ...sArt,
                  translations: { ...(lArt.translations || {}), ...(sArt.translations || {}) }
                };
                merged.push(mergedArt);
              }
            }
          }

          // CRITICAL SAFEGUARD: NEVER drop a locally created/stored article unless explicitly tombstoned on server or locally!
          // Keep retrying upload until PostgreSQL explicitly confirms persistence.
          for (const remainingLocal of localMap.values()) {
            const id = String(remainingLocal.id);
            if (!id.startsWith('art-synth-') && !allDeletedIds.has(id)) {
              merged.push(remainingLocal);
              articlesToUpload.push(remainingLocal);
            }
          }

          const finalMap = new Map<string, NewsArticle>();
          for (const a of merged) {
            if (a && a.id && !allDeletedIds.has(String(a.id))) {
              finalMap.set(String(a.id), a);
            }
          }

          // Push any unsynced local articles/changes up to PostgreSQL (individually so large payloads never drop)
          if (articlesToUpload.length > 0) {
            for (const unsynced of articlesToUpload) {
              const upRes = await upsertArticleToServer(unsynced);
              if (upRes.success && upRes.article) {
                const savedArt = { ...upRes.article, status: normalizeArticleStatus(upRes.article.status) };
                confirmedServerIds.add(String(savedArt.id));
                finalMap.set(String(savedArt.id), savedArt);
              }
            }
          }

          const finalArticles = Array.from(finalMap.values()).sort((a, b) =>
            new Date(b.publishedAt || b.createdAt || 0).getTime() - new Date(a.publishedAt || a.createdAt || 0).getTime()
          );

          // ONLY store IDs confirmed returned/saved by server (never unconfirmed uploads)
          setKnownServerArticleIds(Array.from(confirmedServerIds));
          saveBackupArticles(finalArticles, allDeletedIds);

          const mergedJson = JSON.stringify(finalArticles);
          const currentLocalJson = JSON.stringify(currentLocal);

          if (mergedJson !== currentLocalJson) {
            try {
              localStorage.setItem(ARTICLES_STORAGE_KEY, mergedJson);
              window.dispatchEvent(new CustomEvent('nws_news_articles_updated'));
            } catch (quotaErr) {
              console.warn('[NEWS-SERVICE] Quota writing articles:', quotaErr);
            }
          }

          return finalArticles;
        }
      }
    } catch (err) {
      // Quiet fail on network or offline
    } finally {
      inFlightSync = null;
    }
    return getArticles();
  })();

  return inFlightSync;
}

export function getPublishedArticles(): NewsArticle[] {
  return getArticles()
    .filter(a => normalizeArticleStatus(a.status) === 'pubblicato')
    .sort((a, b) => new Date(b.publishedAt || b.createdAt).getTime() - new Date(a.publishedAt || a.createdAt).getTime());
}

export function getLatest3Articles(): NewsArticle[] {
  const published = getPublishedArticles();
  const featured = published.filter(a => a.isFeatured);
  const nonFeatured = published.filter(a => !a.isFeatured);
  const combined = [...featured, ...nonFeatured];
  return combined.slice(0, 3);
}

export function getArticlesPendingModeration(): NewsArticle[] {
  return getArticles()
    .filter(a => {
      const s = normalizeArticleStatus(a.status);
      return s === 'in_moderazione' || s === 'bozza' || s === 'in_revisione';
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getArticlesByAuthor(authorId: number | string): NewsArticle[] {
  return getArticles()
    .filter(a => String(a.authorId) === String(authorId))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export interface CreateArticlePayload {
  title: string;
  slug?: string;
  categoryId: string;
  intro: string;
  content: string;
  translations?: Partial<Record<NewsLanguage, ArticleTranslation>>;
  images: NewsMedia[];
  videos: NewsMedia[];
  tags: string[];
  relatedArticleIds: string[];
  authorId: number | string;
  authorName: string;
  authorEmail?: string;
  authorRole?: string;
  submitForModeration?: boolean;
  status?: ArticleStatus;
  publishedAt?: string;
  sources?: ArticleSourceReference[];
  referenceNotes?: string;
  photoCredits?: string;
}

function buildAndStoreLocalArticle(articleData: CreateArticlePayload): NewsArticle {
  const articles = getArticles();
  const slug = articleData.slug || generateSlug(articleData.title);

  const initialStatus: ArticleStatus = articleData.status
    ? normalizeArticleStatus(articleData.status)
    : (articleData.submitForModeration ? 'in_moderazione' : 'bozza');

  const newArticle: NewsArticle = {
    id: `art-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    title: articleData.title,
    slug: slug || `articolo-${Date.now()}`,
    categoryId: articleData.categoryId,
    intro: articleData.intro,
    content: articleData.content,
    translations: articleData.translations || {},
    images: articleData.images || [],
    videos: articleData.videos || [],
    tags: articleData.tags || [],
    relatedArticleIds: articleData.relatedArticleIds || [],
    authorId: articleData.authorId,
    authorName: articleData.authorName,
    authorEmail: articleData.authorEmail,
    authorRole: articleData.authorRole || 'Cronista',
    status: initialStatus,
    createdAt: new Date().toISOString(),
    publishedAt: articleData.publishedAt || (initialStatus === 'pubblicato' ? new Date().toISOString() : undefined),
    updatedAt: new Date().toISOString(),
    viewsCount: 0,
    sources: articleData.sources || [],
    referenceNotes: articleData.referenceNotes,
    photoCredits: articleData.photoCredits
  };

  removeDeletedArticleId(newArticle.id);
  const updated = [newArticle, ...articles];
  saveLocalArticlesOnly(updated);

  if (newArticle.status === 'in_moderazione') {
    triggerNotification(
      'Nuovo Articolo in Moderazione',
      `L'articolo "${newArticle.title}" redatto da ${newArticle.authorName} richiede la revisione del Custode Digitale.`,
      'news',
      '/news'
    );
  }

  return newArticle;
}

export function createArticle(articleData: CreateArticlePayload): NewsArticle {
  const newArticle = buildAndStoreLocalArticle(articleData);
  upsertArticleToServer(newArticle).catch(err => console.warn('[NEWS-SERVICE] Create server sync error:', err));

  const officialLangs: NewsLanguage[] = ['en', 'fr', 'es', 'pt', 'ru', 'hi', 'bn', 'zh', 'ja', 'ar'];
  const hasMissingLangs = officialLangs.some(l => !newArticle.translations?.[l]?.title || !newArticle.translations?.[l]?.content);
  if (hasMissingLangs) {
    triggerBackgroundTranslation(newArticle.id);
  }

  return newArticle;
}

export async function createArticleAsync(articleData: CreateArticlePayload): Promise<{ article: NewsArticle; synced: boolean; message?: string }> {
  const newArticle = buildAndStoreLocalArticle(articleData);
  const result = await upsertArticleToServer(newArticle);

  const officialLangs: NewsLanguage[] = ['en', 'fr', 'es', 'pt', 'ru', 'hi', 'bn', 'zh', 'ja', 'ar'];
  const hasMissingLangs = officialLangs.some(l => !newArticle.translations?.[l]?.title || !newArticle.translations?.[l]?.content);
  if (hasMissingLangs) {
    triggerBackgroundTranslation(newArticle.id);
  }

  return {
    article: result.article || newArticle,
    synced: result.success,
    message: result.message
  };
}

function applyLocalArticleUpdate(id: string, articleData: Partial<NewsArticle>): NewsArticle | null {
  const articles = getArticles();
  let updatedArticle: NewsArticle | null = null;

  const updatedList = articles.map(art => {
    if (String(art.id) === String(id)) {
      const newTitle = articleData.title !== undefined ? articleData.title : art.title;
      const newSlug = articleData.slug !== undefined ? articleData.slug : generateSlug(newTitle);

      updatedArticle = {
        ...art,
        ...articleData,
        title: newTitle,
        slug: newSlug,
        status: articleData.status ? normalizeArticleStatus(articleData.status) : art.status,
        updatedAt: new Date().toISOString()
      };
      return updatedArticle;
    }
    return art;
  });

  if (updatedArticle) {
    saveLocalArticlesOnly(updatedList);
  }

  return updatedArticle;
}

export function updateArticle(id: string, articleData: Partial<NewsArticle>): NewsArticle | null {
  const updatedArticle = applyLocalArticleUpdate(id, articleData);
  if (updatedArticle) {
    upsertArticleToServer(updatedArticle).catch(err => console.warn('[NEWS-SERVICE] Update server sync error:', err));
    triggerBackgroundTranslation(updatedArticle.id);
  }
  return updatedArticle;
}

export async function updateArticleAsync(id: string, articleData: Partial<NewsArticle>): Promise<{ article: NewsArticle | null; synced: boolean; message?: string }> {
  const updatedArticle = applyLocalArticleUpdate(id, articleData);
  if (!updatedArticle) {
    return { article: null, synced: false, message: 'Articolo non trovato.' };
  }
  const result = await upsertArticleToServer(updatedArticle);
  triggerBackgroundTranslation(updatedArticle.id);
  return {
    article: result.article || updatedArticle,
    synced: result.success,
    message: result.message
  };
}

export function deleteArticle(id: string): void {
  addDeletedArticleId(id);
  removeArticleFromBackup(id);
  const articles = getArticles();
  const filtered = articles.filter(a => String(a.id) !== String(id));
  saveLocalArticlesOnly(filtered);

  safeFetch('/api/news/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  }).catch(() => {});
}

export async function deleteArticleAsync(id: string): Promise<boolean> {
  addDeletedArticleId(id);
  removeArticleFromBackup(id);
  const articles = getArticles();
  const filtered = articles.filter(a => String(a.id) !== String(id));
  saveLocalArticlesOnly(filtered);

  try {
    const res = await safeFetch('/api/news/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    return res.ok;
  } catch {
    return false;
  }
}

function buildModeratedArticleLocal(
  id: string,
  action: 'approve' | 'reject' | 'request_changes' | 'toggle_featured',
  moderatorNotes?: string,
  articleFallback?: NewsArticle
): NewsArticle | null {
  const articles = getArticles();
  let targetArticle = articles.find(a => a && (String(a.id) === String(id) || a.slug === id));

  if (!targetArticle && articleFallback) {
    targetArticle = articleFallback;
  }

  if (!targetArticle) return null;

  let newStatus: ArticleStatus = normalizeArticleStatus(targetArticle.status);
  let newPublishedAt = targetArticle.publishedAt;
  let newFeatured = !!targetArticle.isFeatured;

  if (action === 'approve') {
    newStatus = 'pubblicato';
    newPublishedAt = new Date().toISOString();
  } else if (action === 'reject') {
    newStatus = 'rifiutato';
  } else if (action === 'request_changes') {
    newStatus = 'in_revisione';
  } else if (action === 'toggle_featured') {
    newFeatured = !newFeatured;
  }

  const updatedArticle: NewsArticle = {
    ...targetArticle,
    status: newStatus,
    publishedAt: newPublishedAt,
    isFeatured: newFeatured,
    moderatorNotes: moderatorNotes !== undefined ? moderatorNotes : targetArticle.moderatorNotes,
    updatedAt: new Date().toISOString()
  };

  const foundIndex = articles.findIndex(a => a && (String(a.id) === String(id) || a.slug === id));
  const updatedList = foundIndex >= 0
    ? articles.map((a, i) => (i === foundIndex ? updatedArticle : a))
    : [updatedArticle, ...articles];

  saveLocalArticlesOnly(updatedList);

  if (action === 'approve') {
    try {
      triggerNotification(
        'Notizia Pubblicata',
        `L'articolo "${updatedArticle.title}" è stato approvato dai Custodi Digitali ed è ora pubblico.`,
        'news',
        `/news?slug=${updatedArticle.slug}`
      );
    } catch (nErr) {
      console.warn('[NOTIF-WARN]', nErr);
    }

    try {
      if (!updatedArticle.translations || Object.keys(updatedArticle.translations).length < 5) {
        triggerBackgroundTranslation(updatedArticle.id);
      }
    } catch (trErr) {
      console.warn('[TRANSLATE-WARN]', trErr);
    }
  } else if (action === 'reject' || action === 'request_changes') {
    try {
      triggerNotification(
        'Aggiornamento Moderazione Articolo',
        `I Custodi Digitali hanno inviato un commento sull'articolo "${updatedArticle.title}".`,
        'news',
        '/news'
      );
    } catch (nErr) {
      console.warn('[NOTIF-WARN]', nErr);
    }
  }

  return updatedArticle;
}

// Moderation Actions by Custodi Digitali
export function moderateArticle(
  id: string,
  action: 'approve' | 'reject' | 'request_changes' | 'toggle_featured',
  moderatorNotes?: string,
  articleFallback?: NewsArticle
): NewsArticle | null {
  const updatedArticle = buildModeratedArticleLocal(id, action, moderatorNotes, articleFallback);
  if (!updatedArticle) return null;

  safeFetch('/api/news/moderate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: updatedArticle.id,
      articleId: updatedArticle.id,
      action,
      moderatorNotes,
      article: updatedArticle
    })
  }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !isRealApiResponse(data) || data.savedToDb !== true) {
      await upsertArticleToServer(updatedArticle);
    } else {
      addKnownServerArticleId(updatedArticle.id);
    }
  }).catch(() => {
    upsertArticleToServer(updatedArticle).catch(() => {});
  });

  return updatedArticle;
}

export async function moderateArticleAsync(
  id: string,
  action: 'approve' | 'reject' | 'request_changes' | 'toggle_featured',
  moderatorNotes?: string,
  articleFallback?: NewsArticle
): Promise<{ article: NewsArticle | null; synced: boolean }> {
  const updatedArticle = buildModeratedArticleLocal(id, action, moderatorNotes, articleFallback);
  if (!updatedArticle) return { article: null, synced: false };

  try {
    const res = await safeFetch('/api/news/moderate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: updatedArticle.id,
        articleId: updatedArticle.id,
        action,
        moderatorNotes,
        article: updatedArticle
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && isRealApiResponse(data) && data.savedToDb === true) {
      addKnownServerArticleId(updatedArticle.id);
      return { article: data.article || updatedArticle, synced: true };
    }
  } catch (err) {
    console.warn('[NEWS-MODERATE-ERR]', err);
  }

  // Always guarantee persistence via upsert/sync fallback (handles older worker / UPDATE-only routes)
  const fallbackRes = await upsertArticleToServer(updatedArticle);
  return { article: fallbackRes.article || updatedArticle, synced: fallbackRes.success };
}

export function incrementArticleViews(id: string): void {
  const articles = getArticles();
  const updated = articles.map(art => {
    if (String(art.id) === String(id)) {
      return {
        ...art,
        viewsCount: (art.viewsCount || 0) + 1
      };
    }
    return art;
  });
  saveLocalArticlesOnly(updated);

  safeFetch('/api/news/view', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  }).catch(() => {});
}

export interface ReliableNewsSource {
  id: string;
  name: string;
  code: string;
  description: string;
  category: 'vatican' | 'international' | 'sovereign' | 'national';
  defaultSelected: boolean;
}

export const RELIABLE_NEWS_SOURCES: ReliableNewsSource[] = [
  {
    id: 'vatican_news',
    name: 'Fonti Vaticane / Vatican News',
    code: 'Vatican.va • Sala Stampa Santa Sede',
    description: 'Dichiarazioni diplomatiche, encicliche e comunicati ufficiali della Santa Sede',
    category: 'vatican',
    defaultSelected: true
  },
  {
    id: 'reuters',
    name: 'Reuters',
    code: 'Thomson Reuters',
    description: 'Agenzia di stampa multimediale internazionale per reportistica geopolitica ed economica',
    category: 'international',
    defaultSelected: true
  },
  {
    id: 'ap',
    name: 'Associated Press (AP)',
    code: 'AP News Wire',
    description: 'Agenzia di notizie globale indipendente per fatti di cronaca e affari internazionali',
    category: 'international',
    defaultSelected: true
  },
  {
    id: 'afp',
    name: 'Agence France-Presse (AFP)',
    code: 'AFP Global',
    description: 'Agenzia mondiale per verifiche sul campo, diplomazia e affari di stato',
    category: 'international',
    defaultSelected: true
  },
  {
    id: 'ansa',
    name: 'ANSA',
    code: 'Agenzia Nazionale Stampa Associata',
    description: 'Principale agenzia d’informazione primario e relazioni euro-mediterranee',
    category: 'national',
    defaultSelected: true
  },
  {
    id: 'bbc',
    name: 'BBC News / World Service',
    code: 'BBC World Service',
    description: 'Giornalismo d’inchiesta e reportage di approfondimento internazionale',
    category: 'international',
    defaultSelected: false
  },
  {
    id: 'dw',
    name: 'Deutsche Welle (DW)',
    code: 'DW Media',
    description: 'Emittente d’informazione per analisi di diritto internazionale e politiche europee',
    category: 'international',
    defaultSelected: false
  },
  {
    id: 'nws_press',
    name: 'Ufficio Stampa & Gazzetta Sovrana NWS',
    code: 'New World State Official Press',
    description: 'Organo di Stampa Sovrano, comunicati di governo e atti legislativi ed economici',
    category: 'sovereign',
    defaultSelected: true
  }
];

export interface AiArticleGenerationResponse {
  title: string;
  intro: string;
  content: string;
  tags: string[];
  suggestedCategory?: string;
  usedSources?: string[];
  sources?: ArticleSourceReference[];
  referenceNotes?: string;
  photoCredits?: string;
}

export async function generateArticleWithAI(
  topic: string,
  categoryName?: string,
  tone?: string,
  sources?: string[]
): Promise<AiArticleGenerationResponse> {
  const WORKER_FALLBACK = 'https://nws-wk.supersalvatoreferroinfranca.workers.dev';
  let resData: any = null;

  try {
    const response = await safeFetch('/api/news/ai-generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ topic, categoryName, tone, sources })
    });

    if (response.ok) {
      resData = await response.json();
    }
  } catch (err) {
    console.warn('[NEWS-AI] Primary fetch exception, will try fallback worker:', err);
  }

  // If primary returned empty data, dummy fallback, or error, call worker directly
  const isDataInvalid = !resData || !resData.success || !resData.data || !resData.data.title || resData.message === 'Fallback OK';
  if (isDataInvalid) {
    try {
      const fbResponse = await fetch(`${WORKER_FALLBACK}/api/news/ai-generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, categoryName, tone, sources })
      });
      if (fbResponse.ok) {
        const fbJson = await fbResponse.json();
        if (fbJson.success && fbJson.data && fbJson.data.title) {
          resData = fbJson;
        }
      }
    } catch (fbErr) {
      console.warn('[NEWS-AI] Worker fallback fetch error:', fbErr);
    }
  }

  if (!resData || !resData.success || !resData.data || !resData.data.title) {
    throw new Error(resData?.message || 'Errore durante la generazione dell\'articolo con AI. Verifica l\'argomento o riprova.');
  }

  return resData.data;
}

export interface MediaSearchResult {
  id: string;
  type: 'image' | 'video';
  sourcePlatform: 'unsplash' | 'pexels' | 'pixabay' | 'youtube' | 'wikimedia' | 'flickr';
  url: string;
  previewUrl?: string;
  sourceUrl?: string;
  title: string;
  author?: string;
}

export interface MediaSearchProviderDebug {
  name: string;
  platform: string;
  endpoint?: string;
  status: string;
  count: number;
  latencyMs: number;
  details?: string;
  error?: string;
}

export interface MediaSearchDebugInfo {
  query: string;
  platform: string;
  timestamp: string;
  totalTimeMs?: number;
  totalResultsCount?: number;
  providers: MediaSearchProviderDebug[];
  logs?: string[];
}

export function sanitizeMediaPlatform(item: MediaSearchResult): MediaSearchResult {
  const combined = (String(item.sourceUrl || '') + ' ' + String(item.url || '') + ' ' + String(item.previewUrl || '')).toLowerCase();
  let verifiedPlatform: MediaSearchResult['sourcePlatform'] = item.sourcePlatform;

  if (combined.includes('flickr') || combined.includes('staticflickr.com') || combined.includes('flic.kr')) {
    verifiedPlatform = 'flickr';
  } else if (combined.includes('wikimedia') || combined.includes('wikipedia.org')) {
    verifiedPlatform = 'wikimedia';
  } else if (combined.includes('youtube.com') || combined.includes('youtu.be') || combined.includes('ytimg.com')) {
    verifiedPlatform = 'youtube';
  } else if (combined.includes('unsplash.com')) {
    verifiedPlatform = 'unsplash';
  } else if (combined.includes('pexels.com')) {
    verifiedPlatform = 'pexels';
  } else if (combined.includes('pixabay.com')) {
    verifiedPlatform = 'pixabay';
  }

  // Clean author name
  let cleanAuthor = String(item.author || '').trim();
  const parenMatch = cleanAuthor.match(/\(["']?([^"')]+)["']?\)/);
  if (parenMatch && parenMatch[1] && parenMatch[1].trim().length >= 2) {
    cleanAuthor = parenMatch[1].trim();
  }
  cleanAuthor = cleanAuthor
    .replace(/<[^>]*>?/gm, '')
    .replace(/nobody@flickr\.com/gi, '')
    .replace(/http[s]?:\/\/\S+/gi, '')
    .replace(/mailto:\S+/gi, '')
    .replace(/["()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanAuthor || cleanAuthor.toLowerCase().includes('nobody@') || cleanAuthor.length < 2) {
    cleanAuthor = `${verifiedPlatform.charAt(0).toUpperCase() + verifiedPlatform.slice(1)} Contributor`;
  }

  return {
    ...item,
    sourcePlatform: verifiedPlatform,
    author: cleanAuthor
  };
}

export function getPexelsApiKey(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('nws_pexels_api_key') || '';
}

export function setPexelsApiKey(key: string): void {
  if (typeof window === 'undefined') return;
  const clean = key.trim();
  if (clean) {
    localStorage.setItem('nws_pexels_api_key', clean);
  } else {
    localStorage.removeItem('nws_pexels_api_key');
  }
}

export async function testPexelsApiKey(keyToTest?: string): Promise<{ success: boolean; message: string; photoCount?: number }> {
  const key = (keyToTest !== undefined ? keyToTest : getPexelsApiKey()).trim();
  if (!key) {
    return { success: false, message: 'Nessuna chiave API Pexels inserita.' };
  }

  try {
    const res = await safeFetch('/api/news/pexels-config/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-pexels-key': key
      },
      body: JSON.stringify({ pexelsApiKey: key })
    });
    const data = await res.json();
    return {
      success: !!data.success,
      message: data.message || (data.success ? 'Chiave API Pexels convalidata con successo!' : 'Chiave API Pexels non valida.'),
      photoCount: data.photoCount
    };
  } catch (err: any) {
    return { success: false, message: 'Impossibile verificare la chiave Pexels: ' + err.message };
  }
}

export async function searchArticleMedia(
  query: string,
  platform: string = 'all',
  customPexelsKey?: string
): Promise<{ results: MediaSearchResult[]; debug?: MediaSearchDebugInfo }> {
  const effectivePexelsKey = customPexelsKey || getPexelsApiKey();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (effectivePexelsKey) {
    headers['x-pexels-key'] = effectivePexelsKey;
  }

  const WORKER_FALLBACK = 'https://nws-wk.supersalvatoreferroinfranca.workers.dev';
  let resData: any = null;

  try {
    const response = await safeFetch('/api/news/search-media', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query,
        platform,
        pexelsApiKey: effectivePexelsKey || undefined
      })
    });

    if (response.ok) {
      resData = await response.json();
    }
  } catch (err) {
    console.warn('[NEWS-MEDIA] Primary search exception, trying fallback worker:', err);
  }

  const isInvalid = !resData || !resData.success || (!resData.results && !resData.data) || resData.message === 'Fallback OK';
  if (isInvalid) {
    try {
      const fbResponse = await fetch(`${WORKER_FALLBACK}/api/news/search-media`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query,
          platform,
          pexelsApiKey: effectivePexelsKey || undefined
        })
      });
      if (fbResponse.ok) {
        const fbJson = await fbResponse.json();
        if (fbJson.success && (fbJson.results || fbJson.data)) {
          resData = fbJson;
        }
      }
    } catch (fbErr) {
      console.warn('[NEWS-MEDIA] Fallback search error:', fbErr);
    }
  }

  const rawResults: MediaSearchResult[] = resData?.results || resData?.data || [];
  const results = rawResults.map(sanitizeMediaPlatform);

  return {
    results,
    debug: resData?.debug
  };
}

/**
 * Traduce un articolo di giornale in tutte le 11 lingue ufficiali dello Stato (o nelle lingue richieste)
 * utilizzando l'API di intelligenza artificiale Gemini.
 */
export async function translateArticleWithAI(articleData: {
  id?: string;
  title: string;
  intro?: string;
  content: string;
  tags?: string[];
  targetLangs?: string[];
}): Promise<Record<NewsLanguage, ArticleTranslation>> {
  const response = await safeFetch('/api/news/translate-article', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      articleId: articleData.id,
      title: articleData.title,
      intro: articleData.intro || '',
      content: articleData.content,
      tags: articleData.tags || [],
      targetLangs: articleData.targetLangs
    })
  });

  const resData = await response.json();
  if (!response.ok || !resData.success) {
    throw new Error(resData.message || 'Impossibile completare la traduzione automatica AI.');
  }

  const translations = resData.translations || {};
  if (Object.keys(translations).length === 0) {
    throw new Error('Nessuna traduzione prodotta dal servizio AI.');
  }

  // Se è stato specificato l'ID articolo, aggiorna anche la copia nel localStorage del client
  // (il backend ha già persistito su DB in /api/news/translate-article, quindi non serve re-inviare tutto)
  if (articleData.id) {
    const articles = getArticles();
    let updatedArticle: NewsArticle | null = null;
    const updated = articles.map(art => {
      if (String(art.id) === String(articleData.id) || art.slug === articleData.id) {
        updatedArticle = {
          ...art,
          translations: {
            ...(art.translations || {}),
            ...translations
          },
          updatedAt: new Date().toISOString()
        };
        return updatedArticle;
      }
      return art;
    });
    if (updatedArticle) {
      saveLocalArticlesOnly(updated);
    }
  }

  return translations;
}

/**
 * Restituisce i campi localizzati dell'articolo (titolo, intro, contenuto e tag)
 * in base alla lingua attiva dell'utente. Se la lingua è 'it' o la traduzione
 * non è ancora disponibile, restituisce i campi originali con isTranslated = false.
 */
export function getLocalizedArticle(
  article: NewsArticle | null | undefined,
  lang: Language
): {
  title: string;
  intro: string;
  content: string;
  tags: string[];
  isTranslated: boolean;
  hasTranslation: boolean;
} {
  if (!article) {
    return {
      title: '',
      intro: '',
      content: '',
      tags: [],
      isTranslated: false,
      hasTranslation: false
    };
  }

  if (lang === 'it') {
    return {
      title: article.title,
      intro: article.intro,
      content: article.content,
      tags: article.tags || [],
      isTranslated: false,
      hasTranslation: true
    };
  }

  // Check fallback pre-translated dictionary
  const slug = (article.slug || '').trim().toLowerCase();
  const id = (article.id || '').trim().toLowerCase();

  const idToSlugMap: Record<string, string> = {
    'art-111': 'il-flagello-silente-la-piaga-dello-sfruttamento-minorile-e-limpegno-globale-del-new-world-state',
    'art-104': 'limpotenza-strategica-analisi-delle-cause-profonde-della-paralisi-onu-nei-conflitti-attuali',
    'art-103': 'infrastrutture-decentralizzate-test-nodo-rete-ridondanza',
    'art-101': 'protocollo-trasparenza-finanziaria-tutela-privacy',
    'art-102': 'inaugurazione-registro-globale-democrazia-diretta-10',
    'art-105': 'fondo-sovrano-sostegno-comunitario-finanza-etica-distribuita',
    'art-106': 'accademia-dei-custodi-diritto-naturale-programma-educativo-universale',
    'art-107': 'carta-diritti-digitali-inviolabilita-sovranita-individuale',
    'art-108': 'economia-circolare-moneta-comunita-superare-usura-bancaria',
    'art-109': 'intelligenza-artificiale-etica-sovranita-dati-assemblea-digitale',
    'art-110': 'patrimonio-culturale-mondiale-rete-biblioteche-sovrane-aperte'
  };

  const mappedSlug = idToSlugMap[id] || (slug ? slug.replace('conflictti', 'conflitti') : '');
  const fallbackTrans = (slug && FULL_ARTICLE_TRANSLATIONS[slug]?.[lang as NewsLanguage]) ||
                        (mappedSlug && FULL_ARTICLE_TRANSLATIONS[mappedSlug]?.[lang as NewsLanguage]) ||
                        (id && FULL_ARTICLE_TRANSLATIONS[id]?.[lang as NewsLanguage]);

  const translation = article.translations?.[lang as NewsLanguage];
  const origTitleLower = (article.title || '').trim().toLowerCase();

  const isTransValid = Boolean(
    translation?.title &&
    translation?.content &&
    translation.title.trim().toLowerCase() !== origTitleLower
  );

  const isFallbackValid = Boolean(
    fallbackTrans?.title &&
    fallbackTrans?.content &&
    fallbackTrans.title.trim().toLowerCase() !== origTitleLower
  );

  const title = (isTransValid ? translation?.title : (isFallbackValid ? fallbackTrans?.title : null)) || translation?.title || fallbackTrans?.title || article.title;
  const intro = (isTransValid ? translation?.intro : (isFallbackValid ? fallbackTrans?.intro : null)) || translation?.intro || fallbackTrans?.intro || article.intro;
  const content = (isTransValid ? translation?.content : (isFallbackValid ? fallbackTrans?.content : null)) || translation?.content || fallbackTrans?.content || article.content;
  const tags = (isTransValid && translation?.tags && translation.tags.length > 0)
    ? translation.tags
    : (isFallbackValid && fallbackTrans?.tags && fallbackTrans.tags.length > 0)
      ? fallbackTrans.tags
      : (article.tags || []);

  const hasAnyTranslation = isTransValid || isFallbackValid;
  const isFullyTranslated = hasAnyTranslation;

  if (hasAnyTranslation) {
    return {
      title,
      intro,
      content,
      tags,
      isTranslated: true,
      hasTranslation: isFullyTranslated
    };
  }

  // Fallback all'originale italiano
  return {
    title: article.title,
    intro: article.intro,
    content: article.content,
    tags: article.tags || [],
    isTranslated: false,
    hasTranslation: false
  };
}

/**
 * Traccia le richieste di traduzione già in corso per evitare chiamate duplicate
 */
const pendingTranslations = new Set<string>();

/**
 * Traduce automaticamente un articolo on-demand in background se non è ancora disponibile nella lingua richiesta.
 */
export async function autoTranslateArticleOnDemand(
  articleId: string,
  lang: Language,
  fallbackArticle?: NewsArticle
): Promise<NewsArticle | null> {
  if (lang === 'it') return null;

  const key = `${articleId}:${lang}`;
  if (pendingTranslations.has(key)) return null;

  const articles = getArticles();
  let target = articles.find(a => a && (String(a.id) === String(articleId) || a.slug === articleId));
  if (!target && fallbackArticle) {
    target = fallbackArticle;
  }
  if (!target) return null;

  // Già tradotto completamente sia titolo che contenuto esteso (e non identico all'italiano)
  const existingTrans = target.translations?.[lang as NewsLanguage];
  const origTitleLower = (target.title || '').trim().toLowerCase();
  const isAlreadyTranslated = Boolean(
    existingTrans?.title &&
    existingTrans?.content &&
    existingTrans.title.trim().toLowerCase() !== origTitleLower
  );

  if (isAlreadyTranslated) {
    return target;
  }

  pendingTranslations.add(key);

  try {
    const translations = await translateArticleWithAI({
      id: target.id,
      title: target.title,
      intro: target.intro,
      content: target.content,
      tags: target.tags,
      targetLangs: [lang]
    });

    if (!translations || !translations[lang as NewsLanguage] || !translations[lang as NewsLanguage].title) {
      console.warn(`[AutoTranslate] Nessuna traduzione valida ricevuta per lingua ${lang}`);
      return null;
    }

    const updatedArticles = getArticles();
    const updatedTarget = updatedArticles.find(a => a && (String(a.id) === String(target!.id) || a.slug === target!.slug));
    const result: NewsArticle = updatedTarget || {
      ...target,
      translations: {
        ...(target.translations || {}),
        ...translations
      },
      updatedAt: new Date().toISOString()
    };
    return result;
  } catch (err) {
    console.warn(`[AutoTranslate] Traduzione on-demand per ${articleId} in ${lang} fallita:`, err);
    return null;
  } finally {
    pendingTranslations.delete(key);
  }
}

/**
 * Avvia la traduzione completa di un articolo in background in tutte le lingue ufficiali
 */
export function triggerBackgroundTranslation(articleId: string): void {
  setTimeout(async () => {
    try {
      const articles = getArticles();
      const target = articles.find(a => a.id === articleId || a.slug === articleId);
      if (!target) return;

      await translateArticleWithAI({
        id: target.id,
        title: target.title,
        intro: target.intro,
        content: target.content,
        tags: target.tags
      });
      console.log(`[NEWS-I18N] Traduzione automatica completata per articolo: ${target.title}`);
    } catch (err) {
      console.warn(`[NEWS-I18N] Errore traduzione automatica background per ${articleId}:`, err);
    }
  }, 500);
}

/**
 * Funzione di controllo della presenza delle traduzioni per gli articoli.
 * Le traduzioni automatiche vengono eseguite su richiesta specifica dell'utente o in fase di redazione
 * per prevenire sovraccarichi e quote exhaustion su Gemini API.
 */
export async function auditAndTranslateMissingArticles(): Promise<void> {
  // L'audit automatico di massa in background è disattivato per proteggere la disponibilità del servizio.
  // Le traduzioni avvengono on-demand alla visualizzazione o modifica da parte dell'utente.
  return;
}

// Le traduzioni automatiche vengono eseguite in modo reattivo alla creazione/modifica degli articoli
// o su richiesta specifica per evitare saturazione delle quote API Gemini.

export const CATEGORY_LOCALIZATIONS: Record<string, Record<NewsLanguage, string>> = {
  'cat-politica': {
    it: "Politica & Sovranità",
    en: "Politics & Sovereignty",
    fr: "Politique & Souveraineté",
    es: "Política y Soberanía",
    pt: "Política e Soberania",
    ru: "Политика и суверенитет",
    hi: "राजनीति और संप्रभुता",
    bn: "রাজনীতি ও সার্বভৌমত্ব",
    zh: "政治与主权",
    ja: "政治と主権",
    ar: "السياسة والسيادة"
  },
  'cat-economia': {
    it: "Economia & Finanza",
    en: "Economy & Finance",
    fr: "Économie & Finance",
    es: "Economía y Finanzas",
    pt: "Economia e Finanças",
    ru: "Экономика и финансы",
    hi: "अर्थव्यवस्था और वित्त",
    bn: "अर्थনীতি ও অর্থায়ন",
    zh: "经济与金融",
    ja: "経済と金融",
    ar: "الاقتصاد والمالية"
  },
  'cat-diritti': {
    it: "Diritti & Costituzione",
    en: "Rights & Constitution",
    fr: "Droits & Constitution",
    es: "Derechos y Constitución",
    pt: "Direitos e Constituição",
    ru: "Права и Конституция",
    hi: "अधिकार और संविधान",
    bn: "অধিকার ও সংবিধান",
    zh: "权利与宪法",
    ja: "権利と憲法",
    ar: "الحقوق والدستور"
  },
  'cat-tecnologia': {
    it: "Tecnologia & Innovazione",
    en: "Technology & Innovation",
    fr: "Technologie & Innovation",
    es: "Tecnología e Innovación",
    pt: "Tecnologia e Inovação",
    ru: "Технологии и инновации",
    hi: "प्रौद्योगिकी और नवाचार",
    bn: "প্রযুক্তি ও উদ্ভাবন",
    zh: "技术与创新",
    ja: "テクノロジーと革新",
    ar: "التكنولوجيا والابتكار"
  },
  'cat-cultura': {
    it: "Cultura & Società",
    en: "Culture & Society",
    fr: "Culture & Société",
    es: "Cultura y Sociedad",
    pt: "Cultura e Sociedade",
    ru: "Культура и общество",
    hi: "संस्कृति और समाज",
    bn: "সংস্কৃতি ও সমাজ",
    zh: "文化与社会",
    ja: "文化と社会",
    ar: "الثقافة والمجتمع"
  }
};

/**
 * Restituisce l'etichetta localizzata della categoria nella lingua del visitatore
 */
export function getLocalizedCategoryTitle(
  cat: { id?: string; name?: string; slug?: string } | null | undefined,
  lang: string
): string {
  if (!cat || !cat.name) return 'Notizia';
  const targetLang = (lang || 'it').toLowerCase();
  
  if (cat.id && CATEGORY_LOCALIZATIONS[cat.id]?.[targetLang as NewsLanguage]) {
    return CATEGORY_LOCALIZATIONS[cat.id][targetLang as NewsLanguage];
  }
  
  // Try matching by slug or known Italian name
  const catSlug = (cat.slug || '').toLowerCase();
  for (const [key, item] of Object.entries(CATEGORY_LOCALIZATIONS)) {
    const localizedMap = item as Record<NewsLanguage, string>;
    if (
      localizedMap.it === cat.name || 
      localizedMap.en === cat.name || 
      (catSlug && catSlug.includes(key.replace('cat-', '')))
    ) {
      if (localizedMap[targetLang as NewsLanguage]) {
        return localizedMap[targetLang as NewsLanguage];
      }
    }
  }
  
  return cat.name;
}

