import { ApiError, apiBaseUrl } from './api';

/** Appels sans jeton vers les routes publiques de la plateforme (inscription client / candidature de cabinet). */
export async function publicRequest(path, { method = 'GET', json, formData } = {}) {
  const options = { method, headers: { Accept: 'application/json' } };
  if (json !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(json);
  } else if (formData) {
    options.body = formData; // le navigateur fixe lui-même le Content-Type multipart
  }

  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, options);
  } catch (error) {
    throw new ApiError('Service momentanément indisponible. Réessayez dans un instant.', 503);
  }

  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!response.ok) {
    throw new ApiError(body?.message || text || `Erreur ${response.status}`, response.status, body?.fieldErrors || null);
  }
  return body;
}

export const registerClient = (data) => publicRequest('/api/public/clients/register', { method: 'POST', json: data });

/** Candidature : partie « data » (JSON) + partie « license » (fichier), attendues telles quelles par le serveur. */
export function applyFirm(data, licenseFile) {
  const formData = new FormData();
  formData.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  formData.append('license', licenseFile);
  return publicRequest('/api/public/firms/apply', { method: 'POST', formData });
}
