/* =========================================================================
   MODULE: ERTELENENLER / İPTALLER
   ========================================================================= */
const DeferredView = ({
  deferred,
  onRestore,
  onDelete
}) => {
  const [confirmModal, setConfirmModal] = useState(null);
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const s = Helpers.normalizeTR(search);
    return deferred.filter(st => Helpers.normalizeTR(st.tc).includes(s) || Helpers.normalizeTR(st.fullName).includes(s));
  }, [deferred, search]);
  const requestRestore = student => setConfirmModal({
    title: 'Kaydı Geri Al',
    confirmText: 'Evet, Geri Al',
    isDestructive: false,
    message: `${student.fullName} adlı öğrencinin kaydı aktif listeye geri alınacaktır. Onaylıyor musunuz?`,
    onConfirm: () => {
      onRestore(student);
      setConfirmModal(null);
    }
  });
  const requestDelete = student => setConfirmModal({
    title: 'Kaydı Kalıcı Olarak Sil',
    confirmText: 'Evet, Kalıcı Sil',
    isDestructive: true,
    message: `${student.fullName} adlı öğrencinin kaydı sistemden kalıcı olarak silinecektir. Bu işlem geri alınamaz. Onaylıyor musunuz?`,
    onConfirm: () => {
      onDelete(student);
      setConfirmModal(null);
    }
  });

  const handleExportExcel = () => {
    if (!window.XLSX) return alert('Excel kütüphanesi yüklenemedi. Sayfayı yenileyin.');
    const wb = window.XLSX.utils.book_new();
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

    const data = [
      [{ v: 'KAYIT ERTELEYENLER / İPTALLER LİSTESİ', t: 's', s: titleStyle }, '', '', '', '', ''],
      [{ v: `Oluşturulma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`, t: 's', s: dateStyle }, '', '', '', '', ''],
      [],
      [
        { v: 'Sıra No', t: 's', s: headerStyle },
        { v: 'TC Kimlik No', t: 's', s: headerStyle },
        { v: 'Adı Soyadı', t: 's', s: headerStyle },
        { v: 'Doğum Tarihi', t: 's', s: headerStyle },
        { v: 'Cinsiyet', t: 's', s: headerStyle },
        { v: 'İptal Tarihi', t: 's', s: headerStyle }
      ]
    ];

    filtered.forEach((st, idx) => {
      const style = idx % 2 === 0 ? rowEven : rowOdd;
      const leftStyle = {
        ...style,
        alignment: { horizontal: 'left', vertical: 'center' },
        font: { ...style.font, bold: true }
      };
      const formattedDeferredAt = st.deferredAt ? new Date(st.deferredAt).toLocaleString('tr-TR') : '-';
      data.push([
        { v: idx + 1, t: 'n', s: style },
        { v: st.tc || '-', t: 's', s: style },
        { v: st.fullName, t: 's', s: leftStyle },
        { v: Helpers.formatDateTR(st.birthDate), t: 's', s: style },
        { v: st.gender || 'Erkek', t: 's', s: style },
        { v: formattedDeferredAt, t: 's', s: style }
      ]);
    });

    const ws = window.XLSX.utils.aoa_to_sheet(data);
    ws['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } }
    ];
    ws['!cols'] = [
      { wch: 8 },
      { wch: 15 },
      { wch: 30 },
      { wch: 14 },
      { wch: 10 },
      { wch: 22 }
    ];

    for (let c = 1; c <= 5; c++) {
      const addr = window.XLSX.utils.encode_cell({ r: 0, c });
      if (!ws[addr]) ws[addr] = { t: 's', v: '', s: titleStyle };
    }

    window.XLSX.utils.book_append_sheet(wb, ws, 'Ertelenenler_Listesi');
    window.XLSX.writeFile(wb, DosyaAdi.yap('Ertelenenler ve İptaller Listesi') + '.xlsx');
  };

  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-6 anim-in"
  }, /*#__PURE__*/React.createElement(ConfirmModal, {
    isOpen: !!confirmModal,
    ...confirmModal,
    onCancel: () => setConfirmModal(null)
  }), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--pencil)] px-6 py-5 rounded-2xl shadow-sm text-white flex flex-col md:flex-row items-center justify-between gap-4 page-hero"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-4 w-full md:w-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-white/20 p-3 rounded-xl shrink-0"
  }, /*#__PURE__*/React.createElement(Icons.Archive, null)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    className: "text-xl font-bold serif"
  }, "Kayıt Erteleyenler / İptaller"), /*#__PURE__*/React.createElement("p", {
    className: "text-white/70 text-sm mt-1 font-medium"
  }, "Sistemden çıkarılan öğrencilerin kaydı. Gerekirse geri alabilirsiniz."))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 w-full md:w-auto justify-end hdr-actions"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: handleExportExcel,
    className: "flex items-center gap-2 px-4 py-2.5 bg-white text-[var(--pencil)] font-bold text-sm rounded-xl hover:bg-[var(--paper)] transition-all shadow-md whitespace-nowrap"
  }, /*#__PURE__*/React.createElement(Icons.Download, null), " Excele Aktar"))), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] p-4 rounded-2xl shadow-sm border border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative w-full max-w-xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "absolute inset-y-0 left-4 flex items-center text-[var(--ink-soft)]"
  }, /*#__PURE__*/React.createElement(Icons.Search, null)), /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "TC Kimlik veya isim ile ara...",
    value: search,
    onChange: e => setSearch(e.target.value),
    className: "w-full pl-12 pr-4 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-[var(--paper)] font-medium"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "overflow-x-auto scrollbar-thin"
  }, /*#__PURE__*/React.createElement("table", {
    className: "tbl-cards w-full text-sm text-left whitespace-nowrap"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "bg-[var(--paper)] text-[var(--ink)] font-bold border-b border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "Sıra"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "TC Kimlik No"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "Adı Soyadı"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "Doğum Tarihi"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4"
  }, "İptal Tarihi"), /*#__PURE__*/React.createElement("th", {
    className: "px-6 py-4 text-right"
  }, "İşlemler"))), /*#__PURE__*/React.createElement("tbody", {
    className: "divide-y divide-[var(--border)]"
  }, filtered.length === 0 ? /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: "6",
    className: "px-6 py-16 text-center text-[var(--ink-soft)] text-base font-medium"
  }, deferred.length === 0 ? "Kayıt erteleyen öğrenci bulunmuyor." : "Arama kriterlerine uygun kayıt bulunamadı.")) : filtered.map((st, i) => /*#__PURE__*/React.createElement("tr", {
    key: st.id,
    className: "hover:bg-[var(--paper)]/60 transition-colors"
  }, /*#__PURE__*/React.createElement("td", {
    "data-label": "Sıra",
    className: "px-6 py-4 text-[var(--ink-soft)] font-bold"
  }, i + 1), /*#__PURE__*/React.createElement("td", {
    "data-label": "TC Kimlik No",
    className: "px-6 py-4 font-bold"
  }, st.tc || '-'), /*#__PURE__*/React.createElement("td", {
    "data-label": "Adı Soyadı",
    className: "px-6 py-4 font-extrabold"
  }, st.fullName), /*#__PURE__*/React.createElement("td", {
    "data-label": "Doğum Tarihi",
    className: "px-6 py-4 font-semibold"
  }, Helpers.formatDateTR(st.birthDate)), /*#__PURE__*/React.createElement("td", {
    "data-label": "İptal Tarihi",
    className: "px-6 py-4 text-[var(--pencil)] font-bold"
  }, new Date(st.deferredAt).toLocaleString('tr-TR')), /*#__PURE__*/React.createElement("td", {
    "data-label": "İşlemler",
    className: "px-6 py-4 text-right"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center justify-end gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => requestRestore(st),
    className: "flex items-center gap-2 px-3 py-1.5 bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--board)] hover:text-white rounded-lg transition-colors text-xs font-bold"
  }, /*#__PURE__*/React.createElement(Icons.Restore, null), " Geri Al"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => requestDelete(st),
    title: "Kaydı Kalıcı Olarak Sil",
    className: "p-2 text-[var(--ink-soft)] hover:text-white hover:bg-[var(--pencil)] rounded-lg transition-colors"
  }, /*#__PURE__*/React.createElement(Icons.Trash, null)))))))))));
};