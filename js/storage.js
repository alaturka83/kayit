/* =========================================================================
   MODULE: BULUT VERİ KATMANI (Supabase)
   -------------------------------------------------------------------------
   Tüm veriler Supabase (Postgres) üzerinde tutulur.
   Güvenlik: Supabase Auth (e-posta + şifre) + Row Level Security ile sağlanır.

   Uygulamanın geri kalanı camelCase alanlar kullanır (fullName, birthDate…);
   veritabanı ise snake_case (full_name, birth_date…). Dönüşüm bu dosyada yapılır.
   ========================================================================= */

// --- Supabase istemcisi (CDN global: window.supabase) ---
const _sbConfigured =
  !!(window.supabase &&
     CONFIG.SUPABASE_URL &&
     CONFIG.SUPABASE_ANON_KEY &&
     !CONFIG.SUPABASE_URL.includes('YOUR-PROJECT') &&
     !CONFIG.SUPABASE_ANON_KEY.includes('YOUR-ANON-KEY'));

const _sb = _sbConfigured
  ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: true, detectSessionInUrl: false }
    })
  : null;

// "tümünü sil" işlemleri için asla eşleşmeyecek sahte kimlik
const _NIL_UUID = '00000000-0000-0000-0000-000000000000';

// ----- Alan eşleme (camelCase <-> snake_case) -----
function _studentToRow(s) {
  return {
    id: s.id,
    tc: s.tc ? String(s.tc) : null,
    full_name: s.fullName || '',
    birth_date: s.birthDate || null,
    gender: s.gender || 'Erkek',
    phone: Helpers.formatPhone(s.phone) || null,
    is_foreign: !!s.isForeign,
    is_preschool: !!s.isPreschool,
    has_materials: !!s.hasMaterials,
    nationality: s.nationality || (s.isForeign ? 'Yabancı' : 'Türk'),
    class_name: s.className || null,
    class_teacher: s.classTeacher || null,
    student_no: s.studentNo || null,
    /* photo_path yalnızca doluysa gönderilir: supabase-ogrenci-foto.sql henüz
       çalıştırılmadıysa sütun yoktur ve diğer tüm kayıt işlemleri bozulmasın. */
    ...(s.photoPath ? { photo_path: s.photoPath } : {}),
    created_at: s.createdAt || new Date().toISOString(),
    updated_at: s.updatedAt || new Date().toISOString()
  };
}
function _rowToStudent(r) {
  return {
    id: r.id,
    tc: r.tc || '',
    fullName: r.full_name || '',
    birthDate: r.birth_date || '',
    gender: r.gender || 'Erkek',
    phone: r.phone || '',
    isForeign: !!r.is_foreign,
    isPreschool: !!r.is_preschool,
    hasMaterials: !!r.has_materials,
    nationality: r.nationality || 'Türk',
    className: r.class_name || '',
    classTeacher: r.class_teacher || '',
    studentNo: r.student_no || '',
    photoPath: r.photo_path || '',
    /* Sürekli devamsız işareti (supabase-surekli-devamsiz.sql). Sütunlar
       yoksa alanlar boş gelir; _studentToRow bunları BİLEREK yazmaz —
       işaret yalnızca DB.setChronicAbsent() ile değişir, böylece kayıt
       düzenleme / sınıf dağılımı işlemleri işareti ezemez. */
    chronicAbsent: !!r.chronic_absent,
    chronicAbsentSince: r.chronic_absent_since || '',
    chronicAbsentNote: r.chronic_absent_note || '',
    chronicAbsentBy: r.chronic_absent_by || '',
    chronicAbsentAt: r.chronic_absent_at || '',
    createdAt: r.created_at || '',
    updatedAt: r.updated_at || ''
  };
}
/* Sürekli devamsız işareti erteleme / nakil sırasında da saklanır.
   Kurulum: supabase-devamsiz-koru.sql */
function _sdSutunlari(s) {
  return s.chronicAbsent ? {
    chronic_absent: true,
    chronic_absent_since: s.chronicAbsentSince || null,
    chronic_absent_note: s.chronicAbsentNote || null
  } : {};
}
/* Ertelenen / nakil kaydı ekler. SQL henüz çalıştırılmadıysa işaretsiz ekler
   ve false döner; kayıt işlemi bu yüzden durmaz. */
async function _arsivEkle(tablo, satirlar) {
  const { error } = await _sb.from(tablo).insert(satirlar);
  if (!error) return true;
  if (!/chronic_absent/.test(error.message || '')) throw error;
  const sade = satirlar.map(({ chronic_absent, chronic_absent_since, chronic_absent_note, ...r }) => r);
  const { error: e2 } = await _sb.from(tablo).insert(sade);
  if (e2) throw e2;
  return false;
}
/* Listeye geri dönen öğrencilerin işaretini yeniden koyar. Hepsi tamamsa true. */
async function _sdGeriKoy(list) {
  let tamam = true;
  for (const s of (list || []).filter(x => x.chronicAbsent)) {
    try { await DB.setChronicAbsent(s.id, true, s.chronicAbsentSince, s.chronicAbsentNote); }
    catch (e) { console.warn('devamsızlık işareti geri konamadı', e); tamam = false; }
  }
  return tamam;
}
/* YALNIZCA DEĞİŞEN SÜTUNLAR
   Ekran eski kalmışken kaydedilen bir öğrenci, öğretmenin bu arada düzelttiği
   telefonu ezmesin diye bütün satır değil sadece fark gönderilir. */
function _fark(eski, yeni) {
  const a = _studentToRow(eski), b = _studentToRow(yeni), f = {};
  Object.keys(b).forEach(k => {
    if (k !== 'id' && k !== 'created_at' && k !== 'updated_at' && a[k] !== b[k]) f[k] = b[k];
  });
  return f;
}
async function _satirGuncelle(id, fark) {
  const { data, error } = await _sb.from('students')
    .update({ ...fark, updated_at: new Date().toISOString() }).eq('id', id).select('*').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Öğrenci listede bulunamadı; ertelenmiş veya nakil gitmiş olabilir. Sayfayı yenileyin.');
  return _rowToStudent(data);
}
function _deferredToRow(s) {
  return { ..._studentToRow(s), ..._sdSutunlari(s), deferred_at: s.deferredAt || new Date().toISOString() };
}
function _rowToDeferred(r) {
  return { ..._rowToStudent(r), deferredAt: r.deferred_at || '' };
}
function _transferredToRow(s) {
  return { ..._studentToRow(s), ..._sdSutunlari(s), transferred_at: s.transferredAt || new Date().toISOString() };
}
function _rowToTransferred(r) {
  return { ..._rowToStudent(r), transferredAt: r.transferred_at || '' };
}

function _announcementToRow(a) {
  const hedef = Array.isArray(a.targetClasses) ? a.targetClasses.filter(Boolean) : [];
  return {
    title: (a.title || '').trim(),
    body: (a.body || '').trim(),
    level: a.level || 'bilgi',
    target_classes: hedef.length ? hedef : null,   // boş = tüm şubeler
    is_active: a.isActive !== false,
    expires_at: a.expiresAt || null
  };
}
function _rowToAnnouncement(r) {
  return {
    id: r.id,
    title: r.title || '',
    body: r.body || '',
    level: r.level || 'bilgi',
    targetClasses: Array.isArray(r.target_classes) ? r.target_classes : [],
    isActive: r.is_active !== false,
    expiresAt: r.expires_at || '',
    createdAt: r.created_at || '',
    updatedAt: r.updated_at || ''
  };
}

function _rowToMessage(r) {
  return {
    id: r.id,
    className: r.class_name || '',
    teacherName: r.teacher_name || '',
    body: r.body || '',
    isRead: !!r.is_read,
    createdAt: r.created_at || '',
    readAt: r.read_at || '',
    reply: r.reply || '',
    repliedAt: r.replied_at || '',
    /* 'teacher' = öğretmen açtı (body öğretmenin, reply idarenin)
       'admin'   = idare açtı  (body idarenin,   reply öğretmenin) */
    origin: r.origin || 'teacher'
  };
}

/* Öğretmen panelinin dinlediği yayın kanalının adı — iki tarafta AYNI üretilmeli.
   Kanalda veri taşınmaz, yalnızca "yeni cevap var" sinyali gider. */
function _teacherChannelName(className) {
  return 'ileti-' + String(className || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
/* Kurulum denetimi: cevap sütunları veritabanında var mı?
   supabase-ogretmen-mesaj.sql çalıştırılmadıysa cevaplama sessizce
   çalışmaz; bu kontrol sorunu ekranda açıkça göstermek içindir. */
let _replyColumnState = null;   // null = bilinmiyor, true = var, false = yok
/* settings.logo_hash sütunu yoksa true olur; logo eski usul her seferinde iner. */
let _logoHashYok = false;
/* settings.principal (okul müdürü) sütunu yoksa true olur; ad kaydedilmez/okunmaz, panel çalışmaya devam eder. */
let _principalYok = false;
async function _checkReplyColumn() {
  if (!_sb || _replyColumnState !== null) return _replyColumnState;
  try {
    const { error } = await _sb.from('teacher_messages').select('reply, replied_at').limit(1);
    _replyColumnState = !error;
    if (error) console.warn('teacher_messages.reply sütunu okunamadı:', error.message);
  } catch (e) {
    _replyColumnState = false;
  }
  return _replyColumnState;
}

async function _notifyTeacher(className, reply, baslik) {
  if (!_sb || !className) return;
  /* 1) Panel AÇIKSA: anında tazelensin diye yayın kanalına sinyal. */
  try {
    const ch = _sb.channel(_teacherChannelName(className));
    await ch.subscribe();
    await ch.send({ type: 'broadcast', event: 'cevap', payload: {} });
    setTimeout(() => { try { _sb.removeChannel(ch); } catch (e) {} }, 1500);
  } catch (e) {
    console.warn('Öğretmen paneline sinyal gönderilemedi:', e);   // yoklama yine yakalar
  }
  /* 2) Panel KAPALIYSA: sunucudaki Edge Function telefona push gönderir.
        Fonksiyon yayınlanmadıysa çağrı sessizce başarısız olur; mesajlaşma
        bundan etkilenmez. */
  try {
    const { error } = await _sb.functions.invoke('cevap-bildir', {
      body: {
        class_name: className,
        title: baslik || 'İdareden cevap geldi',
        body: (reply || '').slice(0, 120)
      }
    });
    if (error) console.warn('Push bildirimi gönderilemedi:', error.message);
  } catch (e) {
    console.warn('Push bildirimi gönderilemedi:', e);
  }
}

const DB = {
  isConfigured() { return !!_sb; },
  client() { return _sb; },

  /* ------------------------- KİMLİK DOĞRULAMA ------------------------- */
  async getSession() {
    if (!_sb) return null;
    const { data } = await _sb.auth.getSession();
    return data.session || null;
  },
  async getUserEmail() {
    const session = await this.getSession();
    return session && session.user ? session.user.email : '';
  },
  async signIn(email, password) {
    return _sb.auth.signInWithPassword({ email: (email || '').trim(), password });
  },
  async signOut() {
    if (_sb) await _sb.auth.signOut();
  },
  async updatePassword(newPassword) {
    return _sb.auth.updateUser({ password: newPassword });
  },

  /* ------------------------------ OKUMA ------------------------------ */
  /* LOGO ARTIK BURADA İNMİYOR
     settings satırının neredeyse tamamı logo sütunu (base64 görsel).
     Eskiden select('*') ile her okumada 5,6 MB iniyordu — hem her uygulama
     açılışında hem canlı bağlantıdan gelen her değişiklikte. Artık yalnızca
     logo_hash (32 karakter) çekiliyor; görselin kendisi, tarayıcıdaki
     kopyanın özeti farklıysa loadLogo() ile bir kez indiriliyor.
     Kurulum: supabase/supabase-logo-hash.sql */
  async loadSettings() {
    const fallback = { appTitle: 'İlkokul Kayıt Sistemi', subtitle: '', subtitle2: '', schoolStartDate: '', logoHash: '', principal: '' };
    if (!_sb) return fallback;
    /* Eksik sütun (logo_hash / principal) varsa SQL henüz çalıştırılmamıştır:
       o sütunsuz yeniden denenir — panel çalışmaya devam etsin. */
    const sutunlar = () => ['app_title', 'subtitle', 'subtitle2', 'school_start_date']
      .concat(_principalYok ? [] : ['principal'])
      .concat(_logoHashYok ? [] : ['logo_hash']).join(', ');
    let { data, error } = await _sb.from('settings').select(sutunlar()).eq('id', 1).maybeSingle();
    for (let deneme = 0; error && deneme < 2; deneme++) {
      const m = error.message || '';
      if (/logo_hash/i.test(m)) _logoHashYok = true;
      else if (/principal/i.test(m)) _principalYok = true;
      else break;
      ({ data, error } = await _sb.from('settings').select(sutunlar()).eq('id', 1).maybeSingle());
    }
    if (error) { console.warn('ayarlar okunamadı', error.message); return null; }   // ekrandaki ayarlar korunur
    if (!data) return fallback;
    return {
      appTitle: data.app_title || fallback.appTitle,
      subtitle: data.subtitle || '',
      subtitle2: data.subtitle2 || '',
      schoolStartDate: data.school_start_date || '',
      logoHash: data.logo_hash || '',
      principal: data.principal || ''
    };
  },

  /** logo_hash sütunu veritabanında var mı? false ise logo her seferinde
      indirilir (eski davranış) — panel yine de çalışır. */
  logoHashReady() { return !_logoHashYok; },

  /** Görselin kendisi. Yalnızca özet değiştiğinde çağrılmalı. */
  async loadLogo() {
    if (!_sb) return '';
    const { data, error } = await _sb.from('settings')
      .select('logo').eq('id', 1).maybeSingle();
    if (error || !data) return '';
    return data.logo || '';
  },
  async loadStudents() {
    if (!_sb) return [];
    const { data, error } = await _sb.from('students').select('*').order('created_at', { ascending: true });
    if (error) throw error;      // boş liste DÖNMEZ: "0 kayıt" sanılmasın
    return (data || []).map(_rowToStudent);
  },
  async loadDeferred() {
    if (!_sb) return [];
    const { data, error } = await _sb.from('deferred').select('*').order('deferred_at', { ascending: true });
    if (error) throw error;      // boş liste DÖNMEZ: "0 kayıt" sanılmasın
    return (data || []).map(_rowToDeferred);
  },
  async loadTransferred() {
    if (!_sb) return [];
    const { data, error } = await _sb.from('transferred').select('*').order('transferred_at', { ascending: true });
    if (error) throw error;      // boş liste DÖNMEZ: "0 kayıt" sanılmasın
    return (data || []).map(_rowToTransferred);
  },
  /* settings artık logoyu içermez; logo ayrıca loadLogo() ile alınır. */
  async loadAll() {
    const [students, deferred, transferred, settings] = await Promise.all([
      this.loadStudents(), this.loadDeferred(), this.loadTransferred(), this.loadSettings()
    ]);
    return { students, deferred, transferred, settings };
  },

  /* ------------------------------ YAZMA ------------------------------ */
  async upsertStudent(student) {
    const { error } = await _sb.from('students').upsert(_studentToRow(student));
    if (error) throw error;
  },
  /* Düzenleme: yalnızca değişen alanları yazar, sunucudaki güncel kaydı döner. */
  async updateStudent(eski, yeni) {
    return _satirGuncelle(eski.id, _fark(eski, yeni));
  },
  async insertStudents(list) {
    if (!list || !list.length) return;
    const { error } = await _sb.from('students').insert(list.map(_studentToRow));
    if (error) throw error;
    await _sdGeriKoy(list);
  },
  /* Aşağıdaki iki fonksiyon yalnızca yedekten "BİRLEŞTİR" ile içe aktarmada
     kullanılır: var olan hiçbir kaydı silmez ya da güncellemez, sadece
     eksik olanları ekler. */
  async insertDeferred(list) {
    if (!list || !list.length) return;
    await _arsivEkle('deferred', list.map(_deferredToRow));
  },
  async insertTransferred(list) {
    if (!list || !list.length) return;
    await _arsivEkle('transferred', list.map(_transferredToRow));
  },
  async deferStudent(student) {
    const rec = { ...student, deferredAt: new Date().toISOString() };
    const sdSaklandi = await _arsivEkle('deferred', [_deferredToRow(rec)]);
    const { error: e2 } = await _sb.from('students').delete().eq('id', student.id);
    if (e2) throw e2;
    return { rec, sdSaklandi };
  },
  async restoreStudent(student) {
    const { deferredAt, ...rest } = student;
    const { error: e1 } = await _sb.from('students').insert(_studentToRow(rest));
    if (e1) throw e1;
    const sdTamam = await _sdGeriKoy([rest]);
    const { error: e2 } = await _sb.from('deferred').delete().eq('id', student.id);
    if (e2) throw e2;
    return { rest, sdTamam };
  },
  async deleteDeferred(student) {
    const { error } = await _sb.from('deferred').delete().eq('id', student.id);
    if (error) throw error;
  },
  async transferStudent(student) {
    const rec = { ...student, transferredAt: new Date().toISOString() };
    const sdSaklandi = await _arsivEkle('transferred', [_transferredToRow(rec)]);
    const { error: e2 } = await _sb.from('students').delete().eq('id', student.id);
    if (e2) throw e2;
    return { rec, sdSaklandi };
  },
  async restoreTransferred(student) {
    const { transferredAt, ...rest } = student;
    const { error: e1 } = await _sb.from('students').insert(_studentToRow(rest));
    if (e1) throw e1;
    const sdTamam = await _sdGeriKoy([rest]);
    const { error: e2 } = await _sb.from('transferred').delete().eq('id', student.id);
    if (e2) throw e2;
    return { rest, sdTamam };
  },

  /* ------------------------- SÜREKLİ DEVAMSIZ --------------------------
     Kurulum: supabase/supabase-surekli-devamsiz.sql
     flag=true işaretler (tarih boşsa bugün), false kaldırır.
     Dönen değer: 'isaretlendi' | 'guncellendi' | 'kaldirildi' | 'yok' */
  async setChronicAbsent(studentId, flag, since, note) {
    const { data, error } = await _sb.rpc('admin_set_chronic_absent', {
      p_student_id: studentId,
      p_flag: !!flag,
      p_since: flag ? (since || null) : null,
      p_note: flag ? ((note || '').trim() || null) : null
    });
    if (error) {
      const kod = error.code || '';
      const metin = error.message || '';
      if (kod === 'PGRST202' || /could not find the function|does not exist/i.test(metin)) {
        throw new Error('Sürekli devamsız fonksiyonu bulunamadı. supabase-surekli-devamsiz.sql dosyasını Supabase\'de çalıştırın.');
      }
      throw new Error(metin || 'Bilinmeyen hata.');
    }
    return data;
  },
  /* İşaretleme / kaldırma geçmişi (en yeni önce). Kurulu değilse boş liste. */
  async chronicAbsenceLog(days = 365, studentId = null) {
    if (!_sb) return [];
    const { data, error } = await _sb.rpc('admin_chronic_absence_log', {
      p_days: days,
      p_student_id: studentId
    });
    if (error) { console.debug('SD geçmişi alınamadı', error.message); return []; }
    return data || [];
  },

  /* ------------------------- ÖĞRENCİ FOTOĞRAFI -------------------------
     Kurulum: supabase/supabase-ogrenci-foto.sql
     Dosyalar özel "ogrenci-foto" kovasında <öğrenci id>.jpg adıyla durur;
     ekranda süreli (imzalı) bağlantılarla gösterilir. */
  async uploadStudentPhoto(studentId, blob, thumbDataUrl) {
    const path = studentId + '.jpg';
    const up = await _sb.storage.from('ogrenci-foto')
      .upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' });
    if (up.error) throw up.error;
    const { error } = await _sb.from('students')
      .update({ photo_path: path, updated_at: new Date().toISOString() }).eq('id', studentId);
    if (error) throw error;
    /* Öğretmen paneli için küçük kopya. Başarısız olsa da yükleme bozulmaz. */
    if (thumbDataUrl) {
      const t = await _sb.from('student_photos')
        .upsert({ student_id: studentId, thumb: thumbDataUrl, updated_at: new Date().toISOString() });
      if (t.error) console.warn('küçük resim yazılamadı', t.error.message);
    }
    return path;
  },
  /* Küçük kopyası (öğretmen paneli için) yazılmış öğrenci kimlikleri. */
  async photoThumbIds() {
    const { data, error } = await _sb.from('student_photos').select('student_id');
    if (error) throw error;
    return new Set((data || []).map(r => r.student_id));
  },
  async saveStudentThumb(studentId, thumbDataUrl) {
    const { error } = await _sb.from('student_photos')
      .upsert({ student_id: studentId, thumb: thumbDataUrl, updated_at: new Date().toISOString() });
    if (error) throw error;
  },
  async removeStudentPhoto(studentId, path) {
    if (path) await _sb.storage.from('ogrenci-foto').remove([path]);
    await _sb.from('student_photos').delete().eq('student_id', studentId);
    const { error } = await _sb.from('students')
      .update({ photo_path: null, updated_at: new Date().toISOString() }).eq('id', studentId);
    if (error) throw error;
  },
  /* { yol: imzalıBağlantı } sözlüğü döner. 1 saat geçerlidir. */
  async studentPhotoUrls(paths) {
    const out = {};
    if (!_sb || !paths || !paths.length) return out;
    for (let i = 0; i < paths.length; i += 100) {
      const { data, error } = await _sb.storage.from('ogrenci-foto')
        .createSignedUrls(paths.slice(i, i + 100), 3600);
      if (error) { console.warn('foto bağlantıları alınamadı', error.message); continue; }
      (data || []).forEach(d => { if (d && d.signedUrl && d.path) out[d.path] = d.signedUrl; });
    }
    return out;
  },

  /* --------------------------- SINIF DAĞILIMI ------------------------- */
  /* originals: updates listesindeki öğrencilerin ekrandaki eski hâlleri. Fark
     bulunup sunucudaki GÜNCEL kaydın üstüne konur. { saved, skipped } döner. */
  async saveClassAssignments(updates, inserts, originals) {
    let saved = [], skipped = 0;
    if (updates && updates.length) {
      const guncel = new Map((await this.loadStudents()).map(s => [s.id, s]));
      const eski = new Map((originals || []).map(s => [s.id, s]));
      const rows = [];
      updates.forEach(u => {
        const g = guncel.get(u.id);
        if (!g) { skipped++; return; }            // bu arada ertelenmiş / nakil gitmiş
        const f = _fark(eski.get(u.id) || g, u);
        if (f.phone && g.phone) delete f.phone;   // öğretmen bu arada numara girmişse o kalır
        rows.push({ ..._studentToRow(g), ...f, updated_at: new Date().toISOString() });
      });
      if (rows.length) {
        const { data, error } = await _sb.from('students').upsert(rows).select('*');
        if (error) throw error;
        saved = (data || []).map(_rowToStudent);
      }
    }
    if (inserts && inserts.length) {
      const { error } = await _sb.from('students').insert(inserts.map(_studentToRow));
      if (error) throw error;
    }
    return { saved, skipped };
  },
  async updateStudentClass(id, className, classTeacher) {
    return _satirGuncelle(id, { class_name: className || null, class_teacher: classTeacher || null });
  },
  /* Şubedeki bütün öğrencilerde yalnızca öğretmen adını yazar. */
  async setClassTeacher(className, teacher) {
    const { error } = await _sb.from('students')
      .update({ class_teacher: teacher || null, updated_at: new Date().toISOString() }).eq('class_name', className);
    if (error) throw error;
  },
  async clearAllClasses(students) {
    const rows = (students || []).filter(s => s.className || s.studentNo || s.classTeacher);
    if (!rows.length) return;
    const { error } = await _sb.from('students')
      .upsert(rows.map(s => _studentToRow({ ...s, className: '', classTeacher: '', studentNo: '' })));
    if (error) throw error;
  },

  /* ---------------------- ÖĞRETMEN ERİŞİM KODLARI ---------------------- */
  async getTeacherCodes() {
    if (!_sb) return [];
    const { data, error } = await _sb.rpc('admin_refresh_class_codes');
    if (error) throw error;
    return data || [];
  },
  async renewTeacherCode(className) {
    if (!_sb) return '';
    const { data, error } = await _sb.rpc('admin_renew_class_code', { p_class_name: className });
    if (error) throw error;
    return data;
  },
  /* ----------------------- ÖĞRETMEN AKTİVİTESİ -----------------------
     Kurulum: supabase/supabase-ogretmen-aktivite.sql
     Fonksiyonlar kurulmamışsa hata fırlatmak yerine boş liste döner;
     böylece ayarlar ekranı SQL çalıştırılmadan da açılabilir. */
  async teacherActivity(days = 7) {
    if (!_sb) return { ok: false, rows: [] };
    const { data, error } = await _sb.rpc('admin_teacher_activity', { p_days: days });
    if (error) {
      console.debug('aktivite özeti alınamadı', error.message);
      return { ok: false, rows: [] };
    }
    return { ok: true, rows: data || [] };
  },
  async teacherActivityDaily(days = 30, className = null) {
    if (!_sb) return { ok: false, rows: [] };
    const { data, error } = await _sb.rpc('admin_teacher_activity_daily', {
      p_days: days,
      p_class_name: className
    });
    if (error) {
      console.debug('günlük aktivite alınamadı', error.message);
      return { ok: false, rows: [] };
    }
    return { ok: true, rows: data || [] };
  },

  /* Aktivite kayıtlarını siler. days boşsa tümü, sayı verilirse yalnızca
     o günden eski kayıtlar silinir. Silinen satır sayısını döndürür. */
  async clearTeacherActivity(days = null) {
    if (!_sb) return { ok: false, deleted: 0, error: 'Bulut bağlantısı yok.' };
    const { data, error } = await _sb.rpc('admin_clear_teacher_activity', { p_days: days });
    if (error) {
      console.error('aktivite sıfırlanamadı', error);
      /* En sık karşılaşılan iki durum için anlaşılır karşılık üretilir:
         fonksiyon henüz kurulmamış olabilir ya da oturum düşmüş olabilir. */
      const kod = error.code || '';
      const metin = error.message || '';
      let aciklama;
      if (kod === 'PGRST202' || /could not find the function|does not exist/i.test(metin)) {
        aciklama = 'Silme fonksiyonu bulunamadı. supabase-ogretmen-aktivite.sql dosyasını Supabase\'de yeniden çalıştırın.';
      } else if (kod === '42501' || /permission denied/i.test(metin)) {
        aciklama = 'Yetki reddedildi. Oturumunuz düşmüş olabilir; çıkıp tekrar giriş yapın.';
      } else {
        aciklama = metin || 'Bilinmeyen hata.';
      }
      return { ok: false, deleted: 0, error: aciklama };
    }
    return { ok: true, deleted: Number(data) || 0 };
  },

  /* Tek bir şubenin aktivite kayıtlarını siler; diğer şubeler etkilenmez. */
  async clearTeacherActivityClass(className) {
    if (!_sb) return { ok: false, deleted: 0, error: 'Bulut bağlantısı yok.' };
    if (!className) return { ok: false, deleted: 0, error: 'Şube belirtilmedi.' };
    const { data, error } = await _sb.rpc('admin_clear_teacher_activity_class', {
      p_class_name: className
    });
    if (error) {
      console.error('şube aktivitesi silinemedi', error);
      const kod = error.code || '';
      const metin = error.message || '';
      let aciklama;
      if (kod === 'PGRST202' || /could not find the function|does not exist/i.test(metin)) {
        aciklama = 'Şube silme fonksiyonu bulunamadı. supabase-ogretmen-aktivite.sql dosyasını Supabase\'de yeniden çalıştırın.';
      } else if (kod === '42501' || /permission denied/i.test(metin)) {
        aciklama = 'Yetki reddedildi. Oturumunuz düşmüş olabilir; çıkıp tekrar giriş yapın.';
      } else {
        aciklama = metin || 'Bilinmeyen hata.';
      }
      return { ok: false, deleted: 0, error: aciklama };
    }
    return { ok: true, deleted: Number(data) || 0 };
  },

  async setTeacherCode(className, code) {
    if (!_sb) return '';
    const { data, error } = await _sb.rpc('admin_set_class_code', {
      p_class_name: className,
      p_code: code
    });
    if (error) throw error;
    return data;
  },

  /* -------------------------- ÖĞRETMEN İLETİLERİ -------------------------- */
  /** Cevap sütunları kurulu mu? (null = henüz bilinmiyor) */
  replyColumnReady() { return _replyColumnState; },

  /* select('*') YERİNE SÜTUN LİSTESİ, limit 300 YERİNE 60
     Eskiden bu sorgu her 15 saniyede bir 300 satırın bütün sütunlarını
     indiriyordu; ekranda gösterilmeyen alanlar da dâhil. Gelen kutusunda
     60'tan eskisine pratikte hiç bakılmıyor, eskiler zaten silinebiliyor. */
  async listMessages() {
    if (!_sb) return [];
    await _checkReplyColumn();
    const { data, error } = await _sb.from('teacher_messages')
      .select('id, class_name, teacher_name, body, is_read, created_at, read_at, reply, replied_at, origin')
      .eq('admin_hidden', false)          // yöneticinin kendi kutusundan kaldırdıkları
      .order('created_at', { ascending: false })
      .limit(60);
    if (error) throw error;
    return (data || []).map(_rowToMessage);
  },

  /**
   * "Bir şey değişti mi?" sorusunun ucuz yanıtı — birkaç yüz bayt.
   * Tam listeyi indirmek yerine önce bu çağrılır; dönen imza bir öncekiyle
   * aynıysa hiçbir veri indirilmez. Kotayı asıl kurtaran değişiklik budur.
   * Fonksiyon veritabanında yoksa (supabase-ileti-ozet.sql çalıştırılmadıysa)
   * boş string döner ve çağıran taraf eski davranışa geri düşer.
   * @returns {Promise<string>} '' = bilinmiyor, aksi hâlde karşılaştırılabilir imza
   */
  async messagesFingerprint() {
    if (!_sb) return '';
    try {
      const { data, error } = await _sb.rpc('admin_messages_ozet');
      if (error || !data || !data.length) return '';
      const r = data[0];
      return [r.toplam, r.okunmamis, r.son_hareket || ''].join('|');
    } catch (e) {
      return '';
    }
  },
  async countUnreadMessages() {
    if (!_sb) return 0;
    const { count, error } = await _sb.from('teacher_messages')
      .select('id', { count: 'exact', head: true })
      .eq('admin_hidden', false)
      .eq('is_read', false);
    if (error) throw error;
    return count || 0;
  },
  /**
   * Yöneticinin bir şubeye doğrudan mesaj açması. Öğretmen panelinde
   * "İdareden mesaj" olarak görünür ve öğretmen cevap yazabilir.
   * Kaydettikten sonra öğretmene sinyal + telefon bildirimi gider.
   */
  async sendMessageToClass(className, body, teacherName) {
    if (!_sb) return null;
    const metin = String(body || '').trim();
    if (!className) throw new Error('Şube seçilmedi.');
    if (metin.length < 3) throw new Error('Mesaj çok kısa.');
    if (metin.length > 2000) throw new Error('Mesaj en fazla 2000 karakter olabilir.');

    const { data, error } = await _sb.from('teacher_messages')
      .insert({
        class_name: className,
        teacher_name: teacherName || '',
        body: metin,
        origin: 'admin',
        is_read: true            // yönetici kendi yazdığını okumuş sayılır
      })
      .select('*');
    if (error) {
      if (/origin/i.test(error.message || '')) {
        throw new Error('Mesaj açma alanı veritabanında yok. Supabase\'te '
          + 'supabase-idare-mesaj.sql dosyasını çalıştırın.');
      }
      throw error;
    }
    if (!data || !data.length) throw new Error('Mesaj kaydedilemedi.');
    await _notifyTeacher(className, metin, 'İdareden mesaj geldi');
    return _rowToMessage(data[0]);
  },

  async markMessageRead(id, read = true) {
    if (!_sb) return;
    const { error } = await _sb.from('teacher_messages')
      .update({ is_read: !!read, read_at: read ? new Date().toISOString() : null })
      .eq('id', id);
    if (error) throw error;
  },
  async markAllMessagesRead() {
    if (!_sb) return;
    const { error } = await _sb.from('teacher_messages')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('admin_hidden', false)
      .eq('is_read', false);
    if (error) throw error;
  },
  /**
   * İletiye cevap yazar; öğretmen kendi panelinde görür. Cevaplanan ileti okundu sayılır.
   * Kaydettikten sonra şubeye özel yayın kanalına içeriksiz bir "tazele" sinyali gönderilir:
   * öğretmen paneli sinyali alınca cevabı anında çeker (yoklamayı beklemez).
   */
  async replyToMessage(id, reply, className) {
    if (!_sb) return;
    const now = new Date().toISOString();
    /* .select() ŞART: RLS bir güncellemeyi engellerse Supabase HATA DÖNDÜRMEZ,
       sadece hiçbir satır güncellenmez. Dönen satırı isteyerek sessiz
       başarısızlığı yakalar ve kullanıcıya gerçek sebebi gösteririz. */
    const { data, error } = await _sb.from('teacher_messages')
      .update({ reply: reply, replied_at: now, is_read: true, read_at: now })
      .eq('id', id)
      .select('id, reply, replied_at');
    if (error) {
      if (/column .*(reply|replied_at)/i.test(error.message || '')) {
        throw new Error('Veritabanında cevap alanları yok. Supabase\'te '
          + 'supabase-ogretmen-mesaj.sql dosyasını çalıştırın.');
      }
      throw error;
    }
    if (!data || !data.length) {
      throw new Error('Cevap kaydedilemedi: kayıt güncellenmedi. '
        + 'Oturumunuz düşmüş olabilir; çıkış yapıp tekrar giriş yapın.');
    }
    await _notifyTeacher(className, reply);
    return data[0].replied_at || now;
  },
  /** Cevap kaldırıldığında da öğretmen ekranı tazelensin. */
  async notifyTeacher(className) { await _notifyTeacher(className); },
  /** Yazılmış cevabı geri çeker; öğretmenin ekranından da kalkar. */
  async removeReply(id, className) {
    if (!_sb) return;
    const { data, error } = await _sb.from('teacher_messages')
      .update({ reply: null, replied_at: null })
      .eq('id', id)
      .select('id');
    if (error) throw error;
    if (!data || !data.length) throw new Error('Cevap kaldırılamadı: kayıt güncellenmedi.');
    await _notifyTeacher(className);
  },
  /* SİLME — YALNIZCA YÖNETİCİNİN GÖRÜNÜMÜNDEN
     İleti kalıcı olarak silinmez, "admin_hidden" işaretlenir. Böylece
     yöneticinin temizliği öğretmenin listesini etkilemez; öğretmen kendi
     tarafında sildiğinde de yöneticininki yerinde kalır. */
  async deleteMessage(id) {
    if (!_sb) return;
    const { data, error } = await _sb.from('teacher_messages')
      .update({ admin_hidden: true })
      .eq('id', id)
      .select('id');
    if (error) {
      if (/admin_hidden/i.test(error.message || '')) {
        throw new Error('Silme alanı veritabanında yok. Supabase\'te '
          + 'supabase-ileti-silme.sql dosyasını çalıştırın.');
      }
      throw error;
    }
    if (!data || !data.length) throw new Error('İleti kaldırılamadı: kayıt güncellenmedi.');
  },
  async deleteMessages(ids) {
    if (!_sb || !ids || !ids.length) return;
    const { data, error } = await _sb.from('teacher_messages')
      .update({ admin_hidden: true })
      .in('id', ids)
      .select('id');
    if (error) throw error;
    if (!data || !data.length) throw new Error('İletiler kaldırılamadı: kayıt güncellenmedi.');
  },

  /* ---------------------------- DUYURULAR ---------------------------- */
  /* Yöneticinin öğretmen panellerine gönderdiği duyurular ve hangi şubenin
     gördüğü bilgisi. Tablo yoksa (SQL çalıştırılmadıysa) listeleme boş
     döner ve ekranda kurulum uyarısı gösterilir. */
  async listAnnouncements() {
    if (!_sb) return [];
    const { data, error } = await _sb.from('announcements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    return (data || []).map(_rowToAnnouncement);
  },
  async createAnnouncement(a) {
    if (!_sb) return null;
    const { data, error } = await _sb.from('announcements')
      .insert(_announcementToRow(a))
      .select('*');
    if (error) throw error;
    if (!data || !data.length) throw new Error('Duyuru kaydedilemedi.');
    return _rowToAnnouncement(data[0]);
  },
  async updateAnnouncement(id, a) {
    if (!_sb) return null;
    const row = _announcementToRow(a);
    row.updated_at = new Date().toISOString();
    const { data, error } = await _sb.from('announcements')
      .update(row).eq('id', id).select('*');
    if (error) throw error;
    if (!data || !data.length) throw new Error('Duyuru güncellenemedi.');
    return _rowToAnnouncement(data[0]);
  },
  async setAnnouncementActive(id, active) {
    if (!_sb) return;
    const { error } = await _sb.from('announcements')
      .update({ is_active: !!active, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  },
  async deleteAnnouncement(id) {
    if (!_sb) return;
    const { error } = await _sb.from('announcements').delete().eq('id', id);
    if (error) throw error;
  },
  /** Tüm görülme kayıtları: { duyuruId: [{className, teacherName, seenAt}] } */
  async listAnnouncementReads() {
    if (!_sb) return {};
    const { data, error } = await _sb.from('announcement_reads')
      .select('*')
      .order('seen_at', { ascending: true })
      .limit(3000);
    if (error) throw error;
    const map = {};
    (data || []).forEach(r => {
      (map[r.announcement_id] = map[r.announcement_id] || []).push({
        className: r.class_name || '',
        teacherName: r.teacher_name || '',
        seenAt: r.seen_at || ''
      });
    });
    return map;
  },

  /* ------------------------------ AYARLAR ------------------------------ */
  /* logo anahtarı verilmediyse o sütuna DOKUNULMAZ — böylece başlık gibi
     küçük bir düzeltme, megabaytlarca görseli yeniden yüklemez. */
  async saveSettings(settings) {
    const row = {
      id: 1,
      app_title: settings.appTitle || 'İlkokul Kayıt Sistemi',
      subtitle: settings.subtitle || '',
      subtitle2: settings.subtitle2 || '',
      school_start_date: settings.schoolStartDate || null
    };
    if (!_principalYok) row.principal = settings.principal || '';
    if (Object.prototype.hasOwnProperty.call(settings, 'logo')) {
      row.logo = settings.logo || null;
    }
    const { error } = await _sb.from('settings').upsert(row);
    if (error) throw error;
  },
  async resetAll() {
    const { error: e1 } = await _sb.from('students').delete().neq('id', _NIL_UUID);
    if (e1) throw e1;
    const { error: e2 } = await _sb.from('deferred').delete().neq('id', _NIL_UUID);
    if (e2) throw e2;
    const { error: e3 } = await _sb.from('transferred').delete().neq('id', _NIL_UUID);
    if (e3) throw e3;
  },
  /* DİKKAT — YIKICI İŞLEM
     Bu fonksiyon üç tabloyu da BOŞALTIP yedekteki hâliyle yeniden yazar
     ("Üzerine Yaz" seçeneği). Geri dönüşü yoktur; çağıran taraf (app.js)
     bunu yapmadan ÖNCE mevcut verinin otomatik yedeğini indirir.
     Yedekteki eksikleri var olanın üstüne ekleyen güvenli yol için
     app.js içindeki "birleştir" dalına bakın; o yol bu fonksiyonu
     hiç çağırmaz. */
  async importAll(students, deferred, transferred, settings) {
    await this.resetAll();
    if (students && students.length) {
      const { error } = await _sb.from('students').insert(students.map(_studentToRow));
      if (error) throw error;
      await _sdGeriKoy(students);
    }
    if (deferred && deferred.length) {
      await _arsivEkle('deferred', deferred.map(_deferredToRow));
    }
    if (transferred && transferred.length) {
      await _arsivEkle('transferred', transferred.map(_transferredToRow));
    }
    await this.saveSettings(settings);
  },

  /* ------------------------- CANLI SENKRON --------------------------- */
  /* Geri çağrıya artık HANGİ tabloların değiştiği bir dizi olarak geçilir.
     Eskiden hiçbir bilgi geçmiyordu ve çağıran taraf dört tablonun tamamını
     (öğrenciler + ertelenenler + nakil gidenler + kurum ayarları, ki logo
     base64 olarak orada duruyor) yeniden indiriyordu. e-Okul'dan toplu
     aktarımda bu, yüzlerce kez tetiklenen tam bir indirme demekti.
     Bekleme süresi de 400 ms'den 2 sn'ye çıkarıldı: art arda gelen
     onlarca satır tek bir tazelemede toplanır. */
  subscribeChanges(cb) {
    if (!_sb) return null;
    let t = null;
    const bekleyen = new Set();
    const fire = payload => {
      if (payload && payload.table) bekleyen.add(payload.table);
      clearTimeout(t);
      t = setTimeout(() => {
        const liste = Array.from(bekleyen);
        bekleyen.clear();
        cb(liste);
      }, 2000);
    };
    const channel = _sb.channel('okul-kayit-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, fire)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deferred' }, fire)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transferred' }, fire)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, fire)
      .subscribe();
    return channel;
  },
  subscribeMessages(cb, onStatus) {
    if (!_sb) return null;
    let t = null;
    const fire = () => { clearTimeout(t); t = setTimeout(cb, 250); };
    // Kanal adı her abonelikte benzersiz olmalı: aynı adlı ikinci kanal
    // (ör. hem kenar çubuğu hem iletiler ekranı) sessizce düşebiliyor.
    const name = 'ogretmen-iletileri-' + Math.random().toString(36).slice(2, 9);
    const channel = _sb.channel(name)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teacher_messages' }, fire)
      .subscribe(status => {
        console.info('[iletiler] canlı yayın durumu:', status);
        if (typeof onStatus === 'function') onStatus(status);
      });
    return channel;
  },
  unsubscribe(channel) {
    if (_sb && channel) _sb.removeChannel(channel);
  }
};