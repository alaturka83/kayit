/* =========================================================================
   MODULE: ÖĞRENCİ FOTOĞRAFLARI
   -------------------------------------------------------------------------
   • Toplu yükleme: seçilen klasördeki resimler, DOSYA ADI = OKUL NUMARASI
     kuralıyla öğrencilere eşlenir (ör. 125.jpg -> okul no 125).
   • Manuel yükleme: tek bir öğrenci seçilip resmi yüklenir / değiştirilir;
     kaydetmeden önce resim büyütülüp küçültülür ve çerçeveye yerleştirilir.
   Resimler tarayıcıda 400 px'e küçültülüp JPEG'e çevrilir (≈20-40 KB), özel
   Storage kovasına yüklenir. Kurulum: supabase/supabase-ogrenci-foto.sql
   Stil için tailwind.css derlenmiş olduğundan yeni yerleşimler satır içi
   (inline) stille yazıldı.
   ========================================================================= */
const _h = React.createElement;

const PHOTO_MAX_PX = 400;
const PHOTO_EXT = /\.(jpe?g|png|webp|gif|bmp)$/i;

/* Resmi en uzun kenarı PHOTO_MAX_PX olacak şekilde küçültüp JPEG Blob döner. */
function resizePhoto(file, maxPx, quality) {
  maxPx = maxPx || PHOTO_MAX_PX; quality = quality || 0.85;
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const hgt = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = hgt;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';            // saydam PNG siyah çıkmasın
        ctx.fillRect(0, 0, w, hgt);
        ctx.drawImage(img, 0, 0, w, hgt);
        canvas.toBlob(b => b ? resolve(b) : reject(new Error('Resim dönüştürülemedi')), 'image/jpeg', quality);
      } catch (e) { reject(e); }
      finally { URL.revokeObjectURL(url); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Resim okunamadı: ' + file.name)); };
    img.src = url;
  });
}

/* Blob -> data: adresi (öğretmen paneli küçük resmi için). */
function blobToDataURL(blob) {
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
}
/* Dosyadan hem 400 px'lik ana resmi hem 240 px'lik küçük kopyayı üretir. */
async function preparePhoto(file) {
  const blob = await resizePhoto(file);
  let thumb = '';
  try { thumb = await blobToDataURL(await resizePhoto(file, 240, 0.8)); } catch (e) {}
  return { blob, thumb };
}

/* "007" ile "7" aynı numara sayılsın. Rakam değilse olduğu gibi (küçük harf). */
function _noKey(v) {
  const t = String(v == null ? '' : v).trim();
  return /^\d+$/.test(t) ? String(parseInt(t, 10)) : t.toLocaleLowerCase('tr-TR');
}

/* Küçük yuvarlak öğrenci resmi; resim yoksa baş harf(ler). */
const PhotoAvatar = ({ student, url, size = 44, onClick }) => {
  const initials = (student.fullName || '?').trim().split(/\s+/).slice(0, 2)
    .map(w => w.charAt(0).toLocaleUpperCase('tr-TR')).join('');
  const box = {
    width: size, height: size, borderRadius: '50%', flexShrink: 0, overflow: 'hidden',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--gold-soft)', color: 'var(--ink-soft)', fontWeight: 800,
    fontSize: Math.round(size * 0.36), border: '2px solid var(--border)',
    cursor: onClick ? 'pointer' : 'default', padding: 0
  };
  return _h('button', {
    type: 'button',
    onClick: e => { e.stopPropagation(); if (onClick) onClick(student); },
    title: url ? 'Resmi değiştir' : 'Resim yükle',
    style: box
  }, url
    ? _h('img', { src: url, alt: student.fullName, loading: 'lazy', style: { width: '100%', height: '100%', objectFit: 'cover' } })
    : initials);
};

const _modalShell = (title, subtitle, onClose, body, footer, opts) => {
  opts = opts || {};
  return ReactDOM.createPortal(
    _h('div', {
      className: 'modal-overlay fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6',
      onClick: e => { if (opts.dismissable && e.target === e.currentTarget) onClose(); }
    },
      _h('div', { className: 'modal-sheet ' + (opts.compact ? 'modal-sheet-compact ms-sm' : 'modal-sheet-tall ms-md') + ' bg-[var(--card)] rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-full overflow-hidden anim-in' },
        _h('div', { className: 'ms-head' },
          _h('div', { style: { minWidth: 0 } },
            _h('h3', { className: 'serif' }, title),
            subtitle && _h('p', null, subtitle)),
          _h('button', { type: 'button', onClick: onClose, className: 'ms-close', title: 'Kapat', 'aria-label': 'Kapat' }, _h(Icons.X, null))),
        _h('div', { className: 'ms-body flex-1 overflow-auto bg-white scrollbar-thin' }, body),
        footer && _h('div', { className: 'ms-foot' }, footer))),
    document.body);
};

const _btn = (extra) => Object.assign({
  padding: '10px 18px', borderRadius: 12, fontWeight: 700, fontSize: 14, cursor: 'pointer', border: 'none'
}, extra || {});

/* Resmi olup küçük kopyası olmayan öğrencilerin kopyasını, depodaki mevcut
   resimden üretir (yeniden yükleme gerekmez). { ok, fail, total } döner. */
async function syncPhotoThumbs(students, onProgress) {
  const have = await DB.photoThumbIds();
  const todo = students.filter(s => s.photoPath && !have.has(s.id));
  const urls = await DB.studentPhotoUrls(todo.map(s => s.photoPath));
  let i = 0, done = 0, ok = 0, fail = 0;
  const worker = async () => {
    while (i < todo.length) {
      const st = todo[i++];
      try {
        const url = urls[st.photoPath];
        if (!url) throw new Error('bağlantı yok');
        const r = await fetch(url);
        if (!r.ok) throw new Error('indirilemedi');
        const thumb = await blobToDataURL(await resizePhoto(await r.blob(), 240, 0.8));
        await DB.saveStudentThumb(st.id, thumb);
        ok++;
      } catch (e) { console.warn('küçük resim üretilemedi', st.fullName, e); fail++; }
      done++;
      if (onProgress) onProgress(done, todo.length);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return { ok, fail, total: todo.length };
}

/* ----------------------------- TOPLU YÜKLEME ----------------------------- */
const PhotoBulkModal = ({ files, students, onClose, onDone, showToast }) => {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, failed: 0 });

  /* Eşleştirme: okul no -> öğrenci; dosya adı (uzantısız) -> okul no. */
  const plan = useMemo(() => {
    const byNo = new Map();
    students.forEach(s => { if (s.studentNo) byNo.set(_noKey(s.studentNo), s); });
    const images = files.filter(f => PHOTO_EXT.test(f.name));
    const skipped = files.length - images.length;
    const pick = new Map();           // öğrenci id -> {student, file}
    const unmatched = [];
    let duplicates = 0;
    images.forEach(f => {
      const base = f.name.replace(/\.[^.]+$/, '');
      const st = byNo.get(_noKey(base));
      if (!st) { unmatched.push(f.name); return; }
      if (pick.has(st.id)) duplicates++;
      pick.set(st.id, { student: st, file: f });     // aynı numara tekrarlarsa sonuncu geçerli
    });
    const matched = Array.from(pick.values());
    const matchedIds = new Set(matched.map(m => m.student.id));
    const noPhoto = students.filter(s => s.studentNo && !matchedIds.has(s.id) && !s.photoPath).length;
    const noNumber = students.filter(s => !s.studentNo).length;
    return { matched, unmatched, skipped, duplicates, noPhoto, noNumber, imageCount: images.length };
  }, [files, students]);

  const start = async () => {
    setBusy(true);
    const total = plan.matched.length;
    let done = 0, failed = 0;
    setProgress({ done: 0, total, failed: 0 });
    const updates = {};
    let idx = 0;
    const worker = async () => {
      while (idx < total) {
        const item = plan.matched[idx++];
        try {
          const { blob, thumb } = await preparePhoto(item.file);
          const path = await DB.uploadStudentPhoto(item.student.id, blob, thumb);
          updates[item.student.id] = path;
        } catch (e) {
          console.error('Fotoğraf yüklenemedi', item.file.name, e);
          failed++;
        }
        done++;
        setProgress({ done, total, failed });
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    onDone(updates);
    const ok = total - failed;
    if (showToast) showToast(failed ? `${ok} resim yüklendi, ${failed} resim yüklenemedi.` : `${ok} öğrenci resmi yüklendi.`, failed ? 'error' : 'success');
    onClose();
  };

  const stat = (label, value, color) => _h('div', { style: { flex: '1 1 130px', padding: '10px 14px', borderRadius: 12, background: 'var(--paper)', border: '1px solid var(--border)' } },
    _h('div', { style: { fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-soft)' } }, label),
    _h('div', { style: { fontSize: 24, fontWeight: 800, color: color || 'var(--ink)' }, className: 'serif' }, value));

  const body = _h('div', { className: 'pe-picker' },
    _h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 } },
      stat('Seçilen resim', plan.imageCount),
      stat('Eşleşen', plan.matched.length, 'var(--ok)'),
      stat('Eşleşmeyen', plan.unmatched.length, plan.unmatched.length ? 'var(--pencil)' : undefined)),
    plan.matched.length === 0 && _h('p', { style: { padding: '14px 0', fontWeight: 600, color: 'var(--pencil)' } },
      'Eşleşen resim yok. Dosya adları okul numarasıyla aynı olmalı (ör. 125.jpg). Öğrencilere okul numarası, "Sınıf Dağılımı" ekranından verilir.'),
    _h('ul', { style: { fontSize: 13, color: 'var(--ink-soft)', lineHeight: 1.7, marginBottom: 10, paddingLeft: 18, listStyle: 'disc' } },
      plan.skipped > 0 && _h('li', null, plan.skipped, ' dosya resim olmadığı için atlandı.'),
      plan.duplicates > 0 && _h('li', null, plan.duplicates, ' öğrenci için aynı numaralı birden fazla dosya var; sonuncusu kullanılacak.'),
      plan.noPhoto > 0 && _h('li', null, 'Resmi hâlâ olmayacak öğrenci: ', plan.noPhoto),
      plan.noNumber > 0 && _h('li', null, 'Okul numarası olmadığı için eşleşemeyen öğrenci: ', plan.noNumber),
      _h('li', null, 'Öğrencinin eski resmi varsa yenisiyle değiştirilir.')),
    plan.unmatched.length > 0 && _h('details', { style: { marginTop: 8 } },
      _h('summary', { style: { cursor: 'pointer', fontWeight: 700, fontSize: 13 } }, 'Eşleşmeyen dosyalar (', plan.unmatched.length, ')'),
      _h('div', { style: { maxHeight: 160, overflow: 'auto', fontSize: 12, marginTop: 6, padding: 8, background: 'var(--paper)', borderRadius: 8, wordBreak: 'break-all' } },
        plan.unmatched.slice(0, 300).join(', '), plan.unmatched.length > 300 ? ' …' : '')),
    busy && _h('div', { style: { marginTop: 16 } },
      _h('div', { style: { height: 10, borderRadius: 6, background: 'var(--border)', overflow: 'hidden' } },
        _h('div', { style: { height: '100%', width: (progress.total ? progress.done / progress.total * 100 : 0) + '%', background: 'var(--ok)', transition: 'width .2s' } })),
      _h('p', { style: { fontSize: 12, fontWeight: 700, marginTop: 6, color: 'var(--ink-soft)' } },
        'Yükleniyor… ', progress.done, ' / ', progress.total, progress.failed ? ` (${progress.failed} hata)` : '')));

  const footer = [
    _h('button', { key: 'c', type: 'button', disabled: busy, onClick: onClose, className: 'ms-btn ms-secondary' }, 'Vazgeç'),
    _h('button', { key: 'y', type: 'button', disabled: busy || plan.matched.length === 0, onClick: start,
      className: 'ms-btn ms-primary' },
      busy ? 'Yükleniyor…' : `${plan.matched.length} resmi yükle`)
  ];
  return _modalShell('Toplu Resim Yükleme', 'Dosya adı = okul numarası', busy ? () => {} : onClose, body, footer);
};

/* ------------------- KADRAJ (büyüt / küçült / yerleştir) -------------------
   Çerçeve 3:4'tür ve genişliği 1 birim sayılır (yükseklik = CROP_R).
   view = { z, x, y }: z = 1 iken resim çerçeveyi tam doldurur; x,y resim
   merkezinin çerçeve merkezinden kaymasıdır. Ekrandaki önizleme de kaydedilen
   resim de aynı cropBox() hesabını kullanır; ne görünüyorsa o kaydedilir. */
const CROP_R = 4 / 3;
const CROP_START = { z: 1, x: 0, y: 0 };
const CROP_MAX_Z = 5;

function cropBox(size, view) {
  const cover = Math.max(1 / size.w, CROP_R / size.h);
  const w = size.w * cover * view.z, h = size.h * cover * view.z;
  return { w, h, left: 0.5 + view.x - w / 2, top: CROP_R / 2 + view.y - h / 2 };
}
/* En küçük hâl: resmin tamamı çerçeveye sığdıktan sonra yarısına kadar. */
function cropMinZ(size) {
  const a = 1 / size.w, b = CROP_R / size.h;
  return 0.5 * Math.min(a, b) / Math.max(a, b);
}
/* Resim çerçeveden büyükse kenarda boşluk açılmaz; küçükse çerçeve dışına çıkmaz. */
function cropClamp(size, view) {
  const z = Math.min(CROP_MAX_Z, Math.max(cropMinZ(size), view.z));
  const b = cropBox(size, { z, x: 0, y: 0 });
  const mx = Math.abs(b.w - 1) / 2, my = Math.abs(b.h - CROP_R) / 2;
  return { z, x: Math.min(mx, Math.max(-mx, view.x)), y: Math.min(my, Math.max(-my, view.y)) };
}
/* (px,py) noktası (merkeze göre) yerinde kalacak şekilde yakınlaştırır. */
function cropZoomAt(size, view, z, px, py) {
  z = Math.min(CROP_MAX_Z, Math.max(cropMinZ(size), z));
  const k = z / view.z;
  return cropClamp(size, { z, x: px - (px - view.x) * k, y: py - (py - view.y) * k });
}
function cropToBlob(img, view, height, quality) {
  return new Promise((resolve, reject) => {
    const W = Math.round(height / CROP_R);
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, height);
    ctx.imageSmoothingQuality = 'high';
    const b = cropBox({ w: img.naturalWidth, h: img.naturalHeight }, view);
    ctx.drawImage(img, b.left * W, b.top * W, b.w * W, b.h * W);
    canvas.toBlob(r => r ? resolve(r) : reject(new Error('Resim dönüştürülemedi')), 'image/jpeg', quality);
  });
}
/* Ayarlanan kadrajdan ana resmi (300×400) ve küçük kopyayı üretir. */
async function prepareCroppedPhoto(img, view) {
  const blob = await cropToBlob(img, view, PHOTO_MAX_PX, 0.88);
  let thumb = '';
  try { thumb = await blobToDataURL(await cropToBlob(img, view, 240, 0.8)); } catch (e) {}
  return { blob, thumb };
}

/* Çerçeve + yakınlaştırma çubuğu. Sürükle: taşı · tekerlek / iki parmak: yakınlaştır. */
const PhotoCropper = ({ src, alt, view, setView, imgRef, size, setSize, onError, disabled }) => {
  const frameRef = useRef(null);
  const pointers = useRef(new Map());
  const live = useRef({});
  live.current = { size, disabled };

  const change = fn => { const s = live.current.size; if (s && !live.current.disabled) setView(v => fn(s, v)); };
  /* Ekran noktasını, çerçeve merkezine göre birime çevirir. */
  const toUnit = (cx, cy) => {
    const r = frameRef.current.getBoundingClientRect();
    return { x: (cx - r.left - r.width / 2) / r.width, y: (cy - r.top - r.height / 2) / r.width };
  };

  /* React tekerlek olayını "passive" bağladığı için preventDefault burada elle bağlanır. */
  useEffect(() => {
    const el = frameRef.current;
    const onWheel = e => {
      e.preventDefault();
      const p = toUnit(e.clientX, e.clientY);
      const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      const k = Math.exp(-Math.max(-150, Math.min(150, dy)) * 0.0012);
      change((s, v) => cropZoomAt(s, v, v.z * k, p.x, p.y));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const summary = () => {
    const a = Array.from(pointers.current.values()).slice(0, 2);
    const mid = { x: a.reduce((t, p) => t + p.x, 0) / a.length, y: a.reduce((t, p) => t + p.y, 0) / a.length };
    return { mid, dist: a.length === 2 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 };
  };
  const down = e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
    pointers.current.set(e.pointerId, toUnit(e.clientX, e.clientY));
  };
  const move = e => {
    if (!pointers.current.has(e.pointerId)) return;
    const before = summary();
    pointers.current.set(e.pointerId, toUnit(e.clientX, e.clientY));
    const after = summary();
    const k = before.dist > 0.02 && after.dist > 0.02 ? after.dist / before.dist : 1;
    change((s, v) => {
      const m = cropClamp(s, { z: v.z, x: v.x + after.mid.x - before.mid.x, y: v.y + after.mid.y - before.mid.y });
      return k === 1 ? m : cropZoomAt(s, m, m.z * k, after.mid.x, after.mid.y);
    });
  };
  const up = e => { pointers.current.delete(e.pointerId); };
  const zoomBy = k => change((s, v) => cropZoomAt(s, v, v.z * k, 0, 0));
  const onKey = e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) { e.preventDefault(); change((s, v) => cropClamp(s, { z: v.z, x: v.x + d[0] * 0.02, y: v.y + d[1] * 0.02 })); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.08); }
    else if (e.key === '-') { e.preventDefault(); zoomBy(1 / 1.08); }
  };

  const box = size && cropBox(size, view);
  const pct = n => (n * 100) + '%';
  /* Çubuk logaritmiktir: her yerde aynı hızda büyütür / küçültür. */
  const lo = size ? Math.log(cropMinZ(size)) : -1, hi = Math.log(CROP_MAX_Z);
  const off = disabled || !size;
  return _h(React.Fragment, null,
    _h('div', {
      ref: frameRef, className: 'pe-frame has pe-crop', tabIndex: 0, role: 'group',
      'aria-label': 'Resmi yerleştirme alanı. Ok tuşlarıyla taşıyın, artı ve eksiyle büyütüp küçültün.',
      onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onLostPointerCapture: up, onKeyDown: onKey
    },
      _h('img', {
        ref: imgRef, src, alt, draggable: false, onError,
        onLoad: e => setSize({ w: e.target.naturalWidth, h: e.target.naturalHeight }),
        style: box
          ? { width: pct(box.w), height: pct(box.h / CROP_R), left: pct(box.left), top: pct(box.top / CROP_R) }
          : { visibility: 'hidden' }
      })),
    _h('div', { className: 'pe-zoom' },
      _h('button', { type: 'button', className: 'pe-zbtn', disabled: off, onClick: () => zoomBy(1 / 1.1), 'aria-label': 'Küçült', title: 'Küçült' }, '−'),
      _h('input', {
        type: 'range', min: 0, max: 1000, step: 1, disabled: off, 'aria-label': 'Resim boyutu',
        value: Math.round((Math.log(view.z) - lo) / (hi - lo) * 1000),
        onChange: e => { const z = Math.exp(lo + (hi - lo) * Number(e.target.value) / 1000); change((s, v) => cropZoomAt(s, v, z, 0, 0)); }
      }),
      _h('button', { type: 'button', className: 'pe-zbtn', disabled: off, onClick: () => zoomBy(1.1), 'aria-label': 'Büyüt', title: 'Büyüt' }, '+'),
      _h('button', { type: 'button', className: 'pe-zreset', disabled: off, onClick: () => setView(CROP_START) }, 'Sıfırla')));
};

/* --------------------------- MANUEL YÜKLEME ---------------------------- */
const PhotoManualModal = ({ students, initialStudent, photoUrls, onClose, onDone, showToast }) => {
  const [selected, setSelected] = useState(initialStudent || null);
  const [q, setQ] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [view, setView] = useState(CROP_START);     // kadraj
  const [size, setSize] = useState(null);           // resmin gerçek ölçüsü (yüklenince)
  const imgRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);

  useEffect(() => {
    setView(CROP_START); setSize(null);
    if (!file) { setPreview(''); return; }
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const results = useMemo(() => {
    const s = Helpers.normalizeTR(q);
    const list = [...students].sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '', 'tr', { sensitivity: 'base' }));
    return (s ? list.filter(st => Helpers.normalizeTR(st.fullName).includes(s) || String(st.studentNo || '').includes(s) || String(st.tc || '').includes(s)) : list).slice(0, 40);
  }, [students, q]);

  const save = async () => {
    if (!selected || !file || !size || !imgRef.current) return;
    setBusy(true);
    try {
      const { blob, thumb } = await prepareCroppedPhoto(imgRef.current, view);
      const path = await DB.uploadStudentPhoto(selected.id, blob, thumb);
      onDone({ [selected.id]: path });
      if (showToast) showToast(`${selected.fullName} için resim kaydedildi.`, 'success');
      onClose();
    } catch (e) {
      console.error(e);
      if (showToast) showToast('Resim yüklenemedi. supabase-ogrenci-foto.sql çalıştırıldı mı? Bağlantıyı kontrol edin.', 'error');
      setBusy(false);
    }
  };
  const onBadImage = () => {
    setFile(null);
    if (showToast) showToast('Bu resim açılamadı. JPEG veya PNG bir resim seçin.', 'error');
  };
  /* Kayıtlı resmi yeniden seçtirmeden ayarlama ekranına alır. */
  const adjustCurrent = async () => {
    setBusy(true);
    try {
      const r = await fetch(currentUrl);
      if (!r.ok) throw new Error('indirilemedi');
      setFile(new File([await r.blob()], 'Mevcut resim', { type: 'image/jpeg' }));
    } catch (e) {
      console.error(e);
      if (showToast) showToast('Mevcut resim açılamadı. Bağlantıyı kontrol edin.', 'error');
    }
    setBusy(false);
  };
  const remove = async () => {
    if (!selected || !selected.photoPath) return;
    if (!window.confirm(`${selected.fullName} öğrencisinin resmi silinsin mi?`)) return;
    setBusy(true);
    try {
      await DB.removeStudentPhoto(selected.id, selected.photoPath);
      onDone({ [selected.id]: '' });
      if (showToast) showToast('Resim silindi.', 'success');
      onClose();
    } catch (e) {
      console.error(e);
      if (showToast) showToast('Resim silinemedi.', 'error');
      setBusy(false);
    }
  };

  const currentUrl = selected ? photoUrls[selected.photoPath] : '';
  const shownUrl = currentUrl;

  const picker = _h('div', { className: 'pe-picker' },
    _h('input', {
      type: 'text', value: q, autoFocus: true, placeholder: 'İsim, okul no veya TC ile ara…',
      onChange: e => setQ(e.target.value),
      className: 'w-full px-4 py-2.5 text-sm rounded-xl border border-[var(--border)] focus:border-[var(--pencil)] outline-none bg-[var(--paper)] font-medium'
    }),
    _h('div', { style: { marginTop: 10, maxHeight: 'min(420px, 58dvh)', overflow: 'auto', border: '1px solid var(--border)', borderRadius: 12 } },
      results.length === 0
        ? _h('p', { style: { padding: 20, textAlign: 'center', color: 'var(--ink-soft)', fontWeight: 600 } }, 'Öğrenci bulunamadı.')
        : results.map(st => _h('button', {
            key: st.id, type: 'button', onClick: () => setSelected(st),
            style: { display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '10px 12px', minHeight: 56, background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', cursor: 'pointer' }
          },
          _h(PhotoAvatar, { student: st, url: photoUrls[st.photoPath], size: 40 }),
          _h('div', { style: { flex: 1, minWidth: 0 } },
            _h('div', { style: { fontWeight: 800, fontSize: 14 } }, st.fullName),
            _h('div', { style: { fontSize: 12, color: 'var(--ink-soft)', fontWeight: 600 } }, st.className ? st.className + ' · ' : '', 'No: ', st.studentNo || '-')),
          !st.photoPath && _h('span', { style: { fontSize: 11, fontWeight: 700, color: 'var(--pencil)' } }, 'resim yok')))));

  const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const svg = (d) => _h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, d);
  const icImage = svg([_h('rect', { key: 1, x: 3, y: 3, width: 18, height: 18, rx: 2 }), _h('circle', { key: 2, cx: 9, cy: 9, r: 2 }), _h('path', { key: 3, d: 'm21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21' })]);
  const icCamera = svg([_h('path', { key: 1, d: 'M14.5 4h-5L7.7 6.2A2 2 0 0 1 6.1 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2.1a2 2 0 0 1-1.6-.8Z' }), _h('circle', { key: 2, cx: 12, cy: 13, r: 3.5 })]);
  const icMove = svg([_h('path', { key: 1, d: 'M12 2v20M2 12h20' }), _h('path', { key: 2, d: 'm9 5 3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3' })]);
  const icTrash = svg([_h('path', { key: 1, d: 'M3 6h18' }), _h('path', { key: 2, d: 'M8 6V4h8v2' }), _h('path', { key: 3, d: 'M19 6l-1 14H6L5 6' })]);

  const initials = selected ? (selected.fullName || '?').trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0).toLocaleUpperCase('tr-TR')).join('') : '';
  const openGallery = () => galleryRef.current && galleryRef.current.click();
  const openCamera = () => cameraRef.current && cameraRef.current.click();
  const onPick = e => { const f = e.target.files && e.target.files[0]; if (f) setFile(f); e.target.value = ''; };

  const editor = selected && _h('div', { className: 'pe' },
    _h('input', { ref: galleryRef, type: 'file', accept: 'image/*', style: { display: 'none' }, onChange: onPick }),
    _h('input', { ref: cameraRef, type: 'file', accept: 'image/*', capture: 'environment', style: { display: 'none' }, onChange: onPick }),
    !initialStudent && _h('button', { type: 'button', className: 'pe-back', disabled: busy, onClick: () => { setSelected(null); setFile(null); } }, '← Başka öğrenci seç'),
    _h('div', { className: 'pe-who' },
      _h('div', { className: 'pe-name serif' }, selected.fullName),
      _h('div', { className: 'pe-meta' },
        selected.className && _h('span', { className: 'pe-chip' }, selected.className),
        _h('span', { className: 'pe-chip' }, 'Okul No: ', selected.studentNo || '-'))),
    file && preview
      ? _h(PhotoCropper, { key: preview, src: preview, alt: selected.fullName, view, setView, imgRef, size, setSize, onError: onBadImage, disabled: busy })
      : _h('div', { className: 'pe-framewrap' },
      _h('button', { type: 'button', className: 'pe-frame' + (shownUrl ? ' has' : ''), disabled: busy, onClick: openGallery, 'aria-label': 'Resim seç' },
        shownUrl
          ? _h('img', { src: shownUrl, alt: selected.fullName })
          : _h('span', { className: 'pe-empty' },
              _h('span', { className: 'pe-ini' }, initials),
              _h('span', { className: 'pe-hint' }, 'Resim eklemek için dokunun')),
        shownUrl && _h('span', { className: 'pe-tag' }, 'Mevcut resim')),
      selected.photoPath && _h('button', { type: 'button', className: 'pe-del', disabled: busy, onClick: remove, 'aria-label': 'Mevcut resmi sil' }, icTrash, _h('span', null, 'Resmi sil'))),
    file && _h('div', { className: 'pe-file' }, file.name, ' · ', fmtSize(file.size)),
    _h('div', { className: 'pe-actions' },
      _h('button', { type: 'button', className: 'pe-act', disabled: busy, onClick: openGallery }, icImage, _h('span', null, file || shownUrl ? 'Galeriden değiştir' : 'Galeriden seç')),
      _h('button', { type: 'button', className: 'pe-act', disabled: busy, onClick: openCamera }, icCamera, _h('span', null, 'Fotoğraf çek')),
      currentUrl && !file && _h('button', { type: 'button', className: 'pe-act pe-wide', disabled: busy, onClick: adjustCurrent }, icMove, _h('span', null, 'Mevcut resmi büyüt / yerleştir'))),
    _h('p', { className: 'pe-note' + (file ? ' on' : '') }, file ? 'Resmi sürükleyerek yerleştirin; çubukla, fare tekerleğiyle veya iki parmakla büyütüp küçültün.' : 'Resim otomatik küçültülür ve JPEG olarak kaydedilir.'));

  const footer = [
    _h('button', { key: 'c', type: 'button', disabled: busy, onClick: onClose, className: 'ms-btn ms-secondary' }, selected ? 'Vazgeç' : 'Kapat'),
    selected && _h('button', { key: 's', type: 'button', disabled: busy || !file || !size, onClick: save, className: 'ms-btn ms-primary' }, busy ? 'Kaydediliyor…' : (file ? 'Kaydet' : 'Önce resim seçin'))
  ];
  return _modalShell(selected ? 'Öğrenci Resmi' : 'Resim Yükle', selected ? 'Resmi seçin, kontrol edin ve kaydedin' : 'Önce öğrenciyi seçin',
    busy ? () => {} : onClose, selected ? editor : picker, footer, { compact: !!selected, dismissable: !file }   /* sürüklerken dışarıda bırakınca pencere kapanmasın */);
};

/* ---------------- "Resim Yükle" düğmesi + açılır menü ---------------- */
const PhotoUploadMenu = ({ onBulk, onManual, onSync }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close); };
  }, [open]);
  const item = (label, desc, fn) => _h('button', {
    type: 'button', onClick: () => { setOpen(false); fn(); },
    style: { display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: 10 },
    className: 'hover:bg-[var(--gold-soft)]'
  }, _h('div', { style: { fontWeight: 800, fontSize: 14, color: 'var(--ink)' } }, label),
     _h('div', { style: { fontSize: 11, fontWeight: 600, color: 'var(--ink-soft)', marginTop: 2 } }, desc));
  return _h('div', { ref, style: { position: 'relative' }, className: 'photo-menu flex-1 xl:flex-none' },
    _h('button', {
      type: 'button', onClick: () => setOpen(v => !v),
      className: 'w-full flex justify-center items-center gap-2 px-4 py-2.5 bg-[var(--gold-soft)] text-[var(--ink)] font-bold text-sm rounded-xl hover:brightness-95 transition-all whitespace-nowrap'
    }, _h(Icons.Upload, null), ' Resim Yükle'),
    open && _h('div', { className: 'photo-menu-pop', style: { position: 'absolute', right: 0, top: 'calc(100% + 6px)', width: 270, zIndex: 50, background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, boxShadow: '0 12px 32px rgba(0,0,0,.18)', padding: 6 } },
      item('Toplu (klasörden)', 'Dosya adı = okul numarası olan resimler otomatik eşlenir', onBulk),
      item('Manuel (tek öğrenci)', 'Öğrenciyi seçip resmini yükleyin', onManual),
      onSync && item('Öğretmen paneli için eşitle', 'Yüklü resimlerin öğretmen panelinde de görünmesini sağlar', onSync)));
};
