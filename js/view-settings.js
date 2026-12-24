/* =========================================================================
   MODULE: AYARLAR — BULUT SÜRÜMÜ
   Şifre değiştirme, kurum bilgileri ve Öğretmen Erişim Kodları yönetimi.
   ========================================================================= */
/* =========================================================================
   YEDEKTEN İÇE AKTARMA — SEÇİM PENCERESİ
   -------------------------------------------------------------------------
   Eskiden burada tek bir onay penceresi vardı ve tek seçenek "üzerine yaz"dı:
   yanlış dosya seçen kişi bütün kayıt dönemini kaybediyordu. Artık dosyanın
   içeriği (kaç kayıt, ne zaman alınmış) önce ekranda gösterilir ve iki ayrı
   yol sunulur. Varsayılan ve öne çıkarılan yol güvenli olanıdır.
   ========================================================================= */
const ImportChoiceModal = ({ isOpen, data, mevcutSayi, onMerge, onReplace, onCancel }) => {
  if (!isOpen || !data) return null;

  const say = x => Array.isArray(x) ? x.length : 0;
  const o = say(data.students);
  const e = say(data.deferred);
  const n = say(data.transferred);
  const toplam = o + e + n;

  let tarih = '';
  if (data.exportedAt) {
    const d = new Date(data.exportedAt);
    if (!isNaN(d.getTime())) tarih = d.toLocaleString('tr-TR');
  }

  const satir = (etiket, deger) => /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between gap-3 text-xs"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)] font-medium"
  }, etiket), /*#__PURE__*/React.createElement("span", {
    className: "font-bold text-[var(--ink)]"
  }, deger));

  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "modal-overlay fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-sheet bg-[var(--card)] rounded-2xl shadow-xl w-full max-w-lg overflow-hidden anim-in"
  }, /*#__PURE__*/React.createElement("div", {
    className: "p-6 space-y-3"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold serif text-[var(--ink)]"
  }, "Yedek Dosyası Okundu"),

  /* --- Dosyanın künyesi: kullanıcı ne aktardığını görmeden karar vermesin --- */
  /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--paper)] rounded-xl p-3 space-y-1.5 border border-[var(--border)]"
  },
    tarih && satir('Yedeğin alındığı tarih', tarih),
    satir('Öğrenci kaydı', o),
    satir('Ertelenen / iptal', e),
    satir('Nakil giden', n),
    satir('Dosyadaki toplam', toplam),
    satir('Sistemde şu an kayıtlı', mevcutSayi)
  ),

  toplam === 0 && /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold text-[var(--pencil)] leading-relaxed"
  }, "Bu dosyada hiç kayıt yok. Yanlış dosyayı seçmiş olabilirsiniz."),

  /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-[var(--ink-soft)] leading-relaxed"
  }, "Nasıl aktarılsın?")),

  /* --- İki yol --- */
  /*#__PURE__*/React.createElement("div", {
    className: "px-6 pb-4 flex flex-col gap-3"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onMerge,
    className: "w-full text-left px-4 py-3 rounded-xl bg-[var(--board)] text-white shadow-sm hover:bg-[var(--board-soft)] transition-colors"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm font-bold"
  }, "Birleştir \u2014 önerilen"), /*#__PURE__*/React.createElement("div", {
    className: "text-[11px] text-white/70 leading-snug mt-0.5"
  }, "Yalnızca sistemde bulunmayan kayıtlar eklenir. Mevcut hiçbir kayıt silinmez ya da değiştirilmez; ayarlar ve logo olduğu gibi kalır.")),

  /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onReplace,
    className: "w-full text-left px-4 py-3 rounded-xl bg-red-50 border border-[var(--pencil)]/30 hover:bg-red-100 transition-colors"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-sm font-bold text-[var(--pencil-dark)]"
  }, "Üzerine Yaz \u2014 geri alınamaz"), /*#__PURE__*/React.createElement("div", {
    className: "text-[11px] text-[var(--ink-soft)] leading-snug mt-0.5"
  }, "Buluttaki tüm kayıtlar silinip yerine bu dosya yazılır. Tüm kullanıcıları etkiler. Başlamadan önce mevcut verinin yedeği bilgisayarınıza otomatik olarak inecektir."))),

  /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--paper)] flex justify-end border-t border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onCancel,
    className: "px-5 py-2.5 rounded-xl text-[var(--ink)] font-bold text-sm hover:bg-[var(--gold-soft)] transition-colors"
  }, "Vazgeç")))), document.body);
};

const SettingsView = ({
  appTitle,
  setAppTitle,
  subtitle,
  setSubtitle,
  subtitle2,
  setSubtitle2,
  principal,
  setPrincipal,
  schoolStartDate,
  setSchoolStartDate,
  logo,
  setLogo,
  students,
  deferred,
  transferred,
  showToast,
  onSaveSettings,
  onResetAll,
  onImportData
}) => {
  /* Katlanır bölümler — YALNIZCA MOBİLDE etkilidir.
     Ayarlar ekranı telefonda dört-beş ekran boyu uzuyor ve aranan ayara
     inmek için uzun uzun kaydırmak gerekiyordu. Her kart artık başlığına
     dokununca açılan bir bölüm; aynı anda tek bölüm açık kalır, böylece
     bütün ayarlar tek ekranda listelenir.
     768px ve üstünde css/styles.css gövdeyi her zaman görünür yapar —
     masaüstü görünümü değişmez. */
  const [acikBolum, setAcikBolum] = useState('');
  const bolumAcKapa = id => setAcikBolum(acikBolum === id ? '' : id);

  /* Kart iskeleti: başlık düğmesi + katlanan gövde.
     ayar = { uyari:true (kırmızı çerçeve), ekSinif:'set-span-12', dolgu:'p-5' } */
  const SetKart = (id, baslik, ayar, ...icerik) => {
    const a = ayar || {};
    return /*#__PURE__*/React.createElement("div", {
      className: "set-card bg-[var(--card)] rounded-2xl shadow-sm border "
        + (a.dolgu || "p-4")
        + (a.uyari ? " border-[var(--pencil)]/25" : " border-[var(--border)]")
        + (a.ekSinif ? " " + a.ekSinif : "")
        + (acikBolum === id ? " is-open" : "")
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: () => bolumAcKapa(id),
      "aria-expanded": acikBolum === id ? "true" : "false",
      className: "set-head"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-sm font-bold serif" + (a.uyari ? " text-[var(--pencil)]" : "")
    }, baslik), /*#__PURE__*/React.createElement("span", {
      className: "set-caret"
    }, "\u25B8")), /*#__PURE__*/React.createElement("div", {
      className: "set-body space-y-2"
    }, ...icerik));
  };

  const [titleInput, setTitleInput] = useState(appTitle);
  const [subtitleInput, setSubtitleInput] = useState(subtitle);
  const [subtitle2Input, setSubtitle2Input] = useState(subtitle2);
  const [principalInput, setPrincipalInput] = useState(principal || '');
  const [newPwd, setNewPwd] = useState('');
  const [newPwd2, setNewPwd2] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [dateInput, setDateInput] = useState(schoolStartDate);

  /* Öğretmen aktivitesi: gün / hafta / ay penceresi ve şube listesi.
     Kurulum: supabase/supabase-ogretmen-aktivite.sql */
  const [aktiviteAcik, setAktiviteAcik] = useState(false);
  const [aktSifirla, setAktSifirla] = useState(0);   // 0 = normal, 1 = onay bekliyor
  const [aktSilmeBusy, setAktSilmeBusy] = useState(false);
  const [aktSilSube, setAktSilSube] = useState('');      // onay bekleyen şube
  const [aktSubeBusy, setAktSubeBusy] = useState('');    // silme işlemi süren şube
  const [aktifGun, setAktifGun] = useState(7);
  const [aktivite, setAktivite] = useState([]);
  const [aktiviteDurum, setAktiviteDurum] = useState('yukleniyor');

  const aktiviteYukle = useCallback(async (gun) => {
    setAktiviteDurum('yukleniyor');
    try {
      const { ok, rows } = await DB.teacherActivity(gun);
      setAktivite(rows);
      setAktiviteDurum(ok ? 'hazir' : 'kurulmadi');
    } catch (e) {
      setAktivite([]);
      setAktiviteDurum('kurulmadi');
    }
  }, []);

  // Veri yalnızca bölüm açıldığında çekilir; kapalıyken boşuna sorgu gitmez.
  useEffect(() => {
    if (aktiviteAcik) aktiviteYukle(aktifGun);
  }, [aktiviteAcik, aktifGun, aktiviteYukle]);

  /* Aktivite kayıtlarını siler. Geri alınamadığı için iki aşamalı onay
     istenir; ikinci dokunuşa kadar hiçbir şey silinmez. */
  const aktiviteSifirla = async () => {
    if (aktSifirla === 0) { setAktSifirla(1); return; }
    setAktSilmeBusy(true);
    try {
      const sonuc = await DB.clearTeacherActivity();
      if (sonuc.ok) {
        showToast(sonuc.deleted > 0
          ? `${sonuc.deleted} aktivite kaydı silindi.`
          : 'Silinecek aktivite kaydı yoktu.', 'success');
        await aktiviteYukle(aktifGun);
      } else {
        // Gerçek sebebi göster; "silinemedi" tek başına sorunu bulmayı zorlaştırıyor.
        showToast(sonuc.error || 'Aktivite kayıtları silinemedi.', 'error');
      }
    } catch (e) {
      showToast((e && e.message) ? `Silinemedi: ${e.message}` : 'Aktivite kayıtları silinemedi.', 'error');
    } finally {
      setAktSilmeBusy(false);
      setAktSifirla(0);
    }
  };

  /* Tek bir şubenin kayıtlarını siler. İlk dokunuş onay ister, ikinci siler. */
  const subeAktivitesiSil = async (className) => {
    if (aktSilSube !== className) { setAktSilSube(className); return; }
    setAktSubeBusy(className);
    try {
      const sonuc = await DB.clearTeacherActivityClass(className);
      if (sonuc.ok) {
        showToast(sonuc.deleted > 0
          ? `${className} şubesinin ${sonuc.deleted} kaydı silindi.`
          : `${className} şubesinde silinecek kayıt yoktu.`, 'success');
        await aktiviteYukle(aktifGun);
      } else {
        showToast(sonuc.error || 'Kayıtlar silinemedi.', 'error');
      }
    } catch (e) {
      showToast((e && e.message) ? `Silinemedi: ${e.message}` : 'Kayıtlar silinemedi.', 'error');
    } finally {
      setAktSubeBusy('');
      setAktSilSube('');
    }
  };

  /* "2 saat 15 dk" / "40 dk" biçiminde okunur süre */
  const sureMetni = (dakika) => {
    const d = Math.max(0, Number(dakika) || 0);
    if (d < 60) return d + ' dk';
    const saat = Math.floor(d / 60);
    const kalan = d % 60;
    return kalan ? `${saat} sa ${kalan} dk` : `${saat} sa`;
  };

  /* "3 dakika önce" / "dün 14:20" / "12.09.2026 09:15" */
  const zamanMetni = (iso) => {
    if (!iso) return 'Hiç girmedi';
    const t = new Date(iso);
    if (isNaN(t)) return '—';
    const fark = Math.floor((Date.now() - t.getTime()) / 60000);
    if (fark < 1) return 'Şu an içeride';
    if (fark < 60) return fark + ' dk önce';
    if (fark < 24 * 60) return Math.floor(fark / 60) + ' saat önce';
    if (fark < 48 * 60) return 'Dün ' + t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    return t.toLocaleDateString('tr-TR') + ' ' +
           t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };
  const [logoInput, setLogoInput] = useState(logo);
  const [resetLevel, setResetLevel] = useState(0);
  const [pendingImportData, setPendingImportData] = useState(null);
  
  // Öğretmen Erişim Kodları State'leri
  const [teacherCodes, setTeacherCodes] = useState([]);
  const [codesLoading, setCodesLoading] = useState(false);
  const [editingCode, setEditingCode] = useState(null); // elle kod yazılan şube adı
  const [codeInput, setCodeInput] = useState('');
  const [codeSaving, setCodeSaving] = useState(false);

  const importFileRef = useRef(null);
  const logoFileRef = useRef(null);

  useEffect(() => setTitleInput(appTitle), [appTitle]);
  useEffect(() => setSubtitleInput(subtitle), [subtitle]);
  useEffect(() => setSubtitle2Input(subtitle2), [subtitle2]);
  useEffect(() => setPrincipalInput(principal || ''), [principal]);
  useEffect(() => setDateInput(schoolStartDate), [schoolStartDate]);
  useEffect(() => setLogoInput(logo), [logo]);

  const handleTitleSave = () => {
    if (!titleInput.trim()) return showToast('Başlık boş olamaz!', 'error');
    setAppTitle(titleInput);
    setSubtitle(subtitleInput);
    setSubtitle2(subtitle2Input);
    onSaveSettings({
      appTitle: titleInput,
      subtitle: subtitleInput,
      subtitle2: subtitle2Input
    });
    showToast('Uygulama başlığı güncellendi.', 'success');
  };

  const handlePrincipalSave = () => {
    setPrincipal(principalInput.trim());
    onSaveSettings({ principal: principalInput.trim() });
    showToast('Okul müdürü adı kaydedildi.', 'success');
  };

  /* ---------------------------------------------------------------------
     LOGO SIKIŞTIRMA
     Eskiden seçilen dosya hiç küçültülmeden, olduğu gibi veritabanına
     yazılıyordu. Yüklenen 4 MB'lık bir görsel base64'e çevrilince 5,6 MB'lık
     bir satır oluşturmuş ve aylık veri çıkışının tamamına yakınını tek başına
     üretmişti. Artık en uzun kenar 320 piksele indiriliyor.

     Önce PNG denenir (saydam arka planlı logolar bozulmasın); sonuç 200 KB'ı
     aşarsa — ki bu, seçilenin logo değil fotoğraf olduğu anlamına gelir —
     JPEG'e düşülür. Her iki durumda da sonuç birkaç on kilobayt olur.
     --------------------------------------------------------------------- */
  const EN_UZUN_KENAR = 320;
  const PNG_SINIRI = 200 * 1024;

  const logoKucult = file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = evt => {
      const img = new Image();
      img.onload = () => {
        let { width: g, height: y } = img;
        const oran = Math.min(1, EN_UZUN_KENAR / Math.max(g, y));
        g = Math.max(1, Math.round(g * oran));
        y = Math.max(1, Math.round(y * oran));

        const canvas = document.createElement('canvas');
        canvas.width = g;
        canvas.height = y;
        const ctx = canvas.getContext('2d');
        /* Saydamlık korunur: arka plan doldurulmaz. */
        ctx.drawImage(img, 0, 0, g, y);

        const png = canvas.toDataURL('image/png');
        if (png.length <= PNG_SINIRI) { resolve(png); return; }
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Görsel okunamadı'));
      img.src = evt.target.result;
    };
    reader.onerror = () => reject(new Error('Dosya okunamadı'));
    reader.readAsDataURL(file);
  });

  const handleLogoUpload = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const base64Str = await logoKucult(file);
      setLogoInput(base64Str);
      setLogo(base64Str);
      onSaveSettings({ logo: base64Str });
      showToast('Kurum logosu güncellendi (' + Math.round(base64Str.length / 1024) + ' KB).', 'success');
    } catch (err) {
      console.error(err);
      showToast('Logo okunurken hata oluştu.', 'error');
    } finally {
      if (logoFileRef.current) logoFileRef.current.value = '';
    }
  };

  const handleLogoRemove = () => {
    setLogoInput('');
    setLogo('');
    onSaveSettings({ logo: '' });
    showToast('Kurum logosu kaldırıldı.', 'success');
  };

  const handlePwdSave = async () => {
    if (newPwd.length < 6) return showToast('Yeni şifre en az 6 karakter olmalı.', 'error');
    if (newPwd !== newPwd2) return showToast('Yeni şifreler birbiriyle uyuşmuyor.', 'error');
    setPwdBusy(true);
    try {
      const { error } = await DB.updatePassword(newPwd);
      if (error) {
        showToast('Şifre güncellenemedi: ' + (error.message || 'bilinmeyen hata'), 'error');
      } else {
        setNewPwd('');
        setNewPwd2('');
        showToast('Hesap şifreniz güncellendi.', 'success');
      }
    } catch (e) {
      console.error(e);
      showToast('Şifre güncellenirken hata oluştu.', 'error');
    } finally {
      setPwdBusy(false);
    }
  };

  const handleDateSave = () => {
    setSchoolStartDate(dateInput);
    onSaveSettings({
      schoolStartDate: dateInput
    });
    showToast(dateInput ? 'Okula başlama tarihi güncellendi.' : 'Okula başlama tarihi temizlendi, yaşlar bugüne göre hesaplanacak.', 'success');
  };

  /* ------------------- ÖĞRETMEN ERİŞİM KODLARI İŞLEMLERİ ------------------- */
  const handleLoadCodes = async () => {
    setCodesLoading(true);
    try {
      const data = await DB.getTeacherCodes();
      setTeacherCodes(data);
      if (!data.length) {
        showToast('Henüz şubesi atanmış öğrenci bulunamadı.', 'info');
      } else {
        showToast('Şube kodları listelendi.', 'success');
      }
    } catch (e) {
      console.error(e);
      showToast('Kodlar alınamadı: ' + (e.message || ''), 'error');
    } finally {
      setCodesLoading(false);
    }
  };

  const handleCopyCodeMessage = (row) => {
    /* Mobil hatlar vercel.app'i, okul ağı github.io'yu açmayabiliyor; bu yüzden
       mesaja iki adres de yazılır. İkisi aynı veritabanını kullanır. */
    const msg = `Sınıf Listeniz (telefon / mobil internet): https://alaturka83.github.io/kayit/ogretmen.html\n` +
      `Açılmazsa (okul interneti): https://birinci-sinif.vercel.app/ogretmen.html\n` +
      `Şube: ${row.class_name}\nSınıf Kodu: ${row.code}`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(msg).then(() => {
        showToast(`${row.class_name} şubesi erişim mesajı kopyalandı!`, 'success');
      }).catch(() => {
        showToast('Kopyalama başarısız oldu, kodu elle kopyalayınız.', 'error');
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = msg;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(`${row.class_name} şubesi erişim mesajı kopyalandı!`, 'success');
    }
  };

  const handleRenewCode = async (className) => {
    if (!window.confirm(`${className} şubesinin kodu yenilenecektir. Eski kod iptal edilecektir. Onaylıyor musunuz?`)) return;
    try {
      const newCode = await DB.renewTeacherCode(className);
      setTeacherCodes(prev => prev.map(item => item.class_name === className ? { ...item, code: newCode, is_new: true } : item));
      showToast(`${className} için yeni kod oluşturuldu: ${newCode}`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Kod yenilenemedi.', 'error');
    }
  };

  const handleStartEditCode = row => {
    setEditingCode(row.class_name);
    setCodeInput(row.code || '');
  };

  const handleCancelEditCode = () => {
    setEditingCode(null);
    setCodeInput('');
  };

  const handleSaveManualCode = async className => {
    const val = (codeInput || '').trim();
    if (val.length < 4) return showToast('Kod en az 4 karakter olmalı.', 'error');
    if (/\s/.test(val)) return showToast('Kod boşluk içeremez.', 'error');
    const clash = teacherCodes.find(c => c.class_name !== className && (c.code || '').toLocaleLowerCase('tr') === val.toLocaleLowerCase('tr'));
    if (clash) return showToast(`Bu kod ${clash.class_name} şubesinde kullanılıyor.`, 'error');
    setCodeSaving(true);
    try {
      // storage.js güncellenmemiş ya da tarayıcı eski sürümü önbellekten
      // yüklemişse doğrudan RPC'ye düşer; böylece bu dosya tek başına çalışır.
      const saved = typeof DB.setTeacherCode === 'function'
        ? await DB.setTeacherCode(className, val)
        : await (async () => {
            const sb = typeof DB.client === 'function' ? DB.client() : null;
            if (!sb) throw new Error('Bulut bağlantısı bulunamadı.');
            const { data, error } = await sb.rpc('admin_set_class_code', {
              p_class_name: className,
              p_code: val
            });
            if (error) throw error;
            return data;
          })();
      const finalCode = saved || val;
      setTeacherCodes(prev => prev.map(item => item.class_name === className ? { ...item, code: finalCode, is_new: true } : item));
      setEditingCode(null);
      setCodeInput('');
      showToast(`${className} şubesinin kodu ${finalCode} olarak kaydedildi.`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Kod kaydedilemedi: ' + (e.message || 'bilinmeyen hata'), 'error');
    } finally {
      setCodeSaving(false);
    }
  };

  const handleResetExecute = () => {
    onResetAll();
    setResetLevel(0);
  };

  const handleExportData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      students,
      deferred,
      transferred,
      settings: {
        appTitle,
        schoolStartDate,
        subtitle,
        subtitle2,
        principal,
        logo
      }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ilkokul-kayit-yedek-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Veriler .json olarak dışa aktarıldı.', 'success');
  };

  const handleFileSelected = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = evt => {
      try {
        const parsed = JSON.parse(evt.target.result);
        /* Kaba biçim denetimi: bu uygulamanın yedeği mi, yoksa rastgele bir
           .json mı? En az bir kayıt dizisi bulunmalı. */
        const uygun = parsed && typeof parsed === 'object' &&
          (Array.isArray(parsed.students) || Array.isArray(parsed.deferred) || Array.isArray(parsed.transferred));
        if (!uygun) {
          showToast('Bu dosya bir kayıt sistemi yedeği değil. Doğru .json dosyasını seçin.', 'error');
        } else {
          setPendingImportData(parsed);
        }
      } catch (err) {
        showToast('Dosya okunamadı. Geçerli bir yedek (.json) dosyası seçin.', 'error');
      }
      if (importFileRef.current) importFileRef.current.value = '';
    };
    reader.readAsText(file);
  };

  /* mode: 'merge' = eksikleri ekle (güvenli) | 'replace' = üzerine yaz */
  const handleConfirmImport = mode => {
    if (pendingImportData) onImportData(pendingImportData, mode);
    setPendingImportData(null);
  };

  return /*#__PURE__*/React.createElement("div", {
    className: "anim-in settings-view set-grid"
  }, /*#__PURE__*/React.createElement(ImportChoiceModal, {
    isOpen: !!pendingImportData,
    data: pendingImportData,
    mevcutSayi: (students || []).length + (deferred || []).length + (transferred || []).length,
    onMerge: () => handleConfirmImport('merge'),
    onReplace: () => handleConfirmImport('replace'),
    onCancel: () => setPendingImportData(null)
  }), /*#__PURE__*/React.createElement("div", {
    className: "set-hero set-span-12 bg-[var(--board)] px-5 py-3 rounded-2xl shadow-sm text-white flex items-center gap-3"
  }, /*#__PURE__*/React.createElement("div", {
    className: "p-2 bg-white/10 rounded-xl"
  }, /*#__PURE__*/React.createElement(Icons.Settings, null)), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-0"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-lg font-bold serif leading-tight"
  }, "Sistem Ayarları"), /*#__PURE__*/React.createElement("p", {
    className: "text-white/60 text-xs leading-tight"
  }, "Uygulama başlığı, kurum logosu, öğretmen erişim kodları ve güvenlik ayarları.")),
  /* Kısayol oluşturma tek bir düğme; açıklaması aracın kendi penceresinde. */
  /*#__PURE__*/React.createElement("button", {
    type: "button",
    title: "Tarayıcıya girmeden, telefon ana ekranından veya bilgisayar masaüstünden açılan bir kısayol oluşturur.",
    onClick: () => {
      if (window.KayitKurulumu && typeof window.KayitKurulumu.ac === 'function') {
        window.KayitKurulumu.ac();
      } else {
        showToast('Kurulum aracı yüklenemedi, sayfayı yenileyip tekrar deneyin.', 'error');
      }
    },
    className: "flex-none whitespace-nowrap px-4 py-2 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-lg transition-colors"
  }, "\uD83D\uDCF2 Kısayol Ekle")), /*#__PURE__*/React.createElement("div", {
    className: "set-span-4 bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-4 space-y-2 activity-card"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: function () { setAktiviteAcik(!aktiviteAcik); },
    className: "activity-toggle" + (aktiviteAcik ? " is-open" : ""),
    "aria-expanded": aktiviteAcik ? "true" : "false"
  }, /*#__PURE__*/React.createElement("span", {
    className: "activity-toggle-title"
  }, "\uD83D\uDCCA \u00D6\u011Fretmen Aktivitesi"), /*#__PURE__*/React.createElement("span", {
    className: "activity-caret"
  }, aktiviteAcik ? "\u25BE" : "\u25B8")),

  aktiviteAcik && /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)] leading-tight"
  }, "S\u0131n\u0131f \u00F6\u011Fretmenlerinin \u00F6\u011Fretmen panelini en son ne zaman a\u00E7t\u0131\u011F\u0131 ve panelin ekranda a\u00E7\u0131k kald\u0131\u011F\u0131 toplam s\u00FCre. S\u00FCre, panelin \u00F6n planda oldu\u011Fu s\u00FCredir; \u00F6\u011Fretmenin ekrana bak\u0131p bakmad\u0131\u011F\u0131n\u0131 \u00F6l\u00E7mez."),

  aktiviteAcik && /*#__PURE__*/React.createElement("div", {
    className: "activity-tabs"
  }, [{ g: 1, ad: "Bug\u00FCn" }, { g: 7, ad: "Bu Hafta" }, { g: 30, ad: "Bu Ay" }].map(function (t) {
    return /*#__PURE__*/React.createElement("button", {
      key: t.g,
      type: "button",
      onClick: function () { setAktifGun(t.g); },
      className: "activity-tab" + (aktifGun === t.g ? " is-on" : "")
    }, t.ad);
  }), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: function () { aktiviteYukle(aktifGun); },
    className: "activity-refresh",
    title: "Yenile"
  }, "\u21BB")),

  aktiviteAcik && (aktiviteDurum === "kurulmadi"
    ? /*#__PURE__*/React.createElement("p", {
        className: "activity-empty"
      }, "Aktivite kayd\u0131 hen\u00FCz kurulmam\u0131\u015F. Supabase panelinde ",
        /*#__PURE__*/React.createElement("b", null, "supabase-ogretmen-aktivite.sql"),
        " dosyas\u0131n\u0131 \u00E7al\u0131\u015Ft\u0131r\u0131n.")
    : aktiviteDurum === "yukleniyor"
    ? /*#__PURE__*/React.createElement("p", { className: "activity-empty" }, "Y\u00FCkleniyor\u2026")
    : aktivite.length === 0
    ? /*#__PURE__*/React.createElement("p", { className: "activity-empty" },
        "Bu d\u00F6nemde hi\u00E7bir \u00F6\u011Fretmen panele girmemi\u015F.")
    : /*#__PURE__*/React.createElement("div", { className: "activity-list" },
        aktivite.map(function (r) {
          return /*#__PURE__*/React.createElement("div", {
            key: r.class_name,
            className: "activity-row"
          }, /*#__PURE__*/React.createElement("div", { className: "activity-main" },
              /*#__PURE__*/React.createElement("div", { className: "activity-top" },
                /*#__PURE__*/React.createElement("span", { className: "activity-class" }, r.class_name),
                /*#__PURE__*/React.createElement("span", { className: "activity-teacher" },
                  Helpers.classTeacherOf(students, r.class_name) || r.teacher_name || "\u00F6\u011Fretmen girilmedi")),
              /*#__PURE__*/React.createElement("div", { className: "activity-sub" },
                zamanMetni(r.last_seen), " \u00B7 ", r.session_count, " giri\u015F")),
            /*#__PURE__*/React.createElement("div", { className: "activity-time" },
              sureMetni(r.total_minutes)),
            /*#__PURE__*/React.createElement("div", { className: "activity-row-actions" },
              /*#__PURE__*/React.createElement("button", {
                type: "button",
                onClick: function () { subeAktivitesiSil(r.class_name); },
                disabled: aktSubeBusy === r.class_name,
                title: r.class_name + " şubesinin aktivite kayıtlarını sil",
                "aria-label": r.class_name + " şubesinin aktivite kayıtlarını sil",
                className: "activity-row-del" + (aktSilSube === r.class_name ? " is-confirm" : "")
              }, aktSubeBusy === r.class_name
                  ? "Siliniyor\u2026"
                  : aktSilSube === r.class_name ? "Emin misiniz?" : "\u2715"),
              aktSilSube === r.class_name && aktSubeBusy !== r.class_name
                && /*#__PURE__*/React.createElement("button", {
                     type: "button",
                     onClick: function () { setAktSilSube(''); },
                     className: "activity-row-cancel"
                   }, "Vazge\u00E7")));
        }))),

  aktiviteAcik && aktiviteDurum === "hazir" && /*#__PURE__*/React.createElement("div", {
    className: "activity-foot-row"
  }, /*#__PURE__*/React.createElement("span", {
    className: "activity-foot"
  }, aktivite.length > 0
      ? "Toplam " + aktivite.reduce(function (a, r) { return a + (Number(r.total_minutes) || 0); }, 0)
        + " dakika \u00B7 " + aktivite.length + " \u015Fube"
      : ""),
  /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: aktiviteSifirla,
    disabled: aktSilmeBusy,
    className: "activity-reset" + (aktSifirla === 1 ? " is-confirm" : "")
  }, aktSilmeBusy
      ? "Siliniyor\u2026"
      : aktSifirla === 1
        ? "Emin misiniz? Dokunun"
        : "Kay\u0131tlar\u0131 s\u0131f\u0131rla"),
  aktSifirla === 1 && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: function () { setAktSifirla(0); },
    className: "activity-reset-cancel"
  }, "Vazge\u00E7"))), /*#__PURE__*/React.createElement("div", {
    className: "set-span-8 grid grid-cols-1 md:grid-cols-2 gap-4"
  }, /*#__PURE__*/SetKart("baslik", "Uygulama Başlığı", null, /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: titleInput,
    onChange: e => setTitleInput(e.target.value),
    className: "w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all font-semibold"
  }), /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: subtitleInput,
    onChange: e => setSubtitleInput(e.target.value),
    placeholder: "Alt başlık — örn: 2026-2027 Eğitim Öğretim Yılı",
    className: "w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all font-semibold"
  }), /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: subtitle2Input,
    onChange: e => setSubtitle2Input(e.target.value),
    placeholder: "İkinci alt başlık — örn: Kesin Kayıt Dönemi",
    className: "w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all font-semibold"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex justify-end pt-1"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleTitleSave,
    className: "px-5 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors"
  }, "Kaydet"))), /*#__PURE__*/SetKart("logo", "Kurum Logosu", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)] leading-tight"
  }, "Giriş ekranında ve sol menüde görünecek logo (Şeffaf PNG önerilir)."), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-3 pt-1"
  }, logoInput ? /*#__PURE__*/React.createElement("div", {
    className: "w-12 h-12 bg-[var(--paper)] border border-[var(--border)] rounded-xl flex items-center justify-center p-1 shrink-0"
  }, /*#__PURE__*/React.createElement("img", {
    src: logoInput,
    alt: "Logo Önizleme",
    className: "w-full h-full object-contain"
  })) : /*#__PURE__*/React.createElement("div", {
    className: "w-12 h-12 bg-[var(--paper)] border border-[var(--border)] rounded-xl flex items-center justify-center text-xs font-bold text-[var(--ink-soft)] shrink-0"
  }, "Logo Yok"), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 flex-1"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => logoFileRef.current?.click(),
    className: "px-4 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors"
  }, "Logo Yükle"), logoInput && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleLogoRemove,
    className: "px-4 py-2 bg-red-50 text-[var(--pencil-dark)] border border-[var(--pencil)]/30 text-xs font-bold rounded-lg hover:bg-red-100 transition-colors"
  }, "Kaldır"), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: "image/*",
    ref: logoFileRef,
    onChange: handleLogoUpload,
    className: "hidden"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "pt-2 mt-1 border-t border-[var(--border)] space-y-2"
  }, /*#__PURE__*/React.createElement("label", {
    className: "block text-[11px] font-bold text-[var(--ink-soft)] uppercase"
  }, "Okul Müdürü"), /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: principalInput,
    onChange: e => setPrincipalInput(e.target.value),
    placeholder: "Ad Soyad — sınıf listelerinde imza altına basılır",
    className: "w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all font-semibold"
  }), /*#__PURE__*/React.createElement("div", {
    className: "flex justify-end"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handlePrincipalSave,
    className: "px-5 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors"
  }, "Kaydet")))), /*#__PURE__*/SetKart("tarih", "Okula Başlama Tarihi", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)] leading-tight"
  }, "Yaş hesaplamaları bu tarihe göre yapılır. Boş bırakılırsa bugün kullanılır."), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    type: "date",
    value: dateInput,
    onChange: e => setDateInput(e.target.value),
    className: "flex-1 px-3 py-2 text-sm rounded-lg border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all font-semibold"
  }), dateInput && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setDateInput(''),
    className: "px-3 py-2 text-[var(--ink-soft)] text-xs font-bold rounded-lg hover:bg-[var(--paper)] transition-colors"
  }, "Temizle")), /*#__PURE__*/React.createElement("div", {
    className: "flex justify-end pt-1"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleDateSave,
    className: "px-5 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors"
  }, "Kaydet"))), /*#__PURE__*/SetKart("sifre", "Hesap Şifresini Değiştir", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)] leading-tight"
  }, "Giriş yaptığınız Supabase hesabının şifresini günceller (en az 6 karakter)."), /*#__PURE__*/React.createElement("div", {
    className: "settings-pwd-grid grid grid-cols-2 gap-2"
  }, /*#__PURE__*/React.createElement("input", {
    type: "password",
    placeholder: "Yeni Şifre",
    value: newPwd,
    onChange: e => setNewPwd(e.target.value),
    autoComplete: "new-password",
    className: "w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all"
  }), /*#__PURE__*/React.createElement("input", {
    type: "password",
    placeholder: "Yeni Şifre (Tekrar)",
    value: newPwd2,
    onChange: e => setNewPwd2(e.target.value),
    autoComplete: "new-password",
    className: "w-full px-3 py-2 text-sm rounded-lg border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all"
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex justify-end pt-1"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handlePwdSave,
    disabled: pwdBusy,
    className: "px-5 py-2 bg-[var(--pencil)] text-white text-xs font-bold rounded-lg hover:bg-[var(--pencil-dark)] transition-colors shadow-md disabled:opacity-50"
  }, pwdBusy ? 'Güncelleniyor...' : 'Şifreyi Güncelle'))),

  /*#__PURE__*/SetKart("yedek", "Verileri Yedekle (.json)", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)] leading-tight"
  }, "Tüm kayıtları ve ayarları yerel bir .json dosyasına yedekleyin veya bir yedeği buluta geri yükleyin. İçe aktarırken dosyanın içeriği önce özet olarak gösterilir; \"birleştir\" seçeneği mevcut kayıtlara dokunmadan yalnızca eksikleri ekler."), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 pt-1"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleExportData,
    className: "flex items-center gap-1.5 px-4 py-2 bg-[var(--ok-bg)] text-[var(--ok)] text-xs font-bold rounded-lg hover:brightness-95 transition-all"
  }, /*#__PURE__*/React.createElement(Icons.Download, null), " Dışa Aktar"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => importFileRef.current?.click(),
    className: "flex items-center gap-1.5 px-4 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors"
  }, /*#__PURE__*/React.createElement(Icons.Upload, null), " İçe Aktar"), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: ".json,application/json",
    ref: importFileRef,
    onChange: handleFileSelected,
    className: "hidden"
  }))),

  SetKart("tehlike", "\u26A0\uFE0F Tehlikeli İşlemler", { uyari: true }, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)] leading-tight"
  }, "Buluttaki tüm kayıtları ve iptal geçmişini kalıcı olarak siler. Silmeden hemen önce mevcut verinin yedeği bilgisayarınıza otomatik iner."), /*#__PURE__*/React.createElement("div", {
    className: "flex justify-end"
  }, resetLevel === 0 && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setResetLevel(1),
    className: "px-5 py-2 bg-red-50 text-[var(--pencil-dark)] text-xs font-bold rounded-lg hover:bg-red-100 border border-[var(--pencil)]/30 transition-colors"
  }, "Tüm Verileri Sıfırla"), resetLevel === 1 && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setResetLevel(2),
    className: "px-5 py-2 bg-[var(--gold)] text-white text-xs font-bold rounded-lg hover:brightness-95 transition-colors shadow-lg"
  }, "Emin misiniz? Onay (1/2)"), resetLevel === 2 && /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 items-center"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-[var(--pencil)] font-bold mr-1"
  }, "Son Onay:"), /*#__PURE__*/React.createElement("button", {
    onClick: () => setResetLevel(0),
    className: "px-4 py-2 bg-[var(--paper)] text-xs font-bold rounded-lg hover:bg-[var(--gold-soft)] transition-colors"
  }, "Vazgeç"), /*#__PURE__*/React.createElement("button", {
    onClick: handleResetExecute,
    className: "px-4 py-2 bg-[var(--pencil)] text-white text-xs font-bold rounded-lg hover:bg-[var(--pencil-dark)] shadow-lg transition-colors"
  }, "Kalıcı Olarak Sil"))))),

  /* ------------------ ÖĞRETMEN ERİŞİM KODLARI KARTI ------------------ */
  SetKart("kodlar", "🧑‍🏫 Öğretmen Erişim Kodları",
    { ekSinif: "set-span-12", dolgu: "p-5" }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col md:flex-row md:items-center justify-between gap-2"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)]"
  }, "Sınıf öğretmenleri, kendilerine verilen kodla ", /*#__PURE__*/React.createElement("b", null, "ogretmen.html"), " sayfasından yalnızca kendi şubelerinin listesini görürler. Kodu sistem üretebilir (", /*#__PURE__*/React.createElement("b", null, "Kodu Yenile"), ") ya da kendiniz yazabilirsiniz (", /*#__PURE__*/React.createElement("b", null, "Elle Yaz"), ")."), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleLoadCodes,
    disabled: codesLoading,
    className: "px-4 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors shadow-sm whitespace-nowrap"
  }, codesLoading ? "Yükleniyor…" : "🔑 Kodları Göster / Tazele")), teacherCodes.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "overflow-x-auto scrollbar-thin"
  }, /*#__PURE__*/React.createElement("table", {
    className: "w-full text-left text-xs border-collapse"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "bg-[var(--paper)] text-[var(--ink)] font-bold border-b border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    className: "p-2.5"
  }, "Şube"), /*#__PURE__*/React.createElement("th", {
    className: "p-2.5"
  }, "Sınıf Öğretmeni"), /*#__PURE__*/React.createElement("th", {
    className: "p-2.5 text-center"
  }, "Mevcut"), /*#__PURE__*/React.createElement("th", {
    className: "p-2.5"
  }, "Erişim Kodu"), /*#__PURE__*/React.createElement("th", {
    className: "p-2.5 text-right"
  }, "İşlemler"))), /*#__PURE__*/React.createElement("tbody", {
    className: "divide-y divide-[var(--border)]"
  }, teacherCodes.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.class_name,
    className: "hover:bg-[var(--paper)]/50 transition-colors"
  }, /*#__PURE__*/React.createElement("td", {
    className: "p-2.5 font-bold text-[var(--board)]"
  }, r.class_name), /*#__PURE__*/React.createElement("td", {
    className: "p-2.5 font-semibold text-[var(--ink-soft)]"
  }, Helpers.classTeacherOf(students, r.class_name) || r.class_teacher || "—"), /*#__PURE__*/React.createElement("td", {
    className: "p-2.5 text-center font-bold"
  }, r.student_count), /*#__PURE__*/React.createElement("td", {
    className: "p-2.5 font-mono font-black text-sm tracking-wider text-[var(--pencil)]"
  }, editingCode === r.class_name ? /*#__PURE__*/React.createElement("input", {
    type: "text",
    value: codeInput,
    autoFocus: true,
    spellCheck: false,
    autoComplete: "off",
    maxLength: 32,
    placeholder: "ör. kelebek27",
    onChange: e => setCodeInput(e.target.value),
    onKeyDown: e => {
      if (e.key === 'Enter') handleSaveManualCode(r.class_name);
      if (e.key === 'Escape') handleCancelEditCode();
    },
    className: "code-manual-input"
  }) : r.code), /*#__PURE__*/React.createElement("td", {
    className: "p-2.5 text-right whitespace-nowrap"
  }, editingCode === r.class_name ? /*#__PURE__*/React.createElement("div", {
    className: "inline-flex items-center justify-end gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => handleSaveManualCode(r.class_name),
    disabled: codeSaving,
    className: "px-3 py-1.5 bg-[var(--board)] text-white rounded-lg font-bold hover:bg-[var(--board-soft)] transition-all text-[11px] disabled:opacity-50"
  }, codeSaving ? "Kaydediliyor…" : "Kaydet"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleCancelEditCode,
    disabled: codeSaving,
    className: "px-3 py-1.5 bg-[var(--paper)] text-[var(--ink-soft)] border border-[var(--border)] rounded-lg font-bold hover:bg-[var(--gold-soft)] transition-all text-[11px] disabled:opacity-50"
  }, "Vazgeç")) : /*#__PURE__*/React.createElement("div", {
    className: "inline-flex items-center justify-end gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => handleCopyCodeMessage(r),
    className: "px-3 py-1.5 bg-[var(--ok-bg)] text-[var(--ok)] rounded-lg font-bold hover:brightness-95 transition-all text-[11px]"
  }, "Mesajı Kopyala"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => handleStartEditCode(r),
    className: "px-3 py-1.5 bg-[var(--paper)] text-[var(--board)] border border-[var(--board)]/30 rounded-lg font-bold hover:bg-[var(--gold-soft)] transition-all text-[11px]"
  }, "Elle Yaz"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => handleRenewCode(r.class_name),
    className: "px-3 py-1.5 bg-red-50 text-[var(--pencil-dark)] border border-red-200 rounded-lg font-bold hover:bg-red-100 transition-all text-[11px]"
  }, "Kodu Yenile"))))))))));
};