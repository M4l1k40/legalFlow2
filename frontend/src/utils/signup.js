// Règles de validation des formulaires d'inscription (client et cabinet). Le serveur reste l'autorité : ces contrôles
// servent à guider l'utilisateur avant l'envoi.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_RE = /^[+0-9 ().-]{6,32}$/;
export const MAX_LICENSE_BYTES = 5 * 1024 * 1024;
export const LICENSE_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];

export const PRACTICE_AREAS = [
  'Droit de la famille', 'Droit pénal', 'Droit des affaires', 'Droit immobilier', 'Droit du travail', 'Droit administratif',
  'Droit fiscal', 'Propriété intellectuelle', 'Droit des étrangers', 'Contentieux civil', 'Arbitrage et médiation',
  'Droit bancaire et financier'
];

export function passwordIssues(password = '') {
  const issues = [];
  if (password.length < 8) issues.push('8 caractères minimum');
  if (!/[A-Za-z]/.test(password)) issues.push('au moins une lettre');
  if (!/\d/.test(password)) issues.push('au moins un chiffre');
  return issues;
}

/** Force du mot de passe de 0 (vide) à 4 : longueur, majuscule + minuscule, chiffre, symbole. */
export function passwordStrength(password = '') {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 4);
}

const required = (value) => !String(value ?? '').trim();

export function validateClientSignup(values) {
  const errors = {};
  if (required(values.firstName)) errors.firstName = 'Le prénom est obligatoire.';
  if (required(values.lastName)) errors.lastName = 'Le nom est obligatoire.';
  if (required(values.email)) errors.email = "L'adresse e-mail est obligatoire.";
  else if (!EMAIL_RE.test(values.email.trim())) errors.email = "L'adresse e-mail n'est pas valide.";
  if (required(values.phone)) errors.phone = 'Le numéro de téléphone est obligatoire.';
  else if (!PHONE_RE.test(values.phone.trim())) errors.phone = "Le numéro de téléphone n'est pas valide.";
  if (passwordIssues(values.password).length > 0) errors.password = `Mot de passe : ${passwordIssues(values.password).join(', ')}.`;
  if (values.password !== values.confirm) errors.confirm = 'Les deux mots de passe ne correspondent pas.';
  if (!values.acceptTerms) errors.acceptTerms = "Vous devez accepter les conditions d'utilisation.";
  return errors;
}

export function validateLicenseFile(file) {
  if (!file) return 'Joignez votre licence ou autorisation d’exercer.';
  if (!LICENSE_TYPES.includes(file.type)) return 'Format non accepté : PDF, PNG ou JPEG uniquement.';
  if (file.size === 0) return 'Le fichier est vide.';
  if (file.size > MAX_LICENSE_BYTES) return 'Le fichier dépasse 5 Mo.';
  return null;
}

export const FIRM_STEPS = ['firm', 'legal', 'admin', 'review'];

/** Valide une étape du formulaire cabinet ; `review` revalide tout. */
export function validateFirmStep(step, values, file) {
  const errors = {};
  const checkFirm = () => {
    if (required(values.firmName)) errors.firmName = 'Le nom du cabinet est obligatoire.';
    if (required(values.address)) errors.address = "L'adresse est obligatoire.";
    if (required(values.city)) errors.city = 'La ville est obligatoire.';
    if (required(values.country)) errors.country = 'Le pays est obligatoire.';
    if (required(values.phone)) errors.phone = 'Le téléphone du cabinet est obligatoire.';
    else if (!PHONE_RE.test(values.phone.trim())) errors.phone = "Le numéro de téléphone n'est pas valide.";
    if (required(values.contactEmail)) errors.contactEmail = "L'e-mail du cabinet est obligatoire.";
    else if (!EMAIL_RE.test(values.contactEmail.trim())) errors.contactEmail = "L'adresse e-mail n'est pas valide.";
    if (values.website && !/^https?:\/\/.{3,}/i.test(values.website.trim())) errors.website = 'Le site doit commencer par http:// ou https://';
    if (values.practiceAreas.length === 0) errors.practiceAreas = "Choisissez au moins un domaine d'exercice.";
  };
  const checkLegal = () => {
    if (required(values.barAssociation)) errors.barAssociation = "Le barreau / l'ordre d'inscription est obligatoire.";
    if (required(values.licenseNumber)) errors.licenseNumber = "Le numéro de licence ou d'inscription est obligatoire.";
    if (required(values.registrationNumber)) errors.registrationNumber = "Le numéro d'immatriculation (RC / ICE) est obligatoire.";
    const year = Number(values.foundedYear);
    if (values.foundedYear && (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear())) errors.foundedYear = "L'année n'est pas valide.";
    const fileError = validateLicenseFile(file);
    if (fileError) errors.license = fileError;
  };
  const checkAdmin = () => {
    if (required(values.adminFirstName)) errors.adminFirstName = 'Le prénom est obligatoire.';
    if (required(values.adminLastName)) errors.adminLastName = 'Le nom est obligatoire.';
    if (required(values.adminEmail)) errors.adminEmail = "L'e-mail du responsable est obligatoire.";
    else if (!EMAIL_RE.test(values.adminEmail.trim())) errors.adminEmail = "L'adresse e-mail n'est pas valide.";
    if (required(values.adminPhone)) errors.adminPhone = 'Le téléphone du responsable est obligatoire.';
    else if (!PHONE_RE.test(values.adminPhone.trim())) errors.adminPhone = "Le numéro de téléphone n'est pas valide.";
  };
  if (step === 'firm' || step === 'review') checkFirm();
  if (step === 'legal' || step === 'review') checkLegal();
  if (step === 'admin' || step === 'review') checkAdmin();
  if (step === 'review' && !values.certifyAccuracy) errors.certifyAccuracy = "Vous devez certifier l'exactitude des informations.";
  return errors;
}

/** Premier écran du formulaire qui contient une erreur (pour y ramener l'utilisateur). */
export function firstStepWithError(errors) {
  const byStep = {
    firm: ['firmName', 'address', 'city', 'country', 'phone', 'contactEmail', 'website', 'practiceAreas'],
    legal: ['barAssociation', 'licenseNumber', 'registrationNumber', 'foundedYear', 'license'],
    admin: ['adminFirstName', 'adminLastName', 'adminEmail', 'adminPhone']
  };
  return Object.keys(byStep).find((step) => byStep[step].some((field) => errors[field])) || 'review';
}

export function buildFirmApplicationData(values, locale = 'fr') {
  const trimmed = (value) => String(value ?? '').trim();
  return {
    firmName: trimmed(values.firmName),
    barAssociation: trimmed(values.barAssociation),
    licenseNumber: trimmed(values.licenseNumber),
    registrationNumber: trimmed(values.registrationNumber),
    foundedYear: values.foundedYear ? Number(values.foundedYear) : null,
    address: trimmed(values.address),
    city: trimmed(values.city),
    country: trimmed(values.country),
    phone: trimmed(values.phone),
    contactEmail: trimmed(values.contactEmail),
    website: trimmed(values.website),
    description: trimmed(values.description),
    practiceAreas: values.practiceAreas,
    adminFirstName: trimmed(values.adminFirstName),
    adminLastName: trimmed(values.adminLastName),
    adminEmail: trimmed(values.adminEmail),
    adminPhone: trimmed(values.adminPhone),
    locale,
    certifyAccuracy: Boolean(values.certifyAccuracy)
  };
}

export function buildClientRegistration(values, locale = 'fr') {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    password: values.password,
    acceptTerms: Boolean(values.acceptTerms),
    locale
  };
}
