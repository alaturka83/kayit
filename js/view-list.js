/* =========================================================================
   MODULE: ÖĞRENCİ LİSTESİ (arama, excel/PDF çıktı)
   ========================================================================= */

/* Resim durumu: ilerleme çubuğu + resimli/resimsiz detay listesi (yönetici listesi ve istatistik ekranı ortak kullanır) */
const PhotoStatBar = ({ withPhoto, total }) => {
  const pct = total > 0 ? Math.round(withPhoto / total * 100) : 0;
  return React.createElement('div', { className: 'photo-bar-wrap' },
    React.createElement('div', { className: 'photo-bar', title: '%' + pct + ' resimli' },
      React.createElement('i', { style: { width: pct + '%' } })),
    React.createElement('span', { className: 'photo-bar-pct' }, '%' + pct));
};
const photoDetailConfig = (students, mode) => {
  const has = mode === 'var';
  const rows = students.filter(s => !!s.photoPath === has)
    .sort((a, b) => String(a.fullName || '').localeCompare(String(b.fullName || ''), 'tr', { sensitivity: 'base' }));
  return {
    title: has ? 'Resmi Olan Öğrenciler' : 'Resmi Olmayan Öğrenciler',
    subtitle: has ? 'Resmi yüklenmiş öğrenciler.' : 'Henüz resmi yüklenmemiş öğrenciler.',
    fileName: has ? 'Resmi_Olanlar.xlsx' : 'Resmi_Olmayanlar.xlsx',
    sheet: has ? 'Resmi_Olanlar' : 'Resmi_Olmayanlar',
    columns: [
      { label: 'Sıra No', width: 8, value: (s, i) => i + 1 },
      { label: 'Okul No', width: 10, value: s => s.studentNo || '-' },
      { label: 'Adı Soyadı', width: 30, align: 'left', value: s => s.fullName },
      { label: 'Şube', width: 10, value: s => s.className || '-' },
      { label: 'Cinsiyet', width: 10, value: s => s.gender || '-' }
    ],
    rows
  };
};

/* İstatistik kartlarına çift tıklanınca açılan detay penceresi.
   Verileri tablo olarak gösterir; başlıktaki düğme ile Excel'e aktarılır. */
const StatDetailModal = ({
  isOpen,
  title,
  subtitle,
  columns,
  rows,
  onExport,
  onClose
}) => {
  if (!isOpen) return null;
  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "modal-overlay fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-sheet modal-sheet-tall bg-[var(--card)] rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-full overflow-hidden anim-in"
  }, /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--board)] text-white flex justify-between items-center shrink-0 gap-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold serif"
  }, title), /*#__PURE__*/React.createElement("p", {
    className: "text-white/60 text-xs mt-1"
  }, subtitle)), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 shrink-0"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onExport,
    disabled: rows.length === 0,
    className: "flex items-center gap-2 px-4 py-2 bg-[var(--ok-bg)] text-[var(--ok)] font-bold text-sm rounded-xl hover:brightness-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
  }, /*#__PURE__*/React.createElement(Icons.Download, null), " Excele Aktar"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "text-white/60 hover:text-white transition-colors p-1"
  }, /*#__PURE__*/React.createElement(Icons.X, null)))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 overflow-auto p-5 bg-white scrollbar-thin"
  }, rows.length === 0 ? /*#__PURE__*/React.createElement("p", {
    className: "text-center py-12 text-[var(--ink-soft)] font-medium"
  }, "Bu kategoride öğrenci bulunmuyor.") : /*#__PURE__*/React.createElement("table", {
    className: "tbl-cards tbl-cards-noact w-full text-sm text-left whitespace-nowrap"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "bg-[var(--paper)] text-[var(--ink)] font-bold border-b border-[var(--border)] sticky top-0"
  }, /*#__PURE__*/React.createElement("tr", null, columns.map((col, i) => /*#__PURE__*/React.createElement("th", {
    key: i,
    className: `px-4 py-3 ${col.align === 'left' ? 'text-left' : 'text-center'}`
  }, col.label)))), /*#__PURE__*/React.createElement("tbody", {
    className: "divide-y divide-[var(--border)]"
  }, rows.map((row, idx) => /*#__PURE__*/React.createElement("tr", {
    key: row.id || idx,
    className: "hover:bg-[var(--paper)]/60 transition-colors"
  }, columns.map((col, ci) => /*#__PURE__*/React.createElement("td", {
    key: ci,
    "data-label": col.label,
    className: `px-4 py-2.5 ${ci === 0 ? 'text-[var(--ink-soft)] font-bold text-center' : col.align === 'left' ? 'font-bold' : 'text-center'}`
  }, col.value(row, idx)))))))), /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-3 bg-[var(--paper)] border-t border-[var(--border)] flex justify-between items-center shrink-0"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-bold text-[var(--ink-soft)]"
  }, "Toplam ", rows.length, " kayıt"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "px-5 py-2 rounded-xl font-bold text-sm hover:bg-[var(--gold-soft)] transition-colors"
  }, "Kapat")))), document.body);
};

const StudentListView = ({
  students,
  onDefer,
  onTransfer,
  onEditRequest,
  onPhotosChanged,
  onChronicAbsent,
  showToast,
  referenceDate
}) => {
  const [search, setSearch] = useState('');
  const [sdModal, setSdModal] = useState(null);   // sürekli devamsız penceresi
  /* ---- Öğrenci resimleri (bkz. js/view-photos.js) ---- */
  const [photoUrls, setPhotoUrls] = useState({});        // yol -> süreli bağlantı
  const [bulkFiles, setBulkFiles] = useState(null);      // klasörden seçilen dosyalar
  const [manualOpen, setManualOpen] = useState(false);   // true ya da tek öğrenci
  const folderInputRef = useRef(null);
  const handleSyncThumbs = async () => {
    if (showToast) showToast('Öğretmen paneli için resimler eşitleniyor…', 'info');
    try {
      const r = await syncPhotoThumbs(students);
      if (!r.total) showToast && showToast('Eşitlenecek resim yok; hepsi zaten hazır.', 'success');
      else showToast && showToast(r.fail ? `${r.ok} resim eşitlendi, ${r.fail} resim başarısız.` : `${r.ok} resim eşitlendi.`, r.fail ? 'error' : 'success');
    } catch (e) {
      console.error(e);
      showToast && showToast('Eşitleme başarısız. supabase-ogrenci-foto.sql dosyasının güncel hâlini çalıştırdınız mı?', 'error');
    }
  };
  const photoKey = useMemo(() => students.map(st => st.photoPath).filter(Boolean).sort().join('|'), [students]);
  useEffect(() => {
    if (!photoKey) { setPhotoUrls({}); return; }
    let iptal = false;
    const yukle = () => DB.studentPhotoUrls(photoKey.split('|')).then(m => { if (!iptal) setPhotoUrls(m); });
    yukle();
    const t = setInterval(yukle, 50 * 60 * 1000);   // bağlantılar 1 saat geçerli; süresi dolmadan yenile
    return () => { iptal = true; clearInterval(t); };
  }, [photoKey]);
  /* Resim aynı adla üzerine yazıldığında yol değişmez, yukarıdaki etki çalışmaz;
     eski resim görünmesin diye değişenlerin bağlantısı burada yenilenir. */
  const handlePhotosDone = m => {
    if (onPhotosChanged) onPhotosChanged(m);
    const paths = Object.values(m).filter(Boolean);
    if (!paths.length) return;
    DB.studentPhotoUrls(paths).then(urls => {
      const fresh = {};
      Object.keys(urls).forEach(p => { fresh[p] = urls[p] + (urls[p].includes('?') ? '&' : '?') + 'v=' + Date.now(); });
      setPhotoUrls(prev => ({ ...prev, ...fresh }));
    }).catch(e => console.warn('foto bağlantısı yenilenemedi', e));
  };
  /* Yazarken her tuş vuruşunda yüzlerce satır yeniden çizilmesin: arama
     kutusu anında güncellenir, listeyi süzme işi bir sonraki boş ana
     bırakılır. React 18 yoksa davranış eskisi gibi kalır. */
  const deferredSearch = typeof React.useDeferredValue === 'function'
    ? React.useDeferredValue(search)
    : search;
  /* Telefonda 300+ satırı tek seferde çizmek açılışı ve kaydırmayı
     kilitliyordu. Önce ilk parça çizilir, gerisi aşağı inildikçe ya da
     düğmeyle eklenir. Sayaçlar, Excel ve PDF çıktıları HER ZAMAN tam
     listeyi kullanır — görünen satır sayısı çıktıyı etkilemez. */
  const SAYFA = 60;
  const [visible, setVisible] = useState(SAYFA);
  const [actionModal, setActionModal] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const emptyFilters = {
    gender: 'all',
    nationality: 'all',
    preschool: 'all',
    materials: 'all',
    application: 'all',
    chronic: 'all'
  };
  const [filters, setFilters] = useState(emptyFilters);
  const activeFilterCount = Object.values(filters).filter(v => v !== 'all').length;
  const updateFilter = (key, value) => setFilters(prev => ({ ...prev, [key]: value }));
  const resetFilters = () => setFilters(emptyFilters);
  const filtered = useMemo(() => {
    const s = Helpers.normalizeTR(deferredSearch);
    let list = students.filter(st => Helpers.normalizeTR(st.tc).includes(s) || Helpers.normalizeTR(st.fullName).includes(s));
    if (filters.gender !== 'all') {
      list = list.filter(st => (st.gender || 'Erkek') === filters.gender);
    }
    if (filters.nationality !== 'all') {
      list = list.filter(st => (st.isForeign ? 'Yabancı' : 'Türk') === filters.nationality);
    }
    if (filters.preschool !== 'all') {
      const want = filters.preschool === 'yes';
      list = list.filter(st => !!st.isPreschool === want);
    }
    if (filters.materials !== 'all') {
      const want = filters.materials === 'yes';
      list = list.filter(st => !!st.hasMaterials === want);
    }
    if (filters.chronic !== 'all') {
      const want = filters.chronic === 'yes';
      list = list.filter(st => !!st.chronicAbsent === want);
    }
    if (filters.application !== 'all') {
      const want = filters.application === 'yes';
      list = list.filter(st => (!!(st.phone && st.phone.length >= 10)) === want);
    }
    // Öğrenci listesi her zaman Ad Soyad'a göre (TR alfabesine duyarlı) sıralanır.
    return [...list].sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '', 'tr', { sensitivity: 'base' }));
  }, [students, deferredSearch, filters]);
  /* Ekrana basılan parça. Sıra numarası bozulmasın diye her zaman baştan
     alınır (dilim = ilk N kayıt). */
  const shown = filtered.slice(0, visible);
  /* Arama/filtre değişince başa dön. */
  useEffect(() => { setVisible(SAYFA); }, [deferredSearch, filters, students.length]);
  /* Sayfanın (mobil) ya da tablo alanının (masaüstü) sonuna yaklaşınca
     sessizce bir parça daha ekler. Kaydırma olayı yukarı kabarmadığı için
     yakalama (capture) aşamasında dinlenir. */
  useEffect(() => {
    if (visible >= filtered.length) return;
    const onScroll = e => {
      const el = (e.target === document || e.target === window)
        ? document.scrollingElement
        : e.target;
      if (!el || typeof el.scrollTop !== 'number') return;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 700) {
        setVisible(v => Math.min(v + SAYFA, filtered.length));
      }
    };
    document.addEventListener('scroll', onScroll, true);
    return () => document.removeEventListener('scroll', onScroll, true);
  }, [visible, filtered.length]);
  const stats = useMemo(() => {
    const total = students.length;
    const basvuru = students.filter(s => s.phone && s.phone.length >= 10).length;
    const anasinifi = students.filter(s => s.isPreschool).length;
    const malzeme = students.filter(s => s.hasMaterials).length;
    const resimli = students.filter(s => s.photoPath).length;
    const sd = students.filter(s => s.chronicAbsent).length;
    const erkek = students.filter(s => s.gender === 'Erkek').length;
    const kiz = students.filter(s => s.gender === 'Kız').length;
    const turk = students.filter(s => s.nationality === 'Türk').length;
    const yabanci = students.filter(s => s.nationality === 'Yabancı').length;
    let totalMonths = 0;
    students.forEach(s => totalMonths += Helpers.getAgeInMonths(s.birthDate, referenceDate));
    const avgYears = total > 0 ? Math.floor(totalMonths / total / 12) : 0;
    const avgRemMonths = total > 0 ? Math.floor(totalMonths / total) % 12 : 0;
    return {
      total,
      basvuru,
      anasinifi,
      malzeme,
      resimli,
      resimsiz: total - resimli,
      sd,
      erkek,
      kiz,
      turk,
      yabanci,
      avgYears,
      avgRemMonths
    };
  }, [students, referenceDate]);
  // İstatistik kartına çift tıklanınca ilgili öğrenci listesini hazırlar.
  const openDetail = type => {
    const cNo = { label: 'Sıra No', width: 8, value: (s, i) => i + 1 };
    const cTC = { label: 'TC Kimlik No', width: 15, value: s => s.tc || '-' };
    const cName = { label: 'Adı Soyadı', width: 30, align: 'left', value: s => s.fullName };
    const cGender = { label: 'Cinsiyet', width: 10, value: s => s.gender || 'Erkek' };
    const cBirth = { label: 'Doğum Tarihi', width: 14, value: s => Helpers.formatDateTR(s.birthDate) };
    const cPhone = { label: 'Telefon', width: 16, value: s => s.phone || '-' };
    let cfg;
    if (type === 'total') {
      cfg = {
        title: 'Toplam Öğrenci Listesi',
        subtitle: 'Sistemde kayıtlı tüm aktif öğrenciler.',
        fileName: 'Toplam_Ogrenci_Listesi.xlsx',
        sheet: 'Toplam_Ogrenciler',
        columns: [cNo, cTC, { label: 'Uyruk', width: 12, value: s => s.nationality }, cName, cGender, cBirth, cPhone],
        rows: students
      };
    } else if (type === 'basvuru') {
      cfg = {
        title: 'Kayıt Başvurusu Yapanlar',
        subtitle: 'Veli iletişim numarası girilmiş öğrenciler.',
        fileName: 'Kayit_Basvurusu_Listesi.xlsx',
        sheet: 'Kayit_Basvurusu',
        columns: [cNo, cTC, cName, cGender, cBirth, cPhone],
        rows: students.filter(s => s.phone && s.phone.length >= 10)
      };
    } else if (type === 'anasinifi') {
      cfg = {
        title: 'Anasınıfına Giden Öğrenciler',
        subtitle: 'Anasınıfı durumu işaretlenmiş öğrenciler.',
        fileName: 'Anasinifina_Gidenler.xlsx',
        sheet: 'Anasinifi',
        columns: [cNo, cTC, cName, cGender, cBirth],
        rows: students.filter(s => s.isPreschool)
      };
    } else if (type === 'malzeme') {
      cfg = {
        title: 'Malzeme Teslim Edenler',
        subtitle: 'Kayıt malzemelerini teslim etmiş öğrenciler.',
        fileName: 'Malzeme_Teslim_Edenler.xlsx',
        sheet: 'Malzeme',
        columns: [cNo, cTC, cName, cGender, cBirth],
        rows: students.filter(s => s.hasMaterials)
      };
    } else if (type === 'erkek' || type === 'kiz') {
      const g = type === 'erkek' ? 'Erkek' : 'Kız';
      cfg = {
        title: g + ' Öğrenciler',
        subtitle: 'Cinsiyeti ' + g + ' olan öğrenciler.',
        fileName: g + '_Ogrenciler.xlsx',
        sheet: g,
        columns: [cNo, cTC, cName, cBirth, cPhone],
        rows: students.filter(s => s.gender === g)
      };
    } else if (type === 'turk' || type === 'yabanci') {
      const n = type === 'turk' ? 'Türk' : 'Yabancı';
      cfg = {
        title: n + ' Uyruklu Öğrenciler',
        subtitle: 'Uyruğu ' + n + ' olan öğrenciler.',
        fileName: (type === 'turk' ? 'Turk' : 'Yabanci') + '_Ogrenciler.xlsx',
        sheet: n,
        columns: [cNo, cTC, cName, cGender, cBirth, cPhone],
        rows: students.filter(s => s.nationality === n)
      };
    } else if (type === 'sd') {
      cfg = {
        title: 'Sürekli Devamsız Öğrenciler',
        subtitle: 'Sürekli devamsız olarak işaretlenmiş öğrenciler (kayıtları silinmez).',
        fileName: 'Surekli_Devamsizlar.xlsx',
        sheet: 'Surekli_Devamsiz',
        columns: [cNo, { label: 'Okul No', width: 10, value: s => s.studentNo || '-' }, cName,
          { label: 'Şube', width: 10, value: s => s.className || '-' },
          { label: 'Başlangıç', width: 14, value: s => Helpers.formatDateTR(s.chronicAbsentSince) },
          { label: 'Açıklama', width: 36, align: 'left', value: s => s.chronicAbsentNote || '-' },
          { label: 'İşaretleyen', width: 18, value: s => SD.by(s) || '-' }, cPhone],
        rows: students.filter(s => s.chronicAbsent)
          .sort((a, b) => String(a.className || '').localeCompare(String(b.className || ''), 'tr') ||
            String(a.fullName || '').localeCompare(String(b.fullName || ''), 'tr', { sensitivity: 'base' }))
      };
    } else if (type === 'resim-var' || type === 'resim-yok') {
      cfg = photoDetailConfig(students, type === 'resim-var' ? 'var' : 'yok');
    } else {
      return;
    }
    setDetail({ isOpen: true, ...cfg });
  };

  // Açık detay penceresindeki tabloyu, liste çıktısıyla aynı temada Excel'e aktarır.
  const handleDetailExport = () => {
    if (!detail) return;
    if (!window.XLSX) return alert('Excel kütüphanesi yüklenemedi. Sayfayı yenileyin.');
    const { columns, rows, title, fileName, sheet } = detail;
    const border = {
      top: { style: 'thin', color: { rgb: 'E4DCC8' } },
      bottom: { style: 'thin', color: { rgb: 'E4DCC8' } },
      left: { style: 'thin', color: { rgb: 'E4DCC8' } },
      right: { style: 'thin', color: { rgb: 'E4DCC8' } }
    };
    const titleStyle = {
      font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 14 },
      fill: { fgColor: { rgb: '1F3A2E' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border
    };
    const headerStyle = {
      font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
      fill: { fgColor: { rgb: 'C1442D' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border
    };
    const rowEven = {
      font: { color: { rgb: '1C2B33' }, sz: 11 },
      fill: { fgColor: { rgb: 'FAF7F0' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border
    };
    const rowOdd = {
      font: { color: { rgb: '1C2B33' }, sz: 11 },
      fill: { fgColor: { rgb: 'FFFFFF' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border
    };
    const dateStyle = {
      font: { italic: true, color: { rgb: '5B6B70' }, sz: 11 },
      alignment: { horizontal: 'right', vertical: 'center' }
    };
    const n = columns.length;
    const spanRow = cell => {
      const r = [cell];
      for (let c = 1; c < n; c++) r.push('');
      return r;
    };
    const data = [
      spanRow({ v: title.toUpperCase(), t: 's', s: titleStyle }),
      spanRow({ v: `Oluşturulma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`, t: 's', s: dateStyle }),
      [],
      columns.map(col => ({ v: col.label, t: 's', s: headerStyle }))
    ];
    rows.forEach((row, idx) => {
      const base = idx % 2 === 0 ? rowEven : rowOdd;
      data.push(columns.map(col => {
        const val = col.value(row, idx);
        const isNum = typeof val === 'number';
        const cellStyle = col.align === 'left'
          ? { ...base, alignment: { horizontal: 'left', vertical: 'center' }, font: { ...base.font, bold: true } }
          : base;
        return { v: (val === null || val === undefined) ? '' : val, t: isNum ? 'n' : 's', s: cellStyle };
      }));
    });
    const ws = window.XLSX.utils.aoa_to_sheet(data);
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: n - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: n - 1 } }
    ];
    ws['!cols'] = columns.map(col => ({ wch: col.width || 14 }));
    for (let c = 1; c < n; c++) {
      const addr = window.XLSX.utils.encode_cell({ r: 0, c });
      if (!ws[addr]) ws[addr] = { t: 's', v: '', s: titleStyle };
    }
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, sheet || 'Liste');
    window.XLSX.writeFile(wb, DosyaAdi.yap(title) + '.xlsx');
  };

  const requestAction = student => setActionModal(student);
  /* İndirilen dosyanın adı: neyin indirildiğini söylesin. */
  const listeAdi = () => {
    if (filters.chronic === 'yes' && !deferredSearch && Object.entries(filters).every(([k, v]) => k === 'chronic' || v === 'all')) return 'Sürekli Devamsız Öğrenci Listesi';
    if (activeFilterCount > 0 || deferredSearch) return 'Öğrenci Listesi (Filtreli)';
    return 'Tüm Okul Öğrenci Listesi';
  };
  const handleExportExcel = () => {
    if (!window.XLSX) return alert('Excel kütüphanesi yüklenemedi. Sayfayı yenileyin.');
    const wb = window.XLSX.utils.book_new();
    const border = {
      top: {
        style: 'thin',
        color: {
          rgb: 'E4DCC8'
        }
      },
      bottom: {
        style: 'thin',
        color: {
          rgb: 'E4DCC8'
        }
      },
      left: {
        style: 'thin',
        color: {
          rgb: 'E4DCC8'
        }
      },
      right: {
        style: 'thin',
        color: {
          rgb: 'E4DCC8'
        }
      }
    };
    const titleStyle = {
      font: {
        bold: true,
        color: {
          rgb: 'FFFFFF'
        },
        sz: 14
      },
      fill: {
        fgColor: {
          rgb: '1F3A2E'
        }
      },
      alignment: {
        horizontal: 'center',
        vertical: 'center'
      },
      border
    };
    const headerStyle = {
      font: {
        bold: true,
        color: {
          rgb: 'FFFFFF'
        },
        sz: 11
      },
      fill: {
        fgColor: {
          rgb: 'C1442D'
        }
      },
      alignment: {
        horizontal: 'center',
        vertical: 'center'
      },
      border
    };
    const rowEven = {
      font: {
        color: {
          rgb: '1C2B33'
        },
        sz: 11
      },
      fill: {
        fgColor: {
          rgb: 'FAF7F0'
        }
      },
      alignment: {
        horizontal: 'center',
        vertical: 'center'
      },
      border
    };
    const rowOdd = {
      font: {
        color: {
          rgb: '1C2B33'
        },
        sz: 11
      },
      fill: {
        fgColor: {
          rgb: 'FFFFFF'
        }
      },
      alignment: {
        horizontal: 'center',
        vertical: 'center'
      },
      border
    };
    const dateStyle = {
      font: {
        italic: true,
        color: {
          rgb: '5B6B70'
        },
        sz: 11
      },
      alignment: {
        horizontal: 'right',
        vertical: 'center'
      }
    };
    const data = [[{
      v: 'İLKOKUL KESİN KAYIT LİSTESİ',
      t: 's',
      s: titleStyle
    }, '', '', '', '', '', '', '', '', ''], [{
      v: `Oluşturulma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`,
      t: 's',
      s: dateStyle
    }, '', '', '', '', '', '', '', '', ''], [], [{
      v: 'Sıra No',
      t: 's',
      s: headerStyle
    }, {
      v: 'TC Kimlik No',
      t: 's',
      s: headerStyle
    }, {
      v: 'Uyruk',
      t: 's',
      s: headerStyle
    }, {
      v: 'Adı Soyadı',
      t: 's',
      s: headerStyle
    }, {
      v: 'Cinsiyet',
      t: 's',
      s: headerStyle
    }, {
      v: 'Doğum Tarihi',
      t: 's',
      s: headerStyle
    }, {
      v: 'Telefon',
      t: 's',
      s: headerStyle
    }, {
      v: 'Anasınıfı',
      t: 's',
      s: headerStyle
    }, {
      v: 'Malzeme',
      t: 's',
      s: headerStyle
    }, {
      v: 'Devam Durumu',
      t: 's',
      s: headerStyle
    }]];
    /* Sürekli devamsız satırı: soluk gri yazı + açık kırmızı zemin */
    const sdTint = st => base => st.chronicAbsent
      ? { ...base, fill: { fgColor: { rgb: 'FBEAE8' } }, font: { ...base.font, color: { rgb: '8A8F94' }, italic: true } }
      : base;
    filtered.forEach((st, idx) => {
      const style = sdTint(st)(idx % 2 === 0 ? rowEven : rowOdd);
      const leftStyle = {
        ...style,
        alignment: {
          horizontal: 'left',
          vertical: 'center'
        },
        font: {
          ...style.font,
          bold: true
        }
      };
      data.push([{
        v: idx + 1,
        t: 'n',
        s: style
      }, {
        v: st.tc || '-',
        t: 's',
        s: style
      }, {
        v: st.nationality,
        t: 's',
        s: style
      }, {
        v: st.chronicAbsent ? st.fullName + ' (SD)' : st.fullName,
        t: 's',
        s: leftStyle
      }, {
        v: st.gender,
        t: 's',
        s: style
      }, {
        v: Helpers.formatDateTR(st.birthDate),
        t: 's',
        s: style
      }, {
        v: st.phone || '-',
        t: 's',
        s: style
      }, {
        v: st.isPreschool ? 'Evet' : 'Hayır',
        t: 's',
        s: style
      }, {
        v: st.hasMaterials ? 'Evet' : 'Hayır',
        t: 's',
        s: style
      }, {
        v: st.chronicAbsent
          ? 'Sürekli devamsız' + (st.chronicAbsentSince ? ' (' + Helpers.formatDateTR(st.chronicAbsentSince) + ')' : '')
          : 'Devam ediyor',
        t: 's',
        s: st.chronicAbsent ? { ...style, font: { ...style.font, bold: true, italic: false, color: { rgb: 'B42318' } } } : style
      }]);
    });
    const sdSayi = filtered.filter(st => st.chronicAbsent).length;
    if (sdSayi > 0) {
      data.push([]);
      data.push([{
        v: `Kayıtlı: ${filtered.length}  ·  Sürekli devamsız (SD): ${sdSayi}  ·  Fiilî mevcut: ${filtered.length - sdSayi}`,
        t: 's',
        s: { font: { bold: true, color: { rgb: '1C2B33' }, sz: 11 }, alignment: { horizontal: 'left', vertical: 'center' } }
      }]);
    }
    const ws = window.XLSX.utils.aoa_to_sheet(data);
    ws['!merges'] = [{
      s: {
        r: 0,
        c: 0
      },
      e: {
        r: 0,
        c: 9
      }
    }, {
      s: {
        r: 1,
        c: 0
      },
      e: {
        r: 1,
        c: 9
      }
    }];
    ws['!cols'] = [{
      wch: 8
    }, {
      wch: 15
    }, {
      wch: 10
    }, {
      wch: 30
    }, {
      wch: 10
    }, {
      wch: 14
    }, {
      wch: 24
    }, {
      wch: 10
    }, {
      wch: 10
    }, {
      wch: 26
    }];
    for (let c = 1; c <= 9; c++) {
      const addr = window.XLSX.utils.encode_cell({
        r: 0,
        c
      });
      if (!ws[addr]) ws[addr] = {
        t: 's',
        v: '',
        s: titleStyle
      };
    }
    window.XLSX.utils.book_append_sheet(wb, ws, 'Ogrenci_Listesi');
    window.XLSX.writeFile(wb, DosyaAdi.yap(listeAdi()) + '.xlsx');
  };
  const handlePrintPDF = () => {
    const chunk = 40;
    let html = `<html><head><title>Öğrenci Listesi</title><style>
      @page{size:A4;margin:8mm;}
      *{box-sizing:border-box;}
      body{font-family:'Inter',sans-serif;color:#1C2B33;background:white;margin:0;padding:0;}
      .page-break{page-break-after:always;}
      .header{text-align:center;margin-bottom:4px;padding-bottom:3px;border-bottom:2px solid #E4DCC8;}
      h2{font-family:'Lora',serif;color:#1F3A2E;margin:0 0 2px 0;font-size:15px;font-weight:700;}
      .meta{display:flex;justify-content:space-between;font-size:8.5px;color:#5B6B70;font-weight:700;}
      table{width:100%;border-collapse:collapse;font-size:9px;table-layout:fixed;}
      th,td{border:1px solid #E4DCC8;padding:2px 4px;text-align:left;vertical-align:middle;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      th{height:16px;background:#1F3A2E;color:#fff;font-weight:800;-webkit-print-color-adjust:exact;print-color-adjust:exact;text-transform:uppercase;font-size:8px;}
      td{height:16px;}
      tr:nth-child(even){background:#FAF7F0;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
      tr{page-break-inside:avoid;}
      .hl{font-weight:700;color:#1F3A2E;font-size:9.5px;}
      tr.sd td{color:#8A8F94;background:#FBEAE8;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
      .sdm{display:inline-block;margin-left:4px;padding:0 3px;border-radius:2px;background:#B42318;color:#fff;font-size:7px;font-weight:800;text-decoration:none;vertical-align:1px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
      .sd-foot{margin-top:4px;font-size:8.5px;color:#5B6B70;font-weight:700;}
    </style></head><body>`;
    const sdToplam = filtered.filter(st => st.chronicAbsent).length;
    for (let i = 0; i < filtered.length; i += chunk) {
      const page = filtered.slice(i, i + chunk);
      html += `<div class="${i + chunk < filtered.length ? 'page-break' : ''}">
        <div class="header"><h2>İlkokul Kesin Kayıt Listesi</h2>
          <div class="meta"><span>Sayfa: ${Math.floor(i / chunk) + 1} / ${Math.ceil(filtered.length / chunk)}</span><span>Tarih: ${new Date().toLocaleDateString('tr-TR')}</span></div>
        </div>
        <table><thead><tr>
          <th style="width:6%;text-align:center;">Sıra</th><th style="width:16%">TC Kimlik No</th><th style="width:32%">Adı Soyadı</th>
          <th style="width:11%">Cinsiyet</th><th style="width:15%">Doğum Tarihi</th><th style="width:20%">Telefon</th>
        </tr></thead><tbody>`;
      page.forEach((st, idx) => {
        html += `<tr class="${st.chronicAbsent ? 'sd' : ''}">
          <td style="text-align:center;font-weight:bold;color:#5B6B70;">${i + idx + 1}</td>
          <td style="font-family:monospace;">${st.tc || '-'}</td>
          <td class="hl">${st.fullName}${st.chronicAbsent ? '<span class="sdm">SD</span>' : ''}</td>
          <td style="font-weight:bold;">${st.gender}</td>
          <td>${Helpers.formatDateTR(st.birthDate)}</td>
          <td style="font-family:monospace;">${st.phone || '-'}</td>
        </tr>`;
      });
      html += `</tbody></table>`;
      if (sdToplam > 0 && i + chunk >= filtered.length) {
        html += `<div class="sd-foot">Kayıtlı: ${filtered.length} &nbsp;·&nbsp; Sürekli devamsız: ${sdToplam} &nbsp;·&nbsp; Fiilî mevcut: ${filtered.length - sdToplam}</div>`;
      }
      html += `</div>`;
    }
    if (filtered.length === 0) html += `<p style="text-align:center;padding:50px;font-size:18px;font-weight:bold;">Yazdırılacak öğrenci bulunamadı.</p>`;
    html += `</body></html>`;
    /* Telefonda açılır pencere engeline takılmasın diye görünmez bir
       çerçeveden yazdırılır (bkz. js/helpers.js > Helpers.printHTML). */
    Helpers.printHTML(html, DosyaAdi.yap(listeAdi()));
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-6 anim-in"
  }, /*#__PURE__*/React.createElement(ActionChoiceModal, {
    isOpen: !!actionModal,
    student: actionModal,
    onDefer: () => {
      onDefer(actionModal);
      setActionModal(null);
    },
    onTransfer: () => {
      onTransfer(actionModal);
      setActionModal(null);
    },
    onCancel: () => setActionModal(null)
  }), bulkFiles && /*#__PURE__*/React.createElement(PhotoBulkModal, {
    files: bulkFiles,
    students: students,
    showToast: showToast,
    onClose: () => setBulkFiles(null),
    onDone: handlePhotosDone
  }), manualOpen && /*#__PURE__*/React.createElement(PhotoManualModal, {
    students: students,
    initialStudent: manualOpen === true ? null : manualOpen,
    photoUrls: photoUrls,
    showToast: showToast,
    onClose: () => setManualOpen(false),
    onDone: handlePhotosDone
  }), sdModal && /*#__PURE__*/React.createElement(ChronicAbsentModal, {
    student: sdModal,
    onSave: onChronicAbsent,
    onClose: () => setSdModal(null)
  }), detail && /*#__PURE__*/React.createElement(StatDetailModal, {
    ...detail,
    onExport: handleDetailExport,
    onClose: () => setDetail(null)
  }), /*#__PURE__*/React.createElement("div", {
    className: "list-stats grid grid-cols-2 md:grid-cols-4 gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('total'),
    title: "Detaylı listeyi görmek için çift tıklayın",
    className: "bg-[var(--card)] p-4 rounded-xl shadow-sm border border-[var(--border)] cursor-pointer select-none hover:border-[var(--pencil)] hover:shadow-md transition-all"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase"
  }, "Toplam Öğrenci"), /*#__PURE__*/React.createElement("p", {
    className: "text-2xl font-extrabold text-[var(--pencil)] mt-1 serif"
  }, stats.total), /*#__PURE__*/React.createElement("div", {
    className: "total-subs"
  }, /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('erkek'); },
    title: "Erkek öğrencileri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "👦 ", stats.erkek, " Erkek"), /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('kiz'); },
    title: "Kız öğrencileri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "👧 ", stats.kiz, " Kız"), /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('turk'); },
    title: "Türk öğrencileri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "🇹🇷 ", stats.turk, " Türk"), /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('yabanci'); },
    title: "Yabancı öğrencileri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "🌍 ", stats.yabanci, " Yabancı"), /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('sd'); },
    title: "Sürekli devamsızları listelemek için çift tıklayın",
    className: "stat-sub-btn",
    style: stats.sd ? { color: '#B42318', fontWeight: 800 } : undefined
  }, "🔴 ", stats.sd, " SD"))), /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('basvuru'),
    title: "Detaylı listeyi görmek için çift tıklayın",
    className: "bg-[var(--card)] p-4 rounded-xl shadow-sm border border-[var(--border)] cursor-pointer select-none hover:border-[var(--board)] hover:shadow-md transition-all"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase"
  }, "Kayıt Başvurusu"), /*#__PURE__*/React.createElement("p", {
    className: "text-2xl font-extrabold text-[var(--board)] mt-1 serif"
  }, stats.basvuru)), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] p-4 rounded-xl shadow-sm border border-[var(--border)] select-none"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase"
  }, "Anasınıfı/Malzeme"), /*#__PURE__*/React.createElement("div", {
    className: "total-subs"
  }, /*#__PURE__*/React.createElement("span", {
    onDoubleClick: () => openDetail('anasinifi'),
    title: "Anasınıfına gidenleri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "🎨 ", stats.anasinifi, " Ana"), /*#__PURE__*/React.createElement("span", {
    onDoubleClick: () => openDetail('malzeme'),
    title: "Malzeme teslim edenleri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "🎒 ", stats.malzeme, " Malzeme"))), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] p-4 rounded-xl shadow-sm border border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase"
  }, "Yaş Ortalaması"), /*#__PURE__*/React.createElement("p", {
    className: "text-base font-extrabold text-[var(--ok)] mt-1 serif"
  }, stats.avgYears, " yaş ", stats.avgRemMonths, " ay")), /*#__PURE__*/React.createElement("div", {
    className: "photo-stat bg-[var(--card)] p-4 rounded-xl shadow-sm border border-[var(--border)] select-none"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase"
  }, "Resim Durumu"), /*#__PURE__*/React.createElement("div", {
    className: "total-subs"
  }, /*#__PURE__*/React.createElement("span", {
    onDoubleClick: () => openDetail('resim-var'),
    title: "Resmi olanları listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "📷 ", stats.resimli, " Resimli"), /*#__PURE__*/React.createElement("span", {
    onDoubleClick: () => openDetail('resim-yok'),
    title: "Resmi olmayanları listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "🚫 ", stats.resimsiz, " Resimsiz")), /*#__PURE__*/React.createElement(PhotoStatBar, {
    withPhoto: stats.resimli,
    total: stats.total
  }))), /*#__PURE__*/React.createElement("div", {
    className: "list-toolbar flex flex-col xl:flex-row justify-between items-center gap-4 bg-[var(--card)] p-4 rounded-2xl shadow-sm border border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("h2", {
    className: "text-xl font-bold serif text-[var(--ink)] whitespace-nowrap"
  }, "Öğrenci Listesi"), /*#__PURE__*/React.createElement("div", {
    className: "relative w-full xl:w-96 flex-1 max-w-xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 left-4 flex items-center text-[var(--ink-soft)]"
  }, /*#__PURE__*/React.createElement(Icons.Search, null)), /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "TC Kimlik veya isim ile ara...",
    value: search,
    onChange: e => setSearch(e.target.value),
    className: "w-full pl-12 pr-4 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-[var(--paper)] font-medium"
  })), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-2 w-full xl:w-auto toolbar-wrap"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setShowFilters(v => !v),
    className: `flex-1 xl:flex-none flex justify-center items-center gap-2 px-4 py-2.5 font-bold text-sm rounded-xl border transition-colors whitespace-nowrap ${activeFilterCount > 0 ? 'bg-[var(--pencil)] text-white border-[var(--pencil)]' : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--border)] hover:bg-[var(--gold-soft)]'}`
  }, /*#__PURE__*/React.createElement(Icons.Filter, null), " Filtrele", activeFilterCount > 0 && /*#__PURE__*/React.createElement("span", {
    className: "filter-badge ml-0.5 px-1.5 py-0.5 bg-white/25 rounded-full text-[10px] leading-none"
  }, activeFilterCount)), /*#__PURE__*/React.createElement(PhotoUploadMenu, {
    onBulk: () => folderInputRef.current && folderInputRef.current.click(),
    onManual: () => setManualOpen(true),
    onSync: handleSyncThumbs
  }), /*#__PURE__*/React.createElement("input", {
    ref: folderInputRef,
    type: "file",
    multiple: true,
    webkitdirectory: "",
    directory: "",
    accept: "image/*",
    style: { display: 'none' },
    onChange: e => {
      const f = Array.from(e.target.files || []);
      e.target.value = '';
      if (f.length) setBulkFiles(f);
    }
  }), /*#__PURE__*/React.createElement("button", {
    onClick: handleExportExcel,
    className: "flex-1 xl:flex-none flex justify-center items-center gap-2 px-4 py-2.5 bg-[var(--ok-bg)] text-[var(--ok)] font-bold text-sm rounded-xl hover:brightness-95 transition-all whitespace-nowrap"
  }, /*#__PURE__*/React.createElement(Icons.Download, null), /*#__PURE__*/React.createElement("span", { className: "lbl-full" }, "Excele Aktar"), /*#__PURE__*/React.createElement("span", { className: "lbl-short" }, "Excel")), /*#__PURE__*/React.createElement("button", {
    onClick: handlePrintPDF,
    className: "flex-1 xl:flex-none flex justify-center items-center gap-2 px-4 py-2.5 bg-[var(--board)] text-white font-bold text-sm rounded-xl hover:bg-[var(--board-soft)] transition-colors whitespace-nowrap"
  }, /*#__PURE__*/React.createElement(Icons.Printer, null), /*#__PURE__*/React.createElement("span", { className: "lbl-full" }, "Yazdır / PDF"), /*#__PURE__*/React.createElement("span", { className: "lbl-short" }, "Yazdır")))), showFilters && /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] p-4 rounded-2xl shadow-sm border border-[var(--border)] anim-in"
  }, /*#__PURE__*/React.createElement("div", {
    className: "list-filters grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase block mb-1"
  }, "Cinsiyet"), /*#__PURE__*/React.createElement("select", {
    value: filters.gender,
    onChange: e => updateFilter('gender', e.target.value),
    className: "w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-white"
  }, /*#__PURE__*/React.createElement("option", { value: "all" }, "Tümü"), /*#__PURE__*/React.createElement("option", { value: "Erkek" }, "Erkek"), /*#__PURE__*/React.createElement("option", { value: "Kız" }, "Kız"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase block mb-1"
  }, "Uyruk"), /*#__PURE__*/React.createElement("select", {
    value: filters.nationality,
    onChange: e => updateFilter('nationality', e.target.value),
    className: "w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-white"
  }, /*#__PURE__*/React.createElement("option", { value: "all" }, "Tümü"), /*#__PURE__*/React.createElement("option", { value: "Türk" }, "Türk"), /*#__PURE__*/React.createElement("option", { value: "Yabancı" }, "Yabancı"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase block mb-1"
  }, "Anasınıfı"), /*#__PURE__*/React.createElement("select", {
    value: filters.preschool,
    onChange: e => updateFilter('preschool', e.target.value),
    className: "w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-white"
  }, /*#__PURE__*/React.createElement("option", { value: "all" }, "Tümü"), /*#__PURE__*/React.createElement("option", { value: "yes" }, "Evet"), /*#__PURE__*/React.createElement("option", { value: "no" }, "Hayır"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase block mb-1"
  }, "Malzeme Teslim"), /*#__PURE__*/React.createElement("select", {
    value: filters.materials,
    onChange: e => updateFilter('materials', e.target.value),
    className: "w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-white"
  }, /*#__PURE__*/React.createElement("option", { value: "all" }, "Tümü"), /*#__PURE__*/React.createElement("option", { value: "yes" }, "Evet"), /*#__PURE__*/React.createElement("option", { value: "no" }, "Hayır"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase block mb-1"
  }, "Kayıt Başvurusu"), /*#__PURE__*/React.createElement("select", {
    value: filters.application,
    onChange: e => updateFilter('application', e.target.value),
    className: "w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-white"
  }, /*#__PURE__*/React.createElement("option", { value: "all" }, "Tümü"), /*#__PURE__*/React.createElement("option", { value: "yes" }, "Yapıldı (Tel. Var)"), /*#__PURE__*/React.createElement("option", { value: "no" }, "Yapılmadı"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase block mb-1"
  }, "Devam Durumu"), /*#__PURE__*/React.createElement("select", {
    value: filters.chronic,
    onChange: e => updateFilter('chronic', e.target.value),
    className: "w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-white"
  }, /*#__PURE__*/React.createElement("option", { value: "all" }, "Tümü"), /*#__PURE__*/React.createElement("option", { value: "yes" }, "Yalnızca sürekli devamsızlar"), /*#__PURE__*/React.createElement("option", { value: "no" }, "Devam edenler")))), activeFilterCount > 0 && /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex justify-end"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: resetFilters,
    className: "flex items-center gap-2 px-4 py-2 text-xs font-bold text-[var(--pencil)] hover:bg-[var(--pencil)]/10 rounded-lg transition-colors"
  }, /*#__PURE__*/React.createElement(Icons.X, null), " Filtreleri Temizle"))), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "list-tablewrap scrollbar-thin"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl-cards w-full text-sm text-left whitespace-nowrap"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "list-thead bg-[var(--paper)] text-[var(--ink)] font-bold border-b border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    className: "px-3 py-4 text-center w-12"
  }, "#"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-4 text-center"
  }, "Okul No"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "TC / Uyruk"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "Ad Soyad"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "Doğum / Yaş"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "İletişim"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "Durum"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4 text-right"
  }, "İşlemler"))), /*#__PURE__*/React.createElement("tbody", {
    className: "divide-y divide-[var(--border)]"
  }, filtered.length === 0 ? /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: "8",
    className: "px-6 py-16 text-center text-[var(--ink-soft)] text-base font-medium"
  }, "Arama kriterlerine uygun kayıt bulunamadı.")) : shown.map((st, idx) => /*#__PURE__*/React.createElement("tr", {
    key: st.id,
    /* Mobilde satırın herhangi bir yerine dokunmak kaydı düzenlemeye açar —
       38 piksellik kalem ikonunu bulmak zorunda kalmamak için. Masaüstünde
       (≥768px) hiçbir şey olmaz, tıklama eskisi gibi yok sayılır.
       Eylem butonlarına yapılan dokunuş stopPropagation ile buraya ulaşmaz. */
    onClick: () => {
      if (typeof window !== 'undefined' && window.matchMedia
          && window.matchMedia('(max-width: 767px)').matches) {
        onEditRequest(st);
      }
    },
    className: `row-tap hover:bg-[var(--paper)]/60 transition-colors${st.chronicAbsent ? ' sd-row' : ''}`
  }, /*#__PURE__*/React.createElement("td", {
    "data-label": "Sıra",
    className: "px-3 py-4 text-center text-[var(--ink-soft)] font-bold tabular-nums"
  }, idx + 1), /*#__PURE__*/React.createElement("td", {
    "data-label": "Okul No",
    className: "px-4 py-4 text-center font-bold text-sm tabular-nums"
  }, st.studentNo || /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)] font-medium"
  }, "-")), /*#__PURE__*/React.createElement("td", {
    "data-label": "TC / Uyruk",
    className: "px-6 py-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-bold text-sm"
  }, st.tc || '-'), /*#__PURE__*/React.createElement("div", {
    className: "text-xs font-semibold text-[var(--ink-soft)] mt-0.5"
  }, st.nationality)), /*#__PURE__*/React.createElement("td", {
    "data-label": "Ad Soyad",
    className: "px-6 py-4"
  }, /*#__PURE__*/React.createElement("div", {
    style: { display: 'flex', alignItems: 'center', gap: 12 }
  }, /*#__PURE__*/React.createElement(PhotoAvatar, {
    student: st,
    url: photoUrls[st.photoPath],
    onClick: setManualOpen
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
    className: "font-extrabold text-sm sd-name"
  }, st.fullName), st.chronicAbsent && /*#__PURE__*/React.createElement("div", {
    className: "sd-note",
    title: SD.detail(st)
  }, "Sürekli devamsız", st.chronicAbsentSince ? ' · ' + Helpers.formatDateTR(st.chronicAbsentSince) : ''), /*#__PURE__*/React.createElement("div", {
    className: `text-xs font-bold inline-block mt-1 px-2 py-0.5 rounded ${st.gender === 'Erkek' ? 'bg-[var(--board)]/10 text-[var(--board)]' : 'bg-[var(--pencil)]/10 text-[var(--pencil)]'}`
  }, st.gender)))), /*#__PURE__*/React.createElement("td", {
    "data-label": "Doğum / Yaş",
    className: "px-6 py-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "font-bold text-sm"
  }, Helpers.formatDateTR(st.birthDate)), /*#__PURE__*/React.createElement("div", {
    className: "text-xs font-semibold text-[var(--ink-soft)] mt-0.5"
  }, Helpers.formatAge(Helpers.getAgeInMonths(st.birthDate, referenceDate)), /*#__PURE__*/React.createElement("span", {
    className: "hide-mobile"
  }, " • ", Helpers.getZodiac(st.birthDate)))), /*#__PURE__*/React.createElement("td", {
    "data-label": "İletişim",
    className: "px-6 py-4 font-semibold text-sm"
  }, st.phone || '-'), /*#__PURE__*/React.createElement("td", {
    "data-label": "Durum",
    className: "px-6 py-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2"
  }, /*#__PURE__*/React.createElement(SDBadge, {
    student: st,
    onClick: onChronicAbsent ? setSdModal : null
  }), st.isPreschool && /*#__PURE__*/React.createElement("span", {
    className: "px-2 py-1 bg-[var(--ok-bg)] text-[var(--ok)] text-[10px] font-bold rounded",
    title: "Anasınıfına Gitti"
  }, "ANA"), st.hasMaterials && /*#__PURE__*/React.createElement("span", {
    className: "px-2 py-1 bg-[var(--gold-soft)] text-[var(--ink)] text-[10px] font-bold rounded",
    title: "Malzeme Teslim Edildi"
  }, "MLZ"))), /*#__PURE__*/React.createElement("td", {
    "data-label": "İşlemler",
    className: "px-6 py-4 text-right"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-end gap-2"
  }, onChronicAbsent && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: e => { e.stopPropagation(); setSdModal(st); },
    className: `sd-btn${st.chronicAbsent ? ' on' : ''}`,
    title: st.chronicAbsent ? 'Sürekli devamsız — düzenle / kaldır' : 'Sürekli devamsız olarak işaretle'
  }, "SD"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: e => { e.stopPropagation(); onEditRequest(st); },
    className: "p-2 text-[var(--ink-soft)] hover:text-[var(--board)] hover:bg-[var(--board)]/10 rounded-lg transition-colors",
    title: "Kaydı Güncelle"
  }, /*#__PURE__*/React.createElement(Icons.Edit, null)), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: e => { e.stopPropagation(); requestAction(st); },
    className: "p-2 text-[var(--ink-soft)] hover:text-[var(--pencil)] hover:bg-[var(--pencil)]/10 rounded-lg transition-colors",
    title: "Kaydı Ertele / Nakil Gitti"
  }, /*#__PURE__*/React.createElement(Icons.Trash, null)))))))), filtered.length > visible && /*#__PURE__*/React.createElement("div", {
    className: "p-3 border-t border-[var(--border)] bg-[var(--paper)]/40"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setVisible(v => Math.min(v + SAYFA, filtered.length)),
    className: "w-full min-h-[46px] px-6 py-3 rounded-xl bg-[var(--card)] border border-[var(--border)] text-sm font-bold text-[var(--board)] hover:bg-[var(--gold-soft)] transition-colors"
  }, "Daha fazla göster — ", filtered.length - visible, " kayıt kaldı")))));
};