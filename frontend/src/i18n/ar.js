export default {
  appName: 'LegalFlow',
  tagline: 'منصة إدارة مكاتب المحاماة',
  nav: {
    dashboard: 'لوحة التحكم', clients: 'العملاء', cases: 'الملفات', judicial: 'القضاء',
    deadlines: 'الآجال', appointments: 'المواعيد', documents: 'المستندات', notifications: 'الإشعارات',
    invoices: 'الفواتير', billing: 'الفوترة', consultations: 'الاستشارات', lawyers: 'المحامون',
    directory: 'دليل المكاتب', requests: 'طلباتي', accessRequests: 'طلبات الولوج', applications: 'طلبات التسجيل', firms: 'المكاتب',
    secretaries: 'السكرتارية', users: 'المستخدمون', payments: 'المدفوعات', profile: 'ملفي الشخصي', settings: 'الإعدادات'
  },
  navClient: {
    cases: 'ملفاتي', documents: 'مستنداتي', judicial: 'مساطري', payments: 'مدفوعاتي',
    appointments: 'مواعيدي', consultations: 'استشاراتي'
  },
  navGroups: { overview: 'نظرة عامة', work: 'النشاط', finance: 'المالية', admin: 'الإدارة', account: 'الحساب' },
  roles: { admin: 'مدير', lawyer: 'محامٍ', secretary: 'سكرتير', client: 'عميل', portal: 'فضاء العميل', platform: 'إدارة المنصة', platform_admin: 'مدير المنصة', platform_client: 'عميل مسجَّل' },
  common: {
    search: 'انتقل إلى…', save: 'حفظ', cancel: 'إلغاء', viewAll: 'عرض الكل', status: 'الحالة',
    language: 'اللغة', dashboard: 'لوحة التحكم', theme: 'المظهر', light: 'فاتح', dark: 'داكن',
    loading: 'جارٍ التحميل…', menu: 'القائمة', close: 'إغلاق', noResult: 'لا نتائج', firm: 'المكتب'
  },
  shell: { quickNav: 'تنقل سريع', typeToSearch: 'اكتب اسم الصفحة…', account: 'حسابي' },
  auth: {
    loginTitle: 'تسجيل الدخول', loginSubtitle: 'ادخل إلى فضائك القانوني', continue: 'تسجيل الدخول',
    logout: 'تسجيل الخروج', secure: 'اتصال آمن عبر Keycloak (OpenID Connect)',
    noRole: 'حسابك موثّق لكنه لا يملك أي دور معروف في LegalFlow.'
  },
  login: {
    heroTitle: 'كل ملف. كل أجل. كل مكتب — معزول ومحمي.',
    heroText: 'العملاء والمساطر القضائية والآجال والمستندات والفوترة في منصة آمنة متعددة المكاتب.',
    f1: 'عزل صارم للبيانات بين المكاتب', f2: 'تذكيرات بالآجال قبل 7 و3 و1 أيام',
    f3: 'فضاءات مخصصة: محامٍ، سكرتير، عميل، مدير'
  },
  public: {
    mySpace: 'فضائي', signIn: 'تسجيل الدخول', createAccount: 'إنشاء حساب',
    footerText: 'تجمع LegalFlow مكاتب المحاماة وعملاءها في منصة أنيقة وآمنة صُممت خصيصاً للقانون.',
    footerClients: 'العملاء', footerFirms: 'المكاتب', footerPlatform: 'المنصة', createClient: 'إنشاء حساب عميل',
    registerFirm: 'تسجيل مكتبي', howWeVerify: 'كيف نتحقق', navPlatform: 'المنصة', navHow: 'كيف تعمل',
    rights: 'جميع الحقوق محفوظة.',
    heroEyebrow: 'منصة قانونية من الجيل الجديد',
    sloganStart: 'حيث يجد كل ملف', sloganEmphasis: 'ميزانه العادل.',
    heroText: 'تجمع LegalFlow مكاتب المحاماة وعملاءها: الملفات والجلسات والآجال والمستندات والفوترة في فضاء راقٍ وآمن وسهل الاستخدام.',
    ctaClient: 'أبحث عن محامٍ', ctaFirm: 'أسجّل مكتبي',
    trust1: 'مكاتب موثّقة', trust2: 'Français و العربية', trust3: 'بيانات معزولة لكل مكتب',
    band1Label: 'للعملاء', band1Title: 'ابحث عن مكتب', band2Label: 'للمحامين', band2Title: 'سجّل مكتبك',
    band3Label: 'مسجّل من قبل؟', band3Title: 'تسجيل الدخول',
    journeysTitle: 'منصة واحدة، مساران',
    journeysIntro: 'سواء كنتم تبحثون عن استشارة قانونية أو تديرون مكتباً، ترافقكم LegalFlow بالمستوى نفسه من الدقة.',
    forClients: 'للعملاء', forClientsTitle: 'اعثر على المكتب المناسب وتابع قضاياك بكل اطمئنان',
    clientBenefit1: 'دليل لمكاتب موثّقة حسب المدينة ومجال الاختصاص',
    clientBenefit2: 'ملفاتك وجلساتك ومستنداتك وفواتيرك في فضاء واحد',
    clientBenefit3: 'إشعارات واضحة في كل مرحلة مهمة من قضيتك',
    forFirms: 'للمكاتب', forFirmsTitle: 'فضاء متكامل لمكتبك، يُفتح بعد التحقق',
    firmBenefit1: 'تدبير الملفات والمساطر والآجال والفوترة',
    firmBenefit2: 'حسابات منفصلة لمحاميك وسكرتاريتك وعملائك',
    firmBenefit3: 'فضاء يُنشأ تلقائياً فور قبول طلبك',
    featuresTitle: 'كل ما يحتاجه المكتب',
    stepsTitle: 'كيف تعمل', stepsIntro: 'مساران بسيطان صُمّما ليجد كل شخص مكانه بسرعة على المنصة.',
    areasEyebrow: 'الاختصاص', areasTitle: 'مجالات القانون الممثَّلة',
    areasIntro: 'تصرّح مكاتب الدليل بمجالات اختصاصها: اعثر على المكتب الذي يناسب وضعيتك.',
    trustEyebrow: 'الثقة', trustTitle: 'صرامة المكتب وأمان المنصة',
    trustIntro: 'السرية ليست خياراً: إنها في صميم تصميم LegalFlow.',
    finalTitle: 'هل أنتم مستعدون للانضمام إلى LegalFlow؟',
    finalText: 'أنشئوا حسابكم في دقائق أو قدّموا طلب تسجيل مكتبكم، ونحن نتكفل بالباقي.'
  },
  notFound: { title: 'الصفحة غير موجودة', text: 'هذه الصفحة غير موجودة أو تم نقلها.', back: 'العودة إلى الرئيسية' },
  settings: {
    title: 'الإعدادات', subtitle: 'حسابك وجلستك وتفضيلات العرض.',
    account: 'الحساب', session: 'الجلسة', display: 'العرض', firmId: 'معرّف المكتب', roles: 'الأدوار',
    name: 'الاسم', email: 'البريد الإلكتروني', username: 'اسم المستخدم', expires: 'انتهاء الرمز'
  }
};
