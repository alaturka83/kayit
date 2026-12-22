/* Paylaşılan React hook kısayolları. Bu proje ES modülleri KULLANMAZ ve
   tarayıcıda Babel ÇALIŞTIRMAZ: JSX önceden düz JavaScript'e (React.createElement)
   derlenmiştir, js/*.js dosyaları index.html içinde sıradan <script> etiketleri
   olarak bağımlılık sırasına göre yüklenir ve aynı global kapsamı (scope)
   paylaşır — bu yüzden burada tanımlanan sabitler diğer tüm modül dosyalarında
   doğrudan kullanılabilir. */
const {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback
} = React;