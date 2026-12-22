/* =========================================================================
   MODULE: ÖĞRETMEN İLETİLERİ — BULUT SÜRÜMÜ
   Sınıf öğretmenlerinin ogretmen.html sayfasından gönderdiği mesajları
   listeler; okundu işaretleme ve silme işlemlerini yapar.
   ========================================================================= */
/* Bölüm sekmeleri yalnızca dar ekranda gerekiyor. Masaüstünde iki bölüm
   yan yana açık durur (bkz. MSG_SPLIT_QUERY), sekmeye gerek kalmaz. */
const MSG_SECTIONS = [
  { id: 'inbox',    ico: '✉️', title: 'Gelen İletiler', sub: 'Öğretmenlerle yazışma' },
  { id: 'announce', ico: '📢', title: 'Duyurular',      sub: 'Tüm okula ya da seçili şubelere' }
];

/* Bu genişlikten itibaren iki bölüm aynı anda, iki sütun hâlinde gösterilir.
   Altında tek sütun + sekme düzenine düşer. */
const MSG_SPLIT_QUERY = '(min-width: 1100px)';

const useMsgSplit = () => {
  const [split, setSplit] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia(MSG_SPLIT_QUERY).matches
      : false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(MSG_SPLIT_QUERY);
    const onChange = e => setSplit(e.matches);
    setSplit(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);                       // eski Safari
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, []);
  return split;
};

const MessagesView = ({
  showToast,
  onUnreadChange,
  classNames,
  classTeachers
}) => {
  /* İki bölüm tek ekranda: öğretmenlerden gelenler ve idarenin duyuruları. */
  const [section, setSection] = useState('inbox');   // 'inbox' | 'announce'
  const split = useMsgSplit();

  const sectionBtn = s => /*#__PURE__*/React.createElement("button", {
    key: s.id,
    type: "button",
    onClick: () => setSection(s.id),
    className: `msg-section-btn${section === s.id ? ' is-on' : ''}`
  }, /*#__PURE__*/React.createElement("span", { className: "msg-section-ico" }, s.ico),
     /*#__PURE__*/React.createElement("span", { className: "msg-section-text" },
       /*#__PURE__*/React.createElement("b", null, s.title),
       /*#__PURE__*/React.createElement("span", null, s.sub)));

  const sectionBar = /*#__PURE__*/React.createElement("div", {
    className: "msg-sections"
  }, MSG_SECTIONS.map(sectionBtn));

  const inbox = /*#__PURE__*/React.createElement(InboxView, {
    showToast: showToast,
    onUnreadChange: onUnreadChange,
    classNames: classNames,
    classTeachers: classTeachers
  });

  const announce = (typeof AnnouncementsView !== 'undefined'
    ? /*#__PURE__*/React.createElement(AnnouncementsView, {
        showToast: showToast,
        classNames: classNames
      })
    : /*#__PURE__*/React.createElement("div", {
        className: "bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6"
      }, "Duyuru modülü yüklenemedi: js/view-announcements.js dosyası eksik."));

  /* Geniş ekran: ikisi yan yana, sekme yok — biri okunurken diğerinde
     işlem yapılabilsin diye. Her sütun kendi başlık kartını zaten taşıyor. */
  if (split) {
    return /*#__PURE__*/React.createElement("div", { className: "msg-split" },
      /*#__PURE__*/React.createElement("div", { className: "msg-col" }, inbox),
      /*#__PURE__*/React.createElement("div", { className: "msg-col" }, announce));
  }

  /* Dar ekran: tek sütun, sekmeyle geçiş. */
  return /*#__PURE__*/React.createElement("div", { className: "space-y-4" },
    sectionBar,
    section === 'announce' ? announce : inbox);
};

const InboxView = ({
  showToast,
  onUnreadChange,
  classNames,
  classTeachers
}) => {
  /* Şube -> öğretmen eşleşmesi; yoksa liste eskisi gibi yalnız şube gösterir. */
  const teacherOf = c => (classTeachers && classTeachers[c]) || '';
  const classLabel = c => { const t = teacherOf(c); return t ? `${c} - ${t}` : c; };
  /* Yönetici de bir şubeye doğrudan mesaj açabilir (origin: 'admin').
     Öğretmen bu mesajı kendi panelinden cevaplar. */
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeClass, setComposeClass] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeBusy, setComposeBusy] = useState(false);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [pendingBulkDelete, setPendingBulkDelete] = useState(false);
  const [selected, setSelected] = useState([]);
  const [live, setLive] = useState(false);
  const [replyingId, setReplyingId] = useState(null);   // cevap kutusu açık olan ileti
  const [replyText, setReplyText] = useState('');
  const [schemaOk, setSchemaOk] = useState(true);   // cevap sütunları kurulu mu

  const replyingIdRef = useRef(null);
  useEffect(() => { replyingIdRef.current = replyingId; }, [replyingId]);

  const notifyUnread = list => {
    if (typeof onUnreadChange === 'function') {
      onUnreadChange(list.filter(m => !m.isRead).length);
    }
  };

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await DB.listMessages();
      if (typeof DB.replyColumnReady === 'function') {
        setSchemaOk(DB.replyColumnReady() !== false);
      }
      setMessages(data);
      notifyUnread(data);
      // Silinmiş/kaybolmuş kayıtlar seçimde asılı kalmasın.
      setSelected(prev => prev.filter(id => data.some(m => m.id === id)));
    } catch (e) {
      console.error(e);
      showToast('İletiler alınamadı: ' + (e.message || 'bağlantı hatası'), 'error');
    } finally {
      setLoading(false);
    }
  };

  /* ---------------------------------------------------------------------
     YOKLAMA — İKİ AŞAMALI
     Eski hâli 15 saniyede bir tam listeyi indiriyordu ve zamanlayıcıda
     document.hidden freni YOKTU: bu ekranda açık bırakılmış bir sekme,
     tarayıcı simge durumundayken ve gece boyunca da sorgu göndermeye devam
     ediyordu. Aylık kotayı asıl tüketen buydu.

     Yeni hâli önce birkaç yüz baytlık "imza"yı sorar (admin_messages_ozet).
     İmza değişmemişse hiçbir şey indirilmez. Değişmişse tam liste bir kez
     çekilir. Canlı bağlantı zaten çalıştığı için yoklama gerçekten yedek
     rolüne düşer; bu yüzden aralık 60 saniyeye çıkarıldı.
     --------------------------------------------------------------------- */
  const sonImzaRef = useRef('');

  useEffect(() => {
    let bitti = false;

    /* Tam indirme + ardından imzayı tazele. */
    const tazele = async (silent, imza) => {
      await load(silent);
      if (bitti) return;
      if (typeof imza === 'string' && imza) sonImzaRef.current = imza;
      else if (typeof DB.messagesFingerprint === 'function') {
        sonImzaRef.current = await DB.messagesFingerprint().catch(() => '');
      }
    };

    /* Ucuz kontrol: yalnızca gerçekten değiştiyse indir. */
    const yokla = async () => {
      if (bitti || document.hidden || replyingIdRef.current) return;
      if (typeof DB.messagesFingerprint !== 'function') { load(true); return; }
      let imza = '';
      try { imza = await DB.messagesFingerprint(); } catch (e) { return; }
      /* İmza alınamıyorsa (özet fonksiyonu henüz kurulmamış) eski
         davranışa dön — panel çalışmaya devam etsin. */
      if (!imza) { load(true); return; }
      if (imza !== sonImzaRef.current) await tazele(true, imza);
    };

    tazele(false);

    // Canlı bağlantı: yeni ileti geldiği anda liste tazelenir.
    const channel = typeof DB.subscribeMessages === 'function'
      ? DB.subscribeMessages(() => { if (!replyingIdRef.current) tazele(true); }, status => setLive(status === 'SUBSCRIBED'))
      : null;
    const timer = setInterval(yokla, 60000);
    const onWake = () => { yokla(); };
    window.addEventListener('focus', onWake);
    document.addEventListener('visibilitychange', onWake);
    return () => {
      bitti = true;
      clearInterval(timer);
      window.removeEventListener('focus', onWake);
      document.removeEventListener('visibilitychange', onWake);
      if (channel) DB.unsubscribe(channel);
    };
  }, []);

  const applyLocal = next => {
    setMessages(next);
    notifyUnread(next);
  };

  const handleToggleRead = async msg => {
    setBusyId(msg.id);
    try {
      await DB.markMessageRead(msg.id, !msg.isRead);
      applyLocal(messages.map(m => m.id === msg.id ? { ...m, isRead: !msg.isRead } : m));
    } catch (e) {
      console.error(e);
      showToast('İşlem yapılamadı: ' + (e.message || 'bağlantı hatası'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAll = async () => {
    if (!messages.some(m => !m.isRead)) return;
    try {
      await DB.markAllMessagesRead();
      applyLocal(messages.map(m => ({ ...m, isRead: true })));
      showToast('Tüm iletiler okundu olarak işaretlendi.', 'success');
    } catch (e) {
      console.error(e);
      showToast('İşlem yapılamadı: ' + (e.message || 'bağlantı hatası'), 'error');
    }
  };

  const handleComposeSend = async () => {
    const sinif = composeClass;
    const metin = composeBody.trim();
    if (!sinif) return showToast('Mesajı göndereceğiniz şubeyi seçin.', 'error');
    if (metin.length < 3) return showToast('Mesajınızı yazın.', 'error');
    setComposeBusy(true);
    try {
      await DB.sendMessageToClass(sinif, metin, teacherOf(sinif));
      showToast(sinif + ' şubesine mesajınız iletildi.', 'success');
      setComposeOpen(false);
      setComposeBody('');
      setComposeClass('');
      load(true);
    } catch (e) {
      console.error(e);
      showToast('Gönderilemedi: ' + (e.message || 'bağlantı hatası'), 'error');
    } finally {
      setComposeBusy(false);
    }
  };

  const handleReplyOpen = msg => {
    setReplyingId(msg.id);
    setReplyText(msg.reply || '');
  };
  const handleReplyCancel = () => {
    setReplyingId(null);
    setReplyText('');
  };

  const handleReplySave = async msg => {
    const text = replyText.trim();
    if (text.length < 2) {
      showToast('Lütfen cevabınızı yazın.', 'error');
      return;
    }
    setBusyId(msg.id);
    try {
      const now = await DB.replyToMessage(msg.id, text, msg.className);
      applyLocal(messages.map(m => m.id === msg.id
        ? { ...m, reply: text, repliedAt: now || new Date().toISOString(), isRead: true }
        : m));
      setReplyingId(null);
      setReplyText('');
      showToast('Cevabınız öğretmene iletildi.', 'success');
      load(true);          // veritabanından doğrula: kayıt gerçekten oluştu mu
    } catch (e) {
      console.error(e);
      showToast('Cevap gönderilemedi: ' + (e.message || 'bağlantı hatası'), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReplyRemove = async msg => {
    if (!window.confirm('Bu cevap silinecek ve öğretmenin ekranından kalkacak. Onaylıyor musunuz?')) return;
    try {
      await DB.removeReply(msg.id, msg.className);
      applyLocal(messages.map(m => m.id === msg.id ? { ...m, reply: '', repliedAt: '' } : m));
      setReplyingId(null);
      setReplyText('');
      showToast('Cevap kaldırıldı.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Cevap kaldırılamadı: ' + (e.message || 'bağlantı hatası'), 'error');
    }
  };

  const handleDelete = async () => {
    const msg = pendingDelete;
    setPendingDelete(null);
    if (!msg) return;
    try {
      await DB.deleteMessage(msg.id);
      applyLocal(messages.filter(m => m.id !== msg.id));
      setSelected(prev => prev.filter(id => id !== msg.id));
      showToast('İleti gelen kutunuzdan kaldırıldı.', 'success');
    } catch (e) {
      console.error(e);
      showToast('İleti kaldırılamadı: ' + (e.message || 'bağlantı hatası'), 'error');
    }
  };

  const toggleSelect = id => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const allVisibleSelected = ids => ids.length > 0 && ids.every(id => selected.includes(id));

  const handleToggleSelectAll = ids => {
    if (allVisibleSelected(ids)) {
      // Görünen listenin seçimini kaldır, diğer filtredeki seçimlere dokunma.
      setSelected(prev => prev.filter(id => !ids.includes(id)));
    } else {
      setSelected(prev => [...new Set([...prev, ...ids])]);
    }
  };

  const handleBulkDelete = async () => {
    setPendingBulkDelete(false);
    const ids = selected.slice();
    if (!ids.length) return;
    try {
      if (typeof DB.deleteMessages === 'function') {
        await DB.deleteMessages(ids);
      } else {
        for (const id of ids) await DB.deleteMessage(id);
      }
      applyLocal(messages.filter(m => !ids.includes(m.id)));
      setSelected([]);
      showToast(`${ids.length} ileti gelen kutunuzdan kaldırıldı.`, 'success');
    } catch (e) {
      console.error(e);
      showToast('İletiler kaldırılamadı: ' + (e.message || 'bağlantı hatası'), 'error');
      load(true);
    }
  };

  const formatDate = iso => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const unreadCount = messages.filter(m => !m.isRead).length;
  const visible = filter === 'unread' ? messages.filter(m => !m.isRead) : messages;
  const visibleIds = visible.map(m => m.id);
  const allSelected = allVisibleSelected(visibleIds);
  const selectedCount = selected.length;

  const filterBtn = (id, label) => /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setFilter(id),
    className: `px-4 py-2 text-xs font-bold rounded-lg transition-colors ${filter === id ? 'bg-[var(--board)] text-white shadow-sm' : 'bg-[var(--paper)] text-[var(--ink-soft)] hover:bg-[var(--gold-soft)]'}`
  }, label);

  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-4 anim-in messages-view"
  },
  /*#__PURE__*/React.createElement(ConfirmModal, {
    isOpen: pendingBulkDelete,
    title: "Seçili İletiler Kutunuzdan Kaldırılsın mı?",
    message: `Seçtiğiniz ${selectedCount} ileti gelen kutunuzdan kaldırılacak. Öğretmenin kendi panelindeki kopyası ve varsa cevabınız yerinde kalır.`,
    confirmText: "Evet, Kaldır",
    onConfirm: handleBulkDelete,
    onCancel: () => setPendingBulkDelete(false)
  }),
  /*#__PURE__*/React.createElement(ConfirmModal, {
    isOpen: !!pendingDelete,
    title: "İleti Kutunuzdan Kaldırılsın mı?",
    message: pendingDelete
      ? `${pendingDelete.className} şubesinden gelen ileti gelen kutunuzdan kaldırılacak. Öğretmenin panelindeki kopyası ve varsa cevabınız yerinde kalır.`
      : '',
    confirmText: "Evet, Kaldır",
    onConfirm: handleDelete,
    onCancel: () => setPendingDelete(null)
  }),

  /* --- Kurulum uyarısı: cevap sütunları yoksa cevaplama çalışmaz --- */
  !schemaOk && /*#__PURE__*/React.createElement("div", {
    className: "msg-setup-warn"
  }, /*#__PURE__*/React.createElement("b", null, "⚠️ Cevaplama özelliği veritabanında kurulu değil."),
     /*#__PURE__*/React.createElement("p", null,
       "Supabase panelinde SQL Editor'ı açıp depodaki ",
       /*#__PURE__*/React.createElement("b", null, "supabase/supabase-ogretmen-mesaj.sql"),
       " dosyasını çalıştırın. Doğru projede çalıştırdığınızdan emin olun: bu uygulamanın Supabase adresi ",
       /*#__PURE__*/React.createElement("b", null, (typeof CONFIG !== 'undefined' ? CONFIG.SUPABASE_URL : '')),
       ". Kurulum yapılmadan yazdığınız cevaplar kaydedilmez ve öğretmene ulaşmaz.")),

  /* ------------------------------ BAŞLIK ------------------------------ */
  /*#__PURE__*/React.createElement("div", {
    className: "msg-panel bg-[var(--card)] rounded-2xl shadow-sm border border-[var(--border)] p-5"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[var(--border)] pb-3"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    className: "text-lg font-bold serif flex items-center gap-2"
  }, "✉️ Öğretmen İletileri"), /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)] mt-0.5 msg-intro"
  }, "Sınıf öğretmenlerinin ", /*#__PURE__*/React.createElement("b", null, "ogretmen.html"), " sayfasından gönderdiği mesajlar. Sildiğiniz ileti yalnızca sizin kutunuzdan kalkar; öğretmenin kopyası etkilenmez."), /*#__PURE__*/React.createElement("p", {
    className: live ? "msg-live" : "msg-live is-off"
  }, live ? "🟢 Canlı bağlantı açık — yeni ileti anında düşer." : "⏱️ Canlı bağlantı yok — liste 15 saniyede bir tazelenir.")), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 msg-toolbar msg-toolbar-inbox"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => load(),
    disabled: loading,
    className: "px-4 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors shadow-sm disabled:opacity-50 whitespace-nowrap"
  }, loading ? "Yükleniyor…" : "🔄 Yenile"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleMarkAll,
    disabled: !unreadCount,
    className: "px-4 py-2 bg-[var(--ok-bg)] text-[var(--ok)] text-xs font-bold rounded-lg hover:brightness-95 transition-all disabled:opacity-40 whitespace-nowrap"
  }, "Tümünü Okundu Yap"), !composeOpen && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setComposeOpen(true),
    className: "px-4 py-2 bg-[var(--board)] text-white text-xs font-bold rounded-lg hover:bg-[var(--board-soft)] transition-colors shadow-sm whitespace-nowrap"
  }, "✏️ Yeni Mesaj"))),

  /* --- Yöneticinin bir şubeye doğrudan mesaj açması --- */
  composeOpen && /*#__PURE__*/React.createElement("div", { className: "duy-form" },
    /*#__PURE__*/React.createElement("h3", null, "Şubeye Mesaj Gönder"),
    /*#__PURE__*/React.createElement("label", null, "Şube"),
    /*#__PURE__*/React.createElement("select", {
      className: "duy-select",
      value: composeClass,
      onChange: e => setComposeClass(e.target.value)
    }, /*#__PURE__*/React.createElement("option", { value: "" }, "Şube seçin…"),
       (classNames || []).map(c => /*#__PURE__*/React.createElement("option", { key: c, value: c }, classLabel(c)))),
    /*#__PURE__*/React.createElement("label", null, "Mesajınız"),
    /*#__PURE__*/React.createElement("textarea", {
      value: composeBody, rows: 4, maxLength: 2000,
      placeholder: "Şube öğretmenine iletmek istediğinizi yazın…",
      onChange: e => setComposeBody(e.target.value)
    }),
    /*#__PURE__*/React.createElement("div", { className: "duy-count" }, composeBody.length + " / 2000"),
    /*#__PURE__*/React.createElement("p", { className: "duy-hint" },
      "Mesaj yalnızca seçtiğiniz şubenin öğretmenine gider ve öğretmen buna cevap yazabilir. Tüm okula duyuru yapmak için \"Duyurular\" bölümünü kullanın."),
    /*#__PURE__*/React.createElement("div", { className: "duy-actions" },
      /*#__PURE__*/React.createElement("button", {
        type: "button", onClick: handleComposeSend, disabled: composeBusy,
        className: "msg-btn msg-btn-send"
      }, composeBusy ? "Gönderiliyor…" : "Mesajı Gönder"),
      /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: () => { setComposeOpen(false); setComposeBody(''); },
        className: "msg-btn msg-btn-read"
      }, "Vazgeç"))),

  /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-2 pt-4 msg-filters"
  }, filterBtn('all', `Tümü (${messages.length})`), filterBtn('unread', `Okunmamış (${unreadCount})`)),
  visible.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "msg-tools"
  }, /*#__PURE__*/React.createElement("label", {
    className: "msg-tool-check"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    className: "msg-check",
    checked: allSelected,
    onChange: () => handleToggleSelectAll(visibleIds)
  }), allSelected ? "Seçimi Kaldır" : "Tümünü Seç"), /*#__PURE__*/React.createElement("span", {
    className: "msg-tool-count"
  }, selectedCount > 0 ? `${selectedCount} ileti seçildi` : "Silmek istediklerinizi işaretleyin"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setPendingBulkDelete(true),
    disabled: !selectedCount,
    className: "msg-btn msg-btn-del"
  }, selectedCount > 0 ? `Seçilenleri Sil (${selectedCount})` : "Seçilenleri Sil"))),

  /* ------------------------------ LİSTE ------------------------------ */
  loading && !messages.length && /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] rounded-2xl border border-[var(--border)] p-8 text-center text-sm font-semibold text-[var(--ink-soft)]"
  }, "İletiler yükleniyor…"),

  !loading && !visible.length && /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--card)] rounded-2xl border border-[var(--border)] p-8 text-center"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-3xl mb-2"
  }, "📭"), /*#__PURE__*/React.createElement("p", {
    className: "text-sm font-bold text-[var(--ink)]"
  }, filter === 'unread' ? "Okunmamış ileti yok." : "Henüz ileti gelmemiş."), /*#__PURE__*/React.createElement("p", {
    className: "text-[11px] font-medium text-[var(--ink-soft)] mt-1"
  }, "Öğretmenler sınıf listelerini açtıktan sonra \"Yöneticiye Mesaj\" düğmesiyle buraya yazabilir.")),

  visible.map(m => /*#__PURE__*/React.createElement("div", {
    key: m.id,
    className: (m.isRead ? "msg-card" : "msg-card is-unread") + (selected.includes(m.id) ? " is-selected" : "")
  }, /*#__PURE__*/React.createElement("div", {
    className: "msg-head"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    className: "msg-check",
    "aria-label": "İletiyi seç",
    checked: selected.includes(m.id),
    onChange: () => toggleSelect(m.id)
  }), /*#__PURE__*/React.createElement("span", {
    className: "msg-class"
  }, m.className || "—"), /*#__PURE__*/React.createElement("span", {
    className: "msg-teacher"
  }, m.origin === 'admin' ? "Sizin açtığınız yazışma" : (m.teacherName || "Sınıf öğretmeni")),
     m.origin === 'admin' && /*#__PURE__*/React.createElement("span", {
       className: "msg-from-admin"
     }, "İDAREDEN"),
     !m.isRead && /*#__PURE__*/React.createElement("span", {
    className: "msg-new"
  }, "YENİ"), /*#__PURE__*/React.createElement("span", {
    className: "msg-date"
  }, formatDate(m.createdAt))), /*#__PURE__*/React.createElement("p", {
    className: "msg-body"
  }, m.body),

  /* --- Cevap bölümü: yazılmış cevap ya da açık cevap kutusu --- */
  (replyingId === m.id && m.origin !== 'admin')
    ? /*#__PURE__*/React.createElement("div", { className: "msg-reply-box" },
        /*#__PURE__*/React.createElement("textarea", {
          value: replyText,
          maxLength: 2000,
          rows: 3,
          autoFocus: true,
          placeholder: "Öğretmene iletilecek cevabı yazın…",
          onChange: e => setReplyText(e.target.value)
        }),
        /*#__PURE__*/React.createElement("div", { className: "msg-actions", style: { marginTop: 8 } },
          /*#__PURE__*/React.createElement("button", {
            type: "button",
            onClick: () => handleReplySave(m),
            disabled: busyId === m.id,
            className: "msg-btn msg-btn-send"
          }, busyId === m.id ? "Gönderiliyor…" : "Cevabı Gönder"),
          /*#__PURE__*/React.createElement("button", {
            type: "button",
            onClick: handleReplyCancel,
            className: "msg-btn msg-btn-read"
          }, "Vazgeç"),
          m.reply && /*#__PURE__*/React.createElement("button", {
            type: "button",
            onClick: () => handleReplyRemove(m),
            className: "msg-btn msg-btn-del"
          }, "Cevabı Kaldır")))
    : (m.reply
        ? /*#__PURE__*/React.createElement("div", { className: "msg-reply" },
            /*#__PURE__*/React.createElement("div", { className: "msg-reply-head" },
              m.origin === 'admin' ? "↩️ Öğretmenin cevabı" : "↩️ Cevabınız",
              /*#__PURE__*/React.createElement("span", { className: "msg-date" }, formatDate(m.repliedAt))),
            /*#__PURE__*/React.createElement("p", { className: "msg-body", style: { margin: 0 } }, m.reply))
        : null),

  /*#__PURE__*/React.createElement("div", {
    className: "msg-actions"
  }, m.origin !== 'admin' && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => handleReplyOpen(m),
    className: "msg-btn msg-btn-send"
  }, m.reply ? "✏️ Cevabı Düzenle" : "↩️ Cevapla"),
     m.origin === 'admin' && !m.reply && /*#__PURE__*/React.createElement("span", {
       className: "msg-wait"
     }, "⏳ Öğretmenin cevabı bekleniyor"),
     /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => handleToggleRead(m),
    disabled: busyId === m.id,
    className: "msg-btn msg-btn-read"
  }, m.isRead ? "Okunmadı Yap" : "Okundu Yap"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setPendingDelete(m),
    className: "msg-btn msg-btn-del"
  }, "Sil")))));
};
