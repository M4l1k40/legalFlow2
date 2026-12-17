import { ApiError, apiBaseUrl } from './api';

/** Appels sans jeton vers les routes publiques de la plateforme (inscription client / candidature de cabinet). */
/**
 * Le navigateur n'a obtenu aucune réponse. On distingue deux cas très différents pour guider la personne :
 * serveur éteint / injoignable, ou serveur joignable mais requête bloquée par le navigateur (CORS / mauvaise adresse).
 */
async function explainNetworkFailure() {
  try {
    await fetch(`${apiBaseUrl}/actuator/health`, { mode: 'no-cors' }); // réponse « opaque » = le serveur répond
    return new ApiError(`Le navigateur a bloqué la requête vers ${apiBaseUrl}. Ouvrez l’application depuis http://localhost:5173 et réessayez.`, 0);
  } catch {
    return new ApiError(`Le serveur LegalFlow (${apiBaseUrl}) est injoignable. Vérifiez que la plateforme est démarrée (docker compose ps).`, 0);
  }
}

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
    throw await explainNetworkFailure();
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
