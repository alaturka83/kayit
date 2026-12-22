/* =========================================================================
   MODULE: PANEL / İSTATİSTİKLER
   ========================================================================= */
const DashboardView = ({
  students,
  deferred,
  referenceDate
}) => {
  const [detail, setDetail] = useState(null);
  const stats = useMemo(() => {
    const total = students.length;
    const erkek = students.filter(s => s.gender === 'Erkek').length;
    const kiz = students.filter(s => s.gender === 'Kız').length;
    const turk = students.filter(s => s.nationality === 'Türk').length;
    const yabanci = students.filter(s => s.nationality === 'Yabancı').length;
    const anasinifi = students.filter(s => s.isPreschool).length;
    const malzeme = students.filter(s => s.hasMaterials).length;
    const resimli = students.filter(s => s.photoPath).length;
    const basvuruYapanlar = students.filter(s => s.phone && s.phone.length >= 10).length;
    const sdList = students.filter(s => s.chronicAbsent);
    const sdByClass = {};
    sdList.forEach(s => { const k = s.className || 'Şubesiz'; sdByClass[k] = (sdByClass[k] || 0) + 1; });
    const nameCounts = {};
    let minName = null,
      maxName = null,
      minT = null,
      maxT = null,
      totalMonths = 0;
    students.forEach(s => {
      const firstName = s.fullName.split(' ')[0];
      if (firstName) nameCounts[firstName] = (nameCounts[firstName] || 0) + 1;
      if (!minName || s.fullName.length < minName.length) minName = s.fullName;
      if (!maxName || s.fullName.length > maxName.length) maxName = s.fullName;
      const d = new Date(s.birthDate);
      if (!minT || d > minT.date) minT = {
        date: d,
        name: s.fullName,
        str: s.birthDate
      };
      if (!maxT || d < maxT.date) maxT = {
        date: d,
        name: s.fullName,
        str: s.birthDate
      };
      totalMonths += Helpers.getAgeInMonths(s.birthDate, referenceDate);
    });
    const topNames = Object.entries(nameCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const avgTotalMonths = total > 0 ? Math.floor(totalMonths / total) : 0;
    const avgYears = Math.floor(avgTotalMonths / 12),
      avgRemMonths = avgTotalMonths % 12;
    const zodiacs = ['Koç', 'Boğa', 'İkizler', 'Yengeç', 'Aslan', 'Başak', 'Terazi', 'Akrep', 'Yay', 'Oğlak', 'Kova', 'Balık'];
    const zodiacStats = zodiacs.map(z => {
      const zs = students.filter(s => Helpers.getZodiac(s.birthDate) === z);
      return {
        name: z,
        erkek: zs.filter(s => s.gender === 'Erkek').length,
        kiz: zs.filter(s => s.gender === 'Kız').length
      };
    });
    return {
      total,
      erkek,
      kiz,
      turk,
      yabanci,
      anasinifi,
      malzeme,
      resimli,
      resimsiz: total - resimli,
      basvuruYapanlar,
      sd: sdList.length,
      sdByClass: Object.entries(sdByClass).sort((a, b) => a[0].localeCompare(b[0], 'tr')),
      topNames,
      minName,
      maxName,
      minT,
      maxT,
      avgYears,
      avgRemMonths,
      zodiacStats
    };
  }, [students, referenceDate]);

  // Detay tablolarında ortak kullanılan sütun tanımları.
  const cNo = { label: 'Sıra No', width: 8, value: (s, i) => i + 1 };
  const cTC = { label: 'TC Kimlik No', width: 15, value: s => s.tc || '-' };
  const cName = { label: 'Adı Soyadı', width: 30, align: 'left', value: s => s.fullName };
  const cGender = { label: 'Cinsiyet', width: 10, value: s => s.gender || 'Erkek' };
  const cBirth = { label: 'Doğum Tarihi', width: 14, value: s => Helpers.formatDateTR(s.birthDate) };
  const cPhone = { label: 'Telefon', width: 16, value: s => s.phone || '-' };
  const cZodiac = { label: 'Burç', width: 12, value: s => Helpers.getZodiac(s.birthDate) || '-' };

  // İstatistik kartına çift tıklanınca ilgili öğrenci listesini hazırlar.
  const openDetail = type => {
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
    } else if (type === 'resim-var' || type === 'resim-yok') {
      cfg = photoDetailConfig(students, type === 'resim-var' ? 'var' : 'yok');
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
    } else if (type === 'yas') {
      const sortedByAge = [...students].sort((a, b) =>
        Helpers.getAgeInMonths(b.birthDate, referenceDate) - Helpers.getAgeInMonths(a.birthDate, referenceDate));
      cfg = {
        title: 'Yaş Listesi (Büyükten Küçüğe)',
        subtitle: 'Okula başlama tarihine göre hesaplanan yaşlar.',
        fileName: 'Yas_Listesi.xlsx',
        sheet: 'Yas_Listesi',
        columns: [cNo, cName, cGender, cBirth,
          { label: 'Yaş', width: 16, value: s => Helpers.formatAge(Helpers.getAgeInMonths(s.birthDate, referenceDate)) },
          { label: 'Toplam Ay', width: 12, value: s => Helpers.getAgeInMonths(s.birthDate, referenceDate) },
          { label: 'Burç', width: 12, value: s => Helpers.getZodiac(s.birthDate) || '-' }
        ],
        rows: sortedByAge
      };
    } else {
      return;
    }
    setDetail({ isOpen: true, ...cfg });
  };

  // "Popüler İlk 10 İsim" listesindeki bir isme çift tıklanınca o isme sahip öğrencileri gösterir.
  const openNameDetail = name => {
    const rows = students.filter(s => (s.fullName || '').split(' ')[0] === name);
    setDetail({
      isOpen: true,
      title: `"${name}" İsimli Öğrenciler`,
      subtitle: `Adı "${name}" olan tüm öğrenciler.`,
      fileName: `Isim_${name}_Listesi.xlsx`,
      sheet: 'Isim_Listesi',
      columns: [cNo, cTC, cName, cGender, cBirth, cPhone],
      rows
    });
  };

  // "Cinsiyete Göre Burç Dağılımı" tablosundaki bir hücreye çift tıklanınca
  // ilgili burca (ve varsa cinsiyete) sahip öğrencileri gösterir.
  const openZodiacDetail = (zodiacName, gender) => {
    let rows = students.filter(s => Helpers.getZodiac(s.birthDate) === zodiacName);
    if (gender) rows = rows.filter(s => s.gender === gender);
    setDetail({
      isOpen: true,
      title: gender ? `${zodiacName} Burcu — ${gender}` : `${zodiacName} Burcu`,
      subtitle: gender
        ? `${zodiacName} burcuna sahip ${gender.toLowerCase()} öğrenciler.`
        : `${zodiacName} burcuna sahip tüm öğrenciler.`,
      fileName: `${zodiacName}_Burc_Listesi.xlsx`,
      sheet: 'Burc_Listesi',
      columns: [cNo, cTC, cName, cGender, cBirth, cZodiac],
      rows
    });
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

  return /*#__PURE__*/React.createElement("div", {
    className: "dashboard-view space-y-6 anim-in"
  }, detail && /*#__PURE__*/React.createElement(StatDetailModal, {
    ...detail,
    onExport: handleDetailExport,
    onClose: () => setDetail(null)
  }), /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 stat-grid"
  }, /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('total'),
    title: "Detaylı listeyi görmek için çift tıklayın",
    className: "bg-[var(--card)] p-6 rounded-2xl shadow-sm border border-[var(--border)] cursor-pointer select-none hover:border-[var(--pencil)] hover:shadow-md transition-all"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-[var(--ink-soft)] uppercase tracking-wider mb-1"
  }, "Toplam Öğrenci"), /*#__PURE__*/React.createElement("div", {
    className: "flex items-baseline gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl font-extrabold text-[var(--pencil)] serif"
  }, stats.total), /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-[var(--ink-soft)]"
  }, "Aktif Kayıt")), /*#__PURE__*/React.createElement("div", {
    className: "mt-2 flex gap-4 text-sm text-[var(--ink)] font-bold"
  }, /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('erkek'); },
    title: "Erkek öğrencileri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "👦 ", stats.erkek, " Erkek"), /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('kiz'); },
    title: "Kız öğrencileri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "👧 ", stats.kiz, " Kız")), /*#__PURE__*/React.createElement("div", {
    className: "mt-1 flex gap-4 text-xs text-[var(--ink-soft)] font-semibold border-t border-[var(--border)] pt-2"
  }, /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('turk'); },
    title: "Türk öğrencileri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "🇹🇷 ", stats.turk, " Türk"), /*#__PURE__*/React.createElement("span", {
    onDoubleClick: e => { e.stopPropagation(); openDetail('yabanci'); },
    title: "Yabancı öğrencileri listelemek için çift tıklayın",
    className: "stat-sub-btn"
  }, "🌍 ", stats.yabanci, " Yabancı"))), /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('basvuru'),
    title: "Detaylı listeyi görmek için çift tıklayın",
    className: "bg-[var(--card)] p-6 rounded-2xl shadow-sm border border-[var(--border)] cursor-pointer select-none hover:border-[var(--board)] hover:shadow-md transition-all"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-[var(--ink-soft)] uppercase tracking-wider mb-1"
  }, "Kayıt Başvurusu"), /*#__PURE__*/React.createElement("div", {
    className: "flex items-baseline gap-2 mt-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl font-extrabold text-[var(--board)] serif"
  }, stats.basvuruYapanlar), /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-[var(--ink-soft)]"
  }, "Veli İletişimi Girilen"))), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] p-6 rounded-2xl shadow-sm border border-[var(--border)] select-none"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-[var(--ink-soft)] uppercase tracking-wider mb-1"
  }, "Anasınıfı / Malzeme"), /*#__PURE__*/React.createElement("div", {
    className: "mt-2 space-y-2"
  }, /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('anasinifi'),
    title: "Anasınıfına gidenleri listelemek için çift tıklayın",
    className: "photo-stat-btn flex justify-between items-center bg-[var(--paper)] p-2 rounded-lg border border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold"
  }, "🎨 Anasınıfına Giden"), /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold"
  }, stats.anasinifi)), /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('malzeme'),
    title: "Malzeme teslim edenleri listelemek için çift tıklayın",
    className: "photo-stat-btn flex justify-between items-center bg-[var(--paper)] p-2 rounded-lg border border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold"
  }, "🎒 Malzeme Teslim"), /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold"
  }, stats.malzeme)))), /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('yas'),
    title: "Yaşa göre öğrenci listesini görmek için çift tıklayın",
    className: "bg-[var(--card)] p-6 rounded-2xl shadow-sm border border-[var(--border)] cursor-pointer select-none hover:border-[var(--ok)] hover:shadow-md transition-all"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-[var(--ink-soft)] uppercase tracking-wider mb-1"
  }, "Yaş Ortalaması"), /*#__PURE__*/React.createElement("div", {
    className: "flex items-baseline gap-2 mt-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-2xl font-extrabold text-[var(--ok)] serif"
  }, stats.avgYears, " yaş ", stats.avgRemMonths, " ay"))), /*#__PURE__*/React.createElement("div", {
    className: "photo-stat bg-[var(--card)] p-6 rounded-2xl shadow-sm border border-[var(--border)] select-none"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-[var(--ink-soft)] uppercase tracking-wider mb-1"
  }, "Resim Durumu"), /*#__PURE__*/React.createElement("div", {
    className: "mt-2 space-y-2"
  }, /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('resim-var'),
    title: "Resmi olanları listelemek için çift tıklayın",
    className: "photo-stat-btn flex justify-between items-center bg-[var(--paper)] p-2 rounded-lg border border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold"
  }, "📷 Resmi Olan"), /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold"
  }, stats.resimli)), /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('resim-yok'),
    title: "Resmi olmayanları listelemek için çift tıklayın",
    className: "photo-stat-btn flex justify-between items-center bg-[var(--paper)] p-2 rounded-lg border border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold"
  }, "🚫 Resmi Olmayan"), /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold"
  }, stats.resimsiz))), /*#__PURE__*/React.createElement(PhotoStatBar, {
    withPhoto: stats.resimli,
    total: stats.total
  })), /*#__PURE__*/React.createElement("div", {
    onDoubleClick: () => openDetail('sd'),
    title: "Sürekli devamsız öğrencileri listelemek için çift tıklayın",
    className: "bg-[var(--card)] p-6 rounded-2xl shadow-sm border border-[var(--border)] cursor-pointer select-none hover:border-[#B42318] hover:shadow-md transition-all"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-[var(--ink-soft)] uppercase tracking-wider mb-1"
  }, "Sürekli Devamsız"), /*#__PURE__*/React.createElement("div", {
    className: "flex items-baseline gap-2 mt-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-4xl font-extrabold serif",
    style: { color: stats.sd ? '#B42318' : 'var(--ink-soft)' }
  }, stats.sd), /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-[var(--ink-soft)]"
  }, "Fiilî mevcut: ", stats.total - stats.sd)), /*#__PURE__*/React.createElement("div", {
    className: "mt-2 flex flex-wrap gap-2"
  }, stats.sdByClass.length === 0 ? /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-semibold text-[var(--ink-soft)]"
  }, "İşaretli öğrenci yok") : stats.sdByClass.map(([k, n]) => /*#__PURE__*/React.createElement("span", {
    key: k,
    className: "text-xs font-bold px-2 py-1 rounded-lg bg-[var(--paper)] border border-[var(--border)]"
  }, k, ": ", n))))), /*#__PURE__*/React.createElement("div", {
    className: "dash-lower grid grid-cols-1 lg:grid-cols-3 gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "dash-side lg:col-span-1 space-y-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-6"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-bold serif text-[var(--ink)] border-b border-[var(--border)] pb-3 mb-4"
  }, "⭐ Ekstra Analizler"), /*#__PURE__*/React.createElement("ul", {
    className: "extra-list space-y-4 text-sm"
  }, /*#__PURE__*/React.createElement("li", {
    className: "flex flex-col"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)] uppercase text-xs font-bold"
  }, "En Küçük Öğrenci"), /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold"
  }, stats.minT ? `${stats.minT.name} (${Helpers.formatDateTR(stats.minT.str)})` : '-')), /*#__PURE__*/React.createElement("li", {
    className: "flex flex-col"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)] uppercase text-xs font-bold"
  }, "En Büyük Öğrenci"), /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold"
  }, stats.maxT ? `${stats.maxT.name} (${Helpers.formatDateTR(stats.maxT.str)})` : '-')), /*#__PURE__*/React.createElement("li", {
    className: "flex flex-col"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)] uppercase text-xs font-bold"
  }, "En Kısa İsim"), /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold"
  }, stats.minName || '-')), /*#__PURE__*/React.createElement("li", {
    className: "flex flex-col"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)] uppercase text-xs font-bold"
  }, "En Uzun İsim"), /*#__PURE__*/React.createElement("span", {
    className: "text-base font-bold"
  }, stats.maxName || '-')))), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-6"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-bold serif text-[var(--ink)] border-b border-[var(--border)] pb-3 mb-4"
  }, "🏆 Popüler İlk 10 İsim"), /*#__PURE__*/React.createElement("div", {
    className: "pop-names space-y-2"
  }, stats.topNames.map(([name, count], idx) => /*#__PURE__*/React.createElement("div", {
    key: idx,
    onDoubleClick: () => openNameDetail(name),
    title: "Bu isme sahip öğrencileri görmek için çift tıklayın",
    className: "flex justify-between items-center p-2 hover:bg-[var(--paper)] rounded-lg transition-colors cursor-pointer select-none"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)] mr-2"
  }, idx + 1, "."), name), /*#__PURE__*/React.createElement("span", {
    className: "bg-[var(--gold-soft)] text-[var(--ink)] px-2 py-0.5 rounded-lg text-xs font-bold"
  }, count))), stats.topNames.length === 0 && /*#__PURE__*/React.createElement("p", {
    className: "text-[var(--ink-soft)] text-sm"
  }, "Yeterli veri yok.")))), /*#__PURE__*/React.createElement("div", {
    className: "dash-zodiac lg:col-span-2 bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden flex flex-col"
  }, /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-5 bg-[var(--paper)] border-b border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-bold serif text-[var(--ink)]"
  }, "Cinsiyete Göre Burç Dağılımı")), /*#__PURE__*/React.createElement("div", {
    className: "overflow-x-auto flex-1 p-2"
  }, /*#__PURE__*/React.createElement("table", {
    /* tbl-compact: bilinçli olarak KARTA DÖNÜŞMEZ — dört sütunun üçü tek
       haneli sayı, kart görünümü burada okunurluğu bozardı. Mobilde
       yalnızca iç boşlukları ve yazı ölçüsü küçültülür (css > .tbl-compact). */
    className: "tbl-compact w-full text-sm text-left"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "text-[var(--ink-soft)] font-bold"
  }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4 border-b border-[var(--border)]"
  }, "Burç"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4 border-b border-[var(--border)] text-center"
  }, "👦 Erkek"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4 border-b border-[var(--border)] text-center"
  }, "👧 Kız"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4 border-b border-[var(--border)] text-center"
  }, "Toplam"))), /*#__PURE__*/React.createElement("tbody", {
    className: "divide-y divide-[var(--border)]"
  }, stats.zodiacStats.map((z, i) => /*#__PURE__*/React.createElement("tr", {
    key: i,
    className: "hover:bg-[var(--paper)] transition-colors"
  }, /*#__PURE__*/React.createElement("td", {
    onDoubleClick: () => openZodiacDetail(z.name),
    title: "Bu burca sahip tüm öğrencileri görmek için çift tıklayın",
    className: "px-6 py-3 font-bold cursor-pointer select-none"
  }, z.name), /*#__PURE__*/React.createElement("td", {
    onDoubleClick: () => openZodiacDetail(z.name, 'Erkek'),
    title: "Bu burca sahip erkek öğrencileri görmek için çift tıklayın",
    className: "px-6 py-3 text-center text-[var(--board)] text-base font-black cursor-pointer select-none hover:bg-[var(--board)]/10 transition-colors"
  }, z.erkek || '-'), /*#__PURE__*/React.createElement("td", {
    onDoubleClick: () => openZodiacDetail(z.name, 'Kız'),
    title: "Bu burca sahip kız öğrencileri görmek için çift tıklayın",
    className: "px-6 py-3 text-center text-[var(--pencil)] text-base font-black cursor-pointer select-none hover:bg-[var(--pencil)]/10 transition-colors"
  }, z.kiz || '-'), /*#__PURE__*/React.createElement("td", {
    onDoubleClick: () => openZodiacDetail(z.name),
    title: "Bu burca sahip tüm öğrencileri görmek için çift tıklayın",
    className: "px-6 py-3 text-center text-lg font-black bg-[var(--paper)]/70 cursor-pointer select-none hover:bg-[var(--gold-soft)] transition-colors"
  }, z.erkek + z.kiz || '-')))))))));
};