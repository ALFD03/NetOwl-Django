import { readFileSync } from 'node:fs';
import colors from 'tailwindcss/colors';
import plugin from 'tailwindcss/plugin';

// Los tokens se comparten con `@/shared/constants/theme`. Usa clases de Tailwind
// en la interfaz e importa los tokens en los gráficos.
const tokens = JSON.parse(
  readFileSync(new URL('./src/shared/constants/design-tokens.json', import.meta.url), 'utf8')
);

// Tema claro/oscuro. La interfaz se escribió para oscuro (`text-white`,
// `text-slate-400`, `bg-emerald-950/40`…), y en vez de duplicar cada clase con
// `dark:` las paletas se sirven como variables CSS: en `:root` valen lo de
// siempre y bajo `.light` cada tono toma el de su espejo (50↔950, 100↔900,
// 400↔600…). Así la misma clase sigue siendo «texto tenue» o «fondo hundido» en
// los dos temas. `brand` no se refleja: es el color de la marca en ambos.
const PALETTES = [
  'slate', 'gray', 'zinc', 'neutral', 'stone', 'red', 'orange', 'amber', 'yellow', 'lime',
  'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia',
  'pink', 'rose',
];
const MIRROR_SHADE = { 50: 950, 100: 900, 200: 800, 300: 700, 400: 600, 500: 500, 600: 400, 700: 300, 800: 200, 900: 100, 950: 50 };

/** `#rrggbb` → `r g b`, el formato que admite `<alpha-value>` (`bg-slate-900/40`). */
const rgbChannels = (hex) => {
  // `colors.white` es `#fff`: los de tres dígitos se expanden antes de leerlos.
  const digits = hex.length === 4 ? [...hex.slice(1)].map((d) => d + d).join('') : hex.slice(1);
  const n = parseInt(digits, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};
const withVariable = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

const dark = {};
const light = {};
const palettes = {};

for (const palette of PALETTES) {
  palettes[palette] = {};
  for (const [shade, mirror] of Object.entries(MIRROR_SHADE)) {
    dark[`--c-${palette}-${shade}`] = rgbChannels(colors[palette][shade]);
    light[`--c-${palette}-${shade}`] = rgbChannels(colors[palette][mirror]);
    palettes[palette][shade] = withVariable(`${palette}-${shade}`);
  }
}

dark['--c-white'] = rgbChannels(colors.white);
light['--c-white'] = rgbChannels(tokens.light.white);

const surfaces = {};
for (const [name, value] of Object.entries(tokens.surface)) {
  dark[`--c-surface-${name}`] = rgbChannels(value);
  light[`--c-surface-${name}`] = rgbChannels(tokens.light.surface[name]);
  surfaces[name] = withVariable(`surface-${name}`);
}

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    // Los breakpoints se declaran enteros (no en `extend`) para que no haya más
    // que estos cinco. Qué significa cada uno está en `shared/constants/breakpoints.ts`,
    // que lee los mismos valores para los hooks de JS.
    screens: tokens.screens,
    extend: {
      colors: {
        ...palettes,
        white: withVariable('white'),
        surface: surfaces,
        brand: tokens.brand,
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ':root': { ...dark, colorScheme: 'dark' },
        '.light': { ...light, colorScheme: 'light' },
      });
    }),
  ],
};
