/* =========================================================================
   MODULE: HELPERS & DOĞRULAYICILAR
   ========================================================================= */
const Helpers = {
  /* "T.C.", "TC", "Türkiye" … hepsi 'Türk' sayılır; diğerleri yazıldığı gibi kalır. */
  uyruk(v) {
    const s = String(v == null ? '' : v).trim();
    const k = s.toLocaleLowerCase('tr-TR').replace(/[.\s]/g, '').replace(/ü/g, 'u').replace(/ı/g, 'i');
    return !k || /^(tc|tr|turk|turkiye|turkey|tcvatandasi|tcvatandaşi|turkiyecumhuriyeti|turkiyecumhuriyetivatandaşi)$/.test(k) ? 'Türk' : s;
  },
  /* Öğretmen adı her öğrencinin kaydında ayrı durur. Şube değiştiren bir
     öğrencide eski öğretmenin adı kalmış olabilir; bu yüzden şubenin
     öğretmeni, o şubede EN ÇOK geçen addır. Bütün ekranlar bunu kullanır. */
  classTeacherOf(students, className) {
    const say = new Map();
    (students || []).forEach(s => {
      const ad = s.className === className ? String(s.classTeacher || '').trim() : '';
      if (ad) say.set(ad, (say.get(ad) || 0) + 1);
    });
    let en = '', n = 0;
    say.forEach((adet, ad) => { if (adet > n) { en = ad; n = adet; } });
    return en;
  },
  validateTC(tc) {
    if (!tc) return true;
    if (tc.length !== 11 || !/^\d+$/.test(tc) || tc.startsWith('0')) return false;
    const arr = tc.split('').map(Number);
    const odds = arr[0] + arr[2] + arr[4] + arr[6] + arr[8];
    const evens = arr[1] + arr[3] + arr[5] + arr[7];
    const tenth = (odds * 7 - evens) % 10;
    if ((tenth % 10 + 10) % 10 !== arr[9]) return false;
    const firstTenSum = arr.slice(0, 10).reduce((a, b) => a + b, 0);
    return firstTenSum % 10 === arr[10];
  },
  /* ---- Veli telefonu: tek biçim "0532 456 65 65" ----
     Öğretmen paneliyle aynı kural: 5 ile başlayan 10 hane; başa 0 konur.
     Veritabanı da aynı biçime çevirir (supabase-telefon-bicimi.sql). */
  phoneDigits(raw) {
    let d = String(raw || '').replace(/\D/g, '');
    if (d.length === 12 && d.startsWith('905')) d = d.slice(2);
    return d.replace(/^0+/, '').slice(0, 10);
  },
  /* Kaydederken: geçerliyse "0532 456 65 65", değilse olduğu gibi. */
  formatPhone(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const d = Helpers.phoneDigits(s);
    if (!/^5\d{9}$/.test(d)) return s;
    return '0' + d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6, 8) + ' ' + d.slice(8, 10);
  },
  /* Yazarken: rakamlar girildikçe "0532 456 65 65" biçiminde boşluk eklenir. */
  maskPhone(raw) {
    const d = Helpers.phoneDigits(raw);
    if (!d) return '';
    const p = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean);
    return '0' + p.join(' ');
  },
  /* Telefon kutusu: başta silinemeyen "05", kalan haneler sönük "x"
     şablonuyla görünür; yazdıkça "0535 656 56 55" biçimine döner.
     telGiris : kutudaki ham metin -> biçimli numara ("0535 6") ya da ''
     TEL_SABLON: sönük şablon */
  TEL_SABLON: '05xx xxx xx xx',
  telGiris(raw) {
    const s = String(raw || '');
    const d = s.replace(/\D/g, '');
    let rest;
    if (d.startsWith('05')) {
      rest = d.slice(2);
      /* Kutunun kendi biçimi değilse ve 10+ rakam geldiyse tam numara yapıştırılmıştır */
      if (rest.length >= 10 && !/^05\d{2}(\s|$)/.test(s.trim())) {
        const n = Helpers.phoneDigits(rest);
        if (n.length === 10 && n.startsWith('5')) rest = n.slice(1);
      }
    } else if (d.length >= 10) {
      const n = Helpers.phoneDigits(d);
      rest = (n.length === 10 && n.startsWith('5')) ? n.slice(1) : d.replace(/^0?5?/, '');
    } else {
      rest = d.replace(/^0?5?/, '');     // 05 silinmeye çalışıldı
    }
    rest = rest.slice(0, 9);
    return rest ? Helpers.maskPhone('5' + rest) : '';
  },
  validatePhone(phone) {
    if (!phone || !String(phone).trim()) return true;
    return /^5\d{9}$/.test(Helpers.phoneDigits(phone));
  },
  toTurkishProperCase(str) {
    if (!str) return '';
    return str.trim().split(/\s+/).map(word => {
      if (!word) return '';
      const first = word.charAt(0).replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
      const rest = word.slice(1).replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
      return first + rest;
    }).join(' ');
  },
  normalizeTR(str) {
    if (!str) return '';
    return String(str).replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
  },
  getZodiac(dateStr) {
    if (!dateStr) return '';
    const parts = this._dateParts(dateStr);
    const day = parts.d,
      month = parts.m + 1;
    const table = [[21, 3, 20, 4, 'Koç'], [21, 4, 20, 5, 'Boğa'], [21, 5, 21, 6, 'İkizler'], [22, 6, 22, 7, 'Yengeç'], [23, 7, 22, 8, 'Aslan'], [23, 8, 22, 9, 'Başak'], [23, 9, 22, 10, 'Terazi'], [23, 10, 21, 11, 'Akrep'], [22, 11, 21, 12, 'Yay'], [22, 12, 20, 1, 'Oğlak'], [21, 1, 19, 2, 'Kova'], [20, 2, 20, 3, 'Balık']];
    for (const [d1, m1, d2, m2, name] of table) {
      if (day >= d1 && month === m1 || day <= d2 && month === m2) return name;
    }
    return '';
  },
  _dateParts(dateStr) {
    // "YYYY-MM-DD" metnini saat dilimine bakmaksızın doğrudan parçalarına
    // ayırır. new Date("YYYY-MM-DD") UTC kabul edilip yerel getter'larla
    // okunduğunda saat dilimine göre 1 gün kayabiliyordu.
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr));
    if (isoMatch) {
      return {
        y: parseInt(isoMatch[1], 10),
        m: parseInt(isoMatch[2], 10) - 1,
        d: parseInt(isoMatch[3], 10)
      };
    }
    const d = new Date(dateStr);
    return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() };
  },
  getAgeInMonths(birthDateStr, targetDateStr) {
    if (!birthDateStr) return 0;
    const b = this._dateParts(birthDateStr);
    const t = targetDateStr ? this._dateParts(targetDateStr) : (() => {
      const now = new Date();
      return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
    })();
    let months = (t.y - b.y) * 12 + (t.m - b.m);
    if (t.d < b.d) months--;
    return months > 0 ? months : 0;
  },
  formatAge(totalMonths) {
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    return `${years} yaş ${months} ay`;
  },
  formatDateTR(dateStr) {
    if (!dateStr) return '';
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr));
    if (isoMatch) {
      const [, y, m, d] = isoMatch;
      return `${d}.${m}.${y}`;
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('tr-TR');
  },
  // DÜZELTME: artık gerçek Date nesnelerini, Excel seri sayılarını ve
  // dd.mm.yyyy / yyyy-mm-dd string biçimlerinin tamamını doğru işler.
  parseExcelDate(val) {
    if (!val && val !== 0) return '';
    if (val instanceof Date && !isNaN(val.getTime())) {
      // UTC bileşenleri kullanılır: xlsx kütüphaneleri tarih hücrelerini
      // saat dilimine duyarlı şekilde Date nesnesine çevirebiliyor; yerel
      // (local) getter'lar İstanbul gibi UTC dışı dilimlerde 1 gün kaymaya
      // yol açabiliyordu (bkz. cellDates ayarının kaldırılması).
      const y = val.getUTCFullYear(),
        m = String(val.getUTCMonth() + 1).padStart(2, '0'),
        d = String(val.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    if (typeof val === 'number' && !isNaN(val)) {
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      return date.toISOString().split('T')[0];
    }
    /* Metin: gg.aa.yyyy, gg/aa/yyyy, gg-aa-yyyy ve yıl başta yazılmış hâlleri.
       Tanınmayan ya da takvimde olmayan tarih '' döner; satır "hatalı" görünür,
       veritabanına bozuk tarih gidip bütün aktarımı durdurmaz. */
    const str = String(val).trim();
    if (/^\d{5}$/.test(str)) return Helpers.parseExcelDate(Number(str));
    let y, m, d, e;
    if ((e = /^(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})(?!\d)/.exec(str))) [, y, m, d] = e;
    else if ((e = /^(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{4}|\d{2})(?!\d)/.exec(str))) [, d, m, y] = e;
    else return '';
    if (y.length === 2) y = '20' + y;
    const t = new Date(Date.UTC(+y, +m - 1, +d));
    if (t.getUTCMonth() !== +m - 1 || t.getUTCDate() !== +d) return '';
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
};

/* =========================================================================
   YAZDIRMA — TELEFON UYUMLU
   -------------------------------------------------------------------------
   Eski yöntem window.open('', '_blank') + document.write idi. Android'de bu
   iki yerde tıkanıyordu:
     • Chrome'un açılır pencere engeli boş sekmeyi kapatıyor, "Yazdır" hiçbir
       şey yapmıyormuş gibi görünüyordu.
     • Ana ekrana kurulu uygulamadan (standalone) çalıştırıldığında çıktı,
       uygulamanın dışında ayrı bir tarayıcı sekmesinde açılıyordu.

   Yerine sayfanın kendi içine görünmez bir <iframe> eklenir ve yazdırma
   onun içinden tetiklenir: kullanıcı uygulamadan çıkmaz, hiçbir engele
   takılmaz. Masaüstünde davranış aynıdır (Chrome, Edge, Firefox, Safari).

   title  : Chrome "PDF olarak kaydet" derken bunu dosya adı olarak önerir.
   ========================================================================= */
Helpers.printHTML = function (html, title) {
  /* Arka arkaya yazdırmada eski çerçeve kalmasın. */
  const eski = document.getElementById('yazdirma-cercevesi');
  if (eski) { try { eski.remove(); } catch (e) {} }

  const cerceve = document.createElement('iframe');
  cerceve.id = 'yazdirma-cercevesi';
  cerceve.setAttribute('aria-hidden', 'true');
  cerceve.setAttribute('title', title || 'Yazdırma');
  /* display:none KULLANILMAZ — gizlenmiş çerçevenin içeriğini bazı
     tarayıcılar hiç yerleştirmez ve boş sayfa basar. */
  cerceve.style.cssText =
    'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;' +
    'border:0;pointer-events:none;visibility:hidden;';
  document.body.appendChild(cerceve);
  /* Chrome "PDF olarak kaydet" dosya adını ana sayfanın başlığından alır. */
  if (title && typeof DosyaAdi !== 'undefined') DosyaAdi.baslikAyarla(title);

  const temizle = () => setTimeout(() => {
    try { cerceve.remove(); } catch (e) {}
  }, 2000);

  cerceve.onload = () => {
    try {
      const w = cerceve.contentWindow;
      if (title) { try { w.document.title = title; } catch (e) {} }
      /* Yazı tipleri ve tablo genişlikleri yerleşsin diye kısa bir soluk. */
      setTimeout(() => {
        try { w.focus(); w.print(); } catch (e) {}
        temizle();
      }, 350);
    } catch (e) { temizle(); }
  };

  if ('srcdoc' in cerceve) {
    cerceve.srcdoc = html;
  } else {
    /* Çok eski tarayıcı yedeği */
    const d = cerceve.contentWindow.document;
    d.open(); d.write(html); d.close();
    cerceve.onload();
  }
};
