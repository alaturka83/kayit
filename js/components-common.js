/* =========================================================================
   MODULE: ORTAK ARAYÜZ PARÇALARI (Toast, Onay Modalı, Toplu Önizleme)
   ========================================================================= */
const Toast = ({
  toast
}) => {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return /*#__PURE__*/React.createElement("div", {
    className: `toast-wrap fixed top-4 right-4 z-[9999] flex items-center gap-3 px-5 py-3 rounded-xl shadow-xl border anim-in ${isError ? 'bg-red-50 border-red-200 text-red-800' : 'bg-[var(--ok-bg)] border-[var(--ok)]/30 text-[var(--ok)]'}`
  }, isError ? /*#__PURE__*/React.createElement(Icons.Alert, null) : /*#__PURE__*/React.createElement(Icons.Check, null), /*#__PURE__*/React.createElement("span", {
    className: "font-semibold text-sm"
  }, toast.message));
};
const ConfirmModal = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Evet, Onaylıyorum',
  isDestructive = true
}) => {
  if (!isOpen) return null;
  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "modal-overlay fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-sheet bg-[var(--card)] rounded-2xl shadow-xl w-full max-w-md overflow-hidden anim-in"
  }, /*#__PURE__*/React.createElement("div", {
    className: "p-6"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold serif text-[var(--ink)] mb-2"
  }, title), /*#__PURE__*/React.createElement("p", {
    className: "text-[var(--ink-soft)] leading-relaxed text-sm"
  }, message)), /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--paper)] flex justify-end gap-3 border-t border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onCancel,
    className: "px-5 py-2.5 rounded-xl text-[var(--ink)] font-bold text-sm hover:bg-[var(--gold-soft)] transition-colors"
  }, "İptal"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onConfirm,
    className: `px-5 py-2.5 rounded-xl text-white font-bold text-sm shadow-sm transition-colors ${isDestructive ? 'bg-[var(--pencil)] hover:bg-[var(--pencil-dark)]' : 'bg-[var(--board)] hover:bg-[var(--board-soft)]'}`
  }, confirmText)))), document.body);
};
const ActionChoiceModal = ({
  isOpen,
  student,
  onDefer,
  onTransfer,
  onCancel
}) => {
  if (!isOpen || !student) return null;
  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "modal-overlay fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-sheet bg-[var(--card)] rounded-2xl shadow-xl w-full max-w-md overflow-hidden anim-in"
  }, /*#__PURE__*/React.createElement("div", {
    className: "p-6"
  }, /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold serif text-[var(--ink)] mb-2"
  }, "Kayıt İşlemi"), /*#__PURE__*/React.createElement("p", {
    className: "text-[var(--ink-soft)] leading-relaxed text-sm"
  }, /*#__PURE__*/React.createElement("b", null, student.fullName), " (TC: ", student.tc || '-', ") adlı öğrenci için bir işlem seçin.")), /*#__PURE__*/React.createElement("div", {
    className: "px-6 pb-6 flex flex-col gap-3"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onDefer,
    className: "flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl text-white font-bold text-sm shadow-sm transition-colors bg-[var(--pencil)] hover:bg-[var(--pencil-dark)]"
  }, /*#__PURE__*/React.createElement(Icons.Archive, null), "Kaydı Ertele"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onTransfer,
    className: "flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl text-white font-bold text-sm shadow-sm transition-colors bg-[var(--board)] hover:bg-[var(--board-soft)]"
  }, /*#__PURE__*/React.createElement(Icons.Transfer, null), "Nakil Gitti")), /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--paper)] flex justify-end border-t border-[var(--border)]"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onCancel,
    className: "px-5 py-2.5 rounded-xl text-[var(--ink)] font-bold text-sm hover:bg-[var(--gold-soft)] transition-colors"
  }, "İptal")))), document.body);
};
const BulkPreviewModal = ({
  isOpen,
  previewData,
  validCount,
  invalidCount,
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;
  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "modal-overlay fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-sheet modal-sheet-tall bg-[var(--card)] rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-full overflow-hidden anim-in"
  }, /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--board)] text-white flex justify-between items-center shrink-0"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold serif"
  }, "Toplu Kayıt Önizleme"), /*#__PURE__*/React.createElement("p", {
    className: "text-white/60 text-xs mt-1"
  }, "Eklenecek ve atlanacak kayıtları inceleyip onaylayın.")), /*#__PURE__*/React.createElement("button", {
    onClick: onCancel,
    className: "text-white/60 hover:text-white transition-colors p-1"
  }, /*#__PURE__*/React.createElement(Icons.X, null))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-4 p-5 bg-[var(--paper)] border-b border-[var(--border)] shrink-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex-1 bg-white p-4 rounded-xl shadow-sm border border-[var(--ok)]/20 flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-10 h-10 bg-[var(--ok-bg)] text-[var(--ok)] rounded-full flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icons.Check, null)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[var(--ink-soft)] font-bold uppercase text-[10px]"
  }, "Başarılı Kayıtlar"), /*#__PURE__*/React.createElement("p", {
    className: "text-2xl font-black text-[var(--ok)]"
  }, validCount, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-[var(--ink-soft)]"
  }, "Eklenecek")))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 bg-white p-4 rounded-xl shadow-sm border border-[var(--pencil)]/20 flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-10 h-10 bg-red-50 text-[var(--pencil)] rounded-full flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icons.Alert, null)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[var(--ink-soft)] font-bold uppercase text-[10px]"
  }, "Hatalı Kayıtlar"), /*#__PURE__*/React.createElement("p", {
    className: "text-2xl font-black text-[var(--pencil)]"
  }, invalidCount, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-[var(--ink-soft)]"
  }, "Atlanacak"))))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 overflow-y-auto p-5 bg-white scrollbar-thin"
  }, /*#__PURE__*/React.createElement("table", {
    className: "w-full text-sm text-left"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "bg-[var(--paper)] text-[var(--ink)] font-bold border-b border-[var(--border)] sticky top-0"
  }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "TC Kimlik No"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Adı Soyadı"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Uyruk"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Durum"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Açıklama"))), /*#__PURE__*/React.createElement("tbody", {
    className: "divide-y divide-[var(--border)]"
  }, previewData.map((row, idx) => /*#__PURE__*/React.createElement("tr", {
    key: idx,
    className: row.isValid ? '' : 'bg-red-50/50'
  }, /*#__PURE__*/React.createElement("td", {
    className: "px-4 py-3 font-medium"
  }, row.tc || '-'), /*#__PURE__*/React.createElement("td", {
    className: "px-4 py-3 font-bold"
  }, row.fullName || '-'), /*#__PURE__*/React.createElement("td", {
    className: "px-4 py-3"
  }, row.nationality), /*#__PURE__*/React.createElement("td", {
    className: "px-4 py-3"
  }, row.isValid ? /*#__PURE__*/React.createElement("span", {
    className: "px-2 py-1 bg-[var(--ok-bg)] text-[var(--ok)] text-xs font-bold rounded-md"
  }, "Eklenecek") : /*#__PURE__*/React.createElement("span", {
    className: "px-2 py-1 bg-red-100 text-[var(--pencil-dark)] text-xs font-bold rounded-md"
  }, "Atlanacak")), /*#__PURE__*/React.createElement("td", {
    className: "px-4 py-3 text-xs font-medium"
  }, row.isValid ? /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ok)]"
  }, "Sorun yok") : /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--pencil)] font-bold"
  }, row.reason))))))), /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--paper)] flex justify-end gap-3 border-t border-[var(--border)] shrink-0"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onCancel,
    className: "px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-[var(--gold-soft)] transition-colors"
  }, "İptal Et"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onConfirm,
    disabled: validCount === 0,
    className: "px-6 py-2.5 rounded-xl text-white font-bold text-sm shadow-md transition-colors bg-[var(--board)] hover:bg-[var(--board-soft)] disabled:opacity-40 disabled:cursor-not-allowed"
  }, validCount, " Kaydı Sisteme Yükle")))), document.body);
};
/* =========================================================================
   SÜREKLİ DEVAMSIZ — ortak parçalar
   Kurulum: supabase/supabase-surekli-devamsiz.sql
   ========================================================================= */
const SD = {
  /* Bugünün tarihi (yerel saat) — YYYY-AA-GG */
  today() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  },
  /* Liste satırında / çıktıda kısa açıklama: "01.10.2026'dan beri · not" */
  detail(st) {
    if (!st || !st.chronicAbsent) return '';
    const parts = [];
    if (st.chronicAbsentSince) parts.push(Helpers.formatDateTR(st.chronicAbsentSince) + ' tarihinden beri');
    if (st.chronicAbsentNote) parts.push(st.chronicAbsentNote);
    return parts.join(' · ');
  },
  /* İşaretleyen: e-posta kısmı öğretmene gösterilmediği gibi listede de kısaltılır */
  by(st) {
    const b = (st && st.chronicAbsentBy) || '';
    return b.replace(/^İdare.*$/, 'İdare');
  },
  ACTIONS: { isaretlendi: 'İşaretlendi', guncellendi: 'Güncellendi', kaldirildi: 'Kaldırıldı' }
};

/* Kırmızı "SD" rozeti. Üzerine gelince başlangıç tarihi ve açıklama görünür. */
const SDBadge = ({ student, onClick }) => {
  if (!student || !student.chronicAbsent) return null;
  const tip = 'Sürekli devamsız' + (SD.detail(student) ? ' — ' + SD.detail(student) : '') +
    (student.chronicAbsentBy ? ' (İşaretleyen: ' + SD.by(student) + ')' : '');
  return /*#__PURE__*/React.createElement("span", {
    className: "sd-badge",
    title: tip,
    onClick: onClick ? e => { e.stopPropagation(); onClick(student); } : undefined,
    role: onClick ? 'button' : undefined
  }, "SD");
};

/* İşaretleme / güncelleme / kaldırma penceresi (yönetici paneli). */
const ChronicAbsentModal = ({ student, onSave, onClose }) => {
  const isMarked = !!(student && student.chronicAbsent);
  const [since, setSince] = useState(student && student.chronicAbsentSince ? String(student.chronicAbsentSince).slice(0, 10) : SD.today());
  const [note, setNote] = useState((student && student.chronicAbsentNote) || '');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState(null);
  useEffect(() => {
    if (!student) return;
    let iptal = false;
    DB.chronicAbsenceLog(3650, student.id).then(r => { if (!iptal) setLog(r); });
    return () => { iptal = true; };
  }, [student && student.id]);
  if (!student) return null;
  const run = async flag => {
    if (busy) return;
    if (flag && since && since > SD.today()) return alert('Başlangıç tarihi ileri bir tarih olamaz.');
    setBusy(true);
    const ok = await onSave(student, flag, since, note);
    setBusy(false);
    if (ok !== false) onClose();
  };
  const inputCls = "w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none bg-white font-medium";
  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "modal-overlay fixed inset-0 z-[999] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4",
    onClick: e => { if (e.target === e.currentTarget && !busy) onClose(); }
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-sheet bg-[var(--card)] rounded-2xl shadow-xl w-full max-w-md overflow-hidden anim-in"
  }, /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--board)] text-white flex justify-between items-start gap-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "text-lg font-bold serif"
  }, isMarked ? 'Sürekli Devamsız — Düzenle' : 'Sürekli Devamsız Olarak İşaretle'), /*#__PURE__*/React.createElement("p", {
    className: "text-white/70 text-xs mt-1 font-semibold"
  }, student.fullName, student.className ? ' · ' + student.className : '', student.studentNo ? ' · No: ' + student.studentNo : '')), /*#__PURE__*/React.createElement("button", {
    type: "button", onClick: onClose, disabled: busy,
    className: "text-white/60 hover:text-white p-1"
  }, /*#__PURE__*/React.createElement(Icons.X, null))), /*#__PURE__*/React.createElement("div", {
    className: "p-6 space-y-4"
  }, /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-[var(--ink-soft)] leading-relaxed"
  }, "Öğrenci kaydı silinmez; sınıf listelerinde yerinde ", /*#__PURE__*/React.createElement("b", null, "(SD)"), " işaretiyle gösterilir ve fiilî mevcuda sayılmaz. Şube öğretmenine bildirim gider."), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase block mb-1"
  }, "Devamsızlık başlangıcı"), /*#__PURE__*/React.createElement("input", {
    type: "date", value: since, max: SD.today(),
    onChange: e => setSince(e.target.value), className: inputCls
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("label", {
    className: "text-xs font-bold text-[var(--ink-soft)] uppercase block mb-1"
  }, "Açıklama (isteğe bağlı)"), /*#__PURE__*/React.createElement("textarea", {
    rows: 2, maxLength: 300, value: note,
    placeholder: "Ör. Aileye ulaşılamıyor, yurt dışında olabilir",
    onChange: e => setNote(e.target.value), className: inputCls + ' resize-none'
  })), isMarked && student.chronicAbsentBy && /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-[var(--ink-soft)]"
  }, "İşaretleyen: ", /*#__PURE__*/React.createElement("b", null, student.chronicAbsentBy)), log && log.length > 0 && /*#__PURE__*/React.createElement("details", {
    className: "text-xs"
  }, /*#__PURE__*/React.createElement("summary", {
    className: "cursor-pointer font-bold text-[var(--ink-soft)]"
  }, "Geçmiş (", log.length, ")"), /*#__PURE__*/React.createElement("ul", {
    className: "mt-2 space-y-1 max-h-32 overflow-auto scrollbar-thin"
  }, log.map(l => /*#__PURE__*/React.createElement("li", {
    key: l.id, className: "flex gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tabular-nums text-[var(--ink-soft)] shrink-0"
  }, new Date(l.created_at).toLocaleDateString('tr-TR')), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("b", null, SD.ACTIONS[l.action] || l.action), " — ", l.actor, l.note ? ' · ' + l.note : '')))))), /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--paper)] flex flex-wrap justify-between gap-3 border-t border-[var(--border)]"
  }, isMarked ? /*#__PURE__*/React.createElement("button", {
    type: "button", disabled: busy, onClick: () => run(false),
    className: "px-4 py-2.5 rounded-xl font-bold text-sm bg-[var(--ok-bg)] text-[var(--ok)] hover:brightness-95 disabled:opacity-50"
  }, "✓ Okula döndü — işareti kaldır") : /*#__PURE__*/React.createElement("span", null), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 ml-auto"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button", onClick: onClose, disabled: busy,
    className: "px-4 py-2.5 rounded-xl text-[var(--ink)] font-bold text-sm hover:bg-[var(--gold-soft)]"
  }, "Vazgeç"), /*#__PURE__*/React.createElement("button", {
    type: "button", disabled: busy, onClick: () => run(true),
    className: "px-4 py-2.5 rounded-xl text-white font-bold text-sm bg-[var(--pencil)] hover:bg-[var(--pencil-dark)] disabled:opacity-50"
  }, busy ? 'Kaydediliyor…' : (isMarked ? 'Güncelle' : 'İşaretle')))))), document.body);
};
