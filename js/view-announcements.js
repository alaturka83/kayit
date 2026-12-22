/* =========================================================================
   MODULE: İDAREDEN DUYURULAR
   -------------------------------------------------------------------------
   Yöneticinin öğretmen panellerine duyuru göndermesini sağlar. Duyuru,
   öğretmen sınıf listesini açtığında bir kez pencere olarak çıkar; sonra
   öğretmenin "İdareden Duyurular" arşivinde tarih–saatiyle durur.

   Görülme takibi: öğretmen pencereyi kapattığında şube adı ve saat
   kaydedilir; burada "12 şubeden 9'u gördü" biçiminde gösterilir ve
   görmeyen şubeler tek tek listelenir.

   Kurulum: supabase/supabase-duyurular.sql çalıştırılmış olmalı.
   ========================================================================= */
const AnnouncementsView = ({
  showToast,
  classNames
}) => {
  const [items, setItems] = useState([]);
  const [reads, setReads] = useState({});
  const [loading, setLoading] = useState(true);
  const [setupError, setSetupError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);      // düzenlenen duyuru (yoksa yeni)
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [openReads, setOpenReads] = useState(null);  // görülme dökümü açık duyuru id

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [level, setLevel] = useState('bilgi');
  const [hedefTumu, setHedefTumu] = useState(true);
  const [hedefler, setHedefler] = useState([]);
  const [expires, setExpires] = useState('');

  const subeler = Array.isArray(classNames) ? classNames : [];

  const load = async () => {
    setLoading(true);
    try {
      const [list, r] = await Promise.all([
        DB.listAnnouncements(),
        DB.listAnnouncementReads().catch(() => ({}))
      ]);
      setItems(list);
      setReads(r || {});
      setSetupError('');
    } catch (e) {
      console.error(e);
      setSetupError(e && e.message ? e.message : 'Duyurular alınamadı.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setTitle(''); setBody(''); setLevel('bilgi');
    setHedefTumu(true); setHedefler([]); setExpires('');
    setEditing(null);
  };

  const openNew = () => { resetForm(); setFormOpen(true); };

  const openEdit = a => {
    setEditing(a);
    setTitle(a.title);
    setBody(a.body);
    setLevel(a.level || 'bilgi');
    setHedefTumu(!a.targetClasses.length);
    setHedefler(a.targetClasses.slice());
    setExpires(a.expiresAt ? String(a.expiresAt).slice(0, 10) : '');
    setFormOpen(true);
  };

  const toggleHedef = c => {
    setHedefler(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]);
  };

  const handleSave = async () => {
    const t = title.trim(), b = body.trim();
    if (t.length < 3) return showToast('Duyuru başlığını yazın.', 'error');
    if (b.length < 5) return showToast('Duyuru metnini yazın.', 'error');
    if (!hedefTumu && !hedefler.length) return showToast('En az bir şube seçin ya da "Tüm şubeler"i işaretleyin.', 'error');

    const veri = {
      title: t,
      body: b,
      level,
      targetClasses: hedefTumu ? [] : hedefler,
      isActive: editing ? editing.isActive : true,
      /* Gün sonuna kadar geçerli olsun: 23:59'a kadar pencere olarak çıkar. */
      expiresAt: expires ? new Date(expires + 'T23:59:59').toISOString() : null
    };

    setBusy(true);
    try {
      if (editing) {
        await DB.updateAnnouncement(editing.id, veri);
        showToast('Duyuru güncellendi.', 'success');
      } else {
        await DB.createAnnouncement(veri);
        showToast('Duyuru yayınlandı. Öğretmenler panellerini açtığında görecek.', 'success');
      }
      setFormOpen(false);
      resetForm();
      load();
    } catch (e) {
      console.error(e);
      showToast('Kaydedilemedi: ' + (e.message || 'bağlantı hatası'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async a => {
    try {
      await DB.setAnnouncementActive(a.id, !a.isActive);
      setItems(items.map(x => x.id === a.id ? { ...x, isActive: !a.isActive } : x));
      showToast(a.isActive ? 'Duyuru yayından kaldırıldı.' : 'Duyuru yeniden yayında.', 'success');
    } catch (e) {
      showToast('İşlem yapılamadı: ' + (e.message || 'bağlantı hatası'), 'error');
    }
  };

  const handleDelete = async () => {
    const a = pendingDelete;
    setPendingDelete(null);
    if (!a) return;
    try {
      await DB.deleteAnnouncement(a.id);
      setItems(items.filter(x => x.id !== a.id));
      showToast('Duyuru silindi.', 'success');
    } catch (e) {
      showToast('Silinemedi: ' + (e.message || 'bağlantı hatası'), 'error');
    }
  };

  const formatDate = iso => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const seviyeAdi = l => l === 'onemli' ? 'ÖNEMLİ' : (l === 'guncelleme' ? 'GÜNCELLEME' : 'BİLGİ');

  /** Bu duyurunun ulaşması gereken şubeler. */
  const hedefListesi = a => (a.targetClasses.length ? a.targetClasses : subeler);

  const levelBtn = (id, label) => /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setLevel(id),
    className: `duy-lvl duy-lvl-${id}` + (level === id ? ' is-on' : '')
  }, label);

  /* ----------------------------- FORM ----------------------------- */
  const form = /*#__PURE__*/React.createElement("div", {
    className: "duy-form"
  },
    /*#__PURE__*/React.createElement("h3", null, editing ? "Duyuruyu Düzenle" : "Yeni Duyuru"),

    /*#__PURE__*/React.createElement("label", null, "Başlık"),
    /*#__PURE__*/React.createElement("input", {
      type: "text", value: title, maxLength: 120,
      placeholder: "Örn. Sisteme yeni özellik eklendi",
      onChange: e => setTitle(e.target.value)
    }),

    /*#__PURE__*/React.createElement("label", null, "Duyuru metni"),
    /*#__PURE__*/React.createElement("textarea", {
      value: body, rows: 5, maxLength: 3000,
      placeholder: "Öğretmenlerin ekranında görünecek metni yazın…",
      onChange: e => setBody(e.target.value)
    }),
    /*#__PURE__*/React.createElement("div", { className: "duy-count" }, body.length + " / 3000"),

    /*#__PURE__*/React.createElement("label", null, "Önem düzeyi"),
    /*#__PURE__*/React.createElement("div", { className: "duy-lvl-row" },
      levelBtn('bilgi', 'ℹ️ Bilgi'),
      levelBtn('guncelleme', '✨ Güncelleme'),
      levelBtn('onemli', '❗ Önemli')),

    /*#__PURE__*/React.createElement("label", null, "Kimlere gidecek?"),
    /*#__PURE__*/React.createElement("label", { className: "duy-check" },
      /*#__PURE__*/React.createElement("input", {
        type: "checkbox", checked: hedefTumu,
        onChange: () => setHedefTumu(v => !v)
      }), "Tüm şubeler"),
    !hedefTumu && /*#__PURE__*/React.createElement("div", { className: "duy-sube-grid" },
      subeler.length
        ? subeler.map(c => /*#__PURE__*/React.createElement("label", {
            key: c,
            className: "duy-sube" + (hedefler.includes(c) ? ' is-on' : '')
          }, /*#__PURE__*/React.createElement("input", {
            type: "checkbox", checked: hedefler.includes(c), onChange: () => toggleHedef(c)
          }), c))
        : /*#__PURE__*/React.createElement("p", { className: "duy-hint" },
            "Henüz şube tanımlı değil. Önce öğrencilere şube atayın.")),

    /*#__PURE__*/React.createElement("label", null, "Son geçerlilik tarihi (isteğe bağlı)"),
    /*#__PURE__*/React.createElement("input", {
      type: "date", value: expires, onChange: e => setExpires(e.target.value)
    }),
    /*#__PURE__*/React.createElement("p", { className: "duy-hint" },
      "Bu tarihten sonra duyuru pencere olarak çıkmaz; öğretmenin arşivinde kalır. Boş bırakırsanız süresiz geçerlidir."),

    /*#__PURE__*/React.createElement("div", { className: "duy-actions" },
      /*#__PURE__*/React.createElement("button", {
        type: "button", onClick: handleSave, disabled: busy,
        className: "msg-btn msg-btn-send"
      }, busy ? "Kaydediliyor…" : (editing ? "Değişiklikleri Kaydet" : "Duyuruyu Yayınla")),
      /*#__PURE__*/React.createElement("button", {
        type: "button", onClick: () => { setFormOpen(false); resetForm(); },
        className: "msg-btn msg-btn-read"
      }, "Vazgeç")));

  /* ----------------------------- LİSTE ----------------------------- */
  return /*#__PURE__*/React.createElement("div", { className: "space-y-4 anim-in messages-view" },

    /*#__PURE__*/React.createElement(ConfirmModal, {
      isOpen: !!pendingDelete,
      title: "Duyuru Silinsin mi?",
      message: pendingDelete
        ? `"${pendingDelete.title}" başlıklı duyuru kalıcı olarak silinecek. Öğretmenlerin arşivinden de kalkar. Bu işlem geri alınamaz.`
        : '',
      confirmText: "Evet, Sil",
      isDestructive: true,
      onConfirm: handleDelete,
      onCancel: () => setPendingDelete(null)
    }),

    setupError && /*#__PURE__*/React.createElement("div", { className: "msg-setup-warn" },
      /*#__PURE__*/React.createElement("b", null, "⚠️ Duyuru sistemi veritabanında kurulu değil."),
      /*#__PURE__*/React.createElement("p", null,
        "Supabase panelinde SQL Editor'ı açıp depodaki ",
        /*#__PURE__*/React.createElement("b", null, "supabase/supabase-duyurular.sql"),
        " dosyasını çalıştırın. Sunucu mesajı: ", setupError)),

    /*#__PURE__*/React.createElement("div", {
      className: "msg-panel bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5"
    },
      /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[var(--border)] pb-3"
      },
        /*#__PURE__*/React.createElement("div", null,
          /*#__PURE__*/React.createElement("h2", { className: "text-lg font-bold serif flex items-center gap-2" }, "📢 Duyurular"),
          /*#__PURE__*/React.createElement("p", { className: "text-[11px] font-medium text-[var(--ink-soft)] mt-0.5 msg-intro" },
            "Yayınladığınız duyuru, öğretmen sınıf listesini açtığında bir kez pencere olarak çıkar; sonra öğretmenin arşivinde kalır.")),
        /*#__PURE__*/React.createElement("div", { className: "flex items-center gap-2 msg-toolbar msg-toolbar-duy" },
          /*#__PURE__*/React.createElement("button", {
            type: "button", onClick: load, disabled: loading,
            className: "px-4 py-2 bg-[var(--paper)] text-[var(--ink-soft)] text-xs font-bold rounded-lg hover:bg-[var(--gold-soft)] transition-colors disabled:opacity-50 whitespace-nowrap"
          }, loading ? "Yükleniyor…" : "🔄 Yenile"),
          !formOpen && /*#__PURE__*/React.createElement("button", {
            type: "button", onClick: openNew,
            className: "px-4 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors shadow-sm whitespace-nowrap"
          }, "✏️ Yeni Duyuru"))),

      formOpen && form),

    loading && !items.length && /*#__PURE__*/React.createElement("div", {
      className: "bg-[var(--card)] rounded-2xl border border-[var(--border)] p-8 text-center text-sm font-semibold text-[var(--ink-soft)]"
    }, "Duyurular yükleniyor…"),

    !loading && !items.length && !setupError && /*#__PURE__*/React.createElement("div", {
      className: "bg-[var(--card)] rounded-2xl border border-[var(--border)] p-8 text-center"
    },
      /*#__PURE__*/React.createElement("div", { className: "text-3xl mb-2" }, "📢"),
      /*#__PURE__*/React.createElement("p", { className: "text-sm font-bold text-[var(--ink)]" }, "Henüz duyuru yayınlamadınız."),
      /*#__PURE__*/React.createElement("p", { className: "text-[11px] font-medium text-[var(--ink-soft)] mt-1" },
        "\"Yeni Duyuru\" ile sistem güncellemelerini, toplantı çağrılarını ya da hatırlatmaları öğretmenlere iletebilirsiniz.")),

    items.map(a => {
      const hedef = hedefListesi(a);
      const gorenler = reads[a.id] || [];
      const gorenAdlar = gorenler.map(g => g.className);
      const gormeyenler = hedef.filter(c => gorenAdlar.indexOf(c) === -1);
      const acik = openReads === a.id;

      return /*#__PURE__*/React.createElement("div", {
        key: a.id,
        className: "duy-card duy-" + (a.level || 'bilgi') + (a.isActive ? '' : ' is-off')
      },
        /*#__PURE__*/React.createElement("div", { className: "duy-head" },
          /*#__PURE__*/React.createElement("span", { className: "duy-badge duy-b-" + (a.level || 'bilgi') }, seviyeAdi(a.level)),
          /*#__PURE__*/React.createElement("span", { className: "duy-title" }, a.title),
          !a.isActive && /*#__PURE__*/React.createElement("span", { className: "duy-off" }, "YAYINDA DEĞİL"),
          /*#__PURE__*/React.createElement("span", { className: "msg-date" }, formatDate(a.createdAt))),

        /*#__PURE__*/React.createElement("p", { className: "msg-body" }, a.body),

        /*#__PURE__*/React.createElement("div", { className: "duy-meta" },
          /*#__PURE__*/React.createElement("span", null, "🎯 ",
            a.targetClasses.length ? a.targetClasses.join(', ') : 'Tüm şubeler'),
          a.expiresAt && /*#__PURE__*/React.createElement("span", null, "⏳ ",
            formatDate(a.expiresAt).slice(0, 10), " tarihine kadar")),

        /*#__PURE__*/React.createElement("button", {
          type: "button",
          onClick: () => setOpenReads(acik ? null : a.id),
          className: "duy-reads" + (gormeyenler.length ? '' : ' is-full')
        }, `👁 ${gorenler.length}/${hedef.length} şube gördü`,
           /*#__PURE__*/React.createElement("span", { className: "duy-caret" }, acik ? "▲" : "▼")),

        acik && /*#__PURE__*/React.createElement("div", { className: "duy-read-box" },
          gorenler.length
            ? /*#__PURE__*/React.createElement("div", { className: "duy-read-list" },
                gorenler.map(g => /*#__PURE__*/React.createElement("div", { key: g.className, className: "duy-read-row" },
                  /*#__PURE__*/React.createElement("b", null, g.className),
                  g.teacherName ? /*#__PURE__*/React.createElement("span", null, g.teacherName) : null,
                  /*#__PURE__*/React.createElement("span", { className: "msg-date" }, formatDate(g.seenAt)))))
            : /*#__PURE__*/React.createElement("p", { className: "duy-hint" }, "Henüz kimse görmedi."),
          gormeyenler.length
            ? /*#__PURE__*/React.createElement("p", { className: "duy-missing" },
                "Görmeyenler: ", gormeyenler.join(', '))
            : null),

        /*#__PURE__*/React.createElement("div", { className: "msg-actions" },
          /*#__PURE__*/React.createElement("button", {
            type: "button", onClick: () => openEdit(a), className: "msg-btn msg-btn-send"
          }, "✏️ Düzenle"),
          /*#__PURE__*/React.createElement("button", {
            type: "button", onClick: () => handleToggleActive(a), className: "msg-btn msg-btn-read"
          }, a.isActive ? "Yayından Kaldır" : "Yeniden Yayınla"),
          /*#__PURE__*/React.createElement("button", {
            type: "button", onClick: () => setPendingDelete(a), className: "msg-btn msg-btn-del"
          }, "Sil")));
    }));
};
