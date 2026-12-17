export default {
  appName: 'LegalFlow',
  tagline: 'La plateforme de gestion des cabinets d’avocats',
  nav: {
    dashboard: 'Tableau de bord', clients: 'Clients', cases: 'Dossiers', judicial: 'Judiciaire',
    deadlines: 'Échéances', appointments: 'Rendez-vous', documents: 'Documents', notifications: 'Notifications',
    invoices: 'Factures', billing: 'Facturation', consultations: 'Consultations', lawyers: 'Avocats',
    directory: 'Annuaire des cabinets', requests: 'Mes demandes', accessRequests: 'Demandes d’accès', applications: 'Candidatures', firms: 'Cabinets',
    secretaries: 'Secrétaires', users: 'Utilisateurs', payments: 'Paiements', profile: 'Mon profil', settings: 'Paramètres'
  },
  navClient: {
    cases: 'Mes dossiers', documents: 'Mes documents', judicial: 'Mes procédures', payments: 'Mes paiements',
    appointments: 'Mes rendez-vous', consultations: 'Mes consultations'
  },
  navGroups: { overview: 'Vue d’ensemble', work: 'Activité', finance: 'Finance', admin: 'Administration', account: 'Compte' },
  roles: { admin: 'Administrateur', lawyer: 'Avocat', secretary: 'Secrétaire', client: 'Client', portal: 'Espace client', platform: 'Administration plateforme', platform_admin: 'Administrateur plateforme', platform_client: 'Client inscrit' },
  common: {
    search: 'Aller à…', save: 'Enregistrer', cancel: 'Annuler', viewAll: 'Voir tout', status: 'Statut',
    language: 'Langue', dashboard: 'Tableau de bord', theme: 'Thème', light: 'Clair', dark: 'Sombre',
    loading: 'Chargement…', menu: 'Menu', close: 'Fermer', noResult: 'Aucun résultat', firm: 'Cabinet'
  },
  shell: { quickNav: 'Navigation rapide', typeToSearch: 'Tapez le nom d’une page…', account: 'Mon compte' },
  auth: {
    loginTitle: 'Connexion', loginSubtitle: 'Accédez à votre espace juridique', continue: 'Se connecter',
    logout: 'Déconnexion', secure: 'Connexion sécurisée par Keycloak (OpenID Connect)',
    noRole: 'Votre compte est authentifié mais ne possède aucun rôle LegalFlow reconnu.'
  },
  login: {
    heroTitle: 'Chaque dossier. Chaque délai. Chaque cabinet — isolé et protégé.',
    heroText: 'Clients, procédures judiciaires, échéances, documents et facturation réunis dans une plateforme multi-cabinets sécurisée.',
    f1: 'Isolation stricte des données par cabinet', f2: 'Rappels d’échéances J-7, J-3 et J-1',
    f3: 'Espaces dédiés : avocat, secrétaire, client, administrateur'
  },
  public: {
    mySpace: 'Mon espace', signIn: 'Connexion', createAccount: 'Créer un compte',
    footerText: 'LegalFlow réunit cabinets d’avocats et clients sur une plateforme élégante, sécurisée et pensée pour le droit.',
    footerClients: 'Clients', footerFirms: 'Cabinets', footerPlatform: 'Plateforme', createClient: 'Créer un compte client',
    registerFirm: 'Inscrire mon cabinet', howWeVerify: 'Comment nous vérifions', navPlatform: 'Plateforme', navHow: 'Comment ça marche',
    rights: 'Tous droits réservés.',
    heroEyebrow: 'La plateforme juridique nouvelle génération',
    sloganStart: 'Là où chaque dossier trouve sa', sloganEmphasis: 'juste mesure.',
    heroText: 'LegalFlow réunit les cabinets d’avocats et leurs clients : dossiers, audiences, échéances, documents et facturation dans un espace raffiné, sécurisé et simple à vivre.',
    ctaClient: 'Je cherche un avocat', ctaFirm: 'J’inscris mon cabinet',
    trust1: 'Cabinets vérifiés', trust2: 'Français et العربية', trust3: 'Données isolées par cabinet',
    band1Label: 'Pour les clients', band1Title: 'Trouver un cabinet', band2Label: 'Pour les avocats', band2Title: 'Inscrire mon cabinet',
    band3Label: 'Déjà inscrit ?', band3Title: 'Me connecter',
    journeysTitle: 'Une plateforme, deux parcours',
    journeysIntro: 'Que vous cherchiez un conseil juridique ou que vous dirigiez un cabinet, LegalFlow vous accompagne avec la même exigence.',
    forClients: 'Pour les clients', forClientsTitle: 'Trouvez le bon cabinet et suivez vos affaires en toute sérénité',
    clientBenefit1: 'Un annuaire de cabinets vérifiés, par ville et par domaine d’exercice',
    clientBenefit2: 'Vos dossiers, audiences, documents et factures réunis dans un seul espace',
    clientBenefit3: 'Des notifications claires à chaque étape importante de votre affaire',
    forFirms: 'Pour les cabinets', forFirmsTitle: 'Un espace complet pour votre cabinet, ouvert après vérification',
    firmBenefit1: 'Gestion des dossiers, des procédures, des échéances et de la facturation',
    firmBenefit2: 'Comptes séparés pour vos avocats, vos secrétaires et vos clients',
    firmBenefit3: 'Un espace créé automatiquement dès la validation de votre candidature',
    featuresTitle: 'Tout ce dont un cabinet a besoin',
    stepsTitle: 'Comment ça marche', stepsIntro: 'Deux parcours simples, pensés pour que chacun trouve rapidement sa place sur la plateforme.',
    areasEyebrow: 'Expertise', areasTitle: 'Les domaines du droit représentés',
    areasIntro: 'Les cabinets de l’annuaire déclarent leurs domaines d’exercice : trouvez celui qui correspond à votre situation.',
    trustEyebrow: 'Confiance', trustTitle: 'La rigueur d’un cabinet, la sécurité d’une plateforme',
    trustIntro: 'La confidentialité n’est pas une option : elle est au cœur de la conception de LegalFlow.',
    finalTitle: 'Prêt(e) à rejoindre LegalFlow ?',
    finalText: 'Créez votre compte en quelques minutes ou déposez la candidature de votre cabinet : nous nous occupons du reste.'
  },
  notFound: { title: 'Page introuvable', text: 'Cette page n’existe pas ou a été déplacée.', back: 'Retour à l’accueil' },
  settings: {
    title: 'Paramètres', subtitle: 'Votre compte, votre session et vos préférences d’affichage.',
    account: 'Compte', session: 'Session', display: 'Affichage', firmId: 'Identifiant du cabinet', roles: 'Rôles',
    name: 'Nom', email: 'E-mail', username: 'Identifiant', expires: 'Expiration du jeton'
  }
};
