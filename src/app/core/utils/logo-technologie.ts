/** Logos officiels via Devicon (version figée). */
const BASE = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons';

/** Nom normalisé → chemin Devicon. */
const LOGOS: Record<string, string> = {
  html: 'html5/html5-original.svg',
  html5: 'html5/html5-original.svg',
  css: 'css3/css3-original.svg',
  css3: 'css3/css3-original.svg',
  sass: 'sass/sass-original.svg',
  scss: 'sass/sass-original.svg',
  javascript: 'javascript/javascript-original.svg',
  js: 'javascript/javascript-original.svg',
  typescript: 'typescript/typescript-original.svg',
  ts: 'typescript/typescript-original.svg',
  angular: 'angular/angular-original.svg',
  react: 'react/react-original.svg',
  reactnative: 'react/react-original.svg',
  vue: 'vuejs/vuejs-original.svg',
  vuejs: 'vuejs/vuejs-original.svg',
  nextjs: 'nextjs/nextjs-original.svg',
  nodejs: 'nodejs/nodejs-original.svg',
  node: 'nodejs/nodejs-original.svg',
  express: 'express/express-original.svg',
  tailwind: 'tailwindcss/tailwindcss-original.svg',
  tailwindcss: 'tailwindcss/tailwindcss-original.svg',
  bootstrap: 'bootstrap/bootstrap-original.svg',
  dart: 'dart/dart-original.svg',
  flutter: 'flutter/flutter-original.svg',
  kotlin: 'kotlin/kotlin-original.svg',
  swift: 'swift/swift-original.svg',
  android: 'android/android-original.svg',
  java: 'java/java-original.svg',
  spring: 'spring/spring-original.svg',
  springboot: 'spring/spring-original.svg',
  php: 'php/php-original.svg',
  laravel: 'laravel/laravel-original.svg',
  symfony: 'symfony/symfony-original.svg',
  python: 'python/python-original.svg',
  django: 'django/django-plain.svg',
  flask: 'flask/flask-original.svg',
  c: 'c/c-original.svg',
  'c++': 'cplusplus/cplusplus-original.svg',
  cpp: 'cplusplus/cplusplus-original.svg',
  'c#': 'csharp/csharp-original.svg',
  csharp: 'csharp/csharp-original.svg',
  dotnet: 'dot-net/dot-net-original.svg',
  '.net': 'dot-net/dot-net-original.svg',
  go: 'go/go-original.svg',
  golang: 'go/go-original.svg',
  rust: 'rust/rust-original.svg',
  ruby: 'ruby/ruby-original.svg',
  sql: 'azuresqldatabase/azuresqldatabase-original.svg',
  mysql: 'mysql/mysql-original.svg',
  postgresql: 'postgresql/postgresql-original.svg',
  postgres: 'postgresql/postgresql-original.svg',
  mongodb: 'mongodb/mongodb-original.svg',
  firebase: 'firebase/firebase-plain.svg',
  git: 'git/git-original.svg',
  github: 'github/github-original.svg',
  docker: 'docker/docker-original.svg',
  linux: 'linux/linux-original.svg',
  bash: 'bash/bash-original.svg',
  figma: 'figma/figma-original.svg',
};

/** Même table que le backend : orthographe officielle. */
const NOMS_OFFICIELS: Record<string, string> = {
  html: 'HTML', html5: 'HTML', css: 'CSS', css3: 'CSS', sass: 'Sass', scss: 'SCSS',
  javascript: 'JavaScript', js: 'JavaScript', typescript: 'TypeScript', ts: 'TypeScript',
  angular: 'Angular', react: 'React', reactnative: 'React Native',
  vue: 'Vue.js', vuejs: 'Vue.js', nextjs: 'Next.js', node: 'Node.js', nodejs: 'Node.js', express: 'Express',
  tailwind: 'Tailwind CSS', tailwindcss: 'Tailwind CSS', bootstrap: 'Bootstrap',
  dart: 'Dart', flutter: 'Flutter', kotlin: 'Kotlin', swift: 'Swift', android: 'Android',
  java: 'Java', spring: 'Spring', springboot: 'Spring Boot',
  php: 'PHP', laravel: 'Laravel', symfony: 'Symfony', python: 'Python', django: 'Django', flask: 'Flask',
  c: 'C', 'c++': 'C++', cpp: 'C++', 'c#': 'C#', csharp: 'C#', dotnet: '.NET', '.net': '.NET',
  go: 'Go', golang: 'Go', rust: 'Rust', ruby: 'Ruby',
  sql: 'SQL', mysql: 'MySQL', postgresql: 'PostgreSQL', postgres: 'PostgreSQL',
  mongodb: 'MongoDB', firebase: 'Firebase', git: 'Git', github: 'GitHub',
  docker: 'Docker', linux: 'Linux', bash: 'Bash', figma: 'Figma',
};

/** « Node.js », « Tailwind CSS », « C# » → clé des tables. */
function cle(nom: string): string {
  const brut = nom.trim().toLowerCase();
  if (brut in LOGOS) return brut;
  return brut.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s._-]/g, '');
}

/** URL d'une image si `icone` en contient une. */
export function urlIcone(valeur: string | null | undefined): string | null {
  const v = valeur?.trim();
  return v && /^(https?:\/\/|\/|data:image)/.test(v) ? v : null;
}

/** Logo : icône saisie par l'admin, sinon logo officiel d'après le nom. */
export function logoTechnologie(nom: string | null | undefined, icone?: string | null): string | null {
  const perso = urlIcone(icone);
  if (perso) return perso;
  if (!nom) return null;
  const chemin = LOGOS[cle(nom)];
  return chemin ? `${BASE}/${chemin}` : null;
}

/** « flutter » → « Flutter », « JAVASCRIPT » → « JavaScript », « svelte » → « Svelte ». */
export function normaliserNomTechnologie(saisie: string): string {
  const nom = saisie.trim().replace(/\s+/g, ' ');
  if (!nom) return '';
  const k = nom.toLowerCase().replace(/[\s_-]/g, '');
  return NOMS_OFFICIELS[k] ?? NOMS_OFFICIELS[nom.toLowerCase()]
    ?? nom.charAt(0).toUpperCase() + nom.slice(1).toLowerCase();
}
