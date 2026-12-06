// Interface text in Arabic (RTL), French and English.
export const LANGS = { ar: 'ع', fr: 'FR', en: 'EN' };

const T = {
  ar: {
    appName: 'موقع BGH', tagline: 'أدوات الفريق الداخلية',
    signIn: 'دخول', signUp: 'إنشاء حساب', signOut: 'خروج', email: 'البريد الإلكتروني', password: 'كلمة السر', fullName: 'الاسم الكامل',
    haveAccount: 'عندك حساب؟ ادخل', noAccount: 'ما عندكش حساب؟ سجّل', forgot: 'نسيت كلمة السر؟',
    resetSent: 'بعثنالك رابط تبديل كلمة السر في البريد.', checkEmail: 'تم إنشاء الحساب. إذا طُلب منك، أكّد بريدك ثم ادخل.',
    pendingTitle: 'حسابك في الانتظار', pendingText: 'المدير لازم يعطيك دور (مونتير، مصوّر…) باش تدخل للموقع. عاود جرّب من بعد.', refresh: 'تحديث', inactive: 'هذا الحساب موقوف. كلّم المدير.',
    demoTitle: 'وضع التجربة', demoText: 'البيانات محفوظة في هذا المتصفح فقط. اختار شخص باش تجرب:', demoReset: 'إعادة بيانات التجربة',
    home: 'الرئيسية', tools: 'الأدوات',
    toolEarnings: 'حسابات المونتيرز', toolEarningsDesc: 'شحال خدم كل واحد، شحال تخلّص، وشحال باقيلو. الدفع يتسجّل بالمبلغ.',
    toolManage: 'إدارة الإنتاج', toolManageDesc: 'كل فيديو من التصوير حتى النشر: شكون عندو، الآجال، الروابط، والتعديلات.',
    toolTeam: 'الفريق والزبائن', toolTeamDesc: 'الأدوار، الحسابات الجديدة، وقائمة الزبائن.',
    role_admin: 'مدير الموقع', role_ceo: 'المدير العام', role_manager: 'مدير الإنتاج', role_smm: 'مسيّر المحتوى', role_filmmaker: 'مصوّر', role_editor: 'مونتير', role_pending: 'في الانتظار',
    // earnings
    e_overview: 'الملخص', e_videos: 'الفيديوهات', e_payments: 'الدفعات', e_people: 'الفريق',
    earned: 'المجموع', paid: 'المدفوع', owed: 'الباقي', thisMonth: 'هذا الشهر', videosCount: 'فيديو',
    addWork: 'سجّل فيديو', editWork: 'تعديل الفيديو', workTitle: 'عنوان الفيديو', price: 'السعر', date: 'التاريخ', person: 'الشخص', client: 'الزبون',
    pending: 'في الانتظار', approved: 'مؤكَّد', approve: 'تأكيد', unapprove: 'إلغاء التأكيد', locked: 'مؤكَّد من المدير، ما يتبدلش',
    recordPayment: 'سجّل دفعة', amount: 'المبلغ المدفوع', paidOn: 'تاريخ الدفع', payNote: 'ملاحظة', balanceAfter: 'الباقي بعد الدفع',
    payHint: 'اكتب غير المبلغ اللي خلّصت: ينقص من الباقي وحدو. الفيديوهات تبقى في السجل.',
    ledger: 'كشف الحساب', work: 'فيديو', payment: 'دفعة', balance: 'الرصيد',
    totalOwed: 'الباقي للفريق كامل', totalPaid: 'مجموع المدفوع', totalEarned: 'مجموع الخدمة',
    myAccount: 'حسابي', allPeople: 'كل الفريق', allClients: 'كل الزبائن', search: 'بحث…', all: 'الكل', statusFilter: 'الحالة',
    fromManage: 'من إدارة الإنتاج',
    // manage
    m_table: 'الجدول الرئيسي', m_revisions: 'التعديلات', m_board: 'لوحة الحالات', m_calendar: 'رزنامة المونتاج', m_all: 'كل الفيديوهات', m_dashboard: 'لوحة القيادة',
    st_to_film: 'للتصوير', st_ready_to_edit: 'جاهز للمونتاج', st_editing: 'في المونتاج', st_internal_review: 'مراجعة داخلية', st_editor_revision: 'تعديلات المونتير',
    st_client_review: 'مراجعة الزبون', st_ready_to_post: 'جاهز للنشر / البرمجة', st_posted: 'منشور',
    newVideo: 'فيديو جديد', title: 'العنوان', editor: 'المونتير', filmmaker: 'المصوّر', smm: 'مسيّر المحتوى', contentUrl: 'رابط المراجعة (f.io)',
    format: 'الفورما', editStyle: 'ستايل المونتاج', brief: 'التعليمات', filmDate: 'تاريخ التصوير', editDeadline: 'آخر أجل للمونتاج', postDate: 'تاريخ النشر',
    startStatus: 'يبدأ من', needsFilming: 'يحتاج تصوير', footageReady: 'الروشز جاهزة',
    status: 'الحالة', hasIt: 'عند', deadline: 'الأجل', revisionsN: 'تعديلات', comments: 'ملاحظات', history: 'السجل', addComment: 'اكتب ملاحظة…', open: 'فتح',
    act_filmed: 'تم التصوير ← للمونتير', act_startEdit: 'بدأت المونتاج', act_toReview: 'بعث للمراجعة', act_fixed: 'صلّحت ← للمراجعة',
    act_toClient: 'موافق ← للزبون', act_changes: 'طلب تعديلات', act_clientOk: 'الزبون وافق', act_posted: 'تم النشر', act_moveTo: 'نقل إلى…',
    handTo: 'يروح عند', noteOptional: 'ملاحظة (اختياري)', changesNote: 'واش لازم يتصلّح؟', send: 'بعث',
    logEarning: 'زيد هذا الفيديو لحسابي في "حسابات المونتيرز"', onlyMine: 'غير اللي عندي', myTasks: 'عندي دركا',
    noDate: 'بلا تاريخ', today: 'اليوم', inProgress: 'قيد الإنجاز', overdue: 'متأخرة', postedMonth: 'منشورة هذا الشهر', perEditor: 'حسب المونتير', next7: 'الآجال القريبة (7 أيام)', refs: 'المراجع', refFile: 'ملف', refLink: 'رابط', play: 'تشغيل', noRefs: 'ما كاين حتى مرجع بعد.', refUrlPh: 'رابط (Drive، Instagram، YouTube…)', refLabel: 'وصف قصير (اختياري)', uploadVideo: 'رفع فيديو', fileTooBig: 'الملف كبير بزاف (50 ميغا أقصى حد)', uploading: 'راهو يترفع…', nextDeadline: 'آخر أجل للخطوة الجاية', addRefs: 'مراجع للخدمة (رابط ولا فيديو)', perStatus: 'حسب الحالة',
    revisionHint: 'الفيديوهات اللي فيها تعديلات أو راهي في المراجعة، مع آخر ملاحظة.', lastNote: 'آخر ملاحظة',
    created: 'أنشأ الفيديو', moved: '{a} ← {b}',
    // team
    teamHint: 'ابعث رابط الموقع للشخص: يسجّل حسابو، ومن بعد أنت تعطيه دورو هنا.', role: 'الدور', active: 'نشط', clients: 'الزبائن', newClient: 'زبون جديد', clientName: 'اسم الزبون',
    // common
    save: 'حفظ', cancel: 'إلغاء', delete: 'حذف', close: 'إغلاق', add: 'إضافة', none: '—', confirmDelete: 'متأكد؟ هذا الحذف نهائي.',
    saved: 'تم الحفظ', deleted: 'تم الحذف', error: 'وقع خطأ', notAllowed: 'ما عندكش الصلاحية', empty: 'ما كاين والو هنا', hello: 'مرحبا',
    currency: 'دج', dueIn: 'باقي {n} يوم', dueAgo: 'متأخر بـ {n} يوم', dueToday: 'اليوم',
  },
  fr: {
    appName: 'BGH Platform', tagline: "Outils internes de l'équipe",
    signIn: 'Connexion', signUp: 'Créer un compte', signOut: 'Déconnexion', email: 'E-mail', password: 'Mot de passe', fullName: 'Nom complet',
    haveAccount: 'Déjà un compte ? Connexion', noAccount: 'Pas de compte ? Inscription', forgot: 'Mot de passe oublié ?',
    resetSent: 'Lien de réinitialisation envoyé.', checkEmail: 'Compte créé. Si demandé, confirmez votre e-mail puis connectez-vous.',
    pendingTitle: 'Compte en attente', pendingText: "L'admin doit vous donner un rôle (monteur, vidéaste…) avant l'accès.", refresh: 'Actualiser', inactive: "Compte désactivé. Contactez l'admin.",
    demoTitle: 'Mode démo', demoText: 'Données stockées dans ce navigateur uniquement. Choisissez une personne :', demoReset: 'Réinitialiser la démo',
    home: 'Accueil', tools: 'Outils',
    toolEarnings: 'Comptes monteurs', toolEarningsDesc: 'Ce que chacun a gagné, reçu et ce qui reste. Un paiement = un montant.',
    toolManage: 'Gestion de production', toolManageDesc: 'Chaque vidéo du tournage à la publication : qui l’a, deadlines, liens, retouches.',
    toolTeam: 'Équipe & clients', toolTeamDesc: 'Rôles, nouveaux comptes et liste des clients.',
    role_admin: 'Admin', role_ceo: 'CEO', role_manager: 'Manager', role_smm: 'SMM', role_filmmaker: 'Vidéaste', role_editor: 'Monteur', role_pending: 'En attente',
    e_overview: 'Résumé', e_videos: 'Vidéos', e_payments: 'Paiements', e_people: 'Équipe',
    earned: 'Total', paid: 'Payé', owed: 'Reste', thisMonth: 'Ce mois', videosCount: 'vidéos',
    addWork: 'Déclarer une vidéo', editWork: 'Modifier la vidéo', workTitle: 'Titre de la vidéo', price: 'Prix', date: 'Date', person: 'Personne', client: 'Client',
    pending: 'En attente', approved: 'Validé', approve: 'Valider', unapprove: 'Annuler', locked: "Validé par l'admin, non modifiable",
    recordPayment: 'Enregistrer un paiement', amount: 'Montant payé', paidOn: 'Date', payNote: 'Note', balanceAfter: 'Reste après paiement',
    payHint: 'Saisissez juste le montant payé : il est déduit du reste. Les vidéos restent dans l’historique.',
    ledger: 'Relevé', work: 'Vidéo', payment: 'Paiement', balance: 'Solde',
    totalOwed: "Reste dû à l'équipe", totalPaid: 'Total payé', totalEarned: 'Total travail',
    myAccount: 'Mon compte', allPeople: "Toute l'équipe", allClients: 'Tous les clients', search: 'Rechercher…', all: 'Tout', statusFilter: 'Statut',
    fromManage: 'Depuis la gestion',
    m_table: 'Tableau principal', m_revisions: 'Retouches', m_board: 'Tableau des statuts', m_calendar: 'Calendrier montage', m_all: 'Toutes les vidéos', m_dashboard: 'Dashboard',
    st_to_film: 'À tourner', st_ready_to_edit: 'Prêt à monter', st_editing: 'En montage', st_internal_review: 'Revue interne', st_editor_revision: 'Retouches monteur',
    st_client_review: 'Revue client', st_ready_to_post: 'Prêt à publier', st_posted: 'Publié',
    newVideo: 'Nouvelle vidéo', title: 'Titre', editor: 'Monteur', filmmaker: 'Vidéaste', smm: 'SMM', rawFootage: 'Rushes (raw footage)', contentUrl: 'Lien de review (f.io)',
    format: 'Format', editStyle: 'Style de montage', brief: 'Consignes', filmDate: 'Date de tournage', editDeadline: 'Deadline montage', postDate: 'Date de publication',
    startStatus: 'Commence à', needsFilming: 'À tourner', footageReady: 'Rushes prêts',
    status: 'Statut', hasIt: 'Chez', deadline: 'Deadline', revisionsN: 'retouches', comments: 'notes', history: 'Historique', addComment: 'Écrire une note…', open: 'Ouvrir',
    act_filmed: 'Tourné → monteur', act_startEdit: 'Je commence le montage', act_toReview: 'Envoyer en revue', act_fixed: 'Corrigé → revue',
    act_toClient: 'Validé → client', act_changes: 'Demander des retouches', act_clientOk: 'Client OK', act_posted: 'Publié', act_moveTo: 'Déplacer vers…',
    handTo: 'Passe à', noteOptional: 'Note (facultatif)', changesNote: 'Qu’est-ce qu’il faut corriger ?', send: 'Envoyer',
    logEarning: 'Ajouter cette vidéo à mon compte (Comptes monteurs)', onlyMine: 'Chez moi', myTasks: 'Chez moi',
    noDate: 'Sans date', today: "Aujourd'hui", inProgress: 'En cours', overdue: 'En retard', postedMonth: 'Publiées ce mois', perEditor: 'Par monteur', next7: 'Deadlines des 7 prochains jours', refs: 'Références', refFile: 'Fichier', refLink: 'Lien', play: 'Lire', noRefs: 'Aucune référence.', refUrlPh: 'Lien (Drive, Instagram, YouTube…)', refLabel: 'Description (facultatif)', uploadVideo: 'Uploader une vidéo', fileTooBig: 'Fichier trop lourd (50 Mo max)', uploading: 'Upload en cours…', nextDeadline: "Deadline de l'étape suivante", addRefs: 'Références (lien ou vidéo)', perStatus: 'Par statut',
    revisionHint: 'Vidéos en retouche ou en revue, avec la dernière note.', lastNote: 'Dernière note',
    created: 'a créé la vidéo', moved: '{a} → {b}',
    teamHint: "Envoyez le lien du site : la personne crée son compte, puis vous lui donnez son rôle ici.", role: 'Rôle', active: 'Actif', clients: 'Clients', newClient: 'Nouveau client', clientName: 'Nom du client',
    save: 'Enregistrer', cancel: 'Annuler', delete: 'Supprimer', close: 'Fermer', add: 'Ajouter', none: '—', confirmDelete: 'Sûr ? Suppression définitive.',
    saved: 'Enregistré', deleted: 'Supprimé', error: 'Erreur', notAllowed: 'Action non autorisée', empty: 'Rien ici', hello: 'Bonjour',
    currency: 'DA', dueIn: 'dans {n} j', dueAgo: '{n} j de retard', dueToday: "aujourd'hui",
  },
  en: {
    appName: 'BGH Platform', tagline: 'Internal team tools',
    signIn: 'Sign in', signUp: 'Create account', signOut: 'Sign out', email: 'Email', password: 'Password', fullName: 'Full name',
    haveAccount: 'Have an account? Sign in', noAccount: 'No account? Sign up', forgot: 'Forgot password?',
    resetSent: 'Password reset link sent.', checkEmail: 'Account created. If asked, confirm your email, then sign in.',
    pendingTitle: 'Account pending', pendingText: 'The admin must give you a role (editor, filmmaker…) before you can enter.', refresh: 'Refresh', inactive: 'This account is disabled. Contact the admin.',
    demoTitle: 'Demo mode', demoText: 'Data is stored in this browser only. Pick a person to try:', demoReset: 'Reset demo data',
    home: 'Home', tools: 'Tools',
    toolEarnings: 'Editor earnings', toolEarningsDesc: 'What each person earned, was paid, and is still owed. A payment is just an amount.',
    toolManage: 'Production management', toolManageDesc: 'Every video from shoot to post: who has it, deadlines, links and revisions.',
    toolTeam: 'Team & clients', toolTeamDesc: 'Roles, new accounts and the client list.',
    role_admin: 'Admin', role_ceo: 'CEO', role_manager: 'Manager', role_smm: 'SMM', role_filmmaker: 'Filmmaker', role_editor: 'Editor', role_pending: 'Pending',
    e_overview: 'Overview', e_videos: 'Videos', e_payments: 'Payments', e_people: 'Team',
    earned: 'Earned', paid: 'Paid', owed: 'Owed', thisMonth: 'This month', videosCount: 'videos',
    addWork: 'Log a video', editWork: 'Edit video', workTitle: 'Video title', price: 'Price', date: 'Date', person: 'Person', client: 'Client',
    pending: 'Pending', approved: 'Approved', approve: 'Approve', unapprove: 'Unapprove', locked: 'Approved by admin, locked',
    recordPayment: 'Record payment', amount: 'Amount paid', paidOn: 'Date', payNote: 'Note', balanceAfter: 'Owed after payment',
    payHint: 'Just type the amount paid: it is subtracted from what is owed. Videos stay in the history.',
    ledger: 'Statement', work: 'Video', payment: 'Payment', balance: 'Balance',
    totalOwed: 'Owed to the team', totalPaid: 'Total paid', totalEarned: 'Total work',
    myAccount: 'My account', allPeople: 'Whole team', allClients: 'All clients', search: 'Search…', all: 'All', statusFilter: 'Status',
    fromManage: 'From production',
    m_table: 'Main editing table', m_revisions: 'Revision table', m_board: 'Status board', m_calendar: 'Editing calendar', m_all: 'All videos', m_dashboard: 'Dashboard',
    st_to_film: 'To film', st_ready_to_edit: 'Ready to edit', st_editing: 'Editing', st_internal_review: 'Ready for internal review', st_editor_revision: 'Ready for editor revision',
    st_client_review: 'Edit review (client)', st_ready_to_post: 'Ready to post / schedule', st_posted: 'Posted',
    newVideo: 'New video', title: 'Name', editor: 'Video editor', filmmaker: 'Filmmaker', smm: 'SMM', rawFootage: 'Raw footage', contentUrl: 'Content URL (f.io)',
    format: 'Format', editStyle: 'Edit style', brief: 'Brief', filmDate: 'Shoot date', editDeadline: 'Editing deadline', postDate: 'Post date',
    startStatus: 'Starts at', needsFilming: 'Needs filming', footageReady: 'Footage ready',
    status: 'Status', hasIt: 'With', deadline: 'Deadline', revisionsN: 'revisions', comments: 'notes', history: 'History', addComment: 'Write a note…', open: 'Open',
    act_filmed: 'Filmed → editor', act_startEdit: 'Start editing', act_toReview: 'Send for review', act_fixed: 'Fixed → review',
    act_toClient: 'Approve → client', act_changes: 'Request changes', act_clientOk: 'Client approved', act_posted: 'Posted', act_moveTo: 'Move to…',
    handTo: 'Goes to', noteOptional: 'Note (optional)', changesNote: 'What needs fixing?', send: 'Send',
    logEarning: 'Add this video to my account (Editor earnings)', onlyMine: 'With me', myTasks: 'With me',
    noDate: 'No date', today: 'Today', inProgress: 'In progress', overdue: 'Overdue', postedMonth: 'Posted this month', perEditor: 'By editor', next7: 'Due in the next 7 days', refs: 'References', refFile: 'File', refLink: 'Link', play: 'Play', noRefs: 'No references yet.', refUrlPh: 'Link (Drive, Instagram, YouTube…)', refLabel: 'Short label (optional)', uploadVideo: 'Upload video', fileTooBig: 'File too big (50 MB max)', uploading: 'Uploading…', nextDeadline: 'Deadline for the next step', addRefs: 'References (link or video)', perStatus: 'By status',
    revisionHint: 'Videos in revision or review, with the latest note.', lastNote: 'Latest note',
    created: 'created the video', moved: '{a} → {b}',
    teamHint: 'Send people the link: they create their account, then you give them a role here.', role: 'Role', active: 'Active', clients: 'Clients', newClient: 'New client', clientName: 'Client name',
    save: 'Save', cancel: 'Cancel', delete: 'Delete', close: 'Close', add: 'Add', none: '—', confirmDelete: 'Sure? This cannot be undone.',
    saved: 'Saved', deleted: 'Deleted', error: 'Something went wrong', notAllowed: 'Not allowed', empty: 'Nothing here', hello: 'Hello',
    currency: 'DA', dueIn: 'in {n} d', dueAgo: '{n} d late', dueToday: 'today',
  },
};
T.ar.rawFootage = 'الروشز (Raw footage)';

// Added: payment page (covers videos one by one) and the clearer production page.
Object.assign(T.ar, {
  e_pay: 'خلّص', payPageSub: 'اختار الشخص واكتب المبلغ اللي خلّصتو. الموقع يخلّص الفيديوهات تاعو وحدة بوحدة، من الأقدم للأجدد، وتشوف قبل ما تسجّل شكون الفيديوهات اللي تخلّصو.',
  payStep1: 'شكون خلّصت؟', payStep2: 'شحال خلّصت؟', payStep3: 'واش تخلّص هذه الدفعة',
  allOwed: 'كل الباقي', covFull: 'يتخلّص كامل', covPart: 'يتخلّص {a} · يبقى {b}', covNone: 'يستنى الدفعة الجاية',
  paidFull: 'مخلّص', paidPart: 'باقي {b}', unpaid: 'ما تخلّصش', paidStatus: 'الخلاص',
  payCovers: 'هذه الدفعة تخلّص {n} فيديو كامل', extraCredit: 'زايد {a}: يتحسب للفيديوهات الجايين',
  coveredBy: 'خلّصت:', credit: 'مسبّق', nothingOwed: 'ما عليه والو، كل الفيديوهات مخلّصين 👍', nothingOwedShort: 'ما عليه والو',
  thisPayment: 'هذه الدفعة', alreadyPaid: 'تخلّص منو {a}', typeAmount: 'اكتب المبلغ باش تشوف شكون الفيديوهات اللي يتخلّصو.',
  paySaved: 'تسجّلت دفعة {a}',
  myTasksSub: 'هذو الفيديوهات اللي راهم عندك دركا. كي تكمّل خطوتك اضغط الزر الأحمر، والفيديو يروح وحدو للي بعدك.',
  mineEmpty: 'ما عندك حتى فيديو دركا 👌', secLate: 'متأخرين', secSoon: 'هذا الأسبوع', secLater: 'من بعد', secNoDate: 'بلا أجل',
  teamLate: 'متأخرين عند الفريق', flowTitle: 'مراحل الفيديو', links: 'الروابط', clearFilter: 'نحّي الفلتر', yourTurn: 'دورك',
  whoDoes: 'يديرها', statusFilter: 'المرحلة', rawShort: 'الروشز', contentShort: 'المونتاج (f.io)',
});
Object.assign(T.fr, {
  e_pay: 'Payer', payPageSub: 'Choisissez la personne et saisissez le montant payé. Le site règle ses vidéos une par une, de la plus ancienne à la plus récente, et vous voyez avant d’enregistrer lesquelles sont payées.',
  payStep1: 'Qui avez-vous payé ?', payStep2: 'Combien ?', payStep3: 'Ce que ce paiement règle',
  allOwed: 'Tout le reste', covFull: 'Payée entièrement', covPart: '{a} payés · reste {b}', covNone: 'Attend le prochain paiement',
  paidFull: 'Payée', paidPart: 'Reste {b}', unpaid: 'Non payée', paidStatus: 'Paiement',
  payCovers: 'Ce paiement règle {n} vidéo(s) entièrement', extraCredit: '{a} en plus : avance sur les prochaines vidéos',
  coveredBy: 'A réglé :', credit: 'd’avance', nothingOwed: 'Rien à payer, toutes les vidéos sont réglées 👍', nothingOwedShort: 'Rien à payer',
  thisPayment: 'Ce paiement', alreadyPaid: '{a} déjà payés', typeAmount: 'Saisissez le montant pour voir quelles vidéos il règle.',
  paySaved: 'Paiement de {a} enregistré',
  myTasksSub: 'Les vidéos qui sont chez vous. Quand votre étape est finie, appuyez sur le bouton rouge : la vidéo passe toute seule à la personne suivante.',
  mineEmpty: 'Aucune vidéo chez vous pour l’instant 👌', secLate: 'En retard', secSoon: 'Cette semaine', secLater: 'Plus tard', secNoDate: 'Sans deadline',
  teamLate: 'En retard dans l’équipe', flowTitle: 'Étapes d’une vidéo', links: 'Liens', clearFilter: 'Retirer le filtre', yourTurn: 'À vous',
  whoDoes: 'Qui', statusFilter: 'Étape', rawShort: 'Rushs', contentShort: 'Montage (f.io)',
});
Object.assign(T.en, {
  e_pay: 'Pay', payPageSub: 'Pick the person and type the amount paid. The website settles their videos one by one, oldest first, and shows you which ones get paid before you save.',
  payStep1: 'Who did you pay?', payStep2: 'How much?', payStep3: 'What this payment covers',
  allOwed: 'Everything owed', covFull: 'Fully paid', covPart: '{a} paid · {b} left', covNone: 'Waits for the next payment',
  paidFull: 'Paid', paidPart: '{b} left', unpaid: 'Unpaid', paidStatus: 'Payment',
  payCovers: 'This payment fully covers {n} video(s)', extraCredit: '{a} extra: credited to the next videos',
  coveredBy: 'Covered:', credit: 'in advance', nothingOwed: 'Nothing owed, every video is paid 👍', nothingOwedShort: 'Nothing owed',
  thisPayment: 'This payment', alreadyPaid: '{a} already paid', typeAmount: 'Type the amount to see which videos it pays.',
  paySaved: 'Payment of {a} saved',
  myTasksSub: 'The videos that are with you now. When your step is done, press the red button and the video goes to the next person.',
  mineEmpty: 'Nothing with you right now 👌', secLate: 'Overdue', secSoon: 'This week', secLater: 'Later', secNoDate: 'No deadline',
  teamLate: 'Overdue in the team', flowTitle: 'Video steps', links: 'Links', clearFilter: 'Clear filter', yourTurn: 'Your turn',
  whoDoes: 'Who', statusFilter: 'Step', rawShort: 'Raw footage', contentShort: 'Edit (f.io)',
});



Object.assign(T.ar, {
  role_admin: 'CEO · مدير الموقع', role_ceo: 'مسؤول المراجعة',
  signInTitle: 'ادخل بحسابك', signUpTitle: 'حساب جديد', fullNamePh: 'الاسم واللقب', yourJob: 'واش هي خدمتك؟', pickJob: 'اختار خدمتك…',
  signUpNote: 'من بعد ما تسجّل، الـ CEO يقبل الطلب تاعك ولا يرفضو.', demoLocal: 'الحسابات محفوظة في هذا المتصفح برك.',
  badLogin: 'البريد ولا كلمة السر غالطين.', emailTaken: 'هذا البريد عندو حساب من قبل. ادخل بيه.',
  pendingTitle: 'الطلب تاعك وصل', pendingText: 'الـ CEO لازم يقبل الحساب تاعك باش تدخل للموقع. عاود جرّب من بعد.',
  refusedTitle: 'الطلب تاعك ما تقبلش', refusedText: 'كلّم الـ CEO إذا كاين غلط.',
  requests: 'طلبات الدخول', noRequests: 'ما كاين حتى طلب جديد.', refusedList: 'طلبات مرفوضة', members: 'أعضاء الفريق',
  asksFor: 'الخدمة اللي طلبها (تقدر تبدّلها)', accept: 'قبول', refuse: 'رفض', accepted: 'تقبّل الحساب', refused: 'مرفوض',
  confirmRefuse: 'ترفض هذا الطلب؟', teamHint: 'ابعث رابط الموقع للشخص: يسجّل باسمو ويختار خدمتو ويدير كلمة السر تاعو، ومن بعد أنت تقبلو ولا ترفضو هنا.',
});
Object.assign(T.fr, {
  role_admin: 'CEO · Admin', role_ceo: 'Superviseur',
  signInTitle: 'Connexion', signUpTitle: 'Nouveau compte', fullNamePh: 'Prénom et nom', yourJob: 'Votre poste', pickJob: 'Choisissez votre poste…',
  signUpNote: 'Après l’inscription, le CEO accepte ou refuse votre demande.', demoLocal: 'Les comptes restent dans ce navigateur.',
  badLogin: 'E-mail ou mot de passe incorrect.', emailTaken: 'Cet e-mail a déjà un compte. Connectez-vous.',
  pendingTitle: 'Demande envoyée', pendingText: 'Le CEO doit accepter votre compte avant l’accès. Réessayez plus tard.',
  refusedTitle: 'Demande refusée', refusedText: 'Contactez le CEO s’il s’agit d’une erreur.',
  requests: 'Demandes d’accès', noRequests: 'Aucune nouvelle demande.', refusedList: 'Demandes refusées', members: 'Membres de l’équipe',
  asksFor: 'Poste demandé (modifiable)', accept: 'Accepter', refuse: 'Refuser', accepted: 'Compte accepté', refused: 'Refusée',
  confirmRefuse: 'Refuser cette demande ?', teamHint: 'Envoyez le lien du site : la personne crée son compte avec son nom, son poste et son mot de passe, puis vous l’acceptez ou la refusez ici.',
});
Object.assign(T.en, {
  role_admin: 'CEO · Admin', role_ceo: 'Supervisor',
  signInTitle: 'Sign in', signUpTitle: 'New account', fullNamePh: 'First and last name', yourJob: 'Your job', pickJob: 'Pick your job…',
  signUpNote: 'After you sign up, the CEO accepts or refuses your request.', demoLocal: 'Accounts stay in this browser.',
  badLogin: 'Wrong email or password.', emailTaken: 'This email already has an account. Sign in.',
  pendingTitle: 'Request sent', pendingText: 'The CEO must accept your account before you can enter. Try again later.',
  refusedTitle: 'Request refused', refusedText: 'Contact the CEO if this is a mistake.',
  requests: 'Access requests', noRequests: 'No new requests.', refusedList: 'Refused requests', members: 'Team members',
  asksFor: 'Requested job (you can change it)', accept: 'Accept', refuse: 'Refuse', accepted: 'Account accepted', refused: 'Refused',
  confirmRefuse: 'Refuse this request?', teamHint: 'Send people the website link: they sign up with their name, job and own password, then you accept or refuse them here.',
});

let lang = localStorage.getItem('bgh-lang') || 'ar';
if (!T[lang]) lang = 'ar';
export const getLang = () => lang;
export function setLang(l) {
  lang = T[l] ? l : 'ar';
  localStorage.setItem('bgh-lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}
export function t(key, vars) {
  let s = T[lang][key] ?? T.en[key] ?? key;
  if (vars) for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
  return s;
}
const LOCALE = { ar: 'ar-DZ-u-nu-latn', fr: 'fr-FR', en: 'en-GB' };
export const locale = () => LOCALE[lang];
export const money = n => new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 0 }).format(Math.round(+n || 0)) + ' ' + t('currency');
export const fmtDate = d => d ? new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d.length === 10 ? d + 'T00:00:00' : d)) : '';
export const fmtShort = d => d ? new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short' }).format(new Date(d + 'T00:00:00')) : '';
export const fmtDateTime = d => d ? new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(d)) : '';
setLang(lang);
