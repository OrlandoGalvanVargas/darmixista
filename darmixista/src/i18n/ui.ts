export const languages = { es: 'ES', en: 'EN' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'es';

const es = {
  meta: {
    title: 'Orlando Galvan Vargas — Ingeniero de software | Darmixista',
    description:
      'Portafolio de Orlando Galvan Vargas, ingeniero de software en México: un recorrido interactivo en 3D por su escritorio con sus proyectos web y Android.',
    ogAlt: 'Escritorio en 3D de Orlando Galvan Vargas, ingeniero de software',
    jobTitle: 'Ingeniero de software',
    notFoundTitle: 'Página no encontrada',
    notFoundHeading: 'Fuera del área de trabajo',
    notFoundBody: 'La página que buscas no existe o cambió de lugar.',
    notFoundCta: 'Volver al escritorio',
  },
  nav: {
    label: 'Navegación principal',
    about: 'Sobre mí',
    projects: 'Proyectos',
    contact: 'Contacto',
    menu: 'Menú',
    close: 'Cerrar',
    switchTo: 'Ver en inglés',
  },
  hero: {
    role: 'Ingeniero de software',
  },
  desk: {
    name: 'Orlando Galvan',
    loading: 'Preparando el escritorio',
    enter: 'Entrar',
    enterLead: 'Un recorrido interactivo por mi lugar de trabajo',
    summary: {
      about: 'Sobre mí',
      aboutText:
        'Trabajo como ingeniero de software desarrollando sistemas web y aplicaciones móviles. Darmixista es el nombre con el que publico mis proyectos personales. Tengo experiencia en APIs REST, en el modelado de bases de datos y en la construcción de interfaces rápidas, modernas e intuitivas.',
      projects: 'Proyectos',
      visit: 'Visitar',
      code: 'Código',
      contact: 'Contacto',
      email: 'Correo',
      cv: 'Currículum (PDF)',
    },
    home: 'Inicio',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    reset: 'Volver a la vista inicial',
    scroll: 'Desliza para recorrer el escritorio',
    noWebgl: 'Tu navegador no puede mostrar la escena 3D.',
    screen: {
      status: 'Conectado',
      synced: 'Hora sincronizada',
      tabs: ['Inicio', 'Tareas', 'Sobre mí', 'Stack', 'Laptop'],
      locale: 'es-MX',
    },
    hash: { projects: 'proyectos', about: 'sobre-mi', contact: 'contacto', board: 'pizarron' },
    work: { label: 'Proyectos', prev: 'Proyecto anterior', next: 'Proyecto siguiente' },
    board: {
      name: 'Pizarrón',
      tools: 'Herramientas del pizarrón',
      marker: 'Plumón',
      eraser: 'Borrador',
      draw: 'Dibujar',
      move: 'Mover',
      colors: { black: 'Negro', red: 'Rojo', blue: 'Azul', green: 'Verde' },
    },
  },
};

export type Dictionary = typeof es;

const en: Dictionary = {
  meta: {
    title: 'Orlando Galvan Vargas — Software engineer | Darmixista',
    description:
      'Portfolio of Orlando Galvan Vargas, a software engineer in Mexico: an interactive 3D walk through his desk and his web and Android projects.',
    ogAlt: '3D desk of Orlando Galvan Vargas, software engineer',
    jobTitle: 'Software engineer',
    notFoundTitle: 'Page not found',
    notFoundHeading: 'Outside the workspace',
    notFoundBody: "The page you're looking for doesn't exist or has moved.",
    notFoundCta: 'Back to the desk',
  },
  nav: {
    label: 'Main navigation',
    about: 'About',
    projects: 'Projects',
    contact: 'Contact',
    menu: 'Menu',
    close: 'Close',
    switchTo: 'View in Spanish',
  },
  hero: {
    role: 'Software engineer',
  },
  desk: {
    name: 'Orlando Galvan',
    loading: 'Setting up the desk',
    enter: 'Enter',
    enterLead: 'An interactive walk through my workspace',
    summary: {
      about: 'About me',
      aboutText:
        'I work as a software engineer, building web systems and mobile apps. Darmixista is the name I publish my personal projects under. I have experience with REST APIs, database modeling and building fast, modern and intuitive interfaces.',
      projects: 'Projects',
      visit: 'Visit',
      code: 'Code',
      contact: 'Contact',
      email: 'Email',
      cv: 'Résumé (PDF)',
    },
    home: 'Home',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    reset: 'Back to the full view',
    scroll: 'Scroll to explore the desk',
    noWebgl: 'Your browser can’t display the 3D scene.',
    screen: {
      status: 'Connected',
      synced: 'Time synced',
      tabs: ['Home', 'Tasks', 'About me', 'Stack', 'Laptop'],
      locale: 'en-US',
    },
    hash: { projects: 'projects', about: 'about', contact: 'contact', board: 'whiteboard' },
    work: { label: 'Projects', prev: 'Previous project', next: 'Next project' },
    board: {
      name: 'Whiteboard',
      tools: 'Whiteboard tools',
      marker: 'Marker',
      eraser: 'Eraser',
      draw: 'Draw',
      move: 'Move',
      colors: { black: 'Black', red: 'Red', blue: 'Blue', green: 'Green' },
    },
  },
};

export const ui: Record<Lang, Dictionary> = { es, en };

export function useTranslations(lang: Lang): Dictionary {
  return ui[lang] ?? ui[defaultLang];
}
