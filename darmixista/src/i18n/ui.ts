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
  lite: {
    title: 'Versión ligera',
    intro:
      'Desarrollo sistemas web y aplicaciones móviles que automatizan el trabajo repetitivo y dan orden a la operación diaria de un negocio. Me encargo del proyecto completo, del modelo de datos y la API hasta la interfaz y su publicación, con código claro que se pueda mantener y ampliar con el tiempo.',
    projectsLead: 'Sistemas web y aplicaciones Android publicados, cada uno con su sitio y su código fuente.',
    aboutLead: 'Formación, experiencia y forma de trabajar.',
    aboutMore:
      'Me formé en la Universidad Tecnológica de Tula⁠-⁠Tepeji y colaboré en el equipo fullstack de LiveFree Emergency Response, una empresa de Estados Unidos. Antes de escribir código busco entender el proceso completo, y cuido con el mismo detalle la arquitectura, la documentación y la facilidad de uso.',
    contactLead: 'Correo, perfiles profesionales y currículum.',
    viewProjects: 'Ver proyectos',
    cv: 'Descargar CV',
    to3d: 'Ver en 3D',
    to3dShort: '3D',
    to3dLong: 'Ver el escritorio en 3D',
    visit: 'Visitar',
    code: 'Código',
    email: 'Correo',
    resume: 'Currículum',
    resumeAction: 'Descargar PDF',
    footer: 'Versión ligera del sitio',
    offerLead: 'Este equipo podría ir lento con la escena 3D',
    offerText: 'La versión ligera muestra los mismos proyectos, la información sobre mí y el contacto.',
    offerLite: 'Versión ligera',
    offer3d: 'Entrar a la escena 3D de todas formas',
    slowText: 'La escena 3D va lenta en este equipo.',
    brokenText: 'La escena 3D no se está mostrando bien en este equipo.',
    slowAction: 'Cambiar a la versión ligera',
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
  lite: {
    title: 'Lite version',
    intro:
      'I build web systems and mobile apps that automate repetitive work and bring order to the day-to-day operations of a business. I take care of the whole project, from the data model and API to the interface and deployment, writing clear code that can be maintained and extended over time.',
    projectsLead: 'Published web systems and Android apps, each with its live site and source code.',
    aboutLead: 'Background, experience and the way I work.',
    aboutMore:
      'I studied at the Universidad Tecnológica de Tula⁠-⁠Tepeji and worked on the fullstack team at LiveFree Emergency Response, a company based in the United States. Before writing any code I take the time to understand the whole process, and I give the same care to architecture, documentation and usability.',
    contactLead: 'Email, professional profiles and résumé.',
    viewProjects: 'View projects',
    cv: 'Download CV',
    to3d: 'View in 3D',
    to3dShort: '3D',
    to3dLong: 'View the desk in 3D',
    visit: 'Visit',
    code: 'Code',
    email: 'Email',
    resume: 'Résumé',
    resumeAction: 'Download PDF',
    footer: 'Lite version of the site',
    offerLead: 'This device may struggle with the 3D scene',
    offerText: 'The lite version shows the same projects, the about section and the contact details.',
    offerLite: 'Lite version',
    offer3d: 'Enter the 3D scene anyway',
    slowText: 'The 3D scene is running slowly on this device.',
    brokenText: 'The 3D scene is not displaying correctly on this device.',
    slowAction: 'Switch to the lite version',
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
