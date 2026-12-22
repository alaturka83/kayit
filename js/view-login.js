/* =========================================================================
   MODULE: GİRİŞ EKRANI  (Supabase Auth — e-posta + şifre)
   Tasarım: "resmi kayıt defteri" temalı, iki panelli kurumsal giriş ekranı.
   ========================================================================= */

/* Küçük, yerel ikonlar (icons.js'e dokunulmadan) */
const _LoginMailIcon = () => /*#__PURE__*/React.createElement("svg", {
  width: "18", height: "18", viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round"
}, /*#__PURE__*/React.createElement("rect", { x: "2", y: "4", width: "20", height: "16", rx: "2" }),
   /*#__PURE__*/React.createElement("path", { d: "m22 6-10 7L2 6" }));

const _LoginKeyIcon = () => /*#__PURE__*/React.createElement("svg", {
  width: "18", height: "18", viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round"
}, /*#__PURE__*/React.createElement("circle", { cx: "7.5", cy: "15.5", r: "5.5" }),
   /*#__PURE__*/React.createElement("path", { d: "m21 2-9.6 9.6" }),
   /*#__PURE__*/React.createElement("path", { d: "m15.5 7.5 3 3L22 7l-3-3" }));

const _LoginEyeIcon = ({ off }) => /*#__PURE__*/React.createElement("svg", {
  width: "18", height: "18", viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round"
}, off
  ? [
      /*#__PURE__*/React.createElement("path", { key: "1", d: "M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 10 8 10 8a17.9 17.9 0 0 1-2.16 3.19" }),
      /*#__PURE__*/React.createElement("path", { key: "2", d: "M6.6 6.6C3.4 8.6 2 12 2 12s3 8 10 8a9.7 9.7 0 0 0 5.4-1.6" }),
      /*#__PURE__*/React.createElement("path", { key: "3", d: "M9.9 9.9a3 3 0 1 0 4.2 4.2" }),
      /*#__PURE__*/React.createElement("line", { key: "4", x1: "2", y1: "2", x2: "22", y2: "22" })
    ]
  : [
      /*#__PURE__*/React.createElement("path", { key: "1", d: "M2 12s3-8 10-8 10 8 10 8-3 8-10 8-10-8-10-8Z" }),
      /*#__PURE__*/React.createElement("circle", { key: "2", cx: "12", cy: "12", r: "3" })
    ]);

/* Sol paneldeki tanıtım öğeleri için küçük ikonlar */
const _LoginFeatIcon = ({ paths, size = 20 }) => /*#__PURE__*/React.createElement("svg", {
  width: String(size), height: String(size), viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round"
}, paths.map((d, i) => /*#__PURE__*/React.createElement("path", { key: i, d })));

const _LoginBookIcon = () => /*#__PURE__*/React.createElement("svg", {
  width: "20", height: "20", viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round"
}, /*#__PURE__*/React.createElement("path", { d: "M12 6.5C10.5 5.5 8.5 5 6 5H3v13h3c2.5 0 4.5.5 6 1.5" }),
   /*#__PURE__*/React.createElement("path", { d: "M12 6.5C13.5 5.5 15.5 5 18 5h3v13h-3c-2.5 0-4.5.5-6 1.5" }),
   /*#__PURE__*/React.createElement("path", { d: "M12 6.5v13" }));

/* Sol panelde gösterilecek özellikler (paylaşılan uygulamanın giriş ekranına benzer) */
const _LOGIN_FEATURES = [
  { title: 'GÜVENLİ', desc: 'Verileriniz koruma altında', paths: ['M12 2l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V5z', 'M9 12l2 2 4-4'] },
  { title: 'HIZLI', desc: 'Kolay ve hızlı erişim', paths: ['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'M12 8v4l3 2'] },
  { title: 'RAPORLAMA', desc: 'Detaylı istatistik ve raporlar', paths: ['M3 21h18', 'M6 18v-6', 'M12 18V7', 'M18 18v-3'] },
  { title: 'YEDEKLEME', desc: 'Düzenli ve güvenli saklama', paths: ['M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.5 4.5 0 0 0 7 18z'] }
];

/* Giriş ekranı animasyonları: logo 2 tur döner + altında neon parlaması,
   özellik ikonlarına hafif yukarı-aşağı hareket. */
const _LOGIN_ANIM_CSS = `
@keyframes loginLogoSpin { from { transform: rotateY(0deg); } to { transform: rotateY(720deg); } }
.login-logo-wrap { perspective: 700px; }
.login-logo-spin { animation: loginLogoSpin 3.8s cubic-bezier(0.32, 0.6, 0.2, 1) both; transform-style: preserve-3d; }
@keyframes loginNeon { from { opacity: 0; filter: blur(20px); } to { opacity: 0.9; filter: blur(12px); } }
.login-logo-neon {
  position: absolute; left: 50%; top: 50%; width: 170px; height: 170px;
  transform: translate(-50%, -50%); border-radius: 50%; z-index: 0;
  background: radial-gradient(circle at center, rgba(232,196,112,0.9), rgba(232,196,112,0) 66%);
  filter: blur(14px); opacity: 0; pointer-events: none;
  animation: loginNeon 0.55s ease-in-out 3.9s 4 alternate both;
}
@keyframes loginFeatBob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
.login-feat-icon { animation: loginFeatBob 2.6s ease-in-out infinite; }

/* İmza: noktadan büyüyerek (zoom) beliriş, ardından arkadan neon yanıp sönme, çizgiler üzerinden parıltı */
.login-sign { position: relative; display: inline-flex; align-items: center; justify-content: center; }
.login-sign-img {
  position: relative; z-index: 10; opacity: 0; transform-origin: center center;
  animation: signZoom 0.9s cubic-bezier(0.2, 0.7, 0.25, 1) 0.1s both;
}
@keyframes signZoom { 0% { opacity: 0; transform: scale(0.04); } 70% { opacity: 0.95; } 100% { opacity: 0.9; transform: scale(1); } }
.login-sign-glow {
  position: absolute; left: 50%; top: 50%; z-index: 0; width: 150%; height: 200%;
  transform: translate(-50%, -50%); border-radius: 50%; pointer-events: none;
  background: radial-gradient(ellipse at center, rgba(232,196,112,0.9), rgba(232,196,112,0) 68%);
  filter: blur(16px); opacity: 0;
  animation: signNeon 0.5s ease-in-out 1.9s 4 alternate both;
}
@keyframes signNeon { from { opacity: 0; filter: blur(16px); } to { opacity: 0.95; filter: blur(9px); } }
.login-sign-shine {
  position: absolute; inset: 0; z-index: 20; pointer-events: none;
  -webkit-mask: url("imza.webp") center / contain no-repeat;
          mask: url("imza.webp") center / contain no-repeat;
  background: linear-gradient(115deg, transparent 42%, rgba(255,244,214,0.95) 50%, transparent 58%);
  background-repeat: no-repeat; background-size: 220% 100%; background-position: 160% 0;
  animation: signShine 5.5s ease-in-out 2.2s infinite;
}
@keyframes signShine { 0% { background-position: 160% 0; } 22% { background-position: -60% 0; } 100% { background-position: -60% 0; } }

@media (prefers-reduced-motion: reduce) {
  .login-logo-spin, .login-logo-neon, .login-feat-icon,
  .login-sign-img, .login-sign-glow, .login-sign-shine { animation: none; opacity: 1; }
  .login-sign-shine, .login-sign-glow { opacity: 0; }
}
`;

const LoginScreen = ({
  onLogin,
  error,
  appTitle,
  subtitle,
  subtitle2,
  logo,
  busy
}) => {
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const handleSubmit = e => {
    e.preventDefault();
    if (!busy) onLogin(email, pwd);
  };

  return /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen bg-[var(--paper)] flex items-center justify-center p-0 md:p-6"
  }, /*#__PURE__*/React.createElement("style", null, _LOGIN_ANIM_CSS),
  /*#__PURE__*/React.createElement("div", {
    className: "w-full max-w-5xl md:min-h-[600px] bg-[var(--card)] md:rounded-[28px] shadow-2xl overflow-hidden flex flex-col md:flex-row anim-in"
  },

  /* ---------------- SOL PANEL: Kurumsal kimlik ---------------- */
  /*#__PURE__*/React.createElement("div", {
    className: "ledger-side relative text-white/90 px-8 py-10 md:px-12 md:py-14 md:w-[44%] flex flex-col justify-between overflow-hidden shrink-0"
  },
    /*#__PURE__*/React.createElement("div", {
      className: "absolute top-6 right-6 w-16 h-16 border-t-2 border-r-2 border-white/15 hidden md:block"
    }),
    /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-6 left-6 w-16 h-16 border-b-2 border-l-2 border-white/15 hidden md:block"
    }),

    /*#__PURE__*/React.createElement("div", { className: "relative z-10 flex flex-col items-center text-center" },
      /*#__PURE__*/React.createElement("p", {
        className: "text-[11px] font-bold uppercase tracking-[0.25em] text-[var(--gold)] mb-6"
      }, "Resmî Kayıt Sistemi"),

      /*#__PURE__*/React.createElement("div", {
        className: "login-logo-wrap relative mb-6 flex items-center justify-center"
      }, /*#__PURE__*/React.createElement("div", { className: "login-logo-neon" }),
        logo
        ? /*#__PURE__*/React.createElement("img", {
            src: logo, alt: "Kurum Logosu",
            className: "login-logo-spin w-32 h-32 object-contain relative z-10"
          })
        : /*#__PURE__*/React.createElement("div", {
            className: "login-logo-spin relative z-10 w-24 h-24 rounded-full border-2 border-[var(--gold)]/70 flex items-center justify-center text-[var(--gold)]"
          }, /*#__PURE__*/React.createElement(Icons.Seal, null))
      ),

      /*#__PURE__*/React.createElement("h1", {
        className: "text-2xl md:text-[1.7rem] leading-tight font-bold serif text-white mb-2 whitespace-nowrap"
      }, appTitle),

      subtitle && /*#__PURE__*/React.createElement("p", {
        className: "text-sm font-semibold text-white/70 max-w-xs"
      }, subtitle),

      subtitle2 && /*#__PURE__*/React.createElement("p", {
        className: "text-xs text-white/45 mt-0.5 max-w-xs"
      }, subtitle2)
    ),

    /* Ayraç + alıntı */
    /*#__PURE__*/React.createElement("div", { className: "relative z-10 hidden md:flex flex-col items-center text-center" },
      /*#__PURE__*/React.createElement("div", { className: "flex items-center gap-3 w-full my-1" },
        /*#__PURE__*/React.createElement("div", { className: "h-px flex-1 bg-white/12" }),
        /*#__PURE__*/React.createElement("span", { className: "text-[var(--gold)]/80 shrink-0" }, /*#__PURE__*/React.createElement(_LoginBookIcon, null)),
        /*#__PURE__*/React.createElement("div", { className: "h-px flex-1 bg-white/12" })
      ),
      /*#__PURE__*/React.createElement("p", {
        className: "serif text-lg italic text-[var(--gold)] mt-3"
      }, "“Eğitim, geleceğimizdir.”"),
      /*#__PURE__*/React.createElement("p", {
        className: "text-xs text-white/45 mt-1"
      }, "Geleceği birlikte inşa ediyoruz.")
    ),

    /* Özellikler — en altta tek sıra, kutusuz */
    /*#__PURE__*/React.createElement("div", { className: "relative z-10 hidden md:flex items-start justify-center gap-6 w-full" },
      _LOGIN_FEATURES.map((f, i) => /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "flex flex-col items-center text-center gap-1.5"
      },
        /*#__PURE__*/React.createElement("span", {
          className: "login-feat-icon text-[var(--gold)]",
          style: { animationDelay: (i * 0.35).toFixed(2) + 's' }
        }, /*#__PURE__*/React.createElement(_LoginFeatIcon, { paths: f.paths, size: 22 })),
        /*#__PURE__*/React.createElement("span", { className: "text-[10px] font-bold uppercase tracking-wider text-white/85" }, f.title)
      ))
    )
  ),

  /* ---------------- SAĞ PANEL: Giriş formu ---------------- */
  /*#__PURE__*/React.createElement("div", {
    className: "flex-1 flex flex-col justify-center px-6 py-10 sm:px-10 md:px-14 md:py-14"
  },
    /*#__PURE__*/React.createElement("div", { className: "w-full max-w-sm mx-auto" },

      /*#__PURE__*/React.createElement("div", { className: "mb-8" },
        /*#__PURE__*/React.createElement("p", {
          className: "text-[11px] font-bold uppercase tracking-[0.25em] text-[var(--pencil)] mb-2"
        }, "Yönetici Girişi"),
        /*#__PURE__*/React.createElement("h2", {
          className: "text-2xl font-extrabold serif text-[var(--ink)] mb-2"
        }, "Sisteme Giriş Yap"),
        /*#__PURE__*/React.createElement("p", {
          className: "text-sm text-[var(--ink-soft)] leading-relaxed"
        }, "Devam etmek için kurumsal e-posta adresinizi ve şifrenizi girin.")
      ),

      /*#__PURE__*/React.createElement("form", {
        onSubmit: handleSubmit,
        className: "space-y-5"
      },
        /*#__PURE__*/React.createElement("div", null,
          /*#__PURE__*/React.createElement("label", {
            className: "block text-xs font-bold text-[var(--ink)] uppercase tracking-wide mb-1.5"
          }, "E-posta"),
          /*#__PURE__*/React.createElement("div", { className: "relative" },
            /*#__PURE__*/React.createElement("span", {
              className: "absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] pointer-events-none"
            }, /*#__PURE__*/React.createElement(_LoginMailIcon, null)),
            /*#__PURE__*/React.createElement("input", {
              type: "email",
              placeholder: "ornek@okul.edu.tr",
              value: email,
              onChange: e => setEmail(e.target.value),
              className: "w-full pl-11 pr-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--paper)]/40 focus:bg-white focus:border-[var(--pencil)] focus:ring-2 focus:ring-[var(--gold-soft)] outline-none transition-all text-sm text-[var(--ink)]",
              autoFocus: true,
              autoComplete: "username"
            })
          )
        ),

        /*#__PURE__*/React.createElement("div", null,
          /*#__PURE__*/React.createElement("label", {
            className: "block text-xs font-bold text-[var(--ink)] uppercase tracking-wide mb-1.5"
          }, "Şifre"),
          /*#__PURE__*/React.createElement("div", { className: "relative" },
            /*#__PURE__*/React.createElement("span", {
              className: "absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] pointer-events-none"
            }, /*#__PURE__*/React.createElement(_LoginKeyIcon, null)),
            /*#__PURE__*/React.createElement("input", {
              type: showPwd ? "text" : "password",
              placeholder: "••••••••",
              value: pwd,
              onChange: e => setPwd(e.target.value),
              className: "w-full pl-11 pr-11 py-3 rounded-xl border border-[var(--border)] bg-[var(--paper)]/40 focus:bg-white focus:border-[var(--pencil)] focus:ring-2 focus:ring-[var(--gold-soft)] outline-none transition-all text-sm text-[var(--ink)] tracking-wide",
              autoComplete: "current-password"
            }),
            /*#__PURE__*/React.createElement("button", {
              type: "button",
              onClick: () => setShowPwd(v => !v),
              "aria-label": showPwd ? "Şifreyi gizle" : "Şifreyi göster",
              className: "absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors"
            }, /*#__PURE__*/React.createElement(_LoginEyeIcon, { off: showPwd }))
          )
        ),

        error && /*#__PURE__*/React.createElement("div", {
          className: "flex items-start gap-2 bg-red-50 border border-red-200 text-[var(--pencil-dark)] rounded-xl px-3.5 py-2.5 text-xs font-semibold anim-in"
        }, /*#__PURE__*/React.createElement("span", { className: "mt-0.5 shrink-0" }, /*#__PURE__*/React.createElement(Icons.Alert, null)),
           /*#__PURE__*/React.createElement("span", null, error)
        ),

        /*#__PURE__*/React.createElement("button", {
          type: "submit",
          disabled: busy,
          className: "w-full py-3.5 bg-[var(--pencil)] text-white text-sm font-bold rounded-xl shadow-lg shadow-[var(--pencil)]/20 hover:bg-[var(--pencil-dark)] transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2.5"
        },
          busy && /*#__PURE__*/React.createElement("span", {
            className: "w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin"
          }),
          busy ? 'Giriş yapılıyor…' : 'Sisteme Giriş Yap'
        )
      ),

      /*#__PURE__*/React.createElement("div", {
        className: "mt-8 pt-6 border-t border-[var(--border)] flex flex-col items-center"
      },
        /*#__PURE__*/React.createElement("div", { className: "login-sign" },
          /*#__PURE__*/React.createElement("div", { className: "login-sign-glow", "aria-hidden": "true" }),
          /*#__PURE__*/React.createElement("img", {
            src: "imza.webp",
            alt: "İsa Yalçın İmza",
            className: "login-sign-img w-28 object-contain",
            width: 512,
            height: 512,
            loading: "lazy",
            decoding: "async"
          }),
          /*#__PURE__*/React.createElement("div", { className: "login-sign-shine", "aria-hidden": "true" })
        )
      )
    )
  )
  ));
};
