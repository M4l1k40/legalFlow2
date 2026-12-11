// Test de fumée du rendu : charge les pages publiques avec Vite (SSR) et les rend en français puis en arabe.
// Détecte les erreurs d'import, de rendu ou de traduction sans navigateur. Lancé par `npm run smoke` et par la CI.
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
let failures = 0;
const check = (label, condition, detail = '') => {
  console.log(`${condition ? 'PASS' : 'FAIL'} ${label}${!condition && detail ? ` [${detail}]` : ''}`);
  if (!condition) failures += 1;
};

try {
  const { LanguageProvider } = await server.ssrLoadModule('/src/context/LanguageContext.jsx');
  const { ThemeProvider } = await server.ssrLoadModule('/src/context/ThemeContext.jsx');
  const { AuthProvider } = await server.ssrLoadModule('/src/context/AuthContext.jsx');
  const { setRuntimeLanguage } = await server.ssrLoadModule('/src/i18n/runtime.js');
  const { default: PublicLayout } = await server.ssrLoadModule('/src/components/public/PublicLayout.jsx');
  const routes = {
    '/': '/src/pages/public/LandingPage.jsx',
    '/login': '/src/pages/public/LoginPage.jsx',
    '/signup': '/src/pages/public/SignupChoicePage.jsx',
    '/signup/client': '/src/pages/public/ClientSignupPage.jsx',
    '/signup/firm': '/src/pages/public/FirmSignupPage.jsx',
    '/verified': '/src/pages/public/VerifiedPage.jsx'
  };

  globalThis.window = globalThis.window || { localStorage: { getItem: () => null, setItem: () => {} }, matchMedia: () => ({ matches: false }), location: { origin: 'http://localhost:5173' } };
  globalThis.document = globalThis.document || { documentElement: { dataset: {}, lang: '', dir: '' } };

  for (const language of ['fr', 'ar']) {
    for (const [route, file] of Object.entries(routes)) {
      const { default: Page } = await server.ssrLoadModule(file);
      setRuntimeLanguage(language);
      window.localStorage.getItem = () => language;
      let html = '';
      try {
        html = renderToString(
          React.createElement(ThemeProvider, null,
            React.createElement(LanguageProvider, null,
              React.createElement(AuthProvider, null,
                React.createElement(MemoryRouter, { initialEntries: [route] },
                  React.createElement(Routes, null,
                    React.createElement(Route, { element: React.createElement(PublicLayout) },
                      React.createElement(Route, { path: '*', element: React.createElement(Page) }))))))));
      } catch (error) {
        check(`${language} ${route} : rendu`, false, error.message);
        continue;
      }
      check(`${language} ${route} : rendu (${html.length} octets)`, html.length > 500);
      if (language === 'ar') {
        check(`${language} ${route} : texte arabe présent`, /[\u0600-\u06FF]/.test(html));
      } else {
        check(`${language} ${route} : pas d'arabe en français`, !/[\u0600-\u06FF]{3}/.test(html.replace(/العربية/g, '')));
      }
    }
  }

  // ---- pages connectées : rendu à vide (état « chargement »), pour détecter les erreurs d'import ou de rendu
  const { readdirSync } = await import('node:fs');
  const { default: AppShell } = await server.ssrLoadModule('/src/layouts/AppShell.jsx');
  const privateDirs = ['admin', 'client', 'firm', 'lawyer', 'platform', 'portal', 'secretary'];
  const privatePages = ['/src/pages/NotificationsPage.jsx', '/src/pages/SettingsPage.jsx'];
  for (const dir of privateDirs) {
    for (const file of readdirSync(`src/pages/${dir}`)) if (file.endsWith('.jsx')) privatePages.push(`/src/pages/${dir}/${file}`);
  }
  for (const language of ['fr', 'ar']) {
    setRuntimeLanguage(language);
    window.localStorage.getItem = () => language;
    for (const file of privatePages) {
      try {
        const { default: Page } = await server.ssrLoadModule(file);
        const html = renderToString(
          React.createElement(ThemeProvider, null,
            React.createElement(LanguageProvider, null,
              React.createElement(AuthProvider, null,
                React.createElement(MemoryRouter, { initialEntries: ['/x'] },
                  React.createElement(Routes, null, React.createElement(Route, { path: '*', element: React.createElement(Page, { eyebrow: 'Test' }) })))))));
        check(`${language} ${file.replace('/src/pages/', '')} : rendu`, html.length > 100);
      } catch (error) {
        check(`${language} ${file.replace('/src/pages/', '')} : rendu`, false, error.message.split('\n')[0]);
      }
    }
    for (const role of ['lawyer', 'client', 'secretary', 'admin', 'portal', 'platform']) {
      try {
        const html = renderToString(
          React.createElement(ThemeProvider, null,
            React.createElement(LanguageProvider, null,
              React.createElement(AuthProvider, null,
                React.createElement(MemoryRouter, { initialEntries: [`/${role}/dashboard`] },
                  React.createElement(Routes, null, React.createElement(Route, { path: '*', element: React.createElement(AppShell, { role }) })))))));
        check(`${language} coque ${role} : rendu`, html.includes('LegalFlow'));
      } catch (error) {
        check(`${language} coque ${role} : rendu`, false, error.message.split('\n')[0]);
      }
    }
  }
} catch (error) {
  console.error('ERREUR', error);
  failures += 1;
} finally {
  await server.close();
}
process.exit(failures ? 1 : 0);
