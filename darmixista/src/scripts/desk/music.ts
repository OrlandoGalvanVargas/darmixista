export interface Track {
  file: number;
  title: string;
  genre: { es: string; en: string };
  link: string;
  duration: number;
}

export const PLAYLIST: Track[] = [
  { file: 1, title: 'Tarde dorada', genre: { es: 'Jazz suave', en: 'Smooth jazz' }, link: 'https://youtu.be/YKp7g0mxHVc', duration: 176.07 },
  { file: 2, title: 'Vientos de abril', genre: { es: 'Rock clásico', en: 'Classic rock' }, link: 'https://youtu.be/8scSwaKbE64', duration: 175.34 },
  { file: 7, title: 'Viaje sideral', genre: { es: 'Rock alternativo', en: 'Alternative rock' }, link: 'https://youtu.be/BXkm6h6uq0k', duration: 171.41 },
  { file: 8, title: 'Euforia nerviosa', genre: { es: 'Rock progresivo', en: 'Progressive rock' }, link: 'https://youtu.be/ftVTWDrtrlc', duration: 173.5 },
  { file: 4, title: 'Demolición', genre: { es: 'Groove metal', en: 'Groove metal' }, link: 'https://youtu.be/nN5c-y546mg', duration: 175.68 },
  { file: 6, title: 'Noche tropical', genre: { es: 'Cumbia', en: 'Cumbia' }, link: 'https://youtu.be/jJyG1PEg9ns', duration: 169.0 },
  { file: 5, title: 'Inmensidad', genre: { es: 'Bolero', en: 'Bolero' }, link: 'https://youtu.be/dpUhPKVh6wk', duration: 177.9 },
  { file: 3, title: 'Eco de ayer', genre: { es: 'Balada', en: 'Ballad' }, link: 'https://youtu.be/X8xExh1s2O8', duration: 150.19 },
];
