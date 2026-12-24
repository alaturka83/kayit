/* =========================================================================
   MODULE: KAYIT EKLE / GÜNCELLE
   ========================================================================= */
const StudentFormView = ({
  onSave,
  showToast,
  students,
  deferred,
  transferred,
  editingStudent,
  onCancelEdit
}) => {
  const fileInputRef = useRef(null);
  const emptyForm = {
    tc: '',
    fullName: '',
    birthDate: '',
    gender: 'Erkek',
    phone: '',
    studentNo: '',
    isForeign: false,
    isPreschool: false,
    hasMaterials: false
  };
  const [form, setForm] = useState(emptyForm);
  const [bulkPreview, setBulkPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);      // çift tıklama iki kayıt açmasın
  useEffect(() => {
    setForm(editingStudent ? { ...emptyForm, ...editingStudent } : emptyForm);
  }, [editingStudent]);
  const handleChange = e => {
    const {
      name,
      value,
      type,
      checked
    } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : name === 'studentNo' ? String(value).replace(/\D/g, '') : name === 'phone' ? Helpers.telGiris(value) : value
    }));
  };
  const handleSubmit = async e => {
    e.preventDefault();
    if (savingRef.current) return;
    if (!form.fullName || !form.birthDate) {
      showToast('Ad Soyad ve Doğum Tarihi zorunludur.', 'error');
      return;
    }
    if (!editingStudent && form.tc && deferred.some(d => d.tc === form.tc)) {
      showToast('Bu öğrenci "Kayıt Erteleyenler" listesinde. Önce oradan geri alınmalı.', 'error');
      return;
    }
    if (!editingStudent && form.tc && transferred && transferred.some(t => t.tc === form.tc)) {
      showToast('Bu öğrenci "Nakil Gidenler" listesinde. Önce oradan geri alınmalı.', 'error');
      return;
    }
    if (!editingStudent && !form.isForeign && form.tc && !Helpers.validateTC(form.tc)) {
      showToast('Geçersiz TC Kimlik Numarası!', 'error');
      return;
    }
    if (form.phone && !Helpers.validatePhone(form.phone)) {
      showToast('Geçersiz telefon! 5 ile başlayan 10 haneli bir numara girin (ör. 0532 456 65 65).', 'error');
      return;
    }
    if (form.tc && students.some(s => s.tc === form.tc && s.id !== form.id)) {
      showToast('Bu TC Kimlik numarasıyla bir kayıt zaten var!', 'error');
      return;
    }
    const studentData = {
      ...form,
      id: form.id || crypto.randomUUID(),
      fullName: Helpers.toTurkishProperCase(form.fullName),
      phone: Helpers.formatPhone(form.phone),
      studentNo: String(form.studentNo || '').trim(),
      nationality: editingStudent && editingStudent.nationality && !!form.isForeign === !!editingStudent.isForeign
        ? editingStudent.nationality : (form.isForeign ? 'Yabancı' : 'Türk'),
      createdAt: form.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    savingRef.current = true; setSaving(true);
    const ok = await onSave(studentData);
    savingRef.current = false; setSaving(false);
    if (editingStudent) return;
    /* Kaydedilemediyse yazılanlar kalır; aynı kimlikle yeniden denenir ki
       ilk istek aslında ulaştıysa öğrenci iki kez eklenmesin. */
    setForm(ok === false ? prev => ({ ...prev, id: studentData.id, createdAt: studentData.createdAt }) : emptyForm);
  };
  const handleDownloadTemplate = () => {
    if (!window.XLSX) return showToast('Excel kütüphanesi yükleniyor, tekrar deneyin.', 'error');
    const ws = window.XLSX.utils.aoa_to_sheet([['TC Kimlik No', 'Adı Soyadı', 'Doğum Tarihi', 'Cinsiyet', 'Uyruk']]);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'Sablon');
    window.XLSX.writeFile(wb, 'Ogrenci_Sablon.xlsx');
  };
  const handleFileUpload = e => {
    const file = e.target.files[0];
    if (!file || !window.XLSX) return;
    const reader = new FileReader();
    reader.onload = evt => {
      try {
        const wb = window.XLSX.read(evt.target.result, {
          type: 'binary'
        });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = window.XLSX.utils.sheet_to_json(ws, {
          header: 1,
          raw: true
        });
        const previewData = [];
        let validCount = 0,
          invalidCount = 0;
        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || row.length < 2) continue;
          let [tc, name, bDate, genderStr, nationalityStr] = row;
          const tcStr = tc ? String(tc).trim() : '';
          const nameStr = name ? String(name).trim() : '';
          const bDateParsed = Helpers.parseExcelDate(bDate);
          let gender = 'Erkek';
          if (genderStr && String(genderStr).trim().toLowerCase().startsWith('k')) gender = 'Kız';
          const nationality = Helpers.uyruk(nationalityStr);
          let isValid = true,
            reason = '';
          if (!nameStr) {
            isValid = false;
            reason = 'İsim eksik';
          } else if (!bDateParsed) {
            isValid = false;
            reason = 'Doğum tarihi eksik/hatalı';
          } else if (tcStr && (students.some(s => s.tc === tcStr) || previewData.some(p => p.tc === tcStr))) {
            isValid = false;
            reason = 'Sistemde/Listede mevcut TC';
          } else if (tcStr && deferred.some(d => d.tc === tcStr)) {
            isValid = false;
            reason = '"Kayıt Erteleyenler" listesinde mevcut';
          } else if (tcStr && transferred && transferred.some(t => t.tc === tcStr)) {
            isValid = false;
            reason = '"Nakil Gidenler" listesinde mevcut';
          }
          previewData.push({
            id: crypto.randomUUID(),
            tc: tcStr,
            fullName: Helpers.toTurkishProperCase(nameStr),
            birthDate: bDateParsed,
            gender,
            nationality,
            isValid,
            reason
          });
          isValid ? validCount++ : invalidCount++;
        }
        setBulkPreview({
          isOpen: true,
          previewData,
          validCount,
          invalidCount
        });
      } catch (err) {
        showToast('Excel okunurken hata oluştu. Lütfen şablonu kullanın.', 'error');
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };
  const handleConfirmBulkUpload = async () => {
    if (!bulkPreview || savingRef.current) return;
    const newStudents = bulkPreview.previewData.filter(d => d.isValid).map(d => ({
      id: d.id,
      tc: d.tc,
      fullName: d.fullName,
      birthDate: d.birthDate,
      gender: d.gender,
      nationality: d.nationality,
      phone: '',
      isForeign: d.nationality !== 'Türk',
      isPreschool: false,
      hasMaterials: false,
      createdAt: new Date().toISOString()
    }));
    if (newStudents.length > 0) {
      savingRef.current = true;
      const ok = await onSave(newStudents, true);
      savingRef.current = false;
      if (ok === false) return;          // liste açık kalsın, tekrar denenebilsin
    }
    setBulkPreview(null);
  };
  return /*#__PURE__*/React.createElement("div", {
    className: "max-w-4xl mx-auto anim-in"
  }, bulkPreview && /*#__PURE__*/React.createElement(BulkPreviewModal, {
    ...bulkPreview,
    onConfirm: handleConfirmBulkUpload,
    onCancel: () => setBulkPreview(null)
  }), !editingStudent && /*#__PURE__*/React.createElement("div", {
    className: "bulk-card bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] mb-6 flex flex-col md:flex-row items-center justify-between p-4 gap-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "font-bold serif text-[var(--ink)] text-lg mb-1"
  }, "Toplu Kayıt Yükleme"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs text-[var(--ink-soft)]"
  }, "Şablonu indirip doldurun, sonra topluca yükleyin.")), /*#__PURE__*/React.createElement("div", {
    className: "bulk-actions flex gap-3 flex-wrap justify-center"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: handleDownloadTemplate,
    className: "flex items-center gap-2 px-4 py-2.5 bg-[var(--ok-bg)] text-[var(--ok)] font-bold text-sm rounded-xl hover:brightness-95 transition-all"
  }, /*#__PURE__*/React.createElement(Icons.Download, null), " Şablon İndir"), /*#__PURE__*/React.createElement("button", {
    onClick: () => fileInputRef.current?.click(),
    className: "flex items-center gap-2 px-4 py-2.5 bg-[var(--board)] text-white font-bold text-sm rounded-xl hover:bg-[var(--board-soft)] shadow-md transition-colors"
  }, /*#__PURE__*/React.createElement(Icons.Upload, null), " Excel Yükle"), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: ".xlsx,.xls",
    ref: fileInputRef,
    onChange: handleFileUpload,
    className: "hidden"
  }))), /*#__PURE__*/React.createElement("div", {
    /* form-card: mobilde overflow'u serbest bırakılır ki alttaki "Kaydet"
       şeridi yapışkan (sticky) durabilsin — overflow:hidden bir kutunun
       içinde sticky çalışmaz. Koyu başlığın köşeleri CSS'te ayrıca
       yuvarlatılır, görünüm aynı kalır. */
    className: "form-card bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] overflow-hidden"
  }, /*#__PURE__*/React.createElement("div", {
    className: "form-card-head px-6 py-5 bg-[var(--board)] text-white flex justify-between items-center gap-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    className: "text-xl font-bold serif"
  }, editingStudent ? 'Öğrenci Kaydı Güncelle' : 'Manuel Öğrenci Ekle'), /*#__PURE__*/React.createElement("p", {
    className: "text-white/60 text-sm mt-1"
  }, editingStudent ? 'Mevcut bilgileri düzenliyorsunuz.' : 'Sisteme yeni bir aday kaydedin.')), editingStudent && /*#__PURE__*/React.createElement("button", {
    onClick: onCancelEdit,
    className: "px-4 py-2 bg-white/10 rounded-lg hover:bg-white/20 transition-colors text-sm font-bold whitespace-nowrap shrink-0"
  }, "İptal Et")), /*#__PURE__*/React.createElement("form", {
    onSubmit: handleSubmit,
    className: "p-6 space-y-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "form-grid grid grid-cols-1 md:grid-cols-2 gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-sm font-bold text-[var(--ink)]"
  }, "TC Kimlik No"), /*#__PURE__*/React.createElement("label", {
    className: "flex items-center gap-2 text-xs font-semibold text-[var(--ink-soft)] cursor-pointer"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    name: "isForeign",
    checked: form.isForeign,
    onChange: handleChange,
    className: "w-4 h-4 rounded accent-[var(--pencil)]"
  }), " Yabancı Uyruklu")), /*#__PURE__*/React.createElement("input", {
    type: "text",
    name: "tc",
    value: form.tc,
    onChange: handleChange,
    maxLength: 11,
    inputMode: "numeric",
    pattern: "[0-9]*",
    autoComplete: "off",
    placeholder: "11 haneli TC (isteğe bağlı)",
    className: "w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] focus:ring-2 focus:ring-[var(--gold-soft)] outline-none transition-all"
  })), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-sm font-bold text-[var(--ink)]"
  }, "Ad Soyad *"), /*#__PURE__*/React.createElement("input", {
    type: "text",
    name: "fullName",
    value: form.fullName,
    onChange: handleChange,
    placeholder: "Örn: Ahmet Yılmaz",
    className: "w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] focus:ring-2 focus:ring-[var(--gold-soft)] outline-none transition-all"
  })), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-sm font-bold text-[var(--ink)]"
  }, "Doğum Tarihi *"), /*#__PURE__*/React.createElement("input", {
    type: "date",
    name: "birthDate",
    value: form.birthDate,
    onChange: handleChange,
    className: "w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] focus:ring-2 focus:ring-[var(--gold-soft)] outline-none transition-all"
  })), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-sm font-bold text-[var(--ink)]"
  }, "Cinsiyet *"), /*#__PURE__*/React.createElement("select", {
    name: "gender",
    value: form.gender,
    onChange: handleChange,
    className: "w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none transition-all bg-white"
  }, /*#__PURE__*/React.createElement("option", {
    value: "Erkek"
  }, "Erkek"), /*#__PURE__*/React.createElement("option", {
    value: "Kız"
  }, "Kız"))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-sm font-bold text-[var(--ink)]"
  }, "Veli Telefonu"), /*#__PURE__*/React.createElement("div", {
    className: "tel-grup"
  }, /*#__PURE__*/React.createElement("span", {
    className: "tel-ghost",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("i", null, form.phone || '05'), Helpers.TEL_SABLON.slice((form.phone || '05').length)), /*#__PURE__*/React.createElement("input", {
    type: "tel",
    name: "phone",
    value: form.phone || '05',
    onChange: handleChange,
    onFocus: e => { const el = e.target; setTimeout(() => { try { el.setSelectionRange(el.value.length, el.value.length); } catch (x) {} }, 0); },
    onKeyDown: e => { if (e.key === 'Backspace' && e.target.selectionStart <= 2 && e.target.selectionEnd <= 2) e.preventDefault(); },
    inputMode: "numeric",
    autoComplete: "off",
    "aria-label": "Veli telefonu",
    className: "w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] focus:ring-2 focus:ring-[var(--gold-soft)] outline-none transition-all"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-2"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-sm font-bold text-[var(--ink)]"
  }, "Okul No ", /*#__PURE__*/React.createElement("span", {
    className: "text-xs font-medium text-[var(--ink-soft)]"
  }, "(isteğe bağlı)")), /*#__PURE__*/React.createElement("input", {
    type: "text",
    name: "studentNo",
    value: form.studentNo || '',
    onChange: handleChange,
    maxLength: 10,
    inputMode: "numeric",
    pattern: "[0-9]*",
    autoComplete: "off",
    placeholder: "Örn: 125",
    className: "w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] focus:ring-2 focus:ring-[var(--gold-soft)] outline-none transition-all"
  }))), /*#__PURE__*/React.createElement("div", {
    className: "form-flags pt-4 border-t border-[var(--border)] grid grid-cols-1 md:grid-cols-2 gap-4"
  }, /*#__PURE__*/React.createElement("label", {
    className: "flex items-center p-3 border border-[var(--border)] rounded-xl cursor-pointer hover:bg-[var(--paper)] transition-colors gap-3"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    name: "isPreschool",
    checked: form.isPreschool,
    onChange: handleChange,
    className: "w-5 h-5 rounded accent-[var(--pencil)]"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "font-bold text-sm text-[var(--ink)]"
  }, "Anasınıfı Durumu"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-medium text-[var(--ink-soft)]"
  }, "Aday anasınıfına gitti/gidiyor"))), /*#__PURE__*/React.createElement("label", {
    className: "flex items-center p-3 border border-[var(--border)] rounded-xl cursor-pointer hover:bg-[var(--paper)] transition-colors gap-3"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    name: "hasMaterials",
    checked: form.hasMaterials,
    onChange: handleChange,
    className: "w-5 h-5 rounded accent-[var(--pencil)]"
  }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "font-bold text-sm text-[var(--ink)]"
  }, "Malzeme Teslim"), /*#__PURE__*/React.createElement("p", {
    className: "text-xs font-medium text-[var(--ink-soft)]"
  }, "Kayıt malzemelerini teslim etti")))), /*#__PURE__*/React.createElement("div", {
    /* Mobilde bu şerit ekranın altına yapışır (css > .form-actions), böylece
       uzun formda "Kaydet" düğmesini aramak için sonuna kadar kaydırmak
       gerekmez. Masaüstünde eskisi gibi sağa yaslı normal bir satırdır. */
    className: "form-actions pt-4 flex justify-end"
  }, /*#__PURE__*/React.createElement("button", {
    type: "submit",
    disabled: saving,
    className: "px-6 py-3 text-base bg-[var(--pencil)] text-white font-bold rounded-xl shadow-md hover:bg-[var(--pencil-dark)] hover:shadow-lg transition-all active:scale-95"
  }, saving ? 'Kaydediliyor…' : editingStudent ? 'Değişiklikleri Kaydet' : 'Kayıt Oluştur')))));
};