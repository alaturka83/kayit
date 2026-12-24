/* =========================================================================
   MODULE: UYGULAMA KABUĞU (App Shell) — BULUT SÜRÜMÜ (Supabase + Vercel)
   ========================================================================= */
/* localStorage kota sınırına takılırsa (ör. büyük logo görseli) uygulamayı
   çökertmesin diye güvenli önbellek yazıcı. Önbellek yalnızca hızlı açılış
   içindir; başarısız olması veri kaybına yol açmaz (asıl kaynak Supabase). */
function cacheSet(key, val) {
  try {
    window.localStorage.setItem(key, val == null ? '' : val);
  } catch (e) {
    /* kota doldu ya da erişim engellendi — önbelleği atla, sorun değil */
  }
}

/* =========================================================================
   OTOMATİK GÜVENLİK YEDEĞİ
   -------------------------------------------------------------------------
   "Üzerine Yaz" ile içe aktarma ve "Tüm Verileri Sıfırla" geri alınamaz
   işlemlerdir. Yanlış dosya seçilmesi ya da yanlış düğmeye basılması bütün
   bir kayıt döneminin kaybı demektir. Bu yüzden her iki işlemden de HEMEN
   ÖNCE, o anki verinin tamamı kullanıcının bilgisayarına bir .json dosyası
   olarak indirilir. Kullanıcı bir şey yapmaz; dosya kendiliğinden iner.

   İndirme başarısız olursa (tarayıcı engelledi, disk dolu…) fonksiyon false
   döner ve çağıran taraf yıkıcı işlemi BAŞLATMAZ.
   ========================================================================= */
function otomatikYedekIndir(veri, adEki) {
  try {
    const payload = {
      exportedAt: new Date().toISOString(),
      otomatikYedek: true,
      sebep: adEki,
      students: veri.students || [],
      deferred: veri.deferred || [],
      transferred: veri.transferred || [],
      settings: veri.settings || {}
    };
    const damga = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OTOMATIK-YEDEK-${adEki}-${damga}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch (e) {
    console.error('Otomatik yedek alınamadı', e);
    return false;
  }
}

/* Kenar çubuğundaki "Öğretmen İletileri" satırının ikonu. icons.js dosyasına
   dokunmamak için burada tanımlandı. */
function MailIcon() {
  return /*#__PURE__*/React.createElement("svg", {
    width: "20",
    height: "20",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "20",
    height: "16",
    x: "2",
    y: "4",
    rx: "2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"
  }));
}

function App() {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [appTitle, setAppTitle] = useState('İlkokul Kayıt Sistemi');
  const [schoolStartDate, setSchoolStartDate] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [subtitle2, setSubtitle2] = useState('');
  const [principal, setPrincipal] = useState('');   // okul müdürü adı
  const [logo, setLogo] = useState('');
  const [activeTab, setActiveTab] = useState('list');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [students, setStudents] = useState([]);
  const [deferred, setDeferred] = useState([]);
  const [transferred, setTransferred] = useState([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [veriHazir, setVeriHazir] = useState(false);   // öğrenci listesi en az bir kez sağlam geldi mi
  const [veriHatasi, setVeriHatasi] = useState(false); // son yükleme başarısız mı
  const sonYukleme = useRef(0);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  /* ---------------------------------------------------------------------
     AYARLARI UYGULA — LOGO AYRI İNER
     settings satırının neredeyse tamamı logo sütunudur (base64 görsel;
     ölçtüğümüzde 5,6 MB idi). Artık ayarlar okunurken yalnızca 32
     karakterlik logo_hash iniyor. Özet tarayıcıdaki kopyanınkiyle aynıysa
     görsel HİÇ indirilmez; sadece gerçekten değiştiğinde bir kez iner.
     Kurulum: supabase/supabase-logo-hash.sql
     --------------------------------------------------------------------- */
  const ayarlariUygula = useCallback(async settings => {
    if (!settings) return;               // okunamadı: ekrandaki ayarlar kalsın
    setAppTitle(settings.appTitle || 'İlkokul Kayıt Sistemi');
    setSubtitle(settings.subtitle || '');
    setSubtitle2(settings.subtitle2 || '');
    setPrincipal(settings.principal || '');
    setSchoolStartDate(settings.schoolStartDate || '');
    cacheSet('app_principal', settings.principal || '');
    cacheSet('app_title', settings.appTitle || 'İlkokul Kayıt Sistemi');
    cacheSet('app_subtitle', settings.subtitle || '');
    cacheSet('app_subtitle2', settings.subtitle2 || '');
    cacheSet('app_start_date', settings.schoolStartDate || '');

    /* logo_hash sütunu yoksa (SQL henüz çalıştırılmadı) eski yola dön. */
    if (typeof DB.logoHashReady === 'function' && !DB.logoHashReady()) {
      const eski = await DB.loadLogo();
      setLogo(eski);
      cacheSet('app_logo', eski);
      return;
    }

    const yeniOzet = settings.logoHash || '';
    if (!yeniOzet) {                       // logo kaldırılmış
      setLogo('');
      cacheSet('app_logo', '');
      cacheSet('app_logo_hash', '');
      return;
    }
    let eskiOzet = '';
    let yerelLogo = '';
    try {
      eskiOzet = window.localStorage.getItem('app_logo_hash') || '';
      yerelLogo = window.localStorage.getItem('app_logo') || '';
    } catch (e) { /* erişim engelli — aşağıda indirilir */ }

    if (yeniOzet === eskiOzet && yerelLogo) {   // değişmemiş: indirme YOK
      setLogo(yerelLogo);
      return;
    }
    const logoStr = await DB.loadLogo();
    setLogo(logoStr);
    cacheSet('app_logo', logoStr);
    cacheSet('app_logo_hash', yeniOzet);
  }, []);

  /* SEÇİCİ TAZELEME
     Argümansız çağrılırsa (giriş, elle yenileme) her şeyi indirir — eski
     davranış. Canlı bağlantıdan gelen değişiklik bildirimi ise hangi
     tabloların etkilendiğini bir dizi olarak geçirir ve YALNIZCA onlar
     indirilir. Eskiden bir öğrencinin telefonu düzeltildiğinde de kurum
     ayarları (logo base64 olarak orada) yeniden iniyordu. */
  const loadData = useCallback(async (tablolar) => {
    const hepsi = !Array.isArray(tablolar) || tablolar.length === 0;
    const ister = ad => hepsi || tablolar.includes(ad);

    /* Bağlantı hatasında ekrandaki liste SİLİNMEZ; üstte uyarı çıkar. */
    try {
      const [students, deferred, transferred, settings] = await Promise.all([
        ister('students')    ? DB.loadStudents()    : Promise.resolve(null),
        ister('deferred')    ? DB.loadDeferred()    : Promise.resolve(null),
        ister('transferred') ? DB.loadTransferred() : Promise.resolve(null),
        ister('settings')    ? DB.loadSettings()    : Promise.resolve(null)
      ]);
      if (students    !== null) setStudents(students);
      if (deferred    !== null) setDeferred(deferred);
      if (transferred !== null) setTransferred(transferred);
      if (students && deferred && transferred) {
        setVeriHazir(true);
        setVeriHatasi(false);
        sonYukleme.current = Date.now();
      }
      if (settings !== null) await ayarlariUygula(settings);
      return true;
    } catch (e) {
      console.error('Veriler yüklenemedi', e);
      setVeriHatasi(true);
      return false;
    }
  }, [ayarlariUygula]);

  /* NOT: Buradaki eski "FOUC önleme" bloğu kaldırıldı. Tailwind artık tarayıcıda
     derlenmiyor; css/tailwind.css hazır bir dosya olarak <link> ile yükleniyor,
     yani bu JS çalıştığında bütün sınıflar zaten hazır. Eski blok gizli bir div
     ekleyip getComputedStyle ile bekliyordu ve her açılışa boşuna 160 ms
     gecikme + bir requestAnimationFrame döngüsü ekliyordu. */

  // İlk açılış: Önce yerel hafızadan anında yükle, arkadan sunucuyu güncelle (0 bekletme)
  useEffect(() => {
    (async () => {
      const cachedTitle = localStorage.getItem('app_title');
      const cachedSubtitle = localStorage.getItem('app_subtitle');
      const cachedSubtitle2 = localStorage.getItem('app_subtitle2');
      const cachedPrincipal = localStorage.getItem('app_principal');
      const cachedLogo = localStorage.getItem('app_logo');
      const cachedDate = localStorage.getItem('app_start_date');

      if (cachedTitle) setAppTitle(cachedTitle);
      if (cachedSubtitle) setSubtitle(cachedSubtitle);
      if (cachedSubtitle2) setSubtitle2(cachedSubtitle2);
      if (cachedPrincipal) setPrincipal(cachedPrincipal);
      if (cachedLogo) setLogo(cachedLogo);
      if (cachedDate) setSchoolStartDate(cachedDate);

      setLoading(false);

      if (!DB.isConfigured()) return;

      try {
        const session = await DB.getSession();
        if (session) {
          setIsAuthenticated(true);
          await loadData();
        } else {
          await ayarlariUygula(await DB.loadSettings());
        }
      } catch (e) {
        console.error('Arka plan yükleme hatası', e);
      }
    })();
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !DB.isConfigured()) return;
    const channel = DB.subscribeChanges(tablolar => { loadData(tablolar); });
    return () => DB.unsubscribe(channel);
  }, [isAuthenticated, loadData]);

  /* Bilgisayar uykudan ya da internet kesintisinden dönünce canlı bağlantı aradaki
     değişiklikleri kaçırır; ekran eski kalmasın diye liste yeniden alınır. */
  useEffect(() => {
    if (!isAuthenticated || !DB.isConfigured()) return;
    const tazele = () => loadData(['students', 'deferred', 'transferred']);
    const onWake = () => { if (!document.hidden && Date.now() - sonYukleme.current > 60000) tazele(); };
    window.addEventListener('online', tazele);
    window.addEventListener('focus', onWake);
    document.addEventListener('visibilitychange', onWake);
    return () => {
      window.removeEventListener('online', tazele);
      window.removeEventListener('focus', onWake);
      document.removeEventListener('visibilitychange', onWake);
    };
  }, [isAuthenticated, loadData]);

  // Okunmamış öğretmen iletisi sayısı: girişte bir kez, sonra 15 saniyede bir
  // (canlı bağlantı kopmuşsa diye yedek yoklama).
  useEffect(() => {
    if (!isAuthenticated || !DB.isConfigured()) return;
    let cancelled = false;
    const tick = async () => {
      /* Arka plandaki sekme sorgu göndermez. Eski hâlde bu fren yoktu:
         açık bırakılmış bir pencere gece boyunca 15 saniyede bir istek
         atıyordu. */
      if (document.hidden) return;
      try {
        const n = await DB.countUnreadMessages();
        if (!cancelled) setUnreadMessages(n);
      } catch (e) {
        /* tablo henüz kurulmadıysa sessizce geç */
      }
    };
    tick();
    // 1) Canlı bağlantı: öğretmen mesajı gönderir göndermez rozet güncellenir.
    const channel = typeof DB.subscribeMessages === 'function' ? DB.subscribeMessages(tick) : null;
    // 2) Yedek yoklama: canlı bağlantı kurulamazsa 60 saniyede bir.
    //    (Canlı bağlantı zaten anında haber veriyor; bu yalnızca yedek.)
    const timer = setInterval(tick, 60000);
    // 3) Pencereye/sekmeye geri dönüldüğünde anında tazele.
    const onWake = () => { if (!document.hidden) tick(); };
    window.addEventListener('focus', onWake);
    document.addEventListener('visibilitychange', onWake);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', onWake);
      document.removeEventListener('visibilitychange', onWake);
      if (channel) DB.unsubscribe(channel);
    };
  }, [isAuthenticated]);

  /* ---------------------------------------------------------------------
     MOBİL KLAVYE YÖNETİMİ
     Telefonda klavye açılınca alt gezinme çubuğu yazdığınız alanın üstünü
     kapatıyordu. visualViewport ile klavyenin yüksekliği ölçülür; klavye
     açıkken <body> "kbd-open" sınıfını alır ve CSS alt çubuğu gizler.
     visualViewport desteklenmiyorsa (çok eski tarayıcı) hiçbir şey olmaz —
     davranış eskisi gibi kalır.
     --------------------------------------------------------------------- */
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let raf = 0;
    const olc = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const klavye = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        document.body.classList.toggle('kbd-open', klavye > 120);
      });
    };
    vv.addEventListener('resize', olc);
    vv.addEventListener('scroll', olc);
    olc();
    return () => {
      cancelAnimationFrame(raf);
      vv.removeEventListener('resize', olc);
      vv.removeEventListener('scroll', olc);
      document.body.classList.remove('kbd-open');
    };
  }, []);

  /* Odaklanılan alan klavyenin altında kalmasın: mobilde her input/select/
     textarea odağa gelince ekranın ortasına kaydırılır. Masaüstünde çalışmaz. */
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const odakta = e => {
      const t = e.target;
      if (!t || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      if (t.type === 'checkbox' || t.type === 'radio') return;
      if (!mq.matches) return;
      setTimeout(() => {
        try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (err) {}
      }, 280);
    };
    document.addEventListener('focusin', odakta);
    return () => document.removeEventListener('focusin', odakta);
  }, []);

  // Mobil kenar çubuğu açıkken arka planın kaymasını engelle.
  useEffect(() => {
    if (mobileNavOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [mobileNavOpen]);

  // Sekme değiştiğinde mobil çekmeceyi otomatik kapat.
  useEffect(() => { setMobileNavOpen(false); }, [activeTab]);

  const handleLogin = async (email, pwd) => {
    setLoginBusy(true);
    try {
      const { error } = await DB.signIn(email, pwd);
      if (error) {
        setLoginError('E-posta veya şifre hatalı. Lütfen tekrar deneyin.');
      } else {
        setLoginError('');
        setIsAuthenticated(true);
        setActiveTab('list');
        setEditingStudent(null);
        await loadData();
        // Not: DB.subscribeChanges zaten canlı senkronu tetikleyecektir.
      }
    } catch (e) {
      console.error(e);
      setLoginError('Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    setMobileNavOpen(false);
    await DB.signOut();
    setIsAuthenticated(false);
    setVeriHazir(false);
    setVeriHatasi(false);
    setStudents([]);
    setDeferred([]);
    setTransferred([]);
    setEditingStudent(null);
    setUnreadMessages(0);
  };

  const handleSaveStudent = async (data, isBulk = false) => {
    try {
      if (isBulk) {
        await DB.insertStudents(data);
        setStudents(prev => [...prev, ...data]);
        showToast('Toplu kayıt işlemi başarıyla tamamlandı!', 'success');
      } else {
        const wasEditing = !!editingStudent;
        let kayit = data;
        if (wasEditing) kayit = await DB.updateStudent(editingStudent, data);
        else await DB.upsertStudent(data);
        setStudents(prev => prev.some(s => s.id === kayit.id)
          ? prev.map(s => s.id === kayit.id ? kayit : s)
          : [...prev, kayit]);
        if (wasEditing) { setEditingStudent(null); setActiveTab('list'); }
        showToast(wasEditing ? 'Öğrenci güncellendi!' : `${data.fullName} eklendi!`, 'success');
      }
      return true;
    } catch (e) {
      showToast(dbError(e, 'Kaydedilemedi, yazdıklarınız duruyor. Bağlantıyı kontrol edip tekrar deneyin.'), 'error');
      return false;
    }
  };

  /* Resim yüklenince/silinince { öğrenciId: yol | '' } gelir; yalnızca
     o öğrencilerin photoPath alanı güncellenir. */
  const handlePhotosChanged = map => {
    setStudents(prev => prev.map(s => (s.id in map) ? { ...s, photoPath: map[s.id] || '' } : s));
  };

  /* Sürekli devamsız işaretle / kaldır. Başarılıysa true döner (pencere kapanır). */
  const handleChronicAbsent = async (student, flag, since, note) => {
    try {
      const sonuc = await DB.setChronicAbsent(student.id, flag, since, note);
      const email = await DB.getUserEmail();
      setStudents(prev => prev.map(s => s.id !== student.id ? s : (flag
        ? { ...s, chronicAbsent: true, chronicAbsentSince: since || SD.today(), chronicAbsentNote: (note || '').trim(),
            chronicAbsentBy: 'İdare' + (email ? ' (' + email + ')' : ''), chronicAbsentAt: new Date().toISOString() }
        : { ...s, chronicAbsent: false, chronicAbsentSince: '', chronicAbsentNote: '', chronicAbsentBy: '', chronicAbsentAt: '' })));
      showToast(flag
        ? `${student.fullName} sürekli devamsız olarak ${sonuc === 'guncellendi' ? 'güncellendi' : 'işaretlendi'}.`
        : `${student.fullName} için sürekli devamsız işareti kaldırıldı.`, 'success');
      return true;
    } catch (e) {
      console.error(e);
      showToast(e.message || 'İşlem sırasında hata oluştu.', 'error');
      return false;
    }
  };

  const SD_UYARI = ' Sürekli devamsız işareti saklanamadı; supabase-devamsiz-koru.sql dosyasını çalıştırın.';

  const handleEditRequest = student => {
    setEditingStudent(student);
    setActiveTab('add');
  };

  const handleDeferStudent = async student => {
    try {
      const { rec, sdSaklandi } = await DB.deferStudent(student);
      setStudents(prev => prev.filter(s => s.id !== student.id));
      setDeferred(prev => [...prev, rec]);
      showToast(`${student.fullName} başarıyla iptal edildi.` + (sdSaklandi ? '' : SD_UYARI), sdSaklandi ? 'success' : 'error');
    } catch (e) {
      console.error(e);
      showToast('İşlem sırasında hata oluştu.', 'error');
    }
  };

  const handleRestoreStudent = async student => {
    try {
      const { rest, sdTamam } = await DB.restoreStudent(student);
      setDeferred(prev => prev.filter(s => s.id !== student.id));
      setStudents(prev => [...prev, rest]);
      showToast(`${student.fullName} aktif listeye geri alındı.` + (sdTamam ? '' : ' Sürekli devamsız işareti geri konamadı, elle işaretleyin.'), sdTamam ? 'success' : 'error');
    } catch (e) {
      console.error(e);
      showToast('İşlem sırasında hata oluştu.', 'error');
    }
  };

  const handleDeleteDeferred = async student => {
    try {
      await DB.deleteDeferred(student);
      setDeferred(prev => prev.filter(s => s.id !== student.id));
      showToast(`${student.fullName} kalıcı olarak silindi.`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Silme işlemi sırasında hata oluştu.', 'error');
    }
  };

  const handleTransferStudent = async student => {
    try {
      const { rec, sdSaklandi } = await DB.transferStudent(student);
      setStudents(prev => prev.filter(s => s.id !== student.id));
      setTransferred(prev => [...prev, rec]);
      showToast(`${student.fullName} "Nakil Gidenler" listesine aktarıldı.` + (sdSaklandi ? '' : SD_UYARI), sdSaklandi ? 'success' : 'error');
    } catch (e) {
      console.error(e);
      showToast('İşlem sırasında hata oluştu.', 'error');
    }
  };

  const handleRestoreTransferred = async student => {
    try {
      const { rest, sdTamam } = await DB.restoreTransferred(student);
      setTransferred(prev => prev.filter(s => s.id !== student.id));
      setStudents(prev => [...prev, rest]);
      showToast(`${student.fullName} aktif listeye geri alındı.` + (sdTamam ? '' : ' Sürekli devamsız işareti geri konamadı, elle işaretleyin.'), sdTamam ? 'success' : 'error');
    } catch (e) {
      console.error(e);
      showToast('İşlem sırasında hata oluştu.', 'error');
    }
  };

  /* --------------------------- SINIF DAĞILIMI --------------------------- */
  // Supabase hatalarını kullanıcıya olduğu gibi göster: "sütun bulunamadı"
  // gibi kurulum hataları sessizce kaybolmasın.
  const dbError = (e, fallback) => {
    console.error(e);
    const msg = (e && (e.message || e.hint || e.details)) || '';
    return msg ? `${fallback} (${msg})` : fallback;
  };

  const handleApplyClassImport = async (updates, inserts) => {
    try {
      const { saved, skipped } = await DB.saveClassAssignments(updates, inserts, students);
      const map = new Map(saved.map(u => [u.id, u]));
      setStudents(prev => [...prev.map(s => map.has(s.id) ? map.get(s.id) : s), ...inserts]);
      const parts = [];
      if (saved.length) parts.push(`${saved.length} öğrencinin şubesi kaydedildi`);
      if (skipped) parts.push(`${skipped} öğrenci artık listede olmadığı için atlandı`);
      if (inserts.length) parts.push(`${inserts.length} yeni kayıt eklendi`);
      showToast(parts.join(', ') + '.', 'success');
    } catch (e) {
      showToast(dbError(e, 'Sınıf atamaları kaydedilemedi.'), 'error');
    }
  };

  const handleChangeStudentClass = async (student, className) => {
    /* Öğretmen adı da yeni şubeninkiyle değişir; eskisi öğrencinin üzerinde kalmasın. */
    const teacher = className ? Helpers.classTeacherOf(students.filter(s => s.id !== student.id), className) : '';
    try {
      const updated = await DB.updateStudentClass(student.id, className, teacher);
      setStudents(prev => prev.map(s => s.id === updated.id ? updated : s));
    } catch (e) {
      showToast(dbError(e, 'Şube değiştirilemedi.'), 'error');
    }
  };

  const handleChangeClassTeacher = async (className, teacher) => {
    if (!students.some(s => s.className === className)) return;
    try {
      await DB.setClassTeacher(className, teacher);
      setStudents(prev => prev.map(s => s.className === className ? { ...s, classTeacher: teacher } : s));
      showToast(teacher
        ? `${className} şubesinin öğretmeni ${teacher} olarak kaydedildi.`
        : `${className} şubesinin öğretmen bilgisi temizlendi.`, 'success');
    } catch (e) {
      showToast(dbError(e, 'Öğretmen bilgisi kaydedilemedi.'), 'error');
    }
  };

  const handleClearClasses = async () => {
    try {
      await DB.clearAllClasses(students);
      setStudents(prev => prev.map(s => ({ ...s, className: '', classTeacher: '', studentNo: '' })));
      showToast('Sınıf atamaları temizlendi.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Temizleme sırasında hata oluştu.', 'error');
    }
  };

  const handleSaveSettings = async partial => {
    try {
      /* LOGO YALNIZCA GERÇEKTEN DEĞİŞTİYSE GÖNDERİLİR.
         Eskiden başlık gibi tek bir metin düzeltilse bile 5,6 MB'lık logo
         yeniden yükleniyordu; saveSettings artık logo anahtarı yoksa o
         sütuna hiç dokunmuyor. */
      const logoDegisti = Object.prototype.hasOwnProperty.call(partial || {}, 'logo');
      const merged = { appTitle, subtitle, subtitle2, principal, schoolStartDate, ...partial };
      await DB.saveSettings(merged);
      cacheSet('app_title', merged.appTitle);
      cacheSet('app_subtitle', merged.subtitle);
      cacheSet('app_subtitle2', merged.subtitle2);
      cacheSet('app_principal', merged.principal || '');
      cacheSet('app_start_date', merged.schoolStartDate);
      if (logoDegisti) {
        cacheSet('app_logo', merged.logo || '');
        /* Yeni özeti al ki bir sonraki açılışta logo boşuna inmesin. */
        const taze = await DB.loadSettings();
        cacheSet('app_logo_hash', (taze && taze.logoHash) || '');
      }
    } catch (e) {
      console.error(e);
      showToast('Ayar kaydedilemedi. Bağlantıyı kontrol edin.', 'error');
    }
  };

  /* O anki verinin tamamı — otomatik yedek dosyasına yazılacak paket. */
  const mevcutVeriPaketi = () => ({
    students, deferred, transferred,
    settings: { appTitle, subtitle, subtitle2, principal, schoolStartDate, logo }
  });

  const handleResetAll = async () => {
    /* Sıfırlamadan önce mevcut veri kullanıcının bilgisayarına inmeden
       hiçbir şey silinmez. Yedek alınamadıysa işlem hiç başlamaz. */
    if (!otomatikYedekIndir(mevcutVeriPaketi(), 'sifirlama-oncesi')) {
      showToast('Güvenlik yedeği alınamadığı için sıfırlama iptal edildi.', 'error');
      return;
    }
    try {
      await DB.resetAll();
      setStudents([]);
      setDeferred([]);
      setTransferred([]);
      showToast('Sistem sıfırlandı. Öncesindeki veri bilgisayarınıza yedeklendi.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Sıfırlama sırasında hata oluştu.', 'error');
    }
  };

  /* ---------------------------------------------------------------------
     YEDEKTEN İÇE AKTARMA — İKİ AYRI YOL

     mode = 'merge'    (varsayılan, GÜVENLİ)
        Var olan hiçbir kayda dokunulmaz. Yedekteki kayıtlardan sistemde
        BULUNMAYANLAR (ne id'si ne TC'si eşleşenler) eklenir. Ayarlar ve
        logo olduğu gibi kalır. Yanlış dosya seçilse bile en kötü ihtimalle
        birkaç fazla kayıt oluşur; hiçbir şey kaybolmaz.

     mode = 'replace'  (YIKICI)
        Üç tablo da boşaltılıp yedekteki hâliyle yeniden yazılır. Eski
        davranış budur. Başlamadan önce mevcut verinin otomatik yedeği
        indirilir; inmezse işlem iptal edilir.
     --------------------------------------------------------------------- */
  const handleImportData = async (data, mode = 'merge') => {
    const nextStudents = Array.isArray(data.students) ? data.students : [];
    const nextDeferred = Array.isArray(data.deferred) ? data.deferred : [];
    const nextTransferred = Array.isArray(data.transferred) ? data.transferred : [];

    /* ---------------- GÜVENLİ YOL: BİRLEŞTİR ---------------- */
    if (mode !== 'replace') {
      try {
        /* Sistemde hâlihazırda bulunan kimlikler ve TC'ler. Üç listenin
           tamamına bakılır: yedekteki bir öğrenci şu an "Nakil Gidenler"de
           duruyorsa tekrar aktif listeye eklenmemeli. */
        const varOlanIdler = new Set();
        const varOlanTcler = new Set();
        [students, deferred, transferred].forEach(liste => {
          (liste || []).forEach(k => {
            if (k.id) varOlanIdler.add(String(k.id));
            if (k.tc) varOlanTcler.add(String(k.tc));
          });
        });

        const yeniMi = k => {
          if (!k) return false;
          if (k.id && varOlanIdler.has(String(k.id))) return false;
          if (k.tc && varOlanTcler.has(String(k.tc))) return false;
          /* Aynı dosya içinde iki kez geçen kayıt bir kez eklensin. */
          if (k.id) varOlanIdler.add(String(k.id));
          if (k.tc) varOlanTcler.add(String(k.tc));
          return true;
        };

        const eklenecekOgrenci = nextStudents.filter(yeniMi);
        const eklenecekErtelenen = nextDeferred.filter(yeniMi);
        const eklenecekNakil = nextTransferred.filter(yeniMi);
        const toplam = eklenecekOgrenci.length + eklenecekErtelenen.length + eklenecekNakil.length;

        if (toplam === 0) {
          showToast('Yedekteki kayıtların tamamı sistemde zaten var; hiçbir şey eklenmedi.', 'info');
          return;
        }

        if (eklenecekOgrenci.length) await DB.insertStudents(eklenecekOgrenci);
        if (eklenecekErtelenen.length) await DB.insertDeferred(eklenecekErtelenen);
        if (eklenecekNakil.length) await DB.insertTransferred(eklenecekNakil);

        if (eklenecekOgrenci.length) setStudents(prev => [...prev, ...eklenecekOgrenci]);
        if (eklenecekErtelenen.length) setDeferred(prev => [...prev, ...eklenecekErtelenen]);
        if (eklenecekNakil.length) setTransferred(prev => [...prev, ...eklenecekNakil]);

        showToast(`${toplam} eksik kayıt eklendi. Mevcut kayıtlara dokunulmadı.`, 'success');
      } catch (e) {
        console.error(e);
        showToast('Birleştirme sırasında hata oluştu: ' + (e.message || 'bilinmeyen hata'), 'error');
      }
      return;
    }

    /* ---------------- YIKICI YOL: ÜZERİNE YAZ ---------------- */
    if (!otomatikYedekIndir(mevcutVeriPaketi(), 'ice-aktarma-oncesi')) {
      showToast('Güvenlik yedeği alınamadığı için içe aktarma iptal edildi.', 'error');
      return;
    }
    try {
      const s = data.settings && typeof data.settings === 'object' ? data.settings : {};
      const nextSettings = {
        appTitle: s.appTitle || appTitle,
        subtitle: s.subtitle || '',
        subtitle2: s.subtitle2 || '',
        principal: s.principal || principal,
        schoolStartDate: s.schoolStartDate || '',
        logo: s.logo || logo
      };
      await DB.importAll(nextStudents, nextDeferred, nextTransferred, nextSettings);
      setStudents(nextStudents);
      setDeferred(nextDeferred);
      setTransferred(nextTransferred);
      setAppTitle(nextSettings.appTitle);
      setSubtitle(nextSettings.subtitle);
      setSubtitle2(nextSettings.subtitle2);
      setPrincipal(nextSettings.principal);
      cacheSet('app_principal', nextSettings.principal);
      setSchoolStartDate(nextSettings.schoolStartDate);
      setLogo(nextSettings.logo);

      cacheSet('app_title', nextSettings.appTitle);
      cacheSet('app_subtitle', nextSettings.subtitle);
      cacheSet('app_subtitle2', nextSettings.subtitle2);
      cacheSet('app_logo', nextSettings.logo);
      cacheSet('app_start_date', nextSettings.schoolStartDate);

      showToast('Veriler içe aktarıldı. Öncesindeki veri bilgisayarınıza yedeklendi.', 'success');
    } catch (e) {
      console.error(e);
      showToast('İçe aktarma sırasında hata oluştu.', 'error');
    }
  };

  if (loading) {
    return (/*#__PURE__*/React.createElement("div", {
      className: "min-h-screen bg-[var(--board)] flex items-center justify-center"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-white/70 font-semibold text-sm animate-pulse"
    }, "Sistem yükleniyor...")));
  }

  if (!DB.isConfigured()) {
    return (/*#__PURE__*/React.createElement("div", {
      className: "min-h-screen bg-[var(--board)] flex items-center justify-center p-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-[var(--card)] rounded-2xl shadow-2xl w-full max-w-lg p-8 anim-in"
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-xl font-extrabold serif text-[var(--pencil)] mb-3"
    }, "Kurulum Tamamlanmadı"), /*#__PURE__*/React.createElement("p", {
      className: "text-[var(--ink)] text-sm leading-relaxed mb-4"
    }, "Bulut bağlantısı için Supabase bilgileri henüz girilmemiş. Lütfen ",
      /*#__PURE__*/React.createElement("code", {
        className: "px-1.5 py-0.5 bg-[var(--paper)] rounded font-mono text-xs"
      }, "js/config.js"),
      " dosyasını açıp ",
      /*#__PURE__*/React.createElement("b", null, "SUPABASE_URL"),
      " ve ",
      /*#__PURE__*/React.createElement("b", null, "SUPABASE_ANON_KEY"),
      " değerlerini kendi projenizinkilerle değiştirin."))));
  }

  if (!isAuthenticated) {
    return (/*#__PURE__*/React.createElement(LoginScreen, {
      onLogin: handleLogin,
      error: loginError,
      appTitle: appTitle,
      subtitle: subtitle,
      subtitle2: subtitle2,
      logo: logo,
      busy: loginBusy
    }));
  }

  /* Liste sağlam gelmeden hiçbir ekran açılmaz: boş liste "0 öğrenci" gibi
     görünmesin, boş yedek alınmasın. */
  const ekran = veriHazir ? activeTab : '';
  const navItems = [{
    id: 'add',
    label: 'Yeni Kayıt İşlemleri',
    icon: /*#__PURE__*/React.createElement(Icons.UserPlus, null)
  }, {
    id: 'list',
    label: 'Öğrenci Listesi',
    icon: /*#__PURE__*/React.createElement(Icons.Users, null)
  }, {
    id: 'classes',
    label: 'Sınıf Dağılımı',
    icon: /*#__PURE__*/React.createElement(Icons.Classes, null)
  }, {
    id: 'deferred',
    label: 'Ertelenenler / İptaller',
    icon: /*#__PURE__*/React.createElement(Icons.Archive, null)
  }, {
    id: 'transferred',
    label: 'Nakil Gidenler',
    icon: /*#__PURE__*/React.createElement(Icons.Transfer, null)
  }, {
    id: 'dashboard',
    label: 'İstatistikler & Yaş',
    icon: /*#__PURE__*/React.createElement(Icons.Dashboard, null)
  }, {
    id: 'messages',
    label: 'İletiler & Duyurular',
    icon: /*#__PURE__*/React.createElement(MailIcon, null),
    badge: unreadMessages
  }, {
    id: 'settings',
    label: 'Sistem Ayarları',
    icon: /*#__PURE__*/React.createElement(Icons.Settings, null)
  }];

  /* Mobil alt gezinme çubuğu: günlük kullanımda en sık açılan dört ekran
     parmağın doğal olarak durduğu yere alınır. Beşinci düğme çekmeceyi açar,
     yani sekiz sekmenin tamamına oradan yine ulaşılır. 768px ve üstünde bu
     çubuk CSS ile tamamen gizlidir; masaüstü görünümü değişmez. */
  const bottomNavItems = [
    { id: 'list',     label: 'Liste',  icon: /*#__PURE__*/React.createElement(Icons.Users, null) },
    { id: 'add',      label: 'Kayıt',  icon: /*#__PURE__*/React.createElement(Icons.UserPlus, null) },
    { id: 'classes',  label: 'Şubeler',icon: /*#__PURE__*/React.createElement(Icons.Classes, null) },
    { id: 'messages', label: 'İletiler',icon: /*#__PURE__*/React.createElement(MailIcon, null), badge: unreadMessages }
  ];

  return (/*#__PURE__*/React.createElement("div", {
    className: "min-h-screen flex flex-col md:flex-row text-[var(--ink)]"
  }, /*#__PURE__*/React.createElement(Toast, {
    toast: toast
  }), /*#__PURE__*/React.createElement("div", {
    className: "app-topbar bg-[var(--board)] text-white items-center justify-between px-4 py-3 shadow-md gap-3"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setMobileNavOpen(true),
    "aria-label": "Menüyü Aç",
    className: "p-2 rounded-lg hover:bg-white/10 transition-colors"
  }, /*#__PURE__*/React.createElement(Icons.Menu, null)), /*#__PURE__*/React.createElement("div", {
    className: "topbar-brand"
  }, logo ? /*#__PURE__*/React.createElement("img", {
    src: logo,
    alt: "Kurum Logosu",
    className: "topbar-logo"
  }) : /*#__PURE__*/React.createElement("span", {
    className: "topbar-logo topbar-logo-emoji"
  }, "🎓"), /*#__PURE__*/React.createElement("div", {
    className: "topbar-text"
  }, /*#__PURE__*/React.createElement("h1", {
    className: "topbar-title serif"
  }, appTitle), /*#__PURE__*/React.createElement("p", {
    className: "topbar-sub"
  }, subtitle || 'Yönetim Paneli'), subtitle2 && /*#__PURE__*/React.createElement("p", {
    className: "topbar-sub2"
  }, subtitle2)))), /*#__PURE__*/React.createElement("div", {
    className: `app-sidebar-backdrop ${mobileNavOpen ? 'is-open' : ''}`,
    onClick: () => setMobileNavOpen(false)
  }), /*#__PURE__*/React.createElement("aside", {
    className: `app-sidebar ${mobileNavOpen ? 'is-open' : ''} md:w-72 bg-[var(--board)] text-white/80 flex flex-col h-screen shadow-2xl shrink-0`
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setMobileNavOpen(false),
    "aria-label": "Menüyü Kapat",
    className: "mobile-only absolute top-4 right-4 p-1 text-white/60 hover:text-white transition-colors"
  }, /*#__PURE__*/React.createElement(Icons.X, null)), /*#__PURE__*/React.createElement("div", {
    className: "p-6 border-b border-white/10 text-center flex flex-col items-center"
  }, logo ? /*#__PURE__*/React.createElement("img", {
    src: logo,
    alt: "Kurum Logosu",
    className: "w-24 h-24 object-contain mb-3"
  }) : /*#__PURE__*/React.createElement("div", {
    className: "w-16 h-16 bg-[var(--pencil)] rounded-2xl flex items-center justify-center shadow-lg text-3xl mb-3"
  }, "🎓"), /*#__PURE__*/React.createElement("h1", {
    className: "text-lg font-extrabold serif text-white tracking-tight leading-snug"
  }, appTitle), /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] text-white/50 mt-1 uppercase tracking-wider font-bold"
  }, subtitle || 'Yönetim Paneli'), subtitle2 && /*#__PURE__*/React.createElement("p", {
    className: "text-[10px] text-white/40 mt-0.5 tracking-wide font-semibold"
  }, subtitle2)), /*#__PURE__*/React.createElement("nav", {
    className: "flex-1 p-4 space-y-2 overflow-y-auto scrollbar-thin"
  }, navItems.map(item => /*#__PURE__*/React.createElement("button", {
    key: item.id,
    onClick: () => {
      setActiveTab(item.id);
      setEditingStudent(null);
      setMobileNavOpen(false);
    },
    className: `w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-bold text-sm ${activeTab === item.id && !editingStudent ? 'bg-[var(--pencil)] text-white shadow-md' : activeTab === item.id && editingStudent && item.id === 'add' ? 'bg-[var(--gold)] text-white' : 'hover:bg-white/10 hover:text-white'}`
  }, item.icon, /*#__PURE__*/React.createElement("span", {
    className: "flex-1 text-left"
  }, activeTab === 'add' && editingStudent && item.id === 'add' ? 'Kaydı Güncelle' : item.label), item.badge > 0 && /*#__PURE__*/React.createElement("span", {
    className: "nav-badge"
  }, item.badge > 99 ? '99+' : item.badge)))), /*#__PURE__*/React.createElement("div", {
    className: "p-6 border-t border-white/10"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: handleLogout,
    className: "w-full py-3 text-sm font-bold text-white/50 hover:text-white hover:bg-white/10 rounded-xl transition-colors flex items-center justify-center gap-2"
  }, /*#__PURE__*/React.createElement(Icons.Lock, null), " Güvenli Çıkış"))), /*#__PURE__*/React.createElement("main", {
    /* app-main: mobil kurallarının Tailwind'in ".p-4 { padding:12px !important }"
       kuralını yenebilmesi için gereken sınıf. Sınıf seçicisi (0,1,0) düz
       "main" element seçicisini (0,0,1) her zaman ezdiğinden, mobil iç boşluk
       kuralları bu sınıfla birlikte yazılır. Masaüstünde hiçbir etkisi yok. */
    className: "app-main flex-1 p-4 md:p-6 overflow-y-auto w-full max-w-[1600px] mx-auto"
  }, veriHatasi && /*#__PURE__*/React.createElement("div", {
    role: "alert",
    style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '12px 16px', marginBottom: 16, borderRadius: 14, background: '#FBE9E5', border: '1px solid var(--pencil)', color: 'var(--ink)', fontSize: 14, fontWeight: 600 }
  }, /*#__PURE__*/React.createElement("span", { style: { flex: '1 1 260px' } }, veriHazir
    ? 'Bağlantı kurulamadı. Ekrandaki liste güncel olmayabilir.'
    : 'Öğrenci listesi yüklenemedi. Kayıtlarınız silinmedi; internet bağlantınızı kontrol edin.'),
  /*#__PURE__*/React.createElement("button", {
    type: "button", onClick: () => loadData(),
    style: { minHeight: 44, padding: '0 18px', borderRadius: 12, border: 'none', background: 'var(--pencil)', color: '#fff', fontWeight: 800, cursor: 'pointer' }
  }, 'Tekrar dene')), !veriHazir && !veriHatasi && /*#__PURE__*/React.createElement("p", {
    style: { padding: '40px 0', textAlign: 'center', fontWeight: 700, color: 'var(--ink-soft)' }
  }, 'Öğrenciler yükleniyor…'), ekran === 'add' && /*#__PURE__*/React.createElement(StudentFormView, {
    onSave: handleSaveStudent,
    showToast: showToast,
    students: students,
    deferred: deferred,
    transferred: transferred,
    editingStudent: editingStudent,
    onCancelEdit: () => {
      setEditingStudent(null);
      setActiveTab('list');
    }
  }), ekran === 'list' && /*#__PURE__*/React.createElement(StudentListView, {
    students: students,
    onDefer: handleDeferStudent,
    onTransfer: handleTransferStudent,
    onEditRequest: handleEditRequest,
    onPhotosChanged: handlePhotosChanged,
    onChronicAbsent: handleChronicAbsent,
    showToast: showToast,
    referenceDate: schoolStartDate
  }), ekran === 'classes' && /*#__PURE__*/React.createElement(ClassesView, {
    students: students,
    deferred: deferred,
    transferred: transferred,
    onApplyImport: handleApplyClassImport,
    onChangeClass: handleChangeStudentClass,
    onChangeTeacher: handleChangeClassTeacher,
    onClearClasses: handleClearClasses,
    showToast: showToast
  }), ekran === 'deferred' && /*#__PURE__*/React.createElement(DeferredView, {
    deferred: deferred,
    onRestore: handleRestoreStudent,
    onDelete: handleDeleteDeferred
  }), ekran === 'transferred' && /*#__PURE__*/React.createElement(TransferredView, {
    transferred: transferred,
    onRestore: handleRestoreTransferred
  }), ekran === 'dashboard' && /*#__PURE__*/React.createElement(DashboardView, {
    students: students,
    deferred: deferred,
    referenceDate: schoolStartDate
  }), ekran === 'messages' && (typeof MessagesView !== 'undefined'
    ? /*#__PURE__*/React.createElement(MessagesView, {
        showToast: showToast,
        onUnreadChange: setUnreadMessages,
        classNames: [...new Set(students.map(s => s.className).filter(Boolean))]
          .sort((x, y) => String(x).localeCompare(String(y), 'tr')),
        /* Şube -> sınıf öğretmeni eşleşmesi. Açılır menüde şube adının
           yanında öğretmenin adı da görünsün diye gönderilir; ayrıca
           idarenin açtığı mesaj kaydına teacher_name olarak yazılır. */
        classTeachers: students.reduce((acc, s) => {
          if (s.className && s.classTeacher && !acc[s.className]) {
            acc[s.className] = Helpers.classTeacherOf(students, s.className);
          }
          return acc;
        }, {})
      })
    /* Dosya eksikse tüm ekran boş kalmasın; ne yapılacağını yazsın. */
    : /*#__PURE__*/React.createElement("div", {
        className: "bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 anim-in"
      }, /*#__PURE__*/React.createElement("h3", {
        className: "text-base font-bold serif text-[var(--pencil)] mb-2"
      }, "İletiler modülü yüklenemedi"), /*#__PURE__*/React.createElement("p", {
        className: "text-sm text-[var(--ink)] leading-relaxed"
      }, "Sunucuda ", /*#__PURE__*/React.createElement("code", {
        className: "px-1.5 py-0.5 bg-[var(--paper)] rounded font-mono text-xs"
      }, "js/view-messages.js"), " dosyası bulunamadı ya da ", /*#__PURE__*/React.createElement("code", {
        className: "px-1.5 py-0.5 bg-[var(--paper)] rounded font-mono text-xs"
      }, "index.html"), " içindeki script satırı eksik. Dosyayı yükleyip sayfayı Ctrl+F5 ile yenileyin."))
  ), ekran === 'settings' && /*#__PURE__*/React.createElement(SettingsView, {
    appTitle: appTitle,
    setAppTitle: setAppTitle,
    subtitle: subtitle,
    setSubtitle: setSubtitle,
    subtitle2: subtitle2,
    setSubtitle2: setSubtitle2,
    principal: principal,
    setPrincipal: setPrincipal,
    schoolStartDate: schoolStartDate,
    setSchoolStartDate: setSchoolStartDate,
    logo: logo,
    setLogo: setLogo,
    students: students,
    deferred: deferred,
    transferred: transferred,
    showToast: showToast,
    onSaveSettings: handleSaveSettings,
    onResetAll: handleResetAll,
    onImportData: handleImportData
  })),

  /* ---------------------------------------------------------------------
     MOBİL ALT GEZİNME ÇUBUĞU
     Yalnızca ≤767px'te görünür (css/styles.css > .app-bottomnav).
     Klavye açıkken <body class="kbd-open"> ile gizlenir.
     --------------------------------------------------------------------- */
  /*#__PURE__*/React.createElement("nav", {
    className: "app-bottomnav",
    "aria-label": "Hızlı gezinme"
  },
    bottomNavItems.map(item => /*#__PURE__*/React.createElement("button", {
      key: item.id,
      type: "button",
      onClick: () => {
        setActiveTab(item.id);
        setEditingStudent(null);
        setMobileNavOpen(false);
      },
      "aria-current": activeTab === item.id ? "page" : undefined,
      className: `bn-item${activeTab === item.id ? ' is-on' : ''}`
    },
      /*#__PURE__*/React.createElement("span", { className: "bn-icon" },
        item.icon,
        item.badge > 0 && /*#__PURE__*/React.createElement("span", { className: "bn-badge" },
          item.badge > 9 ? '9+' : item.badge)
      ),
      /*#__PURE__*/React.createElement("span", { className: "bn-label" }, item.label)
    )),
    /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => setMobileNavOpen(true),
      "aria-label": "Tüm menü",
      className: `bn-item${mobileNavOpen ? ' is-on' : ''}`
    },
      /*#__PURE__*/React.createElement("span", { className: "bn-icon" },
        /*#__PURE__*/React.createElement(Icons.Menu, null)),
      /*#__PURE__*/React.createElement("span", { className: "bn-label" }, "Menü")
    )
  )));
}