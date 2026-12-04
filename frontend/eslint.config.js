import { readdirSync } from 'node:fs';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';

const modules = readdirSync(new URL('./src/features/', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const pages = {
  regex: '^(?:@/|(?:\\.\\.?/)+)pages(?:/|$)',
  message: 'Solo app/ importa páginas.',
};
const features = {
  regex: '^(?:@/|(?:\\.\\.?/)+)features(?:/|$)',
  message: 'shared/ no puede importar de features/.',
};
const app = {
  regex: '^(?:@/|(?:\\.\\.?/)+)app(?:/|$)',
  message: 'app/ solo se usa en el arranque de la SPA.',
};
const restrict = (...patterns) => ['error', { patterns }];

export default tseslint.config(
  { ignores: ['static/dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        window: 'readonly',
        document: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        localStorage: 'readonly',
        HTMLElement: 'readonly',
        HTMLInputElement: 'readonly',
        HTMLDivElement: 'readonly',
        File: 'readonly',
        FormData: 'readonly',
        Blob: 'readonly',
        URL: 'readonly',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,

      // Queda en aviso a proposito. La regla marca cualquier setState sincrono
      // dentro de un efecto, y aqui los cuatro casos son efectos de carga de
      // datos idiomaticos (`setLoading(true)` antes del fetch, limpiar el
      // estado cuando no hay periodo). Reescribirlos para callarla dejaria el
      // codigo peor, pero conviene seguir viendolos por si aparece uno que si
      // sea una cascada de renders.
      'react-hooks/set-state-in-effect': 'warn',

      'no-restricted-imports': restrict(pages, app),
    },
  },
  {
    files: ['src/app/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': restrict(pages, app, features) },
  },
  ...modules.map((module) => ({
    files: [`src/features/${module}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': restrict(pages, app, {
        regex: `^(?:@/features/|(?:\\.\\.?/)+(?:features/)?)(?:${modules.filter((name) => name !== module).join('|')})(?:/|$)`,
        message: 'Usa shared/ para código común entre módulos.',
      }),
    },
  })),
  prettier,
);
