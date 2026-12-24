/* =========================================================================
   MODULE: SINIF DAĞILIMI (e-Okul PDF / MEB Excel içe aktarma + şube dökümü)
   -------------------------------------------------------------------------
   Akış: "Liste Yükle" → açıklama penceresi → dosya seçimi → sütun/önizleme
   penceresi → onay. Kaynaklar:
     • e-Okul "Öğrenci İşleri → Yazdır" toplu sınıf listesi PDF'i — tek
       dosyada birden çok şube olabilir; şube adı ve "Sınıf Öğretmeni:"
       satırı her sayfanın başlığından alınır.
     • MEB kura sonucu Excel dosyaları.
   Çıktılar: Excel dökümü (şube başına sayfa) ve yazdırılabilir/PDF sınıf
   listesi (A4, kurum logolu antet, imza yerli). TC numaraları maskelenir.
   Ekranın kendi stilleri (cd-*) dosya yüklenirken sayfaya eklenir; görünüm
   önceden derlenmiş css/tailwind.css içeriğinden bağımsızdır.

   Not: Proje ES modülü kullanmaz; bu dosya klasik <script> olarak yüklenir
   ve global kapsamı paylaşır (Icons, Helpers, ConfirmModal vb. hazırdır).
   ========================================================================= */

/* Menü ikonu — icons.js'e dokunmadan buradan eklenir. */
Icons.Classes = () => /*#__PURE__*/React.createElement("svg", {
  width: "20",
  height: "20",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: "2",
  strokeLinecap: "round",
  strokeLinejoin: "round"
}, /*#__PURE__*/React.createElement("rect", {
  x: "3",
  y: "4",
  width: "18",
  height: "16",
  rx: "2"
}), /*#__PURE__*/React.createElement("path", {
  d: "M3 10h18"
}), /*#__PURE__*/React.createElement("path", {
  d: "M9 10v10"
}), /*#__PURE__*/React.createElement("path", {
  d: "M15 10v10"
}));

/* pdf.js işçi dosyası (e-Okul PDF sınıf listelerini okumak için). */
if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = window.PDFJS_WORKER_SRC || 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js';
}

/* -------------------------------------------------------------------------
   BU EKRANA ÖZEL STİLLER
   Projedeki css/tailwind.css önceden derlenmiş bir dosya olduğu için, bu
   ekranda kullanılan yeni yardımcı sınıflar orada bulunmayabilir (aralıklar,
   sabit başlık vb. sessizce çalışmaz). Bu yüzden ekranın kendi stilleri
   burada, tek seferlik bir <style> etiketiyle sayfaya eklenir — böylece
   görünüm Tailwind çıktısından bağımsız olarak her zaman doğrudur.
   ------------------------------------------------------------------------- */
(function injectClassesStyles() {
  if (typeof document === 'undefined' || document.getElementById('cd-styles')) return;
  const el = document.createElement('style');
  el.id = 'cd-styles';
  el.textContent = `
.cd-panel{background:var(--card);border:1px solid var(--border);border-radius:16px;
  box-shadow:0 1px 2px rgba(28,43,51,.04);overflow:hidden;}
.cd-panel-flush{padding:0;}

.cd-dim{color:var(--ink-soft);opacity:.6;}
.cd-c-k{color:#8A6A38;}
.cd-c-e{color:var(--ok);}
.cd-c-w{color:var(--pencil);}

/* --- İstatistik şeridi --- */
.cd-stats{display:flex;flex-wrap:wrap;align-items:stretch;
  background:linear-gradient(180deg,#FCFAF5,var(--paper));
  border-bottom:1px solid var(--border);}
.cd-stat{display:flex;flex-direction:column;gap:3px;padding:9px 18px;}
.cd-stat + .cd-stat{border-left:1px solid var(--border);}
.cd-stat-label{font-size:9.5px;font-weight:800;letter-spacing:.09em;
  text-transform:uppercase;color:var(--ink-soft);}
.cd-stat-value{font-size:15px;font-weight:800;line-height:1.1;color:var(--ink);
  font-variant-numeric:tabular-nums;}
.cd-stat-status{margin-left:auto;display:flex;align-items:center;padding:8px 16px;}
.cd-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;
  border-radius:999px;font-size:11px;font-weight:800;letter-spacing:.01em;}
.cd-badge::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;}
.cd-badge-ok{background:var(--ok-bg);color:var(--ok);}
.cd-badge-warn{background:#FDECEA;color:var(--pencil);}

/* --- Şube kutucukları --- */
.cd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));
  gap:9px;padding:14px 16px;}
.cd-tile{position:relative;display:block;text-align:left;background:#fff;
  border:1px solid var(--border);border-radius:11px;padding:9px 11px 14px;
  cursor:pointer;font:inherit;color:inherit;overflow:hidden;
  transition:border-color .16s,background-color .16s,color .16s,box-shadow .16s,transform .16s;}
.cd-tile:hover{border-color:var(--gold);transform:translateY(-1px);
  box-shadow:0 3px 10px rgba(28,43,51,.09);}
.cd-tile:focus-visible{outline:2px solid var(--gold);outline-offset:2px;}
.cd-tile.is-active{background:var(--board);border-color:var(--board);color:#fff;
  box-shadow:0 3px 12px rgba(31,58,46,.28);}
.cd-tile-top{display:flex;align-items:center;justify-content:space-between;gap:8px;}
.cd-name{display:inline-flex;align-items:center;justify-content:center;min-width:46px;
  padding:4px 10px;border-radius:9px;background:var(--board);color:#F7F2E6;
  font-family:'Lora',serif;font-size:16px;font-weight:700;line-height:1.15;
  letter-spacing:.01em;box-shadow:inset 0 -2px 0 rgba(0,0,0,.14);}
.cd-count{font-size:22px;font-weight:800;line-height:1;color:var(--ink);
  font-variant-numeric:tabular-nums;letter-spacing:-.02em;}
.cd-tile.is-active .cd-name{background:#F7F2E6;color:var(--board);
  box-shadow:inset 0 -2px 0 rgba(31,58,46,.18);}
.cd-tile.is-active .cd-count{color:#fff;}

.cd-teacher{display:flex;align-items:center;gap:5px;margin-top:8px;
  font-size:11.5px;font-weight:700;color:#8A6A38;line-height:1.25;
  background:none;border:none;padding:0;font-family:inherit;cursor:pointer;
  width:100%;text-align:left;}
.cd-teacher span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cd-teacher svg{width:11px;height:11px;flex:none;opacity:0;transition:opacity .15s;}
.cd-tile:hover .cd-teacher svg{opacity:.65;}
.cd-teacher-empty{color:var(--ink-soft);font-weight:600;font-style:italic;}
.cd-tile.is-active .cd-teacher{color:#E7D3AC;}
.cd-tile.is-active .cd-teacher-empty{color:rgba(255,255,255,.6);}
.cd-sub{display:flex;align-items:center;gap:10px;margin-top:5px;
  font-size:11px;font-weight:700;color:var(--ink-soft);}
.cd-sub span{display:inline-flex;align-items:center;gap:4px;}
.cd-sub i{width:6px;height:6px;border-radius:50%;flex:none;}
.cd-sub .cd-k i{background:var(--gold);}
.cd-sub .cd-e i{background:var(--ok);}
.cd-sub .cd-y{color:var(--pencil);font-size:10px;}
.cd-tile.is-active .cd-sub{color:rgba(255,255,255,.78);}
.cd-tile.is-active .cd-sub .cd-y{color:rgba(255,255,255,.9);}
.cd-tile.is-active .cd-sub .cd-k i{background:#E7D3AC;}
.cd-tile.is-active .cd-sub .cd-e i{background:#9BC7AD;}

/* cinsiyet dengesi çubuğu — hem süs hem bilgi */
.cd-bar{position:absolute;left:0;right:0;bottom:0;height:4px;
  background:rgba(47,110,78,.55);}
.cd-bar i{display:block;height:100%;background:rgba(176,141,87,.95);}
.cd-tile.is-active .cd-bar{background:rgba(255,255,255,.3);}
.cd-tile.is-active .cd-bar i{background:rgba(255,255,255,.8);}

.cd-tile-all{background:linear-gradient(180deg,#fff,var(--paper));}
.cd-tile-all .cd-name{background:var(--gold);color:#FFF9EC;}
.cd-tile-warn{border-color:rgba(193,68,45,.35);}
.cd-tile-warn .cd-name{background:var(--pencil);color:#FFF3F0;}
.cd-tile-warn .cd-bar{background:rgba(193,68,45,.45);}
.cd-tile-warn .cd-bar i{background:rgba(193,68,45,.75);}
.cd-tile-warn.is-active{background:var(--pencil);border-color:var(--pencil);}
.cd-tile-warn.is-active .cd-name,.cd-tile-warn.is-active .cd-count{color:#fff;}

.cd-tools{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;
  padding:10px 16px;border-top:1px solid var(--border);background:var(--card);}
.cd-search{position:relative;display:block;flex:1 1 260px;max-width:360px;}
.cd-search-icon{position:absolute;left:11px;top:50%;transform:translateY(-50%);
  display:flex;color:var(--ink-soft);pointer-events:none;}
.cd-search input{width:100%;padding:8px 12px 8px 36px;font:inherit;font-size:13px;
  font-weight:500;color:var(--ink);background:var(--paper);border:1px solid var(--border);
  border-radius:9px;outline:none;transition:border-color .15s;}
.cd-search input:focus{border-color:var(--pencil);background:#fff;}
.cd-tools-info{font-size:12px;font-weight:700;color:var(--ink-soft);}
.cd-clear{background:none;border:none;padding:0;font:inherit;font-size:12px;
  font-weight:700;color:var(--board);cursor:pointer;text-decoration:underline;}

.cd-tablewrap{max-height:60vh;overflow:auto;}
.cd-table{width:100%;border-collapse:separate;border-spacing:0;font-size:13px;
  text-align:left;white-space:nowrap;}
.cd-table thead th{position:sticky;top:0;z-index:2;background:var(--paper);
  padding:9px 14px;font-size:11px;font-weight:800;text-transform:uppercase;
  letter-spacing:.04em;color:var(--ink-soft);border-bottom:1px solid var(--border);}
.cd-table tbody td{padding:6px 14px;border-bottom:1px solid var(--border);
  font-weight:500;color:var(--ink);}
.cd-table tbody tr:last-child td{border-bottom:none;}
.cd-table tbody tr:hover td{background:rgba(250,247,240,.7);}
.cd-strong{font-weight:700;}
.cd-right{text-align:right;}
.cd-w-no{width:48px;}
.cd-w-sm{width:96px;}
.cd-w-md{width:150px;}
.cd-empty-row{padding:56px 14px !important;text-align:center;color:var(--ink-soft);
  font-size:14px;font-weight:500;}

.cd-select{padding:3px 6px;font:inherit;font-size:11px;font-weight:800;
  border-radius:7px;cursor:pointer;outline:none;background:var(--ok-bg);
  color:var(--ok);border:1px solid rgba(47,110,78,.28);}
.cd-select-empty{background:#fdecea;color:var(--pencil);border-color:rgba(193,68,45,.28);}

.cd-pick-back{position:fixed;inset:0;z-index:999;display:flex;align-items:center;
  justify-content:center;padding:16px;background:rgba(0,0,0,.5);
  backdrop-filter:blur(2px);}
.cd-pick{width:100%;max-width:460px;max-height:100%;display:flex;flex-direction:column;
  background:var(--card);border-radius:16px;overflow:hidden;
  box-shadow:0 18px 50px rgba(0,0,0,.3);}
.cd-pick-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;
  padding:16px 18px;background:var(--board);color:#fff;}
.cd-pick-head h3{margin:0;font-family:'Lora',serif;font-size:17px;font-weight:700;}
.cd-pick-head p{margin:3px 0 0;font-size:11.5px;color:rgba(255,255,255,.65);}
.cd-pick-close{background:none;border:none;color:rgba(255,255,255,.6);cursor:pointer;
  padding:2px;line-height:0;}
.cd-pick-close:hover{color:#fff;}
.cd-pick-body{padding:12px;overflow:auto;display:flex;flex-direction:column;gap:6px;}
.cd-pick-item{display:flex;align-items:center;justify-content:space-between;gap:10px;
  width:100%;padding:9px 12px;background:#fff;border:1px solid var(--border);
  border-radius:10px;font:inherit;font-size:13px;cursor:pointer;text-align:left;
  transition:border-color .15s,background-color .15s;}
.cd-pick-item:hover{border-color:var(--board);background:var(--paper);}
.cd-pick-item b{font-size:14px;color:var(--board);}
.cd-pick-item .cd-pick-sub{font-size:11px;font-weight:600;color:var(--ink-soft);}
.cd-pick-all{background:var(--paper);border-color:var(--gold);}
.cd-pick-all b{color:var(--ink);}
.cd-pick-foot{padding:10px 18px;background:var(--paper);border-top:1px solid var(--border);
  font-size:11px;font-weight:600;color:var(--ink-soft);}

.cd-info-body{padding:20px 20px 16px;}
.cd-info-lead{margin:0;font-size:14px;line-height:1.65;font-weight:600;color:var(--ink);}
.cd-info-lead b{color:var(--board);}
.cd-info-note{margin:14px 0 0;padding-top:12px;border-top:1px dashed var(--border);
  font-size:12px;line-height:1.6;color:var(--ink-soft);font-weight:500;}
.cd-info-foot{display:flex;justify-content:flex-end;gap:10px;padding:12px 18px;
  background:var(--paper);border-top:1px solid var(--border);}
.cd-btn{padding:9px 16px;border-radius:10px;font:inherit;font-size:13px;font-weight:700;
  cursor:pointer;border:1px solid transparent;transition:background-color .15s;}
.cd-btn-ghost{background:none;color:var(--ink);}
.cd-btn-ghost:hover{background:var(--gold-soft);}
.cd-btn-main{background:var(--board);color:#fff;}
.cd-btn-main:hover{background:var(--board-soft);}

.cd-empty{padding:52px 24px;text-align:center;}
.cd-empty-title{font-size:18px;font-weight:700;color:var(--ink);margin:0 0 8px;}
.cd-empty-text{max-width:620px;margin:0 auto;font-size:13px;line-height:1.7;
  color:var(--ink-soft);}


/* --- Başlık düğmeleri: geniş ekranda tek satır --- */
@media (min-width:1100px){
  .classes-view .page-hero > div:first-child{flex:1 1 0;min-width:0;}
  .classes-view .page-hero .hdr-actions{flex:none;width:auto;flex-wrap:nowrap !important;gap:6px !important;}
  .classes-view .page-hero .hdr-actions > button{padding:.6rem .8rem !important;font-size:12.5px !important;gap:6px !important;}
}

/* --- Resimleri ZIP indir penceresi --- */
.cd-zip-row{cursor:pointer;}
.cd-zip-row input{width:17px;height:17px;flex:none;accent-color:var(--board);cursor:pointer;}
.cd-zip-row .cd-zip-l{display:flex;align-items:center;gap:10px;}
.cd-zip-row.is-off{opacity:.55;}
.cd-zip-opt{display:flex;align-items:center;gap:8px;padding:9px 18px;font-size:12.5px;
  font-weight:600;color:var(--ink);border-top:1px solid var(--border);cursor:pointer;}
.cd-zip-opt input{accent-color:var(--board);}
.cd-zip-prog{padding:12px 18px;border-top:1px solid var(--border);background:var(--paper);}
.cd-zip-prog-txt{font-size:12px;font-weight:700;color:var(--ink);margin-bottom:6px;}
.cd-zip-track{height:7px;border-radius:99px;background:var(--border);overflow:hidden;}
.cd-zip-track i{display:block;height:100%;background:var(--board);transition:width .2s;}
.cd-btn:disabled{opacity:.45;cursor:not-allowed;}

@media (max-width:640px){
  .cd-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));padding:10px 12px;}
  .cd-stat{padding:8px 12px;}
  .cd-stat-status{width:100%;margin-left:0;border-top:1px solid var(--border);}
  .cd-tablewrap{max-height:none;}
}

/* -------------------------------------------------------------------------
   MOBİL (≤767px) — bu ekrana özel düzeltmeler
   Bu blok stylesheet'ten SONRA sayfaya eklendiği için cd-* kurallarını
   güvenle ezer; masaüstünde tek bir satırı bile çalışmaz.
   ------------------------------------------------------------------------- */
@media (max-width:767px){

  /* --- Sayfa donması --- 
     Kutu "overflow:auto" olduğu için tarayıcı onu bir kaydırma alanı sayıyor;
     mobilde yükseklik sınırı olmadığından içinde kayacak yer yok ve dokunuş
     sayfaya aktarılmıyordu: liste hizasına gelince ekran kilitleniyordu.
     Mobilde kutu tamamen "kaydırılamaz" hâle getirilir, sayfa kayar. */
  .cd-tablewrap{
    max-height:none !important;
    overflow:visible !important;
    overscroll-behavior:auto !important;
    touch-action:auto !important;
  }
  /* Kart görünümünde sütun başlığı yok; yapışkanlık da gereksiz */
  .cd-table thead th{position:static !important;}

  /* --- Liste satırları: yalnızca ad soyad --- 
     Telefonda okul numarası, cinsiyet ve veli telefonu satırı ada göre çok
     baskındı ve her satırı iki kat uzatıyordu. Bu bilgiler öğrenci kartında
     ve Liste ekranında zaten duruyor; burada yalnızca ad soyad ile şube
     seçici kalır. */
  .cd-table.tbl-cards tbody td[data-label="Okul No"],
  .cd-table.tbl-cards tbody td[data-label="Cinsiyet"],
  .cd-table.tbl-cards tbody td[data-label="Veli Telefonu"]{display:none !important;}
  .cd-table.tbl-cards tbody tr{padding-top:11px;padding-bottom:11px;}
  .cd-table.tbl-cards tbody td[data-label="Adı Soyadı"]{margin-bottom:0 !important;}

  /* --- İstatistik şeridi: üçerli ızgara, alçak --- */
  .cd-stats{display:grid;grid-template-columns:1fr 1fr 1fr;}
  .cd-stat{padding:7px 9px;}
  .cd-stat + .cd-stat{border-left:1px solid var(--border);}
  .cd-stat:nth-child(3n+1){border-left:0;}
  .cd-stat:nth-child(n+4){border-top:1px solid var(--border);}
  .cd-stat-label{font-size:8.5px;letter-spacing:.05em;}
  .cd-stat-value{font-size:14px;}
  .cd-stat-status{grid-column:1 / -1;margin-left:0;width:auto;padding:7px 10px;
    border-top:1px solid var(--border);}
  .cd-badge{font-size:10.5px;padding:4px 10px;}

  /* --- Şube kutucukları: iki sütun --- */
  .cd-grid{grid-template-columns:1fr 1fr;gap:7px;padding:10px;}
  .cd-tile{padding:8px 9px 12px;}
  .cd-name{font-size:14px;min-width:40px;padding:3px 8px;}
  .cd-count{font-size:19px;}
  .cd-teacher{font-size:10.5px;margin-top:6px;}
  .cd-sub{font-size:10px;gap:8px;margin-top:4px;}

  /* --- Arama şeridi --- */
  .cd-tools{padding:9px 10px;gap:7px 10px;}
  .cd-search{flex:1 1 100%;max-width:none;}
  .cd-tools-info{font-size:11px;}
}
`;
  document.head.appendChild(el);
})();

/* -------------------------------------------------------------------------
   Sınıf/şube yardımcıları
   ------------------------------------------------------------------------- */
const ClassUtils = {
  /* Başlık eşleştirme için sadeleştirilmiş anahtar: "T.C. Kimlik No" -> "tckimlikno" */
  slug(str) {
    if (str == null) return '';
    return String(str).replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i').toLowerCase().replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]/g, '');
  },
  /* İsim eşleştirme anahtarı: büyük/küçük harf ve Türkçe karakter farkını yok sayar. */
  nameKey(str) {
    if (!str) return '';
    return String(str).replace(/İ/g, 'i').replace(/I/g, 'i').replace(/ı/g, 'i').toLowerCase().replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, ' ').trim();
  },
  /* "1A", "1-A", "1. Sınıf A Şubesi", "A" -> hepsi "1/A" olur. */
  normalizeClass(raw) {
    if (raw == null) return '';
    const s = String(raw).trim().toLocaleUpperCase('tr-TR');
    if (!s) return '';
    const tokens = s.replace(/[\/\\\-\.,]/g, ' ').split(/\s+/).filter(Boolean);
    let grade = '',
      sube = '';
    tokens.forEach(t => {
      const combo = t.match(/^(\d+)([A-ZÇĞİÖŞÜ])$/);
      if (combo) {
        if (!grade) grade = combo[1];
        if (!sube) sube = combo[2];
        return;
      }
      if (!grade && /^\d+$/.test(t)) grade = t;
      if (!sube && /^[A-ZÇĞİÖŞÜ]$/.test(t)) sube = t;
    });
    if (sube) return `${grade || '1'}/${sube}`;
    return s;
  },
  cell(row, idx) {
    if (idx == null || idx < 0 || !row) return '';
    const v = row[idx];
    if (v == null) return '';
    if (v instanceof Date) return v;
    return String(v).trim();
  },
  cleanPhone(raw) {
    if (!raw) return '';
    let d = String(raw).replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('90')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return d.length === 10 ? Helpers.formatPhone(d) : '';
  },
  emptyMap() {
    return {
      tc: -1,
      fullName: -1,
      firstName: -1,
      lastName: -1,
      className: -1,
      classGrade: -1,
      classSube: -1,
      teacher: -1,
      studentNo: -1,
      gender: -1,
      birthDate: -1,
      phone: -1
    };
  },
  /* Başlık satırındaki sütun adlarından otomatik eşleme çıkarır. */
  autoMap(headerCells) {
    const m = ClassUtils.emptyMap();
    const set = (k, i) => {
      if (m[k] === -1) m[k] = i;
    };
    (headerCells || []).forEach((h, i) => {
      const s = ClassUtils.slug(h);
      if (!s) return;
      if (s === 'tc' || s.includes('tckimlik') || s.includes('kimlikno') || s.includes('tcno')) return set('tc', i);
      if (s.includes('ogretmen')) return set('teacher', i);
      if (s.includes('sinif') && s.includes('sube')) return set('className', i);
      if (s === 'sube' || s.includes('subeadi') || s.includes('subesi')) return set('classSube', i);
      if (s.includes('sinif')) return set('classGrade', i);
      if (s.includes('adisoyadi') || s.includes('adsoyad') || s === 'isim' || s === 'ogrenci') return set('fullName', i);
      if (s === 'ad' || s === 'adi' || s === 'ogrenciadi') return set('firstName', i);
      if (s === 'soyad' || s === 'soyadi' || s === 'ogrencisoyadi') return set('lastName', i);
      if ((s.includes('okulno') || s.includes('ogrencino') || s.includes('numara')) && !s.includes('sira')) return set('studentNo', i);
      if (s.includes('cinsiyet')) return set('gender', i);
      if (s.includes('dogum')) return set('birthDate', i);
      if (s.includes('telefon') || s.includes('cep') || s.includes('gsm')) return set('phone', i);
    });
    return m;
  },
  /* İlk 15 satır içinde en çok sütunu tanınan satırı başlık kabul eder. */
  detectHeaderRow(matrix) {
    let best = 0,
      bestScore = 0;
    const limit = Math.min(matrix.length, 15);
    for (let i = 0; i < limit; i++) {
      const mp = ClassUtils.autoMap(matrix[i]);
      const score = Object.keys(mp).filter(k => mp[k] >= 0).length;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  },
  colLabel(i) {
    let n = i,
      out = '';
    do {
      out = String.fromCharCode(65 + n % 26) + out;
      n = Math.floor(n / 26) - 1;
    } while (n >= 0);
    return out;
  },
  /* Excel sayfa adında kullanılamayan karakterleri temizler ( "1/A" -> "1-A" ). */
  sheetName(raw) {
    return String(raw || 'Sayfa').replace(/[\\\/\?\*\[\]:]/g, '-').slice(0, 31);
  },
  /* ---------------------------------------------------------------------
     e-OKUL PDF SINIF LİSTESİ OKUYUCU
     e-Okul çıktısında Türkçe harfler ayrı metin parçaları olarak gelir
     ("AM" + "İ" + "NE"); bu yüzden parçalar önce x konumuna göre hücrelere
     birleştirilir, sonra sütun başlıklarının x konumuna göre yerleştirilir.
     --------------------------------------------------------------------- */
  pdfContentToRows(textContent) {
    const items = (textContent.items || []).filter(i => i.str && i.str.trim() !== '').map(i => ({
      s: i.str,
      x: i.transform[4],
      y: i.transform[5],
      w: i.width || 0
    }));
    if (!items.length) return {
      className: '',
      teacher: '',
      header: null,
      rows: []
    };
    const lines = [];
    items.forEach(it => {
      let L = lines.find(l => Math.abs(l.y - it.y) < 3);
      if (!L) {
        L = {
          y: it.y,
          items: []
        };
        lines.push(L);
      }
      L.items.push(it);
    });
    lines.sort((a, b) => b.y - a.y);
    lines.forEach(l => l.items.sort((a, b) => a.x - b.x));
    const toCells = line => {
      const cells = [];
      let cur = null,
        endX = 0;
      line.items.forEach(it => {
        const gap = cur ? it.x - endX : Infinity;
        if (!cur || gap > 5) {
          cur = {
            x: it.x,
            text: it.s
          };
          cells.push(cur);
        } else {
          cur.text += (gap > 0.8 ? ' ' : '') + it.s;
        }
        endX = it.x + it.w;
      });
      return cells.map(c => ({
        x: c.x,
        text: c.text.replace(/\s+/g, ' ').trim()
      })).filter(c => c.text);
    };
    const cellLines = lines.map(toCells);

    // Şube başlığı: "2. Sınıf / A Şubesi Sınıf Listesi"
    let className = '';
    for (const cells of cellLines) {
      const t = cells.map(c => c.text).join(' ');
      const m = t.match(/(\d+)\s*[\.\/-]?\s*S[ıi]n[ıi]f\s*[\/-]\s*([A-ZÇĞİÖŞÜ])\s*Ş?ubesi/i);
      if (m) {
        className = `${m[1]}/${m[2].toLocaleUpperCase('tr-TR')}`;
        break;
      }
    }

    // "Sınıf Öğretmeni: AHMET YILMAZ" — etiketin sağındaki hücre(ler)
    let teacher = '';
    for (const cells of cellLines) {
      const li = cells.findIndex(c => /Ö[ğg]retmen/i.test(c.text));
      if (li < 0) continue;
      const after = cells[li].text.split(':').slice(1).join(':').trim();
      if (after) {
        teacher = after;
        break;
      }
      const parts = [];
      for (let k = li + 1; k < cells.length; k++) {
        if (/Ba[şs]kan|Müdür|Yrd/i.test(cells[k].text)) break;
        parts.push(cells[k].text);
      }
      teacher = parts.join(' ').replace(/^:\s*/, '').trim();
      break;
    }
    const isHeader = cells => {
      const t = cells.map(c => ClassUtils.slug(c.text)).join('|');
      return t.includes('cinsiyet') && (t.includes('soyad') || t.includes('adi'));
    };
    const hIdx = cellLines.findIndex(isHeader);
    if (hIdx < 0) return {
      className,
      teacher,
      header: null,
      rows: []
    };
    const anchors = cellLines[hIdx];
    const rows = [];
    for (let i = hIdx + 1; i < cellLines.length; i++) {
      const cells = cellLines[i];
      if (!cells.length) continue;
      const joined = cells.map(c => c.text).join(' ');
      if (/Öğrenci Sayısı|Sayfa|e-?okul/i.test(joined)) continue;
      if (!/^\s*\d+$/.test(cells[0].text)) continue; // veri satırları S.No ile başlar
      const out = new Array(anchors.length).fill('');
      cells.forEach(c => {
        let best = 0,
          bestD = Infinity;
        anchors.forEach((a, ai) => {
          const d = Math.abs(c.x - a.x);
          if (d < bestD) {
            bestD = d;
            best = ai;
          }
        });
        out[best] = out[best] ? out[best] + ' ' + c.text : c.text;
      });
      rows.push(out);
    }
    return {
      className,
      teacher,
      header: anchors.map(a => a.text),
      rows
    };
  },
  /* Dışa aktarımda TC gizleme: 49012345562 -> 490*****562 */
  maskTC(tc) {
    const d = String(tc || '').trim();
    if (!d) return '-';
    if (d.length <= 6) return d.replace(/./g, '*');
    return d.slice(0, 3) + '*'.repeat(d.length - 6) + d.slice(-3);
  },
  classFromFileName(name) {
    const m = String(name || '').match(/(\d+)\s*[\/\-_ ]\s*([A-ZÇĞİÖŞÜa-zçğıöşü])(?![A-Za-zÇĞİÖŞÜçğıöşü])/);
    return m ? `${m[1]}/${m[2].toLocaleUpperCase('tr-TR')}` : '';
  },
  /* Seçilen bütün PDF'leri tek bir tabloya (matrix) çevirir; böylece Excel
     yükleme ile aynı önizleme/eşleştirme akışı kullanılabilir. */
  async readPdfFiles(files) {
    const lib = window.pdfjsLib;
    if (!lib) throw new Error('PDF okuyucu (pdf.js) yüklenemedi. Sayfayı yenileyin.');
    const HEAD = ['TC Kimlik No', 'Öğrenci No', 'Adı', 'Soyadı', 'Cinsiyeti', 'Doğum Tarihi', 'Sınıf/Şube', 'Sınıf Öğretmeni'];
    const matrix = [HEAD];
    for (const file of files) {
      const buf = await file.arrayBuffer();
      const doc = await lib.getDocument({
        data: new Uint8Array(buf)
      }).promise;
      // Bir şubenin listesi birden çok sayfaya taşarsa ve devam sayfasında
      // başlık tekrarlanmazsa, son okunan şube geçerli sayılır.
      let lastClass = '',
        lastTeacher = '';
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p);
        const parsed = ClassUtils.pdfContentToRows(await page.getTextContent());
        if (!parsed.header || !parsed.rows.length) continue;
        const cls = parsed.className || lastClass || ClassUtils.classFromFileName(file.name);
        if (cls) lastClass = cls;
        const tea = parsed.teacher || (parsed.className ? '' : lastTeacher);
        if (tea) lastTeacher = tea;
        const idx = {};
        parsed.header.forEach((h, i) => {
          const s = ClassUtils.slug(h);
          if (s === 'tc' || s.includes('tckimlik') || s.includes('kimlikno')) idx.tc = i;else if (s.includes('ogrencino') || s.includes('okulno')) idx.no = i;else if (s === 'adi' || s === 'ad') idx.ad = i;else if (s === 'soyadi' || s === 'soyad') idx.soyad = i;else if (s.includes('cinsiyet')) idx.gender = i;else if (s.includes('dogum')) idx.birth = i;
        });
        const get = (r, k) => idx[k] === undefined ? '' : r[idx[k]] || '';
        parsed.rows.forEach(r => {
          matrix.push([get(r, 'tc'), get(r, 'no'), get(r, 'ad'), get(r, 'soyad'), get(r, 'gender'), get(r, 'birth'), cls, tea]);
        });
      }
    }
    return {
      name: files.length === 1 ? files[0].name : `${files.length} PDF dosyası`,
      matrix
    };
  }
};

/* -------------------------------------------------------------------------
   Ortak Excel sayfa üreticisi (mevcut dökümlerle aynı görsel dil)
   ------------------------------------------------------------------------- */
/* opts (isteğe bağlı):
     isSD(row)  -> true dönen satır "sürekli devamsız" olarak soluk/kırmızımsı basılır
     footer     -> tablonun altına yazılacak açıklama satırları (dizi) */
function buildStyledSheet(title, headers, rows, accent, subtitleLeft, opts) {
  const XLSX = window.XLSX;
  opts = opts || {};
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
        rgb: accent || '1F3A2E'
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
  const leftNoteStyle = {
    font: {
      bold: true,
      color: {
        rgb: '1F3A2E'
      },
      sz: 11
    },
    alignment: {
      horizontal: 'left',
      vertical: 'center'
    }
  };
  const n = headers.length;
  const span = cell => {
    const r = [cell];
    for (let i = 1; i < n; i++) r.push('');
    return r;
  };
  // 2. satır: solda sınıf öğretmeni, sağda oluşturulma tarihi
  const splitAt = Math.max(1, n - 3);
  const infoRow = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) infoRow.push({
      v: subtitleLeft || '',
      t: 's',
      s: leftNoteStyle
    });else if (i === splitAt) infoRow.push({
      v: `Oluşturulma Tarihi: ${new Date().toLocaleDateString('tr-TR')}`,
      t: 's',
      s: dateStyle
    });else infoRow.push('');
  }
  const data = [span({
    v: title,
    t: 's',
    s: titleStyle
  }), infoRow, [], headers.map(h => ({
    v: h.label,
    t: 's',
    s: headerStyle
  }))];
  rows.forEach((row, idx) => {
    let base = idx % 2 === 0 ? rowEven : rowOdd;
    if (opts.isSD && opts.isSD(row)) {
      base = { ...base, fill: { fgColor: { rgb: 'FBEAE8' } }, font: { ...base.font, italic: true, color: { rgb: '8A8F94' } } };
    }
    data.push(headers.map(h => {
      const val = h.value(row, idx);
      const isNum = typeof val === 'number';
      const style = h.align === 'left' ? {
        ...base,
        alignment: {
          horizontal: 'left',
          vertical: 'center'
        },
        font: {
          ...base.font,
          bold: true
        }
      } : base;
      return {
        v: val == null ? '' : val,
        t: isNum ? 'n' : 's',
        s: style
      };
    }));
  });
  (opts.footer || []).filter(Boolean).forEach((line, i) => {
    if (i === 0) data.push([]);
    data.push([{
      v: line,
      t: 's',
      s: { font: { bold: i === 0, color: { rgb: '1C2B33' }, sz: 10 }, alignment: { horizontal: 'left', vertical: 'center' } }
    }]);
  });
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!merges'] = [{
    s: {
      r: 0,
      c: 0
    },
    e: {
      r: 0,
      c: n - 1
    }
  }, {
    s: {
      r: 1,
      c: 0
    },
    e: {
      r: 1,
      c: splitAt - 1
    }
  }, {
    s: {
      r: 1,
      c: splitAt
    },
    e: {
      r: 1,
      c: n - 1
    }
  }];
  ws['!cols'] = headers.map(h => ({
    wch: h.width || 14
  }));
  for (let c = 1; c < n; c++) {
    const addr = XLSX.utils.encode_cell({
      r: 0,
      c
    });
    if (!ws[addr]) ws[addr] = {
      t: 's',
      v: '',
      s: titleStyle
    };
  }
  return ws;
}

/* -------------------------------------------------------------------------
   MEB kura sonucu içe aktarma penceresi
   ------------------------------------------------------------------------- */
const ClassImportModal = ({
  isOpen,
  sheets,
  students,
  deferred,
  transferred,
  onConfirm,
  onCancel
}) => {
  const [sheetIdx, setSheetIdx] = useState(0);
  const [headerRow, setHeaderRow] = useState(0);
  const [mapping, setMapping] = useState(ClassUtils.emptyMap());
  const [addNew, setAddNew] = useState(true);
  const [showMapping, setShowMapping] = useState(false);
  const matrix = (sheets && sheets[sheetIdx] ? sheets[sheetIdx].matrix : []) || [];

  // Sayfa değişince başlık satırını ve eşlemeyi yeniden bul.
  useEffect(() => {
    const m = (sheets && sheets[sheetIdx] ? sheets[sheetIdx].matrix : []) || [];
    const hr = ClassUtils.detectHeaderRow(m);
    setHeaderRow(hr);
    setMapping(ClassUtils.autoMap(m[hr]));
  }, [sheets, sheetIdx]);
  const colCount = useMemo(() => matrix.reduce((max, r) => Math.max(max, (r || []).length), 0), [matrix]);
  const headerCells = matrix[headerRow] || [];
  const preview = useMemo(() => {
    const rows = [];
    let matched = 0,
      created = 0,
      skipped = 0;
    const byTc = new Map();
    const byName = new Map();
    students.forEach(s => {
      const tc = String(s.tc || '').trim();
      if (tc) byTc.set(tc, s);
      const k = ClassUtils.nameKey(s.fullName);
      if (!k) return;
      if (!byName.has(k)) byName.set(k, []);
      byName.get(k).push(s);
    });
    const inList = (list, tc, key) => (list || []).some(x => tc && String(x.tc || '').trim() === tc || key && ClassUtils.nameKey(x.fullName) === key);
    const usedIds = new Set();
    const seenKeys = new Set();
    for (let i = headerRow + 1; i < matrix.length; i++) {
      const r = matrix[i];
      if (!r || r.every(c => c == null || String(c).trim() === '')) continue;
      const tc = String(ClassUtils.cell(r, mapping.tc) || '').replace(/\D/g, '');
      let name = String(ClassUtils.cell(r, mapping.fullName) || '').trim();
      if (!name) {
        const f = String(ClassUtils.cell(r, mapping.firstName) || '').trim();
        const l = String(ClassUtils.cell(r, mapping.lastName) || '').trim();
        name = `${f} ${l}`.trim();
      }
      name = Helpers.toTurkishProperCase(name);
      let rawClass = ClassUtils.cell(r, mapping.className);
      if (!rawClass) {
        const g = ClassUtils.cell(r, mapping.classGrade);
        const sb = ClassUtils.cell(r, mapping.classSube);
        rawClass = `${g} ${sb}`.trim();
      }
      const className = ClassUtils.normalizeClass(rawClass);
      const studentNo = String(ClassUtils.cell(r, mapping.studentNo) || '').replace(/\D/g, '');
      const genderRaw = String(ClassUtils.cell(r, mapping.gender) || '').trim();
      const gender = ClassUtils.slug(genderRaw).startsWith('k') ? 'Kız' : genderRaw ? 'Erkek' : '';
      const birthDate = mapping.birthDate >= 0 ? Helpers.parseExcelDate(ClassUtils.cell(r, mapping.birthDate)) : '';
      const phone = ClassUtils.cleanPhone(ClassUtils.cell(r, mapping.phone));
      const teacher = Helpers.toTurkishProperCase(String(ClassUtils.cell(r, mapping.teacher) || '').trim());
      const key = ClassUtils.nameKey(name);
      const row = {
        rowNo: i + 1,
        tc,
        fullName: name,
        className,
        studentNo,
        gender,
        birthDate,
        phone,
        teacher
      };
      if (!name) {
        row.status = 'skip';
        row.reason = 'Ad Soyad okunamadı';
      } else if (!className) {
        row.status = 'skip';
        row.reason = 'Şube bilgisi okunamadı';
      } else {
        const dedupeKey = tc || key;
        if (seenKeys.has(dedupeKey)) {
          row.status = 'skip';
          row.reason = 'Dosyada tekrar eden satır';
        } else {
          seenKeys.add(dedupeKey);
          let match = tc ? byTc.get(tc) : null;
          let via = match ? 'TC ile' : '';
          if (!match) {
            const cands = byName.get(key) || [];
            if (cands.length === 1) {
              match = cands[0];
              via = 'İsim ile';
            } else if (cands.length > 1) {
              row.status = 'skip';
              row.reason = 'Aynı isimde birden fazla kayıt var — elle atayın';
            }
          }
          if (!row.status) {
            if (match && usedIds.has(match.id)) {
              row.status = 'skip';
              row.reason = 'Bu kayda zaten atama yapıldı';
            } else if (match) {
              usedIds.add(match.id);
              row.status = 'match';
              row.reason = via;
              row.target = match;
            } else if (inList(deferred, tc, key)) {
              row.status = 'skip';
              row.reason = '"Ertelenenler" listesinde — önce geri alın';
            } else if (inList(transferred, tc, key)) {
              row.status = 'skip';
              row.reason = '"Nakil Gidenler" listesinde — önce geri alın';
            } else {
              row.status = 'new';
              row.reason = 'Sistemde yok';
            }
          }
        }
      }
      if (row.status === 'match') matched++;else if (row.status === 'new') created++;else skipped++;
      rows.push(row);
    }
    const classCounts = {},
      classTeachers = {};
    rows.forEach(r => {
      if (r.status === 'skip' || !r.className) return;
      classCounts[r.className] = (classCounts[r.className] || 0) + 1;
      if (r.teacher && !classTeachers[r.className]) classTeachers[r.className] = r.teacher;
    });
    const classes = Object.keys(classCounts).sort((a, b) => a.localeCompare(b, 'tr')).map(name => ({
      name,
      count: classCounts[name],
      teacher: classTeachers[name] || ''
    }));
    return {
      rows,
      matched,
      created,
      skipped,
      classes
    };
  }, [matrix, headerRow, mapping, students, deferred, transferred]);
  if (!isOpen) return null;
  const applyCount = preview.matched + (addNew ? preview.created : 0);
  const handleConfirm = () => {
    const now = new Date().toISOString();
    const updates = [];
    const inserts = [];
    preview.rows.forEach(row => {
      if (row.status === 'match') {
        const s = row.target;
        updates.push({
          ...s,
          className: row.className,
          classTeacher: row.teacher || (s.className === row.className ? s.classTeacher : Helpers.classTeacherOf(students, row.className)) || '',
          studentNo: row.studentNo || s.studentNo || '',
          // Boş olan alanları MEB listesinden tamamla; dolu olanlara dokunma.
          phone: s.phone || row.phone || '',
          gender: s.gender || row.gender || 'Erkek',
          birthDate: s.birthDate || row.birthDate || '',
          updatedAt: now
        });
      } else if (row.status === 'new' && addNew) {
        inserts.push({
          id: crypto.randomUUID(),
          tc: row.tc || '',
          fullName: row.fullName,
          birthDate: row.birthDate || '',
          gender: row.gender || 'Erkek',
          phone: row.phone || '',
          isForeign: false,
          isPreschool: false,
          hasMaterials: false,
          nationality: 'Türk',
          className: row.className,
          classTeacher: row.teacher || '',
          studentNo: row.studentNo || '',
          createdAt: now,
          updatedAt: now
        });
      }
    });
    onConfirm(updates, inserts);
  };
  const mapFields = [{
    key: 'tc',
    label: 'TC Kimlik No'
  }, {
    key: 'fullName',
    label: 'Adı Soyadı (tek sütun)'
  }, {
    key: 'firstName',
    label: 'Adı (ayrı sütunsa)'
  }, {
    key: 'lastName',
    label: 'Soyadı (ayrı sütunsa)'
  }, {
    key: 'className',
    label: 'Sınıf/Şube (tek sütun)'
  }, {
    key: 'classGrade',
    label: 'Sınıf (ayrı sütunsa)'
  }, {
    key: 'classSube',
    label: 'Şube (ayrı sütunsa)'
  }, {
    key: 'teacher',
    label: 'Sınıf Öğretmeni'
  }, {
    key: 'studentNo',
    label: 'Okul No'
  }, {
    key: 'gender',
    label: 'Cinsiyet'
  }, {
    key: 'birthDate',
    label: 'Doğum Tarihi'
  }, {
    key: 'phone',
    label: 'Veli Telefonu'
  }];
  const statusChip = row => {
    if (row.status === 'match') return /*#__PURE__*/React.createElement("span", {
      className: "px-2 py-1 bg-[var(--ok-bg)] text-[var(--ok)] text-xs font-bold rounded-md"
    }, "Sınıf atanacak");
    if (row.status === 'new') return /*#__PURE__*/React.createElement("span", {
      className: "px-2 py-1 bg-[var(--gold-soft)] text-[var(--gold)] text-xs font-bold rounded-md"
    }, "Yeni kayıt");
    return /*#__PURE__*/React.createElement("span", {
      className: "px-2 py-1 bg-red-100 text-[var(--pencil-dark)] text-xs font-bold rounded-md"
    }, "Atlanacak");
  };
  return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "modal-overlay fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "modal-sheet modal-sheet-tall bg-[var(--card)] rounded-2xl shadow-2xl w-full max-w-5xl flex flex-col max-h-full overflow-hidden anim-in"
  }, /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--board)] text-white flex justify-between items-center shrink-0 gap-4"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
    className: "text-xl font-bold serif"
  }, "Sınıf Listesini İçe Aktar"), /*#__PURE__*/React.createElement("p", {
    className: "text-white/60 text-xs mt-1"
  }, "Sütunlar otomatik tanındı. Yanlışsa aşağıdan düzeltebilirsiniz.")), /*#__PURE__*/React.createElement("button", {
    onClick: onCancel,
    className: "text-white/60 hover:text-white transition-colors p-1"
  }, /*#__PURE__*/React.createElement(Icons.X, null))), /*#__PURE__*/React.createElement("div", {
    className: "px-5 py-4 bg-[var(--paper)] border-b border-[var(--border)] shrink-0 flex flex-wrap items-end gap-4"
  }, sheets.length > 1 && /*#__PURE__*/React.createElement("div", {
    className: "space-y-1"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-[11px] font-bold uppercase text-[var(--ink-soft)]"
  }, "Kaynak Sayfa"), /*#__PURE__*/React.createElement("select", {
    value: sheetIdx,
    onChange: e => setSheetIdx(Number(e.target.value)),
    className: "block px-3 py-2 text-sm rounded-xl border border-[var(--border)] bg-white outline-none font-semibold"
  }, sheets.map((sh, i) => /*#__PURE__*/React.createElement("option", {
    key: i,
    value: i
  }, sh.name)))), /*#__PURE__*/React.createElement("div", {
    className: "space-y-1"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-[11px] font-bold uppercase text-[var(--ink-soft)]"
  }, "Başlık Satırı"), /*#__PURE__*/React.createElement("select", {
    value: headerRow,
    onChange: e => {
      const v = Number(e.target.value);
      setHeaderRow(v);
      setMapping(ClassUtils.autoMap(matrix[v]));
    },
    className: "block px-3 py-2 text-sm rounded-xl border border-[var(--border)] bg-white outline-none font-semibold max-w-xs truncate"
  }, matrix.slice(0, 15).map((r, i) => /*#__PURE__*/React.createElement("option", {
    key: i,
    value: i
  }, i + 1, ". satır — ", (r || []).filter(Boolean).slice(0, 4).join(' | ').slice(0, 60) || '(boş)')))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setShowMapping(v => !v),
    className: "px-4 py-2 rounded-xl bg-white border border-[var(--border)] font-bold text-sm hover:bg-[var(--gold-soft)] transition-colors"
  }, showMapping ? 'Sütun eşlemeyi gizle' : 'Sütun eşlemeyi düzenle')), showMapping && /*#__PURE__*/React.createElement("div", {
    className: "px-5 py-4 bg-white border-b border-[var(--border)] shrink-0 grid grid-cols-1 md:grid-cols-3 gap-3"
  }, mapFields.map(f => /*#__PURE__*/React.createElement("div", {
    key: f.key,
    className: "space-y-1"
  }, /*#__PURE__*/React.createElement("label", {
    className: "text-[11px] font-bold uppercase text-[var(--ink-soft)]"
  }, f.label), /*#__PURE__*/React.createElement("select", {
    value: mapping[f.key],
    onChange: e => setMapping(prev => ({
      ...prev,
      [f.key]: Number(e.target.value)
    })),
    className: "w-full px-3 py-2 text-sm rounded-xl border border-[var(--border)] bg-white outline-none font-semibold"
  }, /*#__PURE__*/React.createElement("option", {
    value: -1
  }, "— kullanma —"), Array.from({
    length: colCount
  }).map((_, i) => /*#__PURE__*/React.createElement("option", {
    key: i,
    value: i
  }, ClassUtils.colLabel(i), " — ", String(headerCells[i] || '').slice(0, 28) || '(boş)')))))), /*#__PURE__*/React.createElement("div", {
    className: "flex flex-wrap gap-4 p-5 bg-[var(--paper)] border-b border-[var(--border)] shrink-0"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-[180px] bg-white p-4 rounded-xl shadow-sm border border-[var(--ok)]/20 flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-10 h-10 bg-[var(--ok-bg)] text-[var(--ok)] rounded-full flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icons.Check, null)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[var(--ink-soft)] font-bold uppercase text-[10px]"
  }, "Eşleşen Öğrenci"), /*#__PURE__*/React.createElement("p", {
    className: "text-2xl font-black text-[var(--ok)]"
  }, preview.matched, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-[var(--ink-soft)]"
  }, "sınıf atanacak")))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-[180px] bg-white p-4 rounded-xl shadow-sm border border-[var(--gold)]/30 flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-10 h-10 bg-[var(--gold-soft)] text-[var(--gold)] rounded-full flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icons.UserPlus, null)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[var(--ink-soft)] font-bold uppercase text-[10px]"
  }, "Sistemde Olmayan"), /*#__PURE__*/React.createElement("p", {
    className: "text-2xl font-black text-[var(--gold)]"
  }, preview.created, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-[var(--ink-soft)]"
  }, "yeni kayıt")))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 min-w-[180px] bg-white p-4 rounded-xl shadow-sm border border-[var(--pencil)]/20 flex items-center gap-4"
  }, /*#__PURE__*/React.createElement("div", {
    className: "w-10 h-10 bg-red-50 text-[var(--pencil)] rounded-full flex items-center justify-center shrink-0"
  }, /*#__PURE__*/React.createElement(Icons.Alert, null)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    className: "text-[var(--ink-soft)] font-bold uppercase text-[10px]"
  }, "Atlanacak Satır"), /*#__PURE__*/React.createElement("p", {
    className: "text-2xl font-black text-[var(--pencil)]"
  }, preview.skipped, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-sm font-bold text-[var(--ink-soft)]"
  }, "kayıt"))))), preview.classes.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "px-5 py-3 bg-white border-b border-[var(--border)] shrink-0 flex flex-wrap items-center gap-2"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[11px] font-bold uppercase text-[var(--ink-soft)] mr-1"
  }, "Okunan şubeler (", preview.classes.length, ")"), preview.classes.map(c => /*#__PURE__*/React.createElement("span", {
    key: c.name,
    className: "px-2.5 py-1 rounded-lg bg-[var(--paper)] border border-[var(--border)] text-xs font-bold text-[var(--board)]"
  }, c.name, " ", /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)]"
  }, "· ", c.count), c.teacher && /*#__PURE__*/React.createElement("span", {
    className: "text-[var(--ink-soft)] font-semibold"
  }, " · ", c.teacher)))), /*#__PURE__*/React.createElement("div", {
    className: "flex-1 overflow-auto p-5 bg-white scrollbar-thin"
  }, preview.rows.length === 0 ? /*#__PURE__*/React.createElement("p", {
    className: "text-center py-12 text-[var(--ink-soft)] font-medium"
  }, "Bu ayarlarla okunabilen satır yok. Başlık satırını veya sütun eşlemesini değiştirin.") : /*#__PURE__*/React.createElement("table", {
    className: "tbl-cards w-full text-sm text-left whitespace-nowrap"
  }, /*#__PURE__*/React.createElement("thead", {
    className: "bg-[var(--paper)] text-[var(--ink)] font-bold border-b border-[var(--border)] sticky top-0"
  }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Satır"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "TC Kimlik No"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Adı Soyadı"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Şube"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Durum"), /*#__PURE__*/React.createElement("th", {
    className: "px-4 py-3"
  }, "Açıklama"))), /*#__PURE__*/React.createElement("tbody", {
    className: "divide-y divide-[var(--border)]"
  }, preview.rows.map((row, idx) => /*#__PURE__*/React.createElement("tr", {
    key: idx,
    className: row.status === 'skip' ? 'bg-red-50/50' : ''
  }, /*#__PURE__*/React.createElement("td", {
    "data-label": "Satır",
    className: "px-4 py-2.5 text-[var(--ink-soft)] font-bold"
  }, row.rowNo), /*#__PURE__*/React.createElement("td", {
    "data-label": "TC Kimlik No",
    className: "px-4 py-2.5 font-medium"
  }, row.tc || '-'), /*#__PURE__*/React.createElement("td", {
    "data-label": "Adı Soyadı",
    className: "px-4 py-2.5 font-bold"
  }, row.fullName || '-'), /*#__PURE__*/React.createElement("td", {
    "data-label": "Şube",
    className: "px-4 py-2.5 font-black text-[var(--board)]"
  }, row.className || '-'), /*#__PURE__*/React.createElement("td", {
    "data-label": "Durum",
    className: "px-4 py-2.5"
  }, statusChip(row)), /*#__PURE__*/React.createElement("td", {
    "data-label": "Açıklama",
    className: "px-4 py-2.5 text-xs font-medium text-[var(--ink-soft)]"
  }, row.reason || '')))))), /*#__PURE__*/React.createElement("div", {
    className: "px-6 py-4 bg-[var(--paper)] flex flex-col md:flex-row justify-between items-center gap-3 border-t border-[var(--border)] shrink-0"
  }, /*#__PURE__*/React.createElement("label", {
    className: "flex items-center gap-2 text-sm font-semibold text-[var(--ink)] cursor-pointer"
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: addNew,
    onChange: e => setAddNew(e.target.checked),
    className: "w-4 h-4 rounded accent-[var(--pencil)]"
  }), "Sistemde olmayan öğrencileri yeni kayıt olarak ekle"), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-3"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: onCancel,
    className: "px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-[var(--gold-soft)] transition-colors"
  }, "İptal Et"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: handleConfirm,
    disabled: applyCount === 0,
    className: "px-6 py-2.5 rounded-xl text-white font-bold text-sm shadow-md transition-colors bg-[var(--board)] hover:bg-[var(--board-soft)] disabled:opacity-40 disabled:cursor-not-allowed"
  }, applyCount, " Kaydı İşle"))))), document.body);
};

/* -------------------------------------------------------------------------
   Öğrenci resimlerini toplu ZIP olarak indirme
   Resimler özel kovadan süreli bağlantılarla alınır (DB.studentPhotoUrls),
   tarayıcıda JSZip ile paketlenir; sunucuya ek yük binmez.
   ------------------------------------------------------------------------- */
const PhotoZip = {
  safe(v) {
    return String(v == null ? '' : v).replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim();
  },
  async fetchBuf(url) {
    for (let t = 0; t < 2; t++) {
      try {
        const r = await fetch(url);
        if (r.ok) return await r.arrayBuffer();
      } catch (e) {}
    }
    return null;
  },
  /* chosen: [{name, teacher, list:[öğrenci]}] -> { blob, added, missing, failed } */
  async build(chosen, perFolder, onProgress) {
    const zip = new window.JSZip();
    const items = [],
      missing = [];
    chosen.forEach(g => g.list.forEach(st => (st.photoPath ? items : missing).push({ g, st })));
    const urls = items.length ? await DB.studentPhotoUrls(items.map(x => x.st.photoPath)) : {};
    const used = new Set();
    const failed = [];
    const multi = chosen.length > 1;
    let idx = 0,
      done = 0,
      added = 0;
    const worker = async () => {
      while (idx < items.length) {
        const it = items[idx++];
        const url = urls[it.st.photoPath];
        const buf = url ? await PhotoZip.fetchBuf(url) : null;
        if (buf) {
          const ext = ((String(it.st.photoPath).match(/\.(jpe?g|png|webp)$/i) || [])[1] || 'jpg').toLowerCase();
          const folder = perFolder ? PhotoZip.safe(DosyaAdi.sinif(it.g.name)) + '/' : '';
          // Klasörsüz çoklu indirmede farklı sınıflardaki aynı adlar çakışmasın diye şube öne yazılır.
          const prefix = !perFolder && multi ? PhotoZip.safe(it.g.name) + ' - ' : '';
          const base = PhotoZip.safe(prefix + (it.st.studentNo ? it.st.studentNo + ' - ' : '') + it.st.fullName) || String(it.st.id);
          let name = `${folder}${base}.${ext}`,
            n = 2;
          while (used.has(name.toLowerCase())) name = `${folder}${base} (${n++}).${ext}`;
          used.add(name.toLowerCase());
          zip.file(name, buf, { binary: true });
          added++;
        } else {
          failed.push(it);
        }
        onProgress(++done, items.length);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    if (missing.length || failed.length) {
      const lines = ['Resmi eklenemeyen öğrenciler', '=============================', ''];
      const line = (it, why) => `${it.g.name} | ${it.st.studentNo || '-'} | ${it.st.fullName} | ${why}`;
      missing.forEach(it => lines.push(line(it, 'resim yüklenmemiş')));
      failed.forEach(it => lines.push(line(it, 'indirilemedi')));
      zip.file('eksik-resimler.txt', '\uFEFF' + lines.join('\r\n'));
    }
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    return { blob, added, missing: missing.length, failed: failed.length };
  },
  save(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
};
const PhotoZipModal = ({ groups, busy, progress, onClose, onConfirm }) => {
  const h = React.createElement;
  const [sel, setSel] = useState(() => new Set(groups.map(g => g.name)));
  const [perFolder, setPerFolder] = useState(true);
  const photoCount = g => g.list.filter(st => st.photoPath).length;
  const allOn = sel.size === groups.length;
  const toggle = name => setSel(prev => {
    const n = new Set(prev);
    n.has(name) ? n.delete(name) : n.add(name);
    return n;
  });
  const chosen = groups.filter(g => sel.has(g.name));
  const totalPhotos = chosen.reduce((a, g) => a + photoCount(g), 0);
  const close = () => { if (!busy) onClose(); };
  const pct = progress && progress.total ? Math.round(progress.done / progress.total * 100) : 0;
  return ReactDOM.createPortal(h('div', { className: 'cd-pick-back', onClick: close },
    h('div', { className: 'cd-pick', onClick: e => e.stopPropagation() },
      h('div', { className: 'cd-pick-head' },
        h('div', null, h('h3', null, 'Öğrenci Resimlerini İndir (ZIP)'),
          h('p', null, 'İndirilecek sınıfları işaretleyin; resimler tek ZIP dosyasında toplanır.')),
        h('button', { type: 'button', className: 'cd-pick-close', onClick: close, disabled: busy }, h(Icons.X, null))),
      h('div', { className: 'cd-pick-body' },
        h('label', { className: 'cd-pick-item cd-pick-all cd-zip-row' },
          h('span', { className: 'cd-zip-l' },
            h('input', { type: 'checkbox', checked: allOn, disabled: busy, onChange: () => setSel(allOn ? new Set() : new Set(groups.map(g => g.name))) }),
            h('b', null, 'Tüm Sınıflar')),
          h('span', { className: 'cd-pick-sub' }, groups.length, ' şube · ', groups.reduce((a, g) => a + photoCount(g), 0), ' resim')),
        groups.map(g => {
          const pc = photoCount(g);
          return h('label', { key: g.name, className: 'cd-pick-item cd-zip-row' + (pc === 0 ? ' is-off' : '') },
            h('span', { className: 'cd-zip-l' },
              h('input', { type: 'checkbox', checked: sel.has(g.name), disabled: busy, onChange: () => toggle(g.name) }),
              h('b', null, g.name)),
            h('span', { className: 'cd-pick-sub' }, pc, '/', g.total, ' resim', g.teacher ? ` · ${g.teacher}` : ''));
        })),
      h('label', { className: 'cd-zip-opt' },
        h('input', { type: 'checkbox', checked: perFolder, disabled: busy, onChange: e => setPerFolder(e.target.checked) }),
        'Her sınıf için ayrı klasör oluştur'),
      busy && h('div', { className: 'cd-zip-prog' },
        h('div', { className: 'cd-zip-prog-txt' }, progress && progress.total ? `Resimler indiriliyor… ${progress.done}/${progress.total}` : 'Hazırlanıyor…'),
        h('div', { className: 'cd-zip-track' }, h('i', { style: { width: pct + '%' } }))),
      h('div', { className: 'cd-info-foot' },
        h('button', { type: 'button', className: 'cd-btn cd-btn-ghost', onClick: close, disabled: busy }, 'Vazgeç'),
        h('button', {
          type: 'button',
          className: 'cd-btn cd-btn-main',
          disabled: busy || totalPhotos === 0,
          onClick: () => onConfirm(chosen, perFolder)
        }, busy ? 'Hazırlanıyor…' : totalPhotos ? `${totalPhotos} Resmi İndir` : 'Resim yok')))), document.body);
};

/* -------------------------------------------------------------------------
   Ana ekran
   ------------------------------------------------------------------------- */
const ClassesView = ({
  students,
  deferred,
  transferred,
  onApplyImport,
  onChangeClass,
  onChangeTeacher,
  onClearClasses,
  showToast
}) => {
  const fileRef = useRef(null);
  const [sheets, setSheets] = useState(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [confirmModal, setConfirmModal] = useState(null);
  const [pdfPicker, setPdfPicker] = useState(false);
  const [pdfChoice, setPdfChoice] = useState(null);   // seçilen şube ('all' ya da ad) -> tür seçimi
  const [photoBusy, setPhotoBusy] = useState(false);
  const [zipOpen, setZipOpen] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipProgress, setZipProgress] = useState(null);
  const [uploadInfo, setUploadInfo] = useState(false);
  const classList = useMemo(() => {
    const set = new Set();
    students.forEach(s => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [students]);
  const groups = useMemo(() => classList.map(name => {
    const list = students.filter(s => s.className === name).sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '', 'tr', {
      sensitivity: 'base'
    }));
    return {
      name,
      list,
      teacher: Helpers.classTeacherOf(list, name),
      total: list.length,
      kiz: list.filter(s => (s.gender || 'Erkek') === 'Kız').length,
      erkek: list.filter(s => (s.gender || 'Erkek') !== 'Kız').length,
      anasinifi: list.filter(s => s.isPreschool).length,
      yabanci: list.filter(s => s.isForeign).length,
      telefon: list.filter(s => s.phone && s.phone.length >= 10).length,
      sd: list.filter(s => s.chronicAbsent).length
    };
  }), [students, classList]);
  const unassigned = useMemo(() => students.filter(s => !s.className), [students]);
  const filtered = useMemo(() => {
    const q = Helpers.normalizeTR(search);
    let list = students.filter(st => Helpers.normalizeTR(st.tc).includes(q) || Helpers.normalizeTR(st.fullName).includes(q));
    if (classFilter === 'none') list = list.filter(s => !s.className);else if (classFilter !== 'all') list = list.filter(s => s.className === classFilter);
    return list.sort((a, b) => {
      const ca = a.className || 'ZZZ';
      const cb = b.className || 'ZZZ';
      if (ca !== cb) return ca.localeCompare(cb, 'tr');
      return (a.fullName || '').localeCompare(b.fullName || '', 'tr', {
        sensitivity: 'base'
      });
    });
  }, [students, search, classFilter]);

  /* ------------------------------ İçe aktarma ------------------------------ */
  const readExcel = file => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.onload = evt => {
      try {
        const wb = window.XLSX.read(evt.target.result, {
          type: 'binary'
        });
        resolve(wb.SheetNames.map(name => ({
          name,
          matrix: window.XLSX.utils.sheet_to_json(wb.Sheets[name], {
            header: 1,
            raw: true,
            defval: ''
          })
        })).filter(sh => sh.matrix.length > 0));
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsBinaryString(file);
  });
  const handleFile = async e => {
    const files = Array.from(e.target.files || []);
    if (fileRef.current) fileRef.current.value = '';
    if (!files.length) return;
    const pdfs = files.filter(f => /\.pdf$/i.test(f.name));
    const excels = files.filter(f => /\.xlsx?$/i.test(f.name));
    setBusy(true);
    try {
      if (pdfs.length) {
        const sheet = await ClassUtils.readPdfFiles(pdfs);
        if (sheet.matrix.length < 2) {
          showToast('PDF içinde sınıf listesi tablosu bulunamadı. e-Okul "Sınıf Listesi" çıktısı olduğundan emin olun.', 'error');
        } else {
          setSheets([sheet]);
        }
      } else if (excels.length) {
        if (!window.XLSX) {
          showToast('Excel kütüphanesi yüklenemedi. Sayfayı yenileyin.', 'error');
          return;
        }
        const parsed = await readExcel(excels[0]);
        if (!parsed.length) showToast('Dosyada okunabilir bir sayfa bulunamadı.', 'error');else setSheets(parsed);
      } else {
        showToast('Yalnızca .pdf, .xlsx veya .xls dosyaları yüklenebilir.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Dosya okunurken hata oluştu: ' + (err.message || 'bilinmeyen hata'), 'error');
    } finally {
      setBusy(false);
    }
  };
  const handleImportConfirm = async (updates, inserts) => {
    setSheets(null);
    await onApplyImport(updates, inserts);
  };

  /* -------------------------- Elle şube değiştirme -------------------------- */
  const handleClassSelect = (student, value) => {
    if (value === '__new__') {
      const raw = window.prompt('Yeni şube adı (örn: 1/D)');
      if (!raw) return;
      const cls = ClassUtils.normalizeClass(raw);
      if (!cls) return;
      onChangeClass(student, cls);
      return;
    }
    onChangeClass(student, value);
  };
  const handleTeacherEdit = (g, e) => {
    e.stopPropagation();
    const raw = window.prompt(`${g.name} şubesinin sınıf öğretmeni`, g.teacher || '');
    if (raw === null) return;
    const name = Helpers.toTurkishProperCase(raw.trim());
    /* Ad aynı olsa da kaydında farklı ad kalmış öğrenci varsa hepsi düzeltilir. */
    if (name === (g.teacher || '') && g.list.every(s => (s.classTeacher || '') === name)) return;
    if (onChangeTeacher) onChangeTeacher(g.name, name);
  };

  /* ------------------------------ Excel dökümü ----------------------------- */
  const handleExportExcel = () => {
    if (!window.XLSX) {
      showToast('Excel kütüphanesi yüklenemedi. Sayfayı yenileyin.', 'error');
      return;
    }
    if (!classList.length) {
      showToast('Henüz sınıfı atanmış öğrenci yok.', 'error');
      return;
    }
    const XLSX = window.XLSX;
    const wb = XLSX.utils.book_new();

    // 1) Özet
    const summaryHeaders = [{
      label: 'Şube',
      width: 12,
      align: 'left',
      value: g => g.name
    }, {
      label: 'Sınıf Öğretmeni',
      width: 24,
      align: 'left',
      value: g => g.teacher || '-'
    }, {
      label: 'Mevcut',
      width: 10,
      value: g => g.total
    }, {
      label: 'Sürekli Devamsız',
      width: 16,
      value: g => g.sd
    }, {
      label: 'Fiilî Mevcut',
      width: 13,
      value: g => g.total - g.sd
    }, {
      label: 'Kız',
      width: 8,
      value: g => g.kiz
    }, {
      label: 'Erkek',
      width: 8,
      value: g => g.erkek
    }, {
      label: 'Anasınıfı',
      width: 12,
      value: g => g.anasinifi
    }, {
      label: 'Yabancı Uyruklu',
      width: 16,
      value: g => g.yabanci
    }, {
      label: 'Telefonu Olan',
      width: 14,
      value: g => g.telefon
    }];
    const summaryRows = groups.concat([{
      name: 'TOPLAM',
      teacher: '',
      total: groups.reduce((a, g) => a + g.total, 0),
      kiz: groups.reduce((a, g) => a + g.kiz, 0),
      erkek: groups.reduce((a, g) => a + g.erkek, 0),
      anasinifi: groups.reduce((a, g) => a + g.anasinifi, 0),
      yabanci: groups.reduce((a, g) => a + g.yabanci, 0),
      telefon: groups.reduce((a, g) => a + g.telefon, 0),
      sd: groups.reduce((a, g) => a + g.sd, 0)
    }]);
    XLSX.utils.book_append_sheet(wb, buildStyledSheet('SINIF DAĞILIMI — ÖZET', summaryHeaders, summaryRows), 'Özet');

    // 2) Her şube için ayrı sayfa
    const listHeaders = [{
      label: 'Sıra No',
      width: 8,
      value: (s, i) => i + 1
    }, {
      label: 'Okul No',
      width: 10,
      value: s => s.studentNo || '-'
    }, {
      label: 'TC Kimlik No',
      width: 15,
      value: s => ClassUtils.maskTC(s.tc)
    }, {
      label: 'Adı Soyadı',
      width: 30,
      align: 'left',
      value: s => s.chronicAbsent ? s.fullName + ' (SD)' : s.fullName
    }, {
      label: 'Cinsiyet',
      width: 10,
      value: s => s.gender || 'Erkek'
    }, {
      label: 'Uyruk',
      width: 12,
      value: s => s.nationality || (s.isForeign ? 'Yabancı' : 'Türk')
    }, {
      label: 'Doğum Tarihi',
      width: 14,
      value: s => Helpers.formatDateTR(s.birthDate)
    }, {
      label: 'Veli Telefonu',
      width: 16,
      value: s => s.phone || '-'
    }, {
      label: 'Anasınıfı',
      width: 11,
      value: s => s.isPreschool ? 'Evet' : 'Hayır'
    }, {
      label: 'Devam Durumu',
      width: 24,
      value: s => s.chronicAbsent
        ? 'Sürekli devamsız' + (s.chronicAbsentSince ? ' (' + Helpers.formatDateTR(s.chronicAbsentSince) + ')' : '')
        : 'Devam ediyor'
    }];
    const sdOpts = list => {
      const sd = list.filter(s => s.chronicAbsent).length;
      return {
        isSD: s => !!s.chronicAbsent,
        footer: sd ? [
          `Kayıtlı: ${list.length}  ·  Sürekli devamsız: ${sd}  ·  Fiilî mevcut: ${list.length - sd}`
        ] : []
      };
    };
    groups.forEach(g => {
      XLSX.utils.book_append_sheet(wb, buildStyledSheet(`${g.name} SINIF LİSTESİ`, listHeaders, g.list, 'C1442D', g.teacher ? `Sınıf Öğretmeni: ${g.teacher}` : '', sdOpts(g.list)), ClassUtils.sheetName(g.name));
    });

    // 3) Tüm öğrenciler tek sayfada
    const allHeaders = [{
      label: 'Şube',
      width: 10,
      value: s => s.className || '-'
    }, {
      label: 'Sınıf Öğretmeni',
      width: 24,
      align: 'left',
      value: s => s.classTeacher || '-'
    }].concat(listHeaders.slice(1));
    const allRows = students.slice().sort((a, b) => {
      const ca = a.className || 'ZZZ',
        cb = b.className || 'ZZZ';
      if (ca !== cb) return ca.localeCompare(cb, 'tr');
      return (a.fullName || '').localeCompare(b.fullName || '', 'tr', {
        sensitivity: 'base'
      });
    });
    XLSX.utils.book_append_sheet(wb, buildStyledSheet('TÜM ÖĞRENCİLER — ŞUBE DÖKÜMÜ', allHeaders, allRows, undefined, '', sdOpts(allRows)), 'Tüm Öğrenciler');

    // 4) Sınıfı atanmamışlar
    if (unassigned.length) {
      XLSX.utils.book_append_sheet(wb, buildStyledSheet('SINIFI ATANMAMIŞ ÖĞRENCİLER', listHeaders, unassigned, 'C1442D', '', sdOpts(unassigned)), 'Atanmamış');
    }
    XLSX.writeFile(wb, DosyaAdi.yap('Sınıf Dağılımı - Tüm Şubeler') + '.xlsx');
  };

  /* --------------------------- PDF sınıf listesi --------------------------- */
  const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const buildClassPage = (g, settings, isLast) => {
    const rows = g.list.map((st, i) => `<tr${st.chronicAbsent ? ' class="sd"' : ''}>
        <td class="c num">${i + 1}</td>
        <td class="c">${esc(st.studentNo || '-')}</td>
        <td class="c mono">${esc(ClassUtils.maskTC(st.tc))}</td>
        <td class="nm"><span class="nm-t">${esc(st.fullName)}</span>${st.chronicAbsent ? '<span class="sdm">SD</span>' : ''}</td>
        <td class="c">${esc(st.gender || 'Erkek')}</td>
        <td class="c">${esc(Helpers.formatDateTR(st.birthDate))}</td>
        <td class="c mono">${esc(st.phone || '-')}</td>
      </tr>`).join('');
    const logo = typeof settings.logo === 'string' && /^(data:image\/|https?:)/.test(settings.logo) ? settings.logo : '';
    return `<section class="page ${isLast ? '' : 'brk'}">
      <header class="hd">
        ${logo ? `<img class="hd-logo" src="${logo}" alt="">` : ''}
        <div class="hd-text">
          <div class="hd-kurum">${esc(settings.subtitle || 'T.C. Millî Eğitim Bakanlığı')}</div>
          <div class="hd-okul">${esc(settings.appTitle || 'İlkokul')}</div>
          <h1>${esc(g.name)} Sınıf Listesi</h1>
        </div>
        ${logo ? '<span class="hd-logo hd-logo-ghost"></span>' : ''}
      </header>
      <div class="meta">
        <span><b>Sınıf Öğretmeni:</b> ${esc(g.teacher || '..............................')}</span>
        <span><b>Mevcut:</b> ${g.total} &nbsp;(${g.kiz} kız / ${g.erkek} erkek)${g.sd ? ` &nbsp;·&nbsp; <b>Sürekli devamsız:</b> ${g.sd} &nbsp;·&nbsp; <b>Fiilî mevcut:</b> ${g.total - g.sd}` : ''}</span>
        <span><b>Tarih:</b> ${new Date().toLocaleDateString('tr-TR')}</span>
      </div>
      <table>
        <thead><tr>
          <th class="w-no">S.No</th><th class="w-okul">Okul No</th><th class="w-tc">TC Kimlik No</th>
          <th>Adı Soyadı</th><th class="w-cins">Cinsiyeti</th><th class="w-dt">Doğum Tarihi</th>
          <th class="w-tel">Veli Telefonu</th>
        </tr></thead>
        <tbody>${rows || '<tr><td colspan="7" class="c">Bu şubede öğrenci bulunmuyor.</td></tr>'}</tbody>
      </table>
      <div class="sign">
        <div><span class="line"></span>Sınıf Öğretmeni<br><b>${esc(g.teacher || '')}</b></div>
        <div><span class="line"></span>Okul Müdürü<br><b>${esc(settings.principal || '')}</b></div>
      </div>
    </section>`;
  };
  const handlePrintClasses = async which => {
    const chosen = which === 'all' ? groups : groups.filter(g => g.name === which);
    if (!chosen.length) {
      showToast('Yazdırılacak şube bulunamadı.', 'error');
      return;
    }
    setPdfPicker(false);
    setPdfChoice(null);
    let settings = {};
    try {
      settings = await DB.loadSettings();
    } catch (e) {
      settings = {};
    }
    settings.logo = await getLogoForPrint();
    const css = `
      /* Kenar boşluğu SIFIR: tarayıcının kendi üst/alt bilgisini (tarih, sayfa
         adı, adres) bastırır. Boşluk sayfanın kendi iç dolgusuyla verilir. */
      @page{size:A4 portrait;margin:0;}
      *{box-sizing:border-box;}
      body{margin:0;font-family:'Inter',system-ui,sans-serif;color:#1C2B33;background:#fff;}
      .page{padding:12mm 10mm;page-break-inside:auto;}
      .brk{page-break-after:always;}
      .hd{display:flex;align-items:center;gap:12px;padding-bottom:7px;
        border-bottom:2px solid #1F3A2E;}
      .hd-text{flex:1;text-align:center;}
      .hd-logo{width:54px;height:54px;object-fit:contain;flex:none;}
      .hd-logo-ghost{visibility:hidden;}
      .hd-kurum{font-size:9.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5B6B70;}
      .hd-okul{margin-top:2px;font-size:12px;font-weight:800;color:#1C2B33;}
      h1{margin:4px 0 0;font-family:'Lora',Georgia,serif;font-size:16px;font-weight:700;color:#1F3A2E;}
      .meta{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;
        margin:7px 0 6px;font-size:9.5px;color:#1C2B33;}
      .meta b{color:#5B6B70;font-weight:700;}
      table{width:100%;border-collapse:collapse;font-size:9.5px;table-layout:fixed;}
      thead{display:table-header-group;}
      th,td{border:1px solid #D9D2C0;padding:3px 5px;overflow:hidden;
        text-overflow:ellipsis;white-space:nowrap;height:17px;}
      th{background:#1F3A2E;color:#fff;font-size:8.5px;font-weight:800;
        text-transform:uppercase;letter-spacing:.03em;text-align:left;
        -webkit-print-color-adjust:exact;print-color-adjust:exact;}
      tbody tr:nth-child(even){background:#FAF7F0;
        -webkit-print-color-adjust:exact;print-color-adjust:exact;}
      tr{page-break-inside:avoid;}
      .c{text-align:center;}
      .num{color:#5B6B70;font-weight:700;}
      .nm{font-weight:700;}
      .mono{font-family:'Consolas',monospace;font-size:9px;}
      tr.sd td{color:#8A8F94;background:#FBEAE8;
        -webkit-print-color-adjust:exact;print-color-adjust:exact;}
      .sdm{display:inline-block;margin-left:5px;padding:0 4px;border-radius:3px;background:#B42318;color:#fff;
        font-size:7.5px;font-weight:800;letter-spacing:.04em;vertical-align:1px;
        -webkit-print-color-adjust:exact;print-color-adjust:exact;}
      .sd-foot{margin-top:5px;font-size:8.5px;color:#5B6B70;font-weight:600;}
      .w-no{width:7%;}.w-okul{width:10%;}.w-tc{width:16%;}
      .w-cins{width:10%;}.w-dt{width:13%;}.w-tel{width:15%;}
      .sign{display:flex;justify-content:space-around;margin-top:26px;
        font-size:9.5px;text-align:center;color:#1C2B33;page-break-inside:avoid;}
      .sign .line{display:block;width:150px;border-top:1px solid #1C2B33;margin:0 auto 4px;}
    `;
    // Chrome kaydederken belge başlığını dosya adı olarak önerir.
    const title = DosyaAdi.yap(which === 'all' ? 'Tüm Sınıflar Öğrenci Listesi' : DosyaAdi.sinif(which) + ' Öğrenci Listesi');
    const html = `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8">
      <title>${esc(title)}</title><style>${css}</style></head><body>
      ${chosen.map((g, i) => buildClassPage(g, settings, i === chosen.length - 1)).join('')}
      </body></html>`;
    /* Yeni sekme açmak yerine görünmez bir çerçeveden yazdırılır: Android'de
       açılır pencere engeline takılmaz, ana ekrana kurulu uygulamada da
       kullanıcı uygulamadan çıkmaz (bkz. js/helpers.js > Helpers.printHTML). */
    Helpers.printHTML(html, title);
  };

  /* Logo artık settings içinde gelmez (bkz. DB.loadSettings); önce tarayıcıdaki kopya, yoksa indirilir. */
  const getLogoForPrint = async () => {
    try {
      const yerel = window.localStorage.getItem('app_logo');
      if (yerel) return yerel;
    } catch (e) {}
    try { return await DB.loadLogo(); } catch (e) { return ''; }
  };
  /* Resimli sınıf listesi: resimler imzalı bağlantıdan indirilip data: adresine çevrilir. */
  const handlePrintPhotoClasses = async which => {
    const chosen = which === 'all' ? groups : groups.filter(g => g.name === which);
    if (!chosen.length) { showToast('Yazdırılacak şube bulunamadı.', 'error'); return; }
    setPdfPicker(false);
    setPdfChoice(null);
    setPhotoBusy(true);
    showToast('Resimli liste hazırlanıyor…', 'info');
    try {
      const paths = [];
      chosen.forEach(g => g.list.forEach(st => { if (st.photoPath) paths.push(st.photoPath); }));
      const urls = await DB.studentPhotoUrls(paths);
      const data = {};
      let i = 0;
      const worker = async () => {
        while (i < paths.length) {
          const p = paths[i++];
          if (urls[p]) data[p] = await PhotoSheet.toDataURL(urls[p]);
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      let settings = {};
      try { settings = await DB.loadSettings(); } catch (e) { settings = {}; }
      const logo = await getLogoForPrint();
      const { html, title } = PhotoSheet.build({
        classes: chosen.map(g => ({
          name: g.name,
          teacher: g.teacher,
          students: g.list.map(st => ({ fullName: st.fullName, studentNo: st.studentNo, gender: st.gender, sd: !!st.chronicAbsent, photo: st.photoPath ? (data[st.photoPath] || '') : '' }))
        })),
        school: { logo, kurum: settings.subtitle || 'T.C. Millî Eğitim Bakanlığı', okul: settings.appTitle || '', altBaslik: settings.subtitle2 || '', mudur: settings.principal || '' },
        title: DosyaAdi.yap(which === 'all' ? 'Tüm Sınıflar Resimli Öğrenci Listesi' : DosyaAdi.sinif(which) + ' Resimli Öğrenci Listesi')
      });
      PhotoSheet.print(html, title);
      const eksik = chosen.reduce((n, g) => n + g.list.filter(st => !st.photoPath).length, 0);
      if (eksik) showToast(eksik + ' öğrencinin resmi yok; baş harfli kutu basıldı.', 'info');
    } catch (e) {
      console.error(e);
      showToast('Resimli liste hazırlanamadı. Bağlantıyı kontrol edin.', 'error');
    } finally {
      setPhotoBusy(false);
    }
  };

  /* ------------------------ Resimleri ZIP olarak indir ---------------------- */
  const handleDownloadPhotos = async (chosen, perFolder) => {
    if (!chosen.length) { showToast('İndirilecek sınıf seçilmedi.', 'error'); return; }
    if (!window.JSZip) { showToast('ZIP kütüphanesi yüklenemedi. Sayfayı yenileyin.', 'error'); return; }
    setZipBusy(true);
    setZipProgress({ done: 0, total: 0 });
    try {
      const { blob, added, missing, failed } = await PhotoZip.build(chosen, perFolder, (done, total) => setZipProgress({ done, total }));
      if (!added) { showToast('Seçilen sınıflarda indirilebilecek resim bulunamadı.', 'error'); return; }
      const ad = chosen.length === groups.length ? 'Tüm Sınıflar Öğrenci Resimleri' : chosen.length === 1 ? DosyaAdi.sinif(chosen[0].name) + ' Öğrenci Resimleri' : chosen.length + ' Sınıf Öğrenci Resimleri';
      PhotoZip.save(blob, DosyaAdi.yap(ad) + '.zip');
      setZipOpen(false);
      const eksik = missing + failed;
      showToast(eksik ? `${added} resim indirildi; ${eksik} öğrencinin resmi eklenemedi (eksik-resimler.txt).` : `${added} resim indirildi.`, eksik ? 'info' : 'success');
    } catch (e) {
      console.error(e);
      showToast('Resimler indirilemedi. Bağlantıyı kontrol edin.', 'error');
    } finally {
      setZipBusy(false);
      setZipProgress(null);
    }
  };

  /* ------------------------------ Sınıfları sil ---------------------------- */
  const requestClear = () => setConfirmModal({
    title: 'Sınıf Atamalarını Temizle',
    confirmText: 'Evet, Temizle',
    isDestructive: true,
    message: 'Tüm öğrencilerin şube bilgisi silinecek. Öğrenci kayıtları silinmez, sadece sınıf atamaları sıfırlanır. Onaylıyor musunuz?',
    onConfirm: () => {
      onClearClasses();
      setConfirmModal(null);
    }
  });
  const totals = useMemo(() => ({
    kiz: students.filter(s => (s.gender || 'Erkek') === 'Kız').length,
    erkek: students.filter(s => (s.gender || 'Erkek') !== 'Kız').length,
    telefonsuz: students.filter(s => !s.phone || s.phone.length < 10).length,
    yabanci: students.filter(s => s.isForeign).length
  }), [students]);
  const assignedCount = students.length - unassigned.length;
  const avgPerClass = classList.length ? (assignedCount / classList.length).toFixed(1).replace('.', ',') : '0';
  return /*#__PURE__*/React.createElement("div", {
    className: "space-y-6 anim-in classes-view"
  }, /*#__PURE__*/React.createElement(ConfirmModal, {
    isOpen: !!confirmModal,
    ...confirmModal,
    onCancel: () => setConfirmModal(null)
  }), /*#__PURE__*/React.createElement(ClassImportModal, {
    isOpen: !!sheets,
    sheets: sheets || [],
    students: students,
    deferred: deferred,
    transferred: transferred,
    onConfirm: handleImportConfirm,
    onCancel: () => setSheets(null)
  }), zipOpen && /*#__PURE__*/React.createElement(PhotoZipModal, {
    groups: groups,
    busy: zipBusy,
    progress: zipProgress,
    onClose: () => setZipOpen(false),
    onConfirm: handleDownloadPhotos
  }), uploadInfo && ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "cd-pick-back",
    onClick: () => setUploadInfo(false)
  }, /*#__PURE__*/React.createElement("div", {
    className: "cd-pick",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "cd-pick-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, "Liste Yükle"), /*#__PURE__*/React.createElement("p", null, "Dosyayı seçmeden önce lütfen okuyun.")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-pick-close",
    onClick: () => setUploadInfo(false)
  }, /*#__PURE__*/React.createElement(Icons.X, null))), /*#__PURE__*/React.createElement("div", {
    className: "cd-info-body"
  }, /*#__PURE__*/React.createElement("p", {
    className: "cd-info-lead"
  }, "e-Okul sisteminden; ", /*#__PURE__*/React.createElement("b", null, "Öğrenci İşleri → Yazdır"), " menüsünden indirdiğiniz", /*#__PURE__*/React.createElement("b", null, " 1. sınıf zümresinin toplu sınıf listesini"), " yükleyiniz."), /*#__PURE__*/React.createElement("p", {
    className: "cd-info-note"
  }, "Bütün şubeler tek PDF içinde olabilir; ayrı dosyalar hâlindeyse hepsini aynı anda seçebilirsiniz. MEB kura sonucu Excel (.xlsx) dosyaları da yüklenebilir.")), /*#__PURE__*/React.createElement("div", {
    className: "cd-info-foot"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-btn cd-btn-ghost",
    onClick: () => setUploadInfo(false)
  }, "Vazgeç"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-btn cd-btn-main",
    onClick: () => {
      setUploadInfo(false);
      setTimeout(() => fileRef.current?.click(), 0);
    }
  }, "Dosya Seç")))), document.body), pdfPicker && ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
    className: "cd-pick-back",
    onClick: () => { setPdfPicker(false); setPdfChoice(null); }
  }, /*#__PURE__*/React.createElement("div", {
    className: "cd-pick",
    onClick: e => e.stopPropagation()
  }, /*#__PURE__*/React.createElement("div", {
    className: "cd-pick-head"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", null, "Sınıf Listesi (PDF)"), /*#__PURE__*/React.createElement("p", null, "Yazdırma penceresi açılır; \"Hedef\" olarak ", /*#__PURE__*/React.createElement("b", null, "PDF olarak kaydet"), " seçin.")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-pick-close",
    onClick: () => { setPdfPicker(false); setPdfChoice(null); }
  }, /*#__PURE__*/React.createElement(Icons.X, null))), pdfChoice !== null ? /*#__PURE__*/React.createElement("div", {
    className: "cd-pick-body"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-pick-item",
    onClick: () => setPdfChoice(null),
    style: { background: 'transparent', border: 'none', fontWeight: 700, color: 'var(--board)' }
  }, "← ", pdfChoice === 'all' ? 'Tüm Sınıflar' : pdfChoice, " (geri)"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-pick-item cd-pick-all",
    onClick: () => handlePrintClasses(pdfChoice)
  }, /*#__PURE__*/React.createElement("b", null, "Sınıf Listesi"), /*#__PURE__*/React.createElement("span", {
    className: "cd-pick-sub"
  }, "Tablo: okul no, TC, cinsiyet, doğum tarihi, telefon")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-pick-item cd-pick-all",
    onClick: () => handlePrintPhotoClasses(pdfChoice)
  }, /*#__PURE__*/React.createElement("b", null, "Resimli Sınıf Listesi"), /*#__PURE__*/React.createElement("span", {
    className: "cd-pick-sub"
  }, "Öğrenci resimleri ve okul numaralarıyla, sayfada 30 öğrenci"))) : /*#__PURE__*/React.createElement("div", {
    className: "cd-pick-body"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-pick-item cd-pick-all",
    onClick: () => setPdfChoice('all')
  }, /*#__PURE__*/React.createElement("b", null, "Tüm Sınıflar"), /*#__PURE__*/React.createElement("span", {
    className: "cd-pick-sub"
  }, classList.length, " şube · ", students.length - unassigned.length, " öğrenci")), groups.map(g => /*#__PURE__*/React.createElement("button", {
    key: g.name,
    type: "button",
    className: "cd-pick-item",
    onClick: () => setPdfChoice(g.name)
  }, /*#__PURE__*/React.createElement("b", null, g.name), /*#__PURE__*/React.createElement("span", {
    className: "cd-pick-sub"
  }, g.total, " öğrenci", g.teacher ? ` · ${g.teacher}` : '')))), /*#__PURE__*/React.createElement("div", {
    className: "cd-pick-foot"
  }, "Her şube ayrı sayfaya basılır; altta sınıf öğretmeni ve okul müdürü imza yeri bulunur."))), document.body), /*#__PURE__*/React.createElement("div", {
    className: "bg-[var(--board)] px-6 py-5 rounded-2xl shadow-sm text-white flex flex-col md:flex-row items-center justify-between gap-4 page-hero"
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-4 w-full md:w-auto"
  }, /*#__PURE__*/React.createElement("div", {
    className: "bg-white/20 p-3 rounded-xl shrink-0"
  }, /*#__PURE__*/React.createElement(Icons.Classes, null)), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    className: "text-xl font-bold serif"
  }, "Sınıf Dağılımı"), /*#__PURE__*/React.createElement("p", {
    className: "text-white/70 text-sm mt-1 font-medium"
  }, "e-Okul sınıf listesi (PDF) ya da kura sonucu (Excel) yükleyin; şubeler kayıtlarla eşleştirilsin."))), /*#__PURE__*/React.createElement("div", {
    className: "flex gap-2 w-full md:w-auto justify-end flex-wrap hdr-actions"
  }, /*#__PURE__*/React.createElement("button", {
    onClick: () => setUploadInfo(true),
    disabled: busy,
    className: "flex items-center gap-2 px-4 py-2.5 bg-white text-[var(--board)] font-bold text-sm rounded-xl hover:bg-[var(--paper)] transition-all shadow-md whitespace-nowrap disabled:opacity-60"
  }, /*#__PURE__*/React.createElement(Icons.Upload, null), " ", busy ? 'Okunuyor…' : 'Liste Yükle (PDF / Excel)'), /*#__PURE__*/React.createElement("input", {
    type: "file",
    accept: ".pdf,.xlsx,.xls",
    multiple: true,
    ref: fileRef,
    onChange: handleFile,
    className: "hidden"
  }), /*#__PURE__*/React.createElement("button", {
    onClick: handleExportExcel,
    className: "flex items-center gap-2 px-4 py-2.5 bg-white/10 text-white font-bold text-sm rounded-xl hover:bg-white/20 transition-all whitespace-nowrap"
  }, /*#__PURE__*/React.createElement(Icons.Download, null), " Excele Aktar"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (!classList.length) {
        showToast('Önce şube ataması yapın.', 'error');
        return;
      }
      setPdfPicker(true);
    },
    className: "flex items-center gap-2 px-4 py-2.5 bg-white/10 text-white font-bold text-sm rounded-xl hover:bg-white/20 transition-all whitespace-nowrap"
  }, /*#__PURE__*/React.createElement(Icons.Printer, null), " Sınıf Listesi (PDF)"), /*#__PURE__*/React.createElement("button", {
    onClick: () => {
      if (!classList.length) {
        showToast('Önce şube ataması yapın.', 'error');
        return;
      }
      setZipOpen(true);
    },
    className: "flex items-center gap-2 px-4 py-2.5 bg-white/10 text-white font-bold text-sm rounded-xl hover:bg-white/20 transition-all whitespace-nowrap"
  }, /*#__PURE__*/React.createElement(Icons.Download, null), " Resimleri İndir (ZIP)"), /*#__PURE__*/React.createElement("button", {
    onClick: requestClear,
    className: "flex items-center gap-2 px-4 py-2.5 bg-white/10 text-white/80 font-bold text-sm rounded-xl hover:bg-[var(--pencil)] hover:text-white transition-all whitespace-nowrap"
  }, /*#__PURE__*/React.createElement(Icons.Trash, null), " Temizle"))), classList.length === 0 ? /*#__PURE__*/React.createElement("div", {
    className: "cd-panel cd-empty"
  }, /*#__PURE__*/React.createElement("p", {
    className: "cd-empty-title serif"
  }, "Henüz şube ataması yok"), /*#__PURE__*/React.createElement("p", {
    className: "cd-empty-text"
  }, "\"Liste Yükle\" ile e-Okul'dan aldığınız ", /*#__PURE__*/React.createElement("b", null, "Sınıf Listesi PDF"), "'lerini seçin — bütün şubeler tek dosyada olabilir, ayrı dosyaları da aynı anda işaretleyebilirsiniz. Şube adı (\"2. Sınıf / A Şubesi\") ve öğrenci numaraları PDF başlığından okunur; öğrenciler ad soyad ile sistemdeki kayıtlarla eşleştirilir. Excel (.xlsx) kura sonucu dosyaları da yüklenebilir.")) : /*#__PURE__*/React.createElement("div", {
    className: "cd-panel"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cd-stats"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-stat"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-label"
  }, "Şube"), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-value"
  }, classList.length)), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-label"
  }, "Öğrenci"), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-value"
  }, students.length)), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-label"
  }, "Şube ortalaması"), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-value"
  }, avgPerClass)), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-label"
  }, "Kız / Erkek"), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-value"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-c-k"
  }, totals.kiz), /*#__PURE__*/React.createElement("span", {
    className: "cd-dim"
  }, " / "), /*#__PURE__*/React.createElement("span", {
    className: "cd-c-e"
  }, totals.erkek))), totals.yabanci > 0 && /*#__PURE__*/React.createElement("span", {
    className: "cd-stat"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-label"
  }, "Yabancı uyruklu"), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-value"
  }, totals.yabanci)), totals.telefonsuz > 0 && /*#__PURE__*/React.createElement("span", {
    className: "cd-stat"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-label"
  }, "Telefonu yok"), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-value cd-c-w"
  }, totals.telefonsuz)), /*#__PURE__*/React.createElement("span", {
    className: "cd-stat-status"
  }, unassigned.length > 0 ? /*#__PURE__*/React.createElement("span", {
    className: "cd-badge cd-badge-warn"
  }, unassigned.length, " öğrencinin şubesi belli değil") : /*#__PURE__*/React.createElement("span", {
    className: "cd-badge cd-badge-ok"
  }, "Tüm öğrencilerin şubesi belli"))), /*#__PURE__*/React.createElement("div", {
    className: "cd-grid"
  }, /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setClassFilter('all'),
    className: `cd-tile cd-tile-all${classFilter === 'all' ? ' is-active' : ''}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-tile-top"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-name"
  }, "Tümü"), /*#__PURE__*/React.createElement("span", {
    className: "cd-count"
  }, students.length)), /*#__PURE__*/React.createElement("span", {
    className: "cd-sub"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-k"
  }, /*#__PURE__*/React.createElement("i", null), totals.kiz), /*#__PURE__*/React.createElement("span", {
    className: "cd-e"
  }, /*#__PURE__*/React.createElement("i", null), totals.erkek)), /*#__PURE__*/React.createElement("span", {
    className: "cd-bar"
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      width: `${students.length ? Math.round(totals.kiz / students.length * 100) : 0}%`
    }
  }))), groups.map(g => /*#__PURE__*/React.createElement("div", {
    key: g.name,
    role: "button",
    tabIndex: 0,
    title: `${g.name}${g.teacher ? ' — ' + g.teacher : ''} · ${g.total} öğrenci · ${g.kiz} kız, ${g.erkek} erkek · ${g.anasinifi} anasınıfı · ${g.yabanci} yabancı uyruklu · ${g.telefon} telefon kayıtlı`,
    onClick: () => setClassFilter(classFilter === g.name ? 'all' : g.name),
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setClassFilter(classFilter === g.name ? 'all' : g.name);
      }
    },
    className: `cd-tile${classFilter === g.name ? ' is-active' : ''}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-tile-top"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-name"
  }, g.name), /*#__PURE__*/React.createElement("span", {
    className: "cd-count"
  }, g.total)), /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-teacher",
    title: "Sınıf öğretmenini düzenle",
    onClick: e => handleTeacherEdit(g, e)
  }, /*#__PURE__*/React.createElement("span", {
    className: g.teacher ? '' : 'cd-teacher-empty'
  }, g.teacher || 'öğretmen girilmedi'), /*#__PURE__*/React.createElement(Icons.Edit, null)), /*#__PURE__*/React.createElement("span", {
    className: "cd-sub"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-k"
  }, /*#__PURE__*/React.createElement("i", null), g.kiz), /*#__PURE__*/React.createElement("span", {
    className: "cd-e"
  }, /*#__PURE__*/React.createElement("i", null), g.erkek), g.yabanci > 0 && /*#__PURE__*/React.createElement("span", {
    className: "cd-y"
  }, "Y ", g.yabanci), g.sd > 0 && /*#__PURE__*/React.createElement("span", {
    className: "sd-badge",
    title: `${g.sd} sürekli devamsız · fiilî mevcut ${g.total - g.sd}`
  }, "SD ", g.sd)), /*#__PURE__*/React.createElement("span", {
    className: "cd-bar"
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      width: `${g.total ? Math.round(g.kiz / g.total * 100) : 0}%`
    }
  })))), unassigned.length > 0 && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: () => setClassFilter(classFilter === 'none' ? 'all' : 'none'),
    className: `cd-tile cd-tile-warn${classFilter === 'none' ? ' is-active' : ''}`
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-tile-top"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-name"
  }, "Atanmamış"), /*#__PURE__*/React.createElement("span", {
    className: "cd-count"
  }, unassigned.length)), /*#__PURE__*/React.createElement("span", {
    className: "cd-sub"
  }, "şubesi belli değil"), /*#__PURE__*/React.createElement("span", {
    className: "cd-bar"
  }, /*#__PURE__*/React.createElement("i", {
    style: {
      width: '100%'
    }
  })))), /*#__PURE__*/React.createElement("div", {
    className: "cd-tools"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-search"
  }, /*#__PURE__*/React.createElement("span", {
    className: "cd-search-icon"
  }, /*#__PURE__*/React.createElement(Icons.Search, null)), /*#__PURE__*/React.createElement("input", {
    type: "text",
    placeholder: "TC kimlik veya isim ile ara",
    value: search,
    onChange: e => setSearch(e.target.value)
  })), /*#__PURE__*/React.createElement("span", {
    className: "cd-tools-info"
  }, classFilter === 'all' ? 'Tüm şubeler' : classFilter === 'none' ? 'Şubesi atanmamış' : `${classFilter} şubesi`, /*#__PURE__*/React.createElement("span", {
    className: "cd-dim"
  }, " · "), filtered.length, " kayıt"), (classFilter !== 'all' || search) && /*#__PURE__*/React.createElement("button", {
    type: "button",
    className: "cd-clear",
    onClick: () => {
      setClassFilter('all');
      setSearch('');
    }
  }, "filtreyi temizle"))), /*#__PURE__*/React.createElement("div", {
    className: "cd-panel cd-panel-flush"
  }, /*#__PURE__*/React.createElement("div", {
    className: "cd-tablewrap scrollbar-thin"
  }, /*#__PURE__*/React.createElement("table", {
    className: "cd-table tbl-cards"
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    className: "cd-w-no"
  }, "#"), /*#__PURE__*/React.createElement("th", null, "TC Kimlik No"), /*#__PURE__*/React.createElement("th", null, "Adı Soyadı"), /*#__PURE__*/React.createElement("th", {
    className: "cd-w-sm"
  }, "Okul No"), /*#__PURE__*/React.createElement("th", {
    className: "cd-w-sm"
  }, "Cinsiyet"), /*#__PURE__*/React.createElement("th", null, "Veli Telefonu"), /*#__PURE__*/React.createElement("th", {
    className: "cd-right cd-w-md"
  }, "Şube"))), /*#__PURE__*/React.createElement("tbody", null, filtered.length === 0 ? /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("td", {
    colSpan: "7",
    className: "cd-empty-row"
  }, students.length === 0 ? 'Sistemde öğrenci kaydı bulunmuyor.' : 'Bu filtreye uygun kayıt bulunamadı.')) : filtered.map((st, i) => /*#__PURE__*/React.createElement("tr", {
    key: st.id,
    className: st.chronicAbsent ? 'sd-row' : undefined
  }, /*#__PURE__*/React.createElement("td", {
    "data-label": "#",
    className: "cd-dim"
  }, i + 1), /*#__PURE__*/React.createElement("td", {"data-label": "TC Kimlik No"}, st.tc || /*#__PURE__*/React.createElement("span", {
    className: "cd-dim"
  }, "—")), /*#__PURE__*/React.createElement("td", {
    "data-label": "Adı Soyadı",
    className: "cd-strong"
  }, st.fullName, st.chronicAbsent && /*#__PURE__*/React.createElement("span", {
    style: { marginLeft: 6 }
  }, /*#__PURE__*/React.createElement(SDBadge, { student: st }))), /*#__PURE__*/React.createElement("td", {
    "data-label": "Okul No",
    className: "cd-dim"
  }, st.studentNo || '—'), /*#__PURE__*/React.createElement("td", {"data-label": "Cinsiyet"}, st.gender || 'Erkek'), /*#__PURE__*/React.createElement("td", {"data-label": "Veli Telefonu"}, st.phone || /*#__PURE__*/React.createElement("span", {
    className: "cd-dim"
  }, "—")), /*#__PURE__*/React.createElement("td", {
    "data-label": "Şube",
    className: "cd-right"
  }, /*#__PURE__*/React.createElement("select", {
    value: st.className || '',
    onChange: e => handleClassSelect(st, e.target.value),
    className: `cd-select${st.className ? '' : ' cd-select-empty'}`
  }, /*#__PURE__*/React.createElement("option", {
    value: ""
  }, "Atanmamış"), classList.map(c => /*#__PURE__*/React.createElement("option", {
    key: c,
    value: c
  }, c)), /*#__PURE__*/React.createElement("option", {
    value: "__new__"
  }, "Yeni şube ekle…"))))))))));
};
