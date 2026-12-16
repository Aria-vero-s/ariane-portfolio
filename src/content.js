/*
 * Everything the site says, in English and French.
 * Sources: arianesaulnier.com (bio, experience, education, skills, links,
 * BigWatts and Music Festival), the JobPilot and tutoring READMEs, and the live
 * sites of JobPilot, BigWatts, the festival and Playwiz.
 */

export const NAME = 'Ariane Saulnier'

export const contact = {
  email: 'ariane.saulnier@gmail.com',
  links: [
    ['LinkedIn', 'https://www.linkedin.com/in/ariane-saulnier'],
    ['GitHub', 'https://github.com/aria-vero-s'],
    ['Behance', 'https://www.behance.net/arianesaulnier'],
  ],
}

// Language-independent project data, in order. The first one is featured.
// `links`: [label key, url]; the label keys are translated below.
export const PROJECTS = [
  {
    id: 'jobpilot',
    title: 'JobPilot',
    image: '/work/jobpilot.webp',
    stack: ['Nuxt', 'TypeScript', 'Supabase', 'Drizzle', 'WXT', 'AI SDK'],
    links: [
      ['site', 'https://jobpilot-kohl-nu.vercel.app/'],
      ['code', 'https://github.com/Aria-vero-s/jobpilot'],
    ],
  },
  {
    id: 'festival',
    title: { en: 'Music Festival', fr: 'Festival de musique' },
    image: '/work/festival.webp',
    stack: ['WordPress', 'Elementor', 'WooCommerce'],
    links: [['site', 'https://fmclacbaker.com']],
  },
  {
    id: 'lms',
    title: 'Tutoring LMS',
    image: '/work/lms.webp',
    stack: ['React', 'TypeScript', 'Supabase'],
    links: [
      ['site', 'https://tutoring-staging.my-tutoring.workers.dev/'],
      ['code', 'https://github.com/Aria-vero-s/tutoring'],
    ],
  },
  {
    id: 'bigwatts',
    title: 'BigWatts',
    image: '/work/bigwatts.webp',
    stack: ['React', 'Django', 'PostgreSQL'],
    links: [
      ['site', 'https://bigwatts.vercel.app/'],
      ['code', 'https://github.com/ariastoryreport-wq/bigwatts'],
    ],
  },
  {
    id: 'playwiz',
    title: 'Playwiz',
    image: '/work/playwiz.webp',
    stack: [],
    links: [['site', 'https://playwiz.app/en']],
  },
]

// The posts about each hackathon, linked from its row.
const HACKATHON_POSTS = {
  lvmh: 'https://www.linkedin.com/posts/ariane-saulnier_hackathon-uxdesign-ecole42-share-7450948789848371200-HicF/',
  dinum: 'https://www.linkedin.com/posts/ariane-saulnier_hackathon-42paris-dinum-ugcPost-7509712774370074624-cx0S/',
  soda: 'https://www.instagram.com/p/CrJOH_ksjpN/',
}

const en = {
  meta: {
    title: 'Ariane Saulnier — Portfolio',
    description: 'UI/UX designer and full-stack developer. Based in Paris, available on-site or remote.',
  },
  nav: ['CV', 'Portfolio', 'About', 'Contact'],
  switchTo: 'FR',
  switchLabel: 'Version française',
  skip: 'Skip to work',
  role: 'UI/UX Designer · Web Developer · Creative Thinker',
  aboutLabel: 'About',
  pitch: 'I design and build websites and web apps, from the first wireframe to the deployed product. Currently a student at École 42 Paris and a full-stack developer intern at MetaSense. Looking for a position as a UI/UX designer or full-stack developer, on-site or remote. Also open to freelance website projects.',
  cvLabel: 'Download my CV',
  cv: '/cv/ariane-saulnier-cv-en.pdf',
  workLabel: 'Portfolio',
  menuOpen: 'Open menu',
  menuClose: 'Close menu',
  linkLabels: { site: 'Visit site', code: 'Code' },
  screenshot: 'Screenshots of',
  projects: {
    jobpilot: {
      kind: 'Web app and Firefox extension',
      text: 'Helps job seekers apply to more offers with less retyping. The extension scans several job sites at once, ranks the offers by how well they match the user, fills in application forms and drafts a cover letter for each job. The website holds the CV and tracks every application.',
      role: 'Design and development',
    },
    festival: {
      kind: 'Website redesign',
      text: 'Redesign of the website of the Festival Musique de Chambre Lac-Baker, an annual chamber music festival: clearer navigation and an easier way to find the concerts.',
      role: 'UI design and WordPress development',
    },
    lms: {
      kind: 'Learning platform',
      text: 'A platform for one-to-one online English lessons: courses, interactive exercises, homework, feedback and progress tracking, in English and French.',
      role: 'Design and development',
    },
    bigwatts: {
      kind: 'Green energy marketplace',
      text: 'A marketplace that connects homeowners with certified renewable energy providers: search by town, compare providers and request a quote.',
      role: 'Product design, UX/UI, development',
    },
    playwiz: {
      kind: 'Marketing games platform · MetaSense',
      text: 'A MetaSense platform that designs, deploys and runs marketing games for brands: contests, instant wins, score games and QR code campaigns, online and in stores. I contribute to it as part of the team during my internship.',
      role: 'Internship project at MetaSense · contribution to development and UI/UX',
    },
  },
  backgroundLabel: 'Background',
  bio: 'Before moving to tech, I taught music in schools in Canada and the United Kingdom. I learned software development at Code Institute in London, then spent two years designing and building websites for clients of BeautifulCalf Productions. I now study at École 42 in Paris. After an IT internship in Flight Ops at Air France, I am a full-stack developer intern at MetaSense, where I design and build a web application with Vue.js and Nuxt.',
  experienceLabel: 'Experience',
  experience: [
    ['2026 —', 'Full-Stack Developer Intern', 'MetaSense'],
    ['2026', 'IT Intern, Flight Ops', 'Air France'],
    ['2024 — 2026', 'Web Designer & Developer', 'BeautifulCalf Productions'],
    ['2017 — 2023', 'Teacher, music education', 'Sistema NB, schools in Canada and the UK'],
    ['2018 — 2019', 'Citizen Services Officer', 'Service Canada'],
  ],
  educationLabel: 'Education',
  education: [
    ['2024 —', 'Digital Technology Architect', 'École 42, Paris'],
    ['2022 — 2023', 'Diploma in Software Development (e-commerce applications)', 'Code Institute, London'],
    ['2017 — 2020', 'Bachelor of Music Education', 'Université de Moncton'],
    ['2013 — 2017', 'Bachelor of Music Performance', 'Université d’Ottawa'],
  ],
  hackathonsLabel: 'Hackathons',
  readMore: 'Read more',
  hackathons: [
    ['2026', 'LVMH Louis Vuitton × 42', 'UX/UI for the Jardin d’Acclimatation', HACKATHON_POSTS.lvmh],
    ['2026', 'LaSuite numérique × 42', 'An application around French government digital tools', HACKATHON_POSTS.dinum],
    ['2023', 'Code Institute × Trust In SODA', 'Websites on mental health for veterans', HACKATHON_POSTS.soda],
  ],
  skillsLabel: 'Skills',
  skills: [
    ['Design', 'Figma, wireframes, user flows, prototyping, user testing, design systems'],
    ['Development', 'HTML/CSS, JavaScript, TypeScript, React, Vue.js, Nuxt, Python, Django, C/C++, Git'],
    ['Platforms', 'WordPress, Webflow, Wix, Shopify, Supabase'],
    ['Languages', 'French and English (bilingual), Italian (A2)'],
  ],
  contactLabel: 'Contact',
  footer: '© 2026 Ariane Saulnier',
  top: 'Back to top',
}

const fr = {
  meta: {
    title: 'Ariane Saulnier — Portfolio',
    description: 'UI/UX designer et développeuse full-stack à Paris. Disponible en présentiel ou en télétravail.',
  },
  nav: ['CV', 'Portfolio', 'À propos', 'Contact'],
  switchTo: 'EN',
  switchLabel: 'English version',
  skip: 'Aller aux projets',
  role: 'UI/UX Designer · Web Developer · Creative Thinker',
  aboutLabel: 'À propos',
  pitch: 'Je conçois et développe des sites et des applications web, de la première maquette au produit en ligne. Actuellement étudiante à l’École 42 Paris et stagiaire développeuse full-stack chez MetaSense. À la recherche d’un poste de UI/UX designer ou de développeuse full-stack, en présentiel ou en télétravail. Également ouverte aux projets de sites web en freelance.',
  cvLabel: 'Télécharger mon CV',
  cv: '/cv/ariane-saulnier-cv-fr.pdf',
  workLabel: 'Portfolio',
  menuOpen: 'Ouvrir le menu',
  menuClose: 'Fermer le menu',
  linkLabels: { site: 'Voir le site', code: 'Code' },
  screenshot: 'Captures d’écran de',
  projects: {
    jobpilot: {
      kind: 'Application web et extension Firefox',
      text: 'Aide les personnes en recherche d’emploi à postuler à plus d’offres en ressaisissant moins. L’extension parcourt plusieurs sites d’emploi à la fois, classe les offres selon leur correspondance avec le profil, remplit les formulaires de candidature et rédige une lettre de motivation pour chaque offre. Le site conserve le CV et suit chaque candidature.',
      role: 'Design et développement',
    },
    festival: {
      kind: 'Refonte de site',
      text: 'Refonte du site du Festival Musique de Chambre Lac-Baker, un festival annuel de musique de chambre : une navigation plus claire et un accès plus simple aux concerts.',
      role: 'UI design et développement WordPress',
    },
    lms: {
      kind: 'Plateforme d’apprentissage',
      text: 'Une plateforme de cours d’anglais individuels en ligne : leçons, exercices interactifs, devoirs, retours et suivi des progrès, en anglais et en français.',
      role: 'Design et développement',
    },
    bigwatts: {
      kind: 'Marketplace d’énergie verte',
      text: 'Une marketplace qui met en relation des propriétaires avec des prestataires certifiés en énergie renouvelable : recherche par ville, comparaison des prestataires et demande de devis.',
      role: 'Product design, UX/UI, développement',
    },
    playwiz: {
      kind: 'Plateforme de jeux marketing · MetaSense',
      text: 'Une plateforme de MetaSense qui conçoit, déploie et pilote des jeux marketing pour les marques : jeux concours, instants gagnants, jeux à score et campagnes par QR code, en ligne comme en magasin. J’y contribue au sein de l’équipe pendant mon stage.',
      role: 'Projet de stage chez MetaSense · contribution au développement et à l’UI/UX',
    },
  },
  backgroundLabel: 'Parcours',
  bio: 'Avant la tech, j’ai enseigné la musique dans des écoles au Canada et au Royaume-Uni. J’ai appris le développement logiciel au Code Institute, à Londres, puis j’ai conçu et développé pendant deux ans des sites web pour les clients de BeautifulCalf Productions. J’étudie aujourd’hui à l’École 42, à Paris. Après un stage IT Flight Ops chez Air France, je suis stagiaire développeuse full-stack chez MetaSense, où je conçois et développe une application web en Vue.js et Nuxt.',
  experienceLabel: 'Expérience',
  experience: [
    ['2026 —', 'Stagiaire développeuse full-stack', 'MetaSense'],
    ['2026', 'Stagiaire IT Flight Ops', 'Air France'],
    ['2024 — 2026', 'Web designer et développeuse', 'BeautifulCalf Productions'],
    ['2017 — 2023', 'Enseignante, éducation musicale', 'Sistema NB, écoles au Canada et au Royaume-Uni'],
    ['2018 — 2019', 'Agente de services aux citoyens', 'Service Canada'],
  ],
  educationLabel: 'Formation',
  education: [
    ['2024 —', 'Architecte en technologie numérique', 'École 42, Paris'],
    ['2022 — 2023', 'Diplôme en développement logiciel (applications e-commerce)', 'Code Institute, Londres'],
    ['2017 — 2020', 'Baccalauréat en éducation musicale', 'Université de Moncton'],
    ['2013 — 2017', 'Baccalauréat en interprétation musicale', 'Université d’Ottawa'],
  ],
  hackathonsLabel: 'Hackathons',
  readMore: 'En savoir plus',
  hackathons: [
    ['2026', 'LVMH Louis Vuitton × 42', 'UX/UI pour le Jardin d’Acclimatation', HACKATHON_POSTS.lvmh],
    ['2026', 'LaSuite numérique × 42', 'Une application autour des outils numériques de l’État', HACKATHON_POSTS.dinum],
    ['2023', 'Code Institute × Trust In SODA', 'Des sites web sur la santé mentale des vétérans', HACKATHON_POSTS.soda],
  ],
  skillsLabel: 'Compétences',
  skills: [
    ['Design', 'Figma, wireframes, parcours utilisateur, prototypage, tests utilisateurs, design systems'],
    ['Développement', 'HTML/CSS, JavaScript, TypeScript, React, Vue.js, Nuxt, Python, Django, C/C++, Git'],
    ['Plateformes', 'WordPress, Webflow, Wix, Shopify, Supabase'],
    ['Langues', 'Français et anglais (bilingue), italien (A2)'],
  ],
  contactLabel: 'Contact',
  footer: '© 2026 Ariane Saulnier',
  top: 'Haut de page',
}

export const content = { en, fr }
