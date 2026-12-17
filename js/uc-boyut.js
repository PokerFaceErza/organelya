/*
 * uc-boyut.js — Organellerin, virüslerin ve hücrelerin 3 boyutlu modelleri.
 *
 * Nasıl çalışır? Ekran kartı her piksel için bir ışın gönderir ve ışın modele değene kadar ilerler ("ray marching").
 * Modeller üçgenlerden değil, "bu noktanın yüzeye uzaklığı kaç?" sorusuna cevap veren formüllerden (SDF) oluşur.
 *   harita(p)     : p noktasının en yakın katı yüzeye uzaklığı ve o yüzeyin malzeme numarası
 *   renk(m, p)    : malzemenin rengi ve pürüzlülüğü
 *   kabuk(p)      : varsa saydam dış zarın uzaklığı (koful, lizozom, zarflı virüs)
 *   uKes (0-1)    : modelin ne kadar kesilip içinin gösterildiği
 *
 * İki yerde kullanılır: mikroskop ekranındaki döndürülebilen modeller (ekran-mikroskop.js) ve
 * oyunlardaki resimlerin üretilmesi (araclar/gorsel_uret.html).
 */
const UcBoyut = (() => {
  const ORTAK = `#version 300 es
precision highp float;
uniform vec2 uBoyut;      // resmin piksel boyutu
uniform mat3 uDon;        // modelin dönüşü
uniform float uOlcek;     // görünen alanın yarı yüksekliği
uniform float uKes;       // 0: kapalı, 1: içi açık
uniform float uZaman;
uniform int uAdim;        // ışın adımı sayısı (telefonda daha az)
uniform vec3 uHedef;      // kameranın etrafında döndüğü nokta (sahnelerde organele yaklaşmak için)
uniform float uMenzil;    // modelin merkezden en uzak noktası
out vec4 cikti;
const float PI = 3.14159265;

/* ---------- Temel şekiller ve yardımcılar ---------- */
float birlestir(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float kapsul(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r; }
float kutu(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float silindir(vec3 p, float r, float h, float y) { vec2 d = vec2(length(p.xz) - r, abs(p.y) - h) + y; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - y; }
float elipsoid(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
mat2 cevir(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float rast(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gurultu(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(rast(i), rast(i + vec3(1, 0, 0)), f.x), mix(rast(i + vec3(0, 1, 0)), rast(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(rast(i + vec3(0, 0, 1)), rast(i + vec3(1, 0, 1)), f.x), mix(rast(i + vec3(0, 1, 1)), rast(i + 1.), f.x), f.y), f.z);
}
float doku(vec3 p) { return gurultu(p) * .55 + gurultu(p * 2.1 + 3.) * .3 + gurultu(p * 4.3 + 7.) * .15; }
/** Kürenin üzerine eşit dağılmış n noktadan (Fibonacci küresi) en yakını: xyz yönü, w uzaklığı. Dikenler ve porlar için. */
vec4 enYakinNokta(vec3 p, float n) {
  const float F1 = 1.61803399;
  float aci = min(atan(p.y, p.x), PI), z = p.z;
  float k = max(2., floor(log(n * PI * sqrt(5.) * (1. - z * z)) / log(F1 + 1.)));
  float fk = pow(F1, k) / sqrt(5.);
  vec2 F = vec2(round(fk), round(fk * F1)), ka = 2. * F / n, kb = 2. * PI * (fract((F + 1.) * F1) - (F1 - 1.));
  mat2 iB = mat2(ka.y, -ka.x, kb.y, -kb.x) / (ka.y * kb.x - ka.x * kb.y);
  vec2 c = floor(iB * vec2(aci, z - (1. - 1. / n)));
  vec4 en = vec4(0, 0, 1, 8);
  for (int s = 0; s < 4; s++) {
    float i = clamp(dot(F, vec2(float(s & 1), float(s >> 1)) + c), 0., n - 1.);
    float a = 2. * PI * fract(i * F1), ct = 1. - (2. * i + 1.) / n, st = sqrt(max(0., 1. - ct * ct));
    vec3 q = vec3(cos(a) * st, sin(a) * st, ct); float u = dot(q - p, q - p);
    if (u < en.w) en = vec4(q, u);
  }
  en.w = sqrt(en.w);
  return en;
}
vec2 yakin(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
`;

  const BOS_KABUK = 'float kabuk(vec3 p) { return 9.; }\nvec4 kabukRenk(vec3 p) { return vec4(0); }\n';

  // Her virüsün gövdesi: yirmi yüzlü (ikosahedron) kapsit
  const IKOZ = `
float ikoz(vec3 p, float r) {
  const float G = 1.61803399; vec3 n = normalize(vec3(G, 1. / G, 0)); p = abs(p);
  float d = max(max(dot(p, n), dot(p, n.yzx)), max(dot(p, n.zxy), dot(p, vec3(.57735))));
  return d - r;
}
float diken(vec3 p, float n, float ic, float dis, float kalin, float uc) {
  vec3 q = enYakinNokta(normalize(p), n).xyz;
  return birlestir(kapsul(p, q * ic, q * dis, kalin), length(p - q * dis) - uc, .04);
}
float kapsit(vec3 p, float r) {
  float d = ikoz(p, r), u = enYakinNokta(normalize(p), 150.).w;
  return birlestir(d, length(p) - r * 1.09, .05) - .022 * smoothstep(.13, .02, u);
}
`;

  const MODEL = {
    cekirdek: BOS_KABUK + `
float dilim(vec3 p) {   // ön üstten kesilen dilim
  return min(dot(p, normalize(vec3(.85, -.18, .5))), dot(p, normalize(vec3(-.22, .85, .5)))) - mix(1.1, .02, uKes);
}
vec2 harita(vec3 p) {
  float r = length(p), u = r > .7 ? enYakinNokta(p / max(r, .001), 130.).w : 1.;
  float dis = r - .94 - .024 * smoothstep(.035, 0., abs(u - .062)) + .05 * smoothstep(.05, .02, u);   // porlar: ortası çukur halkalar
  float zar = max(max(dis, -(r - .85)), dilim(p));
  vec3 q = p * 6.2 + .8 * sin(p.yzx * 3.);
  float kromatin = max(abs(dot(sin(q), cos(q.zxy))) / 8.5 - .03, r - .83);
  kromatin = max(kromatin, dilim(p) + .02);
  float dolgu = max(r - .80, dilim(p) + .13);
  float cekirdekcik = length(p - vec3(.1, .12, .12)) - .30 - .035 * doku(p * 9.);
  vec2 s = yakin(vec2(zar, 1), vec2(kromatin * .7, 2));
  return yakin(yakin(s, vec2(dolgu, 3)), vec2(cekirdekcik, 4));
}
vec4 renk(float m, vec3 p) {
  float r = length(p);
  if (m < 1.5) {
    float u = enYakinNokta(normalize(p), 130.).w;
    vec3 c = mix(vec3(.22, .10, .62), vec3(.46, .30, .95), smoothstep(.1, .05, abs(u - .02)) * .7 + .3 * doku(p * 5.));
    if (dilim(p) > -.006) c = mix(vec3(.78, .68, 1.), vec3(.24, .10, .55), smoothstep(.016, .006, abs(r - .895)));   // çift zar
    return vec4(c, .38);
  }
  if (m < 2.5) return vec4(mix(vec3(.52, .30, .92), vec3(.78, .55, 1.), doku(p * 8.)), .5);
  if (m < 3.5) return vec4(vec3(.13, .05, .34), .9);
  return vec4(mix(vec3(.80, .10, .62), vec3(1., .42, .78), doku(p * 12.)), .4);
}`,

    mitokondri: BOS_KABUK + `
float kz() { return mix(.62, .05, uKes); }
vec2 harita(vec3 p) {
  float kap = kapsul(p, vec3(-.5, -.0, 0), vec3(.5, .0, 0), .47) + .014 * sin(p.x * 8.) * sin(p.y * 6. + 1.) + .012 * doku(p * 4.);
  float dis = max(kap, -(kap + .045)), ic = kap + .088;
  float no = floor(p.x / .205 + .5), lx = p.x - no * .205, yon = mod(no, 2.) < 1. ? 1. : -1.;
  lx += .028 * sin(p.y * 10. + no * 2.);
  float uc = -yon * p.y - .19 + .05 * sin(no * 3.1);
  vec2 w = vec2(abs(lx), max(uc, 0.));
  float krista = max(length(w) - .046, ic + .004);                     // iç zarın kıvrımları
  float icZar = birlestir(max(ic, -(ic + .04)), krista, .07);
  float matriks = max(ic + .02, p.z + .13 + .02 * doku(p * 9.));
  float k = p.z - kz();
  vec3 h = p - vec3(.0, 0, -.1); float nokta = length(vec3(mod(h.x + .05, .205) - .1, mod(h.y, .2) - .1, h.z)) - .026;
  nokta = max(nokta, ic + .06);
  vec2 s = yakin(vec2(max(dis, k), 1), vec2(max(icZar, k), 2));
  return yakin(yakin(s, vec2(matriks, 3)), vec2(nokta, 4));
}
vec4 renk(float m, vec3 p) {
  bool kesik = p.z > kz() - .006;
  if (m < 1.5) return vec4(kesik ? vec3(1., .38, .13) : mix(vec3(.66, .07, .015), vec3(1., .24, .05), doku(p * 5.)), .34);
  if (m < 2.5) {
    vec3 c = mix(vec3(.85, .13, .03), vec3(1., .30, .09), doku(p * 6.));
    if (kesik) c = vec3(1., .44, .18);
    return vec4(c, .42);
  }
  if (m < 3.5) return vec4(mix(vec3(.34, .05, .03), vec3(.50, .09, .04), doku(p * 7.)), .7);
  return vec4(1., .82, .35, .4);
}`,

    ribozom: BOS_KABUK + `
vec2 harita(vec3 p) {
  float puruz = .10 * (doku(p * 5.5) - .5) + .05 * (gurultu(p * 13.) - .5);
  float buyuk = elipsoid(p - vec3(0, .30, 0), vec3(.76, .56, .62));
  buyuk = birlestir(buyuk, length(p - vec3(-.42, .72, .05)) - .20, .18);
  buyuk = birlestir(buyuk, length(p - vec3(.10, .84, .0)) - .17, .18);
  buyuk = birlestir(buyuk, length(p - vec3(.60, .60, .0)) - .16, .18);
  buyuk = max(buyuk, -(p.y + .10)) + puruz;
  float kucuk = elipsoid(p - vec3(.0, -.50, 0), vec3(.66, .34, .52));
  kucuk = birlestir(kucuk, length(p - vec3(-.48, -.38, .1)) - .19, .15);
  kucuk = max(kucuk, p.y + .27) + puruz;
  float y = -.185 + .05 * sin(p.x * 5.), seri = length(vec2(p.y - y, p.z - .40 - .04 * cos(p.x * 4.))) - .052;
  seri = max(seri - .012 * sin(p.x * 42.), abs(p.x) - 1.08);          // mRNA
  float zincir = 9.;                                                   // oluşan protein: boncuk dizisi
  for (int i = 0; i < 7; i++) { float t = float(i); zincir = min(zincir, length(p - vec3(.34 + .085 * t, .62 + .05 * t + .10 * sin(t * 1.3), .34 - .02 * t)) - .072); }
  vec2 s = yakin(vec2(buyuk * .75, 1), vec2(kucuk * .75, 2));
  return yakin(yakin(s, vec2(seri * .8, 3)), vec2(zincir, 4));
}
vec4 renk(float m, vec3 p) {
  float g = doku(p * 5.5);
  if (m < 1.5) return vec4(mix(vec3(.03, .16, .55), vec3(.22, .55, 1.), smoothstep(.25, .7, g)), .42);
  if (m < 2.5) return vec4(mix(vec3(.12, .38, .72), vec3(.55, .84, 1.), smoothstep(.25, .7, g)), .42);
  if (m < 3.5) return vec4(mod(p.x * 7., 1.) < .5 ? vec3(1., .72, .12) : vec3(1., .50, .08), .35);
  return vec4(mix(vec3(1., .25, .45), vec3(1., .62, .35), step(.5, fract((p.x - .30) / .17))), .3);
}`,

    er: BOS_KABUK + `
const float ARA = .345;
float katman(vec3 q, float no) { return q.x - .07 * sin(no * 2.3); }
float kz() { return mix(.62, .33, uKes); }
vec2 harita(vec3 p) {
  vec3 q = p; q.y += .085 * sin(q.x * 2.7 + .7) + .03 * sin(q.z * 5.);
  float d = 9., z = .44, no = clamp(round(q.y / ARA), -2., 2.);
  for (int i = -1; i <= 1; i++) {
    float n = clamp(no + float(i), -2., 2.), w = .70 - .03 * n;
    d = min(d, kutu(vec3(katman(q, n), q.y - n * ARA, q.z), vec3(w + .07, .085, z), .084));
    if (n > 1.5) continue;
    float yon = mod(n, 2.) < .5 ? 1. : -1.;                            // katmanları sırayla sağdan ve soldan bağlayan kıvrım
    vec2 m = vec2((q.x - yon * .70) * yon, q.y - (n + .5) * ARA);
    float halka = length(vec2(length(m) - ARA * .5, max(abs(q.z) - z + .08, 0.))) - .084;
    if (m.x > -.02) d = min(d, halka);
  }
  float yuzey = d;
  d = max(d, -(d + .034));                                             // içi boş kanal
  d = max(d, p.z - kz());
  vec2 h = floor(q.xz / .185); vec2 g = q.xz - (h + .5 + .22 * (vec2(rast(vec3(h, no)), rast(vec3(h, no + 9.))) - .5)) * .185;
  float ly = q.y - no * ARA, rib = length(vec3(g.x, abs(ly) - .105, g.y)) - .046;
  rib = max(rib, max(abs(q.x) - .72, abs(q.z) - .40)); rib = max(rib, p.z - kz() + .02);
  return yakin(vec2(d * .8, 1), vec2(rib, 2));
}
vec4 renk(float m, vec3 p) {
  if (m > 1.5) return vec4(.16, .50, 1., .3);
  if (p.z > kz() - .006) return vec4(1., .74, .90, .4);
  return vec4(mix(vec3(.62, .05, .34), vec3(1., .26, .62), doku(p * 4.)), .36);
}`,

    golgi: BOS_KABUK + `
const float ARA = .215;
vec2 harita(vec3 p) {
  vec3 q = p; q.yz *= cevir(.5); q.y -= .05;
  float r2 = dot(q.xz, q.xz); q.y -= .34 * r2 - .16;                   // keseler kâse gibi kıvrılır
  float aci = atan(q.z, q.x), r = length(q.xz * vec2(1., 1.12)), d = 9.;
  for (int i = -2; i <= 2; i++) {
    float n = float(i), R = .80 - .075 * abs(n + .4) * 1.4 + .035 * sin(aci * 5. + n * 2.) + .02 * sin(aci * 11. + n);
    vec2 w = vec2(r, q.y - n * ARA);
    float disk = length(vec2(max(w.x - R, 0.), w.y)) - .042 - .012 * sin(r * 14. + n);
    d = min(d, birlestir(disk, length(w - vec2(R, 0)) - .078, .06));
  }
  float kes = p.z - mix(1.2, .28, uKes);
  float ic = max(d, -(d + .026));
  float kese = 9.;
  vec4 K[9] = vec4[9](vec4(.95, .34, .15, .105), vec4(1.0, -.02, .1, .075), vec4(-.96, .30, .1, .09), vec4(-.98, -.12, .2, .12), vec4(.76, -.50, .25, .10),
    vec4(-.62, -.62, .2, .085), vec4(.15, -.80, .2, .115), vec4(.50, .83, -.1, .09), vec4(-.40, .86, -.1, .075));
  for (int i = 0; i < 9; i++) kese = min(kese, length(p - K[i].xyz) - K[i].w);
  return yakin(vec2(max(ic, kes) * .62, 1), vec2(kese, 2));
}
vec4 renk(float m, vec3 p) {
  if (m > 1.5) return vec4(mix(vec3(1., .50, .05), vec3(1., .78, .25), doku(p * 8.)), .25);
  if (p.z > mix(1.2, .28, uKes) - .006) return vec4(1., .88, .55, .4);
  return vec4(mix(vec3(.80, .30, .01), vec3(1., .62, .08), .35 + .65 * doku(p * 3.5)), .32);
}`,

    lizozom: `
float kabuk(vec3 p) { float u = enYakinNokta(normalize(p), 60.).w; return length(p) - .93 - .018 * smoothstep(.14, .03, u); }
vec4 kabukRenk(vec3 p) { return vec4(.02, .80, .66, mix(.56, .14, uKes)); }
vec2 harita(vec3 p) {
  vec3 q = p - vec3(-.12, .08, 0); q.xy *= cevir(.6);
  float parca = kapsul(q, vec3(-.26, 0, 0), vec3(.16, 0, 0), .22);      // parçalanan eski bir organel
  parca = max(parca, -(length(q - vec3(.36, .12, .16)) - .26)) + .05 * (doku(q * 9.) - .5);
  float zar = max(parca, -(parca + .035)); zar = max(zar, q.z - .12);
  float ic = max(parca + .06, q.z + .02);
  float kirinti = min(length(p - vec3(.40, .34, .1)) - .12, min(length(p - vec3(.44, -.12, .25)) - .085, length(p - vec3(.12, -.42, .15)) - .15)) + .07 * (doku(p * 11.) - .5);
  vec3 h = p * 1. + .02, e = h - .30 * round(h / .30); vec3 no = round(h / .30);
  e -= .13 * (vec3(rast(no), rast(no + 4.), rast(no + 8.)) - .5);
  float enzim = max(length(e) - .052, length(p) - .80);
  enzim = max(enzim, -(parca - .06));
  vec2 s = yakin(vec2(zar * .8, 1), vec2(ic, 2));
  return yakin(yakin(s, vec2(kirinti * .8, 3)), vec2(enzim * .8, 4));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(mix(vec3(.85, .10, .02), vec3(1., .34, .08), doku(p * 7.)), .5);
  if (m < 2.5) return vec4(.48, .10, .05, .7);
  if (m < 3.5) return vec4(mix(vec3(.62, .28, .12), vec3(.95, .60, .32), doku(p * 9.)), .6);
  return vec4(.72, 1., .50, .2);
}`,

    koful: `
float kabuk(vec3 p) { return (length(p * vec3(1., 1.04, 1.1)) - .93 - .05 * sin(p.x * 3. + .6) * sin(p.y * 2.6) - .03 * sin(p.z * 4. + p.x * 2.)) * .9; }
vec4 kabukRenk(vec3 p) { return vec4(mix(vec3(.0, .20, .85), vec3(.06, .62, 1.), smoothstep(-.8, .8, p.y)), mix(.80, .22, uKes)); }
vec2 harita(vec3 p) {
  float b = min(length(p - vec3(.32, -.30, .30)) - .15, min(length(p - vec3(-.30, -.48, .15)) - .10, length(p - vec3(.46, .16, .2)) - .08));
  b = min(b, min(length(p - vec3(-.46, .05, .1)) - .07, length(p - vec3(.02, -.62, .2)) - .065));
  vec3 q = p - vec3(-.12, .20, -.10); q.xy *= cevir(.4); q.xz *= cevir(.5);
  float kristal = min(min(kutu(q, vec3(.26, .07, .07), .01), kutu(q, vec3(.07, .26, .07), .01)), kutu(q, vec3(.07, .07, .26), .01));
  q.xy *= cevir(.785); q.yz *= cevir(.785);
  kristal = min(kristal, min(kutu(q, vec3(.22, .05, .05), .01), kutu(q, vec3(.05, .05, .22), .01)));
  return yakin(vec2(b, 1), vec2(kristal, 2));
}
vec4 renk(float m, vec3 p) { return m < 1.5 ? vec4(.62, .90, 1., .12) : vec4(.86, .96, 1., .22); }`,

    'kucuk-koful': `
float kabuk(vec3 p) {
  float d = length(p - vec3(-.40, .36, 0)) - .46; d = min(d, length(p - vec3(.48, .50, -.1)) - .31);
  d = min(d, length(p - vec3(.34, -.32, .1)) - .42); return min(d, length(p - vec3(-.50, -.56, 0)) - .27);
}
vec4 kabukRenk(vec3 p) { return vec4(mix(vec3(.0, .22, .85), vec3(.08, .64, 1.), smoothstep(-.8, .8, p.y)), .72); }
vec2 harita(vec3 p) {
  float b = min(length(p - vec3(-.46, .28, .1)) - .11, length(p - vec3(.40, -.40, .2)) - .10);
  return vec2(min(b, length(p - vec3(-.28, .50, .1)) - .06), 1);
}
vec4 renk(float m, vec3 p) { return vec4(.70, .93, 1., .12); }`,

    kloroplast: BOS_KABUK + `
float kz() { return mix(.62, .10, uKes); }
vec2 harita(vec3 p) {
  float el = elipsoid(p, vec3(1.0, .63, .58)) + .012 * doku(p * 5.);
  float dis = max(el, -(el + .042)), ic = el + .082; ic = max(ic, -(ic + .036));
  float stroma = max(el + .10, p.z + .16 + .03 * doku(p * 8.)), k = p.z - kz();
  vec4 G[6] = vec4[6](vec4(-.62, -.02, 1, .13), vec4(-.27, .20, 2, .155), vec4(-.22, -.27, 1, .15), vec4(.16, .0, 2, .165), vec4(.52, .18, 1, .14), vec4(.53, -.17, 1, .14));
  float granum = 9., lamel = 9.;
  for (int i = 0; i < 6; i++) {                                         // granumlar: üst üste tilakoitler
    vec3 q = p - vec3(G[i].xy, .0); float n = clamp(round(q.y / .078), -G[i].z, G[i].z);
    granum = min(granum, silindir(q - vec3(0, n * .078, 0), G[i].w, .031, .026));
  }
  lamel = kutu(p - vec3(-.05, -.0 + .02 * sin(p.x * 6.), -.02), vec3(.62, .010, .07), .008);
  lamel = min(lamel, kutu(p - vec3(.12, .20, -.02), vec3(.42, .010, .07), .008));
  lamel = min(lamel, kutu(p - vec3(.14, -.22, -.02), vec3(.42, .010, .07), .008));
  vec2 s = yakin(vec2(max(min(dis, ic), k), 1), vec2(stroma, 2));
  float icerde = el + .10;
  return yakin(yakin(s, vec2(max(granum, icerde), 3)), vec2(max(lamel, icerde), 4));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(p.z > kz() - .006 ? vec3(.80, 1., .55) : mix(vec3(.10, .42, .05), vec3(.40, .82, .16), doku(p * 5.)), .34);
  if (m < 2.5) return vec4(mix(vec3(.16, .38, .06), vec3(.30, .55, .10), doku(p * 8.)), .7);
  if (m < 3.5) return vec4(mix(vec3(.01, .24, .05), vec3(.10, .58, .12), smoothstep(-.1, .2, p.z)), .32);
  return vec4(.12, .50, .10, .4);
}`,

    sentrozom: BOS_KABUK + `
float fici(vec3 p, float h) {                                          // dokuz tane üçlü mikrotübül
  float aci = atan(p.z, p.x), dilim = 2. * PI / 9., n = round(aci / dilim);
  p.xz *= cevir(-n * dilim); float d = 9.;
  for (int i = 0; i < 3; i++) {
    vec2 c = vec2(.285 + .030 * float(i), -.062 + .072 * float(i)); float r = length(p.xz - c);
    d = min(d, max(r - .050, -(r - .026)));
  }
  float gobek = length(vec2(length(p.xz) - .15, p.y - .11 * round(p.y / .11))) - .012;
  float kol = max(length(vec2(p.z, p.y - .11 * round(p.y / .11))) - .010, abs(p.x - .19) - .07);
  return max(min(d, min(gobek, kol)), abs(p.y) - h);
}
vec2 harita(vec3 p) {
  vec3 a = p - vec3(-.34, .20, 0); a.xy *= cevir(-.35); a.yz *= cevir(.62);
  vec3 b = p - vec3(.42, -.40, -.05); b.xy *= cevir(1.22); b.yz *= cevir(.30);
  float f1 = fici(a, .58), f2 = fici(b, .50);
  vec3 h = round(p / .27), e = p - .27 * h - .12 * (vec3(rast(h), rast(h + 4.), rast(h + 8.)) - .5);
  float bulut = max(max(length(e) - .030, length(p) - .98), .06 - min(length(a.xz) - .36, length(b.xz) - .36));
  bulut = rast(h + 2.) < .55 ? .1 : bulut;
  return yakin(yakin(vec2(f1, 1), vec2(f2, 2)), vec2(bulut * .7, 3));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(mix(vec3(.72, .24, .07), vec3(1., .48, .20), doku(p * 6.)), .32);
  if (m < 2.5) return vec4(mix(vec3(.60, .17, .05), vec3(.98, .38, .16), doku(p * 6.)), .32);
  return vec4(1., .86, .62, .4);
}`,

    /* ---------- Virüsler ---------- */

    'v-normal': IKOZ + BOS_KABUK + `
vec2 harita(vec3 p) { return yakin(vec2(kapsit(p, .55), 1), vec2(diken(p, 26., .50, .86, .030, .080), 2)); }
vec4 renk(float m, vec3 p) {
  if (m > 1.5) return vec4(length(p) > .78 ? vec3(1., .45, .60) : vec3(.80, .10, .32), .3);
  float u = enYakinNokta(normalize(p), 150.).w;
  return vec4(mix(vec3(.46, .01, .16), vec3(1., .12, .38), smoothstep(.13, .03, u)), .32);
}`,
    'v-hizli': IKOZ + BOS_KABUK + `
vec2 harita(vec3 p) {                                                   // mermi biçimli virüs
  vec3 q = p; q.xy *= cevir(-.5);
  float g = kapsul(q, vec3(-.42, 0, 0), vec3(.40, 0, 0), .36);
  g = max(g, -(q.x + .56)) - .014 * cos(q.x * 34.);
  float a = atan(q.z, q.y), n = round(a / (PI / 4.)); vec3 s = q; s.yz *= cevir(n * PI / 4.);
  float x = clamp(round(s.x / .27), -1., 1.) * .27 - .04;
  float d = birlestir(kapsul(s, vec3(x, .3, 0), vec3(x, .52, 0), .026), length(s - vec3(x, .54, 0)) - .062, .03);
  vec3 b = q - vec3(.40, 0, 0); d = min(d, b.x > 0. ? diken(b, 22., .3, .54, .026, .062) : 9.);
  return yakin(vec2(g * .9, 1), vec2(d * .9, 2));
}
vec4 renk(float m, vec3 p) {
  if (m > 1.5) return vec4(1., .80, .35, .3);
  vec3 q = p; q.xy *= cevir(-.5);
  return vec4(mix(vec3(.60, .16, .0), vec3(1., .52, .04), .5 + .5 * cos(q.x * 34.)), .32);
}`,
    'v-zarfli': IKOZ + `
float kabuk(vec3 p) { return length(p) - .74 - .015 * sin(p.x * 9.) * sin(p.y * 8.) * sin(p.z * 9.); }
vec4 kabukRenk(vec3 p) { return vec4(.50, .16, .95, .40); }
vec2 harita(vec3 p) {
  vec3 q = enYakinNokta(normalize(p), 34.).xyz;
  float d = kapsul(p, q * .72, q * .88, .024); vec3 u = p - q * .90;
  d = birlestir(d, length(u - q * dot(u, q) * .5) - .062, .03);
  return yakin(vec2(kapsit(p, .40), 1), vec2(d, 2));
}
vec4 renk(float m, vec3 p) {
  if (m > 1.5) return vec4(.86, .55, 1., .3);
  return vec4(mix(vec3(.30, .02, .66), vec3(.80, .35, 1.), smoothstep(.13, .03, enYakinNokta(normalize(p), 150.).w)), .3);
}`,
    'v-kume': IKOZ + BOS_KABUK + `
float tek(vec3 p, float b) { p /= b; return min(kapsit(p, .55), diken(p, 20., .50, .84, .036, .090)) * b; }
vec2 harita(vec3 p) {
  vec3 a = p - vec3(-.40, .36, 0), b = p - vec3(.46, .26, -.12), c = p - vec3(.0, -.42, .12);
  return yakin(yakin(vec2(tek(a, .56), 1), vec2(tek(b, .52), 2)), vec2(tek(c, .58), 3));
}
vec4 renk(float m, vec3 p) {
  vec3 q = m < 1.5 ? (p - vec3(-.40, .36, 0)) / .56 : m < 2.5 ? (p - vec3(.46, .26, -.12)) / .52 : (p - vec3(.0, -.42, .12)) / .58;
  if (length(q) > .68) return vec4(1., .62, .72, .3);
  vec3 c = m < 1.5 ? vec3(1., .16, .50) : m < 2.5 ? vec3(.92, .10, .62) : vec3(1., .26, .36);
  return vec4(mix(c * .42, c, smoothstep(.13, .03, enYakinNokta(normalize(q), 150.).w)), .32);
}`,
    'v-dev': IKOZ + BOS_KABUK + `
vec2 harita(vec3 p) {                                                   // dev virüsler gibi tüylü ve köşeli
  float u = enYakinNokta(normalize(p), 420.).w, d = birlestir(ikoz(p, .66), length(p) - .70, .03) - .016 * smoothstep(.075, .02, u);
  vec3 q = enYakinNokta(normalize(p), 190.).xyz, t = normalize(cross(q, vec3(.3, 1, .2)));
  float kil = kapsul(p, q * .62, q * .90 + t * .05, .011); kil = min(kil, length(p - q * .91 - t * .05) - .024);
  vec3 m = normalize(vec3(.25, .30, .92)); float yildiz = 9.;
  vec3 x = normalize(cross(m, vec3(0, 1, 0))), y = cross(m, x); vec2 s = vec2(dot(p, x), dot(p, y));
  float a = atan(s.y, s.x), n = round(a / (2. * PI / 5.)) * 2. * PI / 5.;
  vec3 uc = x * cos(n) + y * sin(n);
  yildiz = kapsul(p, m * .74, m * .68 + uc * .32, .055);               // "yıldız kapı"
  return yakin(yakin(vec2(d, 1), vec2(kil * .8, 2)), vec2(yildiz, 3));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(mix(vec3(.30, .0, .10), vec3(.92, .06, .26), smoothstep(.08, .02, enYakinNokta(normalize(p), 420.).w)), .32);
  if (m < 2.5) return vec4(mix(vec3(.75, .12, .30), vec3(1., .66, .70), smoothstep(.75, .9, length(p))), .4);
  return vec4(1., .62, .10, .25);
}`,

    'v-kalkanli': IKOZ + BOS_KABUK + `
vec2 harita(vec3 p) {                                                   // altıgen protein plakalarından kalkan
  vec4 h = enYakinNokta(normalize(p), 32.);
  float r = length(p), plaka = max(abs(r - .80) - .055, h.w - .25);
  plaka = birlestir(plaka, length(p - h.xyz * .87) - .07, .05);
  float ic = kapsit(p, .44);
  return yakin(vec2(plaka, 1), vec2(min(ic, diken(p, 14., .40, .70, .022, .05)), 2));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) { float u = enYakinNokta(normalize(p), 32.).w; return vec4(mix(vec3(.10, .52, .78), vec3(.55, .92, 1.), smoothstep(.2, .02, u)), .26); }
  return vec4(mix(vec3(.50, .02, .30), vec3(1., .20, .52), smoothstep(.13, .03, enYakinNokta(normalize(p), 150.).w)), .32);
}`,
    'v-kral': IKOZ + BOS_KABUK + `
vec2 harita(vec3 p) {                                                   // büyük, dikenli ve taçlı
  vec3 q = p - vec3(0, -.10, 0);
  float g = kapsit(q, .58), d = diken(q, 34., .54, .84, .03, .075);
  vec3 t = p - vec3(0, .62, 0); float a = atan(t.z, t.x), n = round(a / (2. * PI / 5.)) * 2. * PI / 5.;
  float halka = max(abs(length(t.xz) - .44) - .06, abs(t.y) - .13);
  vec3 u = t; u.xz *= cevir(-n); u -= vec3(.44, .16, 0);
  float uc = max(length(u.xz) - .09 * (1. - clamp(u.y / .42, 0., 1.)) - .014, abs(u.y - .18) - .2);
  float tas = length(u - vec3(.0, .40, 0)) - .065;
  float tac = birlestir(halka, uc, .04);
  return yakin(yakin(yakin(vec2(g, 1), vec2(d, 2)), vec2(tac, 3)), vec2(tas, 4));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(mix(vec3(.10, .0, .10), vec3(.42, .02, .30), smoothstep(.13, .03, enYakinNokta(normalize(p - vec3(0, -.1, 0)), 150.).w)), .3);
  if (m < 2.5) return vec4(length(p) > .8 ? vec3(1., .55, .10) : vec3(.62, .10, .32), .32);
  if (m < 3.5) return vec4(mix(vec3(.85, .48, .02), vec3(1., .82, .22), doku(p * 9.)), .16);
  return vec4(.20, .90, .65, .08);
}`,

    /* ---------- Hücre bölünmesi: uEvre ilerledikçe evreler değişir ----------
       Mitoz (uMayoz = 0): 0 interfaz, 1 profaz, 2 metafaz, 3 anafaz, 4 telofaz, 5 sitokinez
       Mayoz (uMayoz = 1): 0 interfaz, 1 profaz I, 2 metafaz I, 3 anafaz I, 4 telofaz I, 5 profaz II, 6 metafaz II, 7 anafaz II, 8 telofaz II
       Hücrede 2n = 4 kromozom vardır: iki uzun ve iki kısa. Kırmızılar anneden, maviler babadan gelir. */
    bolunme: `
uniform float uEvre;
uniform float uMayoz;
float ss(float a, float b) { return smoothstep(a, b, uEvre); }
const vec3 DAG[4] = vec3[4](vec3(-.18, .16, .06), vec3(.14, -.12, -.05), vec3(.10, .20, -.10), vec3(-.16, -.16, .10));
const vec3 YON[4] = vec3[4](vec3(.6, .7, .3), vec3(-.5, .3, .8), vec3(.8, -.2, .5), vec3(.2, .9, -.3));
float boy_(int i) { return i < 2 ? .42 : .27; }
float yan(int i) { return (i % 2 == 0 ? -1. : 1.) * (i < 2 ? 1. : -1.); }   // mayoz I'de homologun gideceği taraf
bool mayoz() { return uMayoz > .5; }

/** Kromozomun durumu: c sentromer, e kardeşlerin ayrıldığı yön, k kol yönü, a ayrılma, r kalınlık, g geri kalma (anafaz) */
void durum(int i, out vec3 c, out vec3 e, out vec3 k, out float a, out float r, out float g) {
  vec3 plak; float diz;
  if (!mayoz()) {
    plak = vec3(0., (float(i) - 1.5) * .3, i % 2 == 0 ? .08 : -.08);
    diz = ss(1.2, 2.);
    c = mix(DAG[i] * 1.3, plak, diz); e = vec3(1, 0, 0);
    a = mix(.1, .76, ss(2.3, 3.5));
    g = ss(2.3, 3.2) * (1. - ss(3.6, 4.2)) * .2;
    r = .078 * ss(.3, 1.1) * (1. - ss(3.8, 4.4));
  } else {
    float y = yan(i), ilk = 1. - ss(4.2, 4.6);
    vec3 cift = vec3(y * .12, i < 2 ? .3 : -.3, 0.);                 // profaz I: homologlar yan yana
    vec3 plak1 = vec3(y * .17, i < 2 ? .3 : -.3, 0.);                  // metafaz I
    vec3 kutup1 = vec3(y * .9, i < 2 ? .2 : -.2, 0.);                 // anafaz I sonu
    vec3 c1 = mix(mix(mix(DAG[i] * 1.3, cift, ss(.6, 1.3)), plak1, ss(1.5, 2.)), kutup1, ss(2.3, 3.5));
    vec3 merkez = vec3(y * 1.0, 0, 0);                                   // ikinci bölünmenin hücresi
    vec3 plak2 = merkez + vec3(i < 2 ? -.22 : .22, 0, 0);
    c = mix(c1, plak2, ss(5.2, 6.));
    e = normalize(mix(vec3(1, 0, 0), vec3(0, 1, 0), ss(4.8, 5.6)));
    a = mix(.1, .58, ss(6.3, 7.4));
    g = ss(6.3, 7.1) * (1. - ss(7.5, 8.)) * .16 + ss(2.3, 3.) * (1. - ss(3.4, 3.9)) * .1;
    r = .074 * ss(.3, 1.1) * (1. - ss(3.9, 4.5) * (1. - ss(4.9, 5.4))) * (1. - ss(7.9, 8.6));
  }
  k = normalize(mix(YON[i], vec3(0., .25, 1.), ss(1.2, 2.)));
}

/** Kromozomun bir kardeş kromatidi: sentromerden iki yana uzanan iki kol (X'in yarısı) */
float kromatit(vec3 p, vec3 cs, vec3 k, vec3 dis, float L, float r) {
  return birlestir(kapsul(p, cs, cs + k * L + dis, r), kapsul(p, cs, cs - k * L * .8 + dis * .8, r), .035);
}

/** Hücre zarı: bölünme ilerledikçe ortadan boğumlanır */
float zar(vec3 p) {
  float b1 = ss(3.5, 4.9), x = .6 + .38 * b1, r = mix(1.08, .8, b1);
  vec3 q = p; q.x = abs(q.x) - x;
  if (mayoz()) {   // ikinci bölünme: iki hücrenin her biri yukarıdan aşağı boğumlanır
    float b2 = ss(7.5, 8.7), y2 = .6 * b2, r2 = mix(.8, .58, b2);
    vec3 s = q; s.y = abs(s.y) - y2;
    float h2 = birlestir(length(q - vec3(0, y2, 0)) - r2, length(q + vec3(0, y2, 0)) - r2, mix(.6, .02, b2));
    float h1 = birlestir(length(p - vec3(x, 0, 0)) - r, length(p + vec3(x, 0, 0)) - r, mix(.9, .02, b1));
    return mix(elipsoid(p, vec3(1.25 + .22 * ss(2.4, 3.8), 1.12, 1.12)), mix(h1, h2, ss(6.8, 7.6)), ss(3.2, 4.));
  }
  float tek = elipsoid(p, vec3(1.25 + .22 * ss(2.4, 3.8), 1.12, 1.12));
  float iki = birlestir(length(p - vec3(x, 0, 0)) - r, length(p + vec3(x, 0, 0)) - r, mix(.9, .02, b1));
  return mix(tek, iki, ss(3.2, 4.));
}
float kabuk(vec3 p) { return zar(p); }
vec4 kabukRenk(vec3 p) { return vec4(1., .42, .52, .13); }

/** Çekirdek zarı: profazda parçalanıp kaybolur, telofazda yeniden oluşur. Önü açıktır, içi görünsün diye. */
float cekirdekZari(vec3 p, vec3 c, float R, float gor) {
  if (gor < .02) return 9.;
  float d = abs(length(p - c) - R) - .022, n = doku(p * 7.);
  d = max(d, (n - gor * 1.15 + .08) * .25);
  return max(d, p.z - c.z - R * .35);
}
float kromatin(vec3 p, vec3 c, float R, float gor) {
  if (gor < .02) return 9.;
  vec3 q = (p - c) * 13.;
  return max(abs(dot(sin(q), cos(q.zxy))) / 13. - .012 * gor, length(p - c) - R * .88);
}

vec2 harita(vec3 p) {
  vec2 s = vec2(9., 0.);
  // Kromozomlar
  for (int i = 0; i < 4; i++) {
    vec3 c, e, k; float a, r, g;
    durum(i, c, e, k, a, r, g);
    if (r < .004) continue;
    float L = boy_(i) * mix(1.5, 1., ss(.4, 1.2));
    for (int j = 0; j < 2; j++) {
      float sk = j == 0 ? -1. : 1.;
      vec3 cs = c + e * sk * a, dis = e * sk * .05 - e * sk * g * (mayoz() && uEvre > 5. ? 1. : 1.);
      // Mayozda krossing-over: iç kromatidin üst kolunun ucu, homoloğunun rengine döner.
      bool ic = mayoz() && uEvre > 1.25 && (sk * yan(i) < 0.);
      if (ic) {
        float alt = birlestir(kapsul(p, cs, cs + k * L * .55 + dis * .55, r), kapsul(p, cs, cs - k * L * .8 + dis * .8, r), .035);
        float uc = kapsul(p, cs + k * L * .55 + dis * .55, cs + k * L + dis, r);
        s = yakin(s, vec2(alt, float(10 + i)));
        s = yakin(s, vec2(uc, float(10 + (i ^ 1))));
      } else s = yakin(s, vec2(kromatit(p, cs, k, dis, L, r), float(10 + i)));
    }
  }
  // İğ iplikleri: kutuplardan sentromerlere
  float ig = mayoz() ? ss(1.4, 2.) * (1. - ss(3.6, 4.2)) + ss(5.2, 5.8) * (1. - ss(7.6, 8.1)) : ss(1.1, 1.8) * (1. - ss(3.9, 4.4));
  if (ig > .05) {
    float f = 9.;
    for (int i = 0; i < 4; i++) {
      vec3 c, e, k; float a, r, g;
      durum(i, c, e, k, a, r, g);
      for (int j = 0; j < 2; j++) {
        float sk = j == 0 ? -1. : 1.;
        vec3 kutup = mayoz() && uEvre > 4.8 ? vec3(yan(i) * 1.0, sk * .72, 0) : vec3(sk * (mayoz() ? 1.0 : 1.1), 0, 0);
        if (mayoz() && uEvre < 4.8) kutup.x = yan(i) * 1.05;
        vec3 cs = c + e * sk * a;
        f = min(f, kapsul(p, kutup, cs, .010 * ig));
      }
    }
    s = yakin(s, vec2(f, 2.));
  }
  // Sentrozomlar: interfazda birlikte, profazda kutuplara gider
  vec3 S[4]; int n = 2;
  float git = ss(.6, 1.6);
  if (!mayoz()) { S[0] = mix(vec3(-.08, .7, 0), vec3(-1.1, 0, 0), git); S[1] = mix(vec3(.08, .7, 0), vec3(1.1, 0, 0), git); }
  else if (uEvre < 4.8) { S[0] = mix(vec3(-.08, .7, 0), vec3(-1.05, 0, 0), git); S[1] = mix(vec3(.08, .7, 0), vec3(1.05, 0, 0), git); }
  else { float y = ss(4.8, 5.6) * .72; S[0] = vec3(-1., y, 0); S[1] = vec3(-1., -y, 0); S[2] = vec3(1., y, 0); S[3] = vec3(1., -y, 0); n = 4; }
  for (int i = 0; i < 4; i++) {
    if (i >= n) break;
    vec3 q = p - S[i];
    s = yakin(s, vec2(min(kapsul(q, vec3(-.05, 0, 0), vec3(.05, 0, 0), .028), kapsul(q, vec3(0, -.05, .02), vec3(0, .05, .02), .028)), 3.));
  }
  // Çekirdek zarı ve kromatin: interfazda bir tane; telofazda her yeni hücrede bir tane
  float g0 = 1. - ss(.5, 1.3);
  vec2 cz = vec2(min(cekirdekZari(p, vec3(0), .55, g0), 9.), 4.);
  vec2 kr = vec2(kromatin(p, vec3(0), .55, g0 * (1. - ss(.2, .8))), 5.);
  if (!mayoz()) {
    float g1 = ss(3.9, 4.7);
    vec3 q = p; q.x = abs(q.x) - (.6 + .38 * ss(3.5, 4.9));
    cz.x = min(cz.x, cekirdekZari(q + p * 0., vec3(0), .36, g1));
    kr.x = min(kr.x, kromatin(q, vec3(0), .36, g1));
  } else {
    float g1 = ss(3.9, 4.5) * (1. - ss(4.9, 5.4)), g2 = ss(7.9, 8.7);
    vec3 q = p; q.x = abs(q.x) - (.6 + .38 * ss(3.5, 4.9));
    cz.x = min(cz.x, cekirdekZari(q, vec3(0), .34, g1));
    kr.x = min(kr.x, kromatin(q, vec3(0), .34, g1));
    vec3 u = q; u.y = abs(u.y) - .6 * ss(7.5, 8.7);
    cz.x = min(cz.x, cekirdekZari(u, vec3(0), .26, g2));
    kr.x = min(kr.x, kromatin(u, vec3(0), .26, g2));
  }
  return yakin(yakin(s, cz), kr);
}
vec4 renk(float m, vec3 p) {
  if (m > 9.5) { bool anne = mod(m - 10., 2.) < .5; return vec4(anne ? vec3(1., .10, .16) : vec3(.08, .38, 1.), .28); }
  if (m < 2.5) return vec4(1., .93, .62, .2);
  if (m < 3.5) return vec4(1., .55, .18, .3);
  if (m < 4.5) return vec4(.55, .34, 1., .35);
  return vec4(.86, .60, 1., .4);
}`,

    /* ---------- Hücre çeşitleri: yapı göreve uyar ---------- */

    // Alyuvar: çekirdeksiz, iki yüzü çukur disk. Üç tane, biri önde.
    'h-alyuvar': BOS_KABUK + `
float disk(vec3 p) {
  float r = length(p.xz);
  float tor = length(vec2(r - .58, p.y)) - .29;
  float orta = max(abs(p.y) - .10, r - .66);
  return birlestir(tor, orta, .28);
}
vec2 harita(vec3 p) {
  vec3 a = p; a.yz *= cevir(1.05); a.xy *= cevir(.25);
  vec3 b = p - vec3(.95, .62, -.75); b.yz *= cevir(.9); b.xy *= cevir(-.4);
  vec3 c = p - vec3(-1.0, -.55, -.6); c.yz *= cevir(1.4); c.xz *= cevir(.7);
  return vec2(min(disk(a), min(disk(b / .8) * .8, disk(c / .85) * .85)), 1);
}
vec4 renk(float m, vec3 p) { return vec4(mix(vec3(.55, .02, .04), vec3(.95, .16, .14), .5 + .5 * doku(p * 4.)), .42); }`,

    // Bakteri: çekirdeksiz prokaryot. DNA sitoplazmada, ribozomlar, plazmit ve kamçı.
    'h-bakteri': `
vec3 yer_(vec3 p) { vec3 q = p + vec3(.35, 0, 0); q.xy *= cevir(-.25); return q; }
float govde_(vec3 q) { return kapsul(q, vec3(-.62, 0, 0), vec3(.62, 0, 0), .44); }
float kabuk(vec3 p) { vec3 q = yer_(p); return govde_(q) - .01 * doku(q * 9.); }
vec4 kabukRenk(vec3 p) { return vec4(mix(vec3(.10, .55, .30), vec3(.40, .90, .55), smoothstep(-.4, .4, p.y)), .30); }
vec2 harita(vec3 p) {
  vec3 q = yer_(p);
  vec3 g = q * 9. + 1.3 * sin(q.yzx * 3.);
  float dna = max(abs(dot(sin(g), cos(g.zxy))) / 9. - .010, elipsoid(q, vec3(.46, .2, .2)));
  vec3 h = q / .14, no = round(h), e = h - no - .3 * (vec3(rast(no), rast(no + 3.), rast(no + 7.)) - .5);
  float rib = max((length(e) - .2) * .14, govde_(q) + .1);
  rib = rast(no + 11.) < .5 ? 9. : rib;
  vec3 c = q - vec3(.38, .16, .1); c.yz *= cevir(.7);
  float plazmit = length(vec2(length(c.xy) - .1, c.z)) - .018;
  float x = clamp(q.x, .95, 2.1), k = 9.;
  float kamci = length(q - vec3(x, .1 * sin(k * x), .1 * cos(k * x))) - .028;
  kamci = birlestir(kamci, kapsul(q, vec3(.88, 0, 0), vec3(1.0, .1 * sin(k), .1 * cos(k)), .03), .05) * .6;
  return yakin(yakin(yakin(vec2(dna * .8, 1), vec2(rib, 2)), vec2(plazmit, 3)), vec2(kamci, 4));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(.88, .58, 1., .4);
  if (m < 2.5) return vec4(.25, .55, 1., .3);
  if (m < 3.5) return vec4(1., .78, .2, .25);
  return vec4(.85, .95, .80, .4);
}`,

    // Sinir hücresi: gövde, dallanan dendritler, miyelinli uzun akson. Gövdede bol mitokondri ve granüllü ER.
    'h-noron': `
const vec3 GOVDE = vec3(-.62, .12, 0);
float dal(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(r1, r2, h);
}
float aksonX(float x) { return .12 - .3 * smoothstep(-.3, 1.5, x); }
float kabuk(vec3 p) {
  float d = elipsoid(p - GOVDE, vec3(.40, .34, .30)) + .02 * doku(p * 6.);
  for (int i = 0; i < 6; i++) {
    float a = 1.4 + float(i) * .62, b = .3 * sin(float(i) * 2.1);
    vec3 u = normalize(vec3(cos(a), sin(a), b)), uc = GOVDE + u * .85;
    vec3 v = normalize(u + vec3(.3 * sin(float(i) * 3.), .35, .25 * cos(float(i))));
    d = birlestir(d, dal(p, GOVDE + u * .25, uc, .075, .035), .08);
    d = birlestir(d, dal(p, uc, uc + v * .35, .035, .018), .04);
    d = birlestir(d, dal(p, uc, uc + normalize(u - v * .5) * .3, .035, .018), .04);
  }
  float x = clamp(p.x, -.3, 1.55);
  float akson = length(p - vec3(x, aksonX(x), 0)) - .045;
  d = birlestir(d, akson, .1);
  vec3 s = vec3(1.55, aksonX(1.55), 0);
  for (int i = 0; i < 3; i++) {
    float a = -.8 + float(i) * .8; vec3 u = normalize(vec3(.8, sin(a), cos(a) * .6));
    d = min(d, birlestir(dal(p, s, s + u * .28, .03, .02), length(p - s - u * .3) - .055, .04));
  }
  return d;
}
vec4 kabukRenk(vec3 p) { return vec4(mix(vec3(.55, .25, .85), vec3(.95, .55, 1.), smoothstep(-.5, .6, p.y)), .42); }
vec2 harita(vec3 p) {
  float cek = length(p - GOVDE - vec3(.02, .02, .02)) - .15, cik = length(p - GOVDE - vec3(.06, .06, .1)) - .05;
  vec3 h = (p - GOVDE) / .11, no = round(h), e = h - no;
  float mito = (kapsul(e, vec3(-.25, 0, 0), vec3(.25, 0, 0), .16)) * .11;
  mito = max(mito, elipsoid(p - GOVDE, vec3(.30, .25, .22))); mito = max(mito, .2 - length(p - GOVDE) + .0);
  mito = rast(no) < .55 ? 9. : mito;
  float x = clamp(p.x, -.2, 1.5), n = floor((x + .2) / .25), m = -.2 + (n + .5) * .25;
  float miyelin = 9.;
  if (p.x > -.15 && p.x < 1.48) { vec3 c = vec3(m, aksonX(m), 0); vec3 d = p - c; miyelin = kapsul(d, vec3(-.085, 0, 0), vec3(.085, 0, 0), .085); }
  return yakin(yakin(yakin(vec2(cek, 1), vec2(cik, 2)), vec2(mito, 3)), vec2(miyelin, 4));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(.45, .25, .95, .35);
  if (m < 2.5) return vec4(.90, .30, .75, .4);
  if (m < 3.5) return vec4(1., .45, .12, .35);
  return vec4(.95, .92, 1., .35);
}`,

    // Kas hücresi (iskelet kası lifi): çok çekirdekli; içi çizgili protein iplikleriyle (miyofibril) dolu.
    'h-kas': BOS_KABUK + `
float kz() { return mix(.7, .0, uKes); }
vec2 harita(vec3 p) {
  vec3 q = p; q.xy *= cevir(.18);
  float silindir_ = max(length(q.yz) - .52, abs(q.x) - 1.05);
  float kes = min(q.z - kz(), q.x + .35);                      // önden ve sağ yarıdan açılan bölge
  float zar = max(max(silindir_, -(silindir_ + .035)), kes);
  // Miyofibriller: altıgen düzende dizilmiş ince silindirler
  vec2 k = vec2(.17, .147), a = q.yz - k * round(q.yz / k), b = q.yz - k * (round(q.yz / k - .5) + .5);
  float fib = max(min(length(a), length(b)) - .066, max(length(q.yz) - .47, abs(q.x) - 1.0));
  // Çekirdekler: zarın hemen altında, lif boyunca
  float cek = 9.;
  for (int i = 0; i < 4; i++) { float x = -.85 + float(i) * .55, a2 = float(i) * 2.3; cek = min(cek, elipsoid(q - vec3(x, .46 * cos(a2), .46 * sin(a2)), vec3(.17, .06, .06))); }
  // Mitokondriler: iplikler arasında
  vec3 h = q / vec3(.16, .17, .147), no = round(h), e = q - no * vec3(.16, .17, .147) - vec3(0, .085, .073);
  float mito = rast(no) < .7 ? 9. : max(max(kapsul(e, vec3(-.04, 0, 0), vec3(.04, 0, 0), .026), length(q.yz) - .44), abs(q.x) - .95);
  return yakin(yakin(yakin(vec2(zar, 1), vec2(max(fib, kes), 2)), vec2(max(cek, kes), 3)), vec2(max(mito, kes), 4));
}
vec4 renk(float m, vec3 p) {
  vec3 q = p; q.xy *= cevir(.18);
  if (m < 1.5) return vec4(mix(vec3(.62, .10, .14), vec3(.92, .38, .36), .5 + .5 * sin(q.x * 39.)), .4);
  if (m < 2.5) {   // çizgiler: koyu (A) ve açık (I) bantlar, ince Z çizgileri
    float b = fract(q.x / .16 + .5), z = smoothstep(.03, .0, abs(b - .5));
    vec3 c = mix(vec3(1., .62, .58), vec3(.62, .10, .14), 1. - step(.3, abs(b - .5)));
    return vec4(mix(c, vec3(.25, .02, .05), z), .35);
  }
  if (m < 3.5) return vec4(.45, .25, .95, .35);
  return vec4(1., .45, .12, .35);
}`,

    // Akyuvar: şekil değiştirip bakteriyi yutar; içinde bol lizozom ve parçalı çekirdek var.
    'h-akyuvar': `
float kabuk(vec3 p) {
  float d = length(p * vec3(1., 1.05, 1.1)) - .78 + .07 * doku(p * 3.) - .03 * sin(p.x * 7.) * sin(p.y * 6.);
  d = birlestir(d, kapsul(p, vec3(.4, .45, .1), vec3(1.05, .62, .15), .14), .25);
  d = birlestir(d, kapsul(p, vec3(.45, .05, .1), vec3(1.15, .1, .1), .13), .25);
  return d * .9;
}
vec4 kabukRenk(vec3 p) { return vec4(mix(vec3(.62, .55, .85), vec3(.95, .9, 1.), smoothstep(-.6, .6, p.y)), .36); }
vec2 harita(vec3 p) {
  float cek = birlestir(birlestir(length(p - vec3(-.25, .18, -.05)) - .19, length(p - vec3(-.1, -.1, -.1)) - .17, .08), length(p - vec3(-.38, -.15, 0)) - .16, .08);
  vec3 h = p / .2, no = round(h), e = h - no - .35 * (vec3(rast(no), rast(no + 5.), rast(no + 9.)) - .5);
  float liz = max((length(e) - .3) * .2, length(p) - .62);
  liz = rast(no + 2.) < .4 ? 9. : max(liz, .26 - length(p - vec3(-.25, 0, -.05)));
  float bakteri = kapsul(p, vec3(.95, .38, .12), vec3(1.25, .30, .12), .12);   // yutulmakta olan bakteri
  float yutulan = kapsul(p, vec3(.15, -.35, .2), vec3(.32, -.42, .22), .09);    // içeride sindirilen bakteri
  float koful = abs(length(p - vec3(.24, -.39, .21)) - .2) - .012;
  return yakin(yakin(yakin(vec2(cek, 1), vec2(liz, 2)), vec2(min(bakteri, yutulan), 3)), vec2(koful, 4));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(.42, .22, .92, .35);
  if (m < 2.5) return vec4(.05, .80, .65, .25);
  if (m < 3.5) return vec4(.30, .75, .25, .4);
  return vec4(.75, .85, 1., .2);
}`,

    // Yaprak (palizat) hücresi: uzun, çeperli; içi kloroplastla dolu, ortada büyük koful.
    'h-yaprak': BOS_KABUK + `
float kz() { return mix(.8, .0, uKes); }
float kutu_(vec3 p, float i) { return kutu(p, vec3(.52 - i, 1.08 - i, .46 - i), .22 - i * .5); }
vec2 harita(vec3 p) {
  vec3 q = p; q.xy *= cevir(-.12);
  float g = kutu_(q, 0.);
  float ceper = max(max(g, -(g + .085)), q.z - kz());
  float zar = max(max(g + .1, -(g + .125)), q.z - kz() - .01);
  float koful = kutu_(q - vec3(.02, 0, -.10), .23) + .02 * doku(q * 4.);
  koful = max(koful, q.z - kz() + .03);
  // Kloroplastlar duvarlar boyunca dizilir
  float klo = 9.;
  vec3 h = q; float n = clamp(round(h.y / .2), -4., 4.); h.y -= n * .2;
  for (int i = 0; i < 3; i++) {
    vec3 c = i == 0 ? vec3(-.33, 0, -.05) : i == 1 ? vec3(.33, 0, -.05) : vec3(0, 0, -.30);
    float sx = i == 2 ? .13 : .055, sz = i == 2 ? .055 : .13;
    for (int j = -1; j <= 1; j++) {
      vec3 d = h - c - (i == 2 ? vec3(float(j) * .2, 0, 0) : vec3(0, 0, float(j) * .17 + .05));
      if (i < 2 && j == 1 && q.z > kz() - .1) continue;
      klo = min(klo, elipsoid(d, vec3(sx, .085, sz)));
    }
  }
  klo = max(klo, q.z - kz() + .02);
  float cek = elipsoid(q - vec3(.28, .62, -.1), vec3(.1, .12, .1));
  vec2 s = yakin(vec2(ceper, 1), vec2(zar, 2));
  return yakin(yakin(yakin(s, vec2(koful, 3)), vec2(klo, 4)), vec2(cek, 5));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(p.z > kz() - .01 ? vec3(.75, 1., .45) : mix(vec3(.30, .62, .12), vec3(.55, .85, .25), doku(p * 5.)), .5);
  if (m < 2.5) return vec4(.85, 1., .7, .4);
  if (m < 3.5) return vec4(.30, .62, .95, .1);
  if (m < 4.5) return vec4(mix(vec3(.08, .45, .10), vec3(.30, .78, .20), doku(p * 9.)), .3);
  return vec4(.45, .25, .95, .35);
}`,

    /* ---------- Sito'nun gövdesi (yüzü cizimler.js'te eklenir) ---------- */

    'sito-govde': `
float kabuk(vec3 p) {
  vec3 q = p; q.x += .04 * sin(q.y * 3.);
  float d = elipsoid(q - vec3(0, .02, 0), vec3(.80, .86, .70));
  d = birlestir(d, kapsul(p, vec3(-.74, -.18, .1), vec3(-.92, -.02, .22), .10), .16);
  d = birlestir(d, kapsul(p, vec3(.74, -.12, .1), vec3(.93, .10, .22), .10), .16);
  return birlestir(d, min(length(p - vec3(-.30, -.84, .1)) - .13, length(p - vec3(.30, -.84, .1)) - .13), .14) * .9;
}
vec4 kabukRenk(vec3 p) { return vec4(mix(vec3(.0, .50, .46), vec3(.10, 1., .72), smoothstep(-.9, .7, p.y)), .74); }
vec2 harita(vec3 p) {
  float c = length(p - vec3(.36, -.40, .18)) - .20, m = kapsul(p, vec3(-.46, -.50, .2), vec3(-.30, -.58, .25), .085);
  float b = min(length(p - vec3(-.46, .42, .2)) - .06, length(p - vec3(.10, -.62, .3)) - .045);
  return yakin(yakin(vec2(c, 1), vec2(m, 2)), vec2(b, 3));
}
vec4 renk(float m, vec3 p) { return m < 1.5 ? vec4(.46, .22, 1., .3) : m < 2.5 ? vec4(1., .38, .12, .3) : vec4(.8, 1., .95, .2); }`,

    'arka-hucre': `
float kabuk(vec3 p) { return (length(p * vec3(1., 1.08, 1.)) - .86 - .05 * sin(p.x * 3.) * sin(p.y * 3. + 1.)) * .9; }
vec4 kabukRenk(vec3 p) { return vec4(mix(vec3(.0, .30, .34), vec3(.04, .62, .62), smoothstep(-.8, .8, p.y)), .42); }
vec2 harita(vec3 p) { return vec2(length(p - vec3(.14, -.08, 0)) - .30 - .03 * doku(p * 6.), 1); }
vec4 renk(float m, vec3 p) { return vec4(.16, .12, .52, .6); }`,

    /* ---------- Hücre gövdeleri: önden kesilmiş, içi çukur ---------- */

    'hucre-hayvan': BOS_KABUK + `
uniform vec2 uBoy;                                                      // yarı genişlik ve yükseklik
float govde(vec3 p) {
  float a = atan(p.y, p.x), e = 1. + .022 * sin(a * 3. + .6) + .014 * sin(a * 5. + 2.);
  return elipsoid(p, vec3(uBoy * e, min(uBoy.x, uBoy.y) * .72)) + .010 * doku(p * 3.);
}
vec2 harita(vec3 p) {
  float g = govde(p), zar = max(max(g, -(g + .105)), p.z);
  float a = atan(p.y, p.x), cevre = floor(PI * (uBoy.x + uBoy.y) / .088), n = round(a / (2. * PI) * cevre) / cevre * 2. * PI;
  float yay = (a - n) * length(p.xy), top1 = length(vec3(yay, g + .018, p.z)) - .041, top2 = length(vec3(yay, g + .088, p.z)) - .041;
  float ic = max(g + .10, p.z + .10);                                   // sitoplazma çukuru
  vec3 q = p * vec3(1.5, 1.5, 1.5); float lif = abs(gurultu(q * 1.6 + 4.) - .5);
  float cukur = -(g + .105) ;
  float yuzey = max(cukur - .05 * doku(p * 3.5) - .026 * smoothstep(.07, .0, lif), p.z + .02);
  vec2 s = yakin(vec2(zar, 1), vec2(min(top1, top2), 2));
  return yakin(s, vec2(max(yuzey, g + .02) * .8, 3));
}
vec4 renk(float m, vec3 p) {
  if (m < 1.5) return vec4(p.z > -.02 ? vec3(.98, .62, .46) : mix(vec3(.72, .16, .18), vec3(1., .38, .32), doku(p * 4.)), .4);
  if (m < 2.5) return vec4(1., .46, .38, .28);
  vec3 q = p * 1.5; float lif = smoothstep(.07, .0, abs(gurultu(q * 1.6 + 4.) - .5)), r = length(p.xy / uBoy);
  vec3 c = mix(vec3(.135, .020, .050), vec3(.050, .008, .035), smoothstep(.1, 1., r));
  c = mix(c, vec3(.30, .055, .085), lif * .55) + vec3(.030, .006, .008) * doku(p * 6.);
  return vec4(c, .96);
}`,
    'hucre-bitki': BOS_KABUK + `
uniform vec2 uBoy;
float govde(vec3 p, float i) { return kutu(p, vec3(uBoy - i, 1.05 - i), .42 - i * .6); }
vec2 harita(vec3 p) {
  float g = govde(p, 0.) + .010 * doku(p * 3.) + .006 * sin(p.x * 26. + 5. * doku(p * 2.)) * step(p.z, -.02);
  float ceper = max(max(g, -(g + .155)), p.z), zarG = g + .185;
  float zar = max(max(zarG, -(zarG + .055)), p.z + .025);
  float lif = abs(gurultu(p * 2.4 + 9.) - .5);
  float yuzey = max(max(-(g + .235) - .05 * doku(p * 3.5) - .028 * smoothstep(.06, .0, lif), p.z + .03), g + .02);
  return yakin(yakin(vec2(ceper, 1), vec2(zar, 2)), vec2(yuzey, 3));
}
vec4 renk(float m, vec3 p) {
  float g = govde(p, 0.);
  if (m < 1.5) {                                                        // çeperin üst üste selüloz katmanları
    float kat = .5 + .5 * sin(g * 130. + 1.5 * doku(p * 7.));
    vec3 c = mix(vec3(.22, .46, .07), vec3(.62, .86, .26), p.z > -.02 ? .30 + .6 * kat : doku(p * 5.));
    return vec4(c, .55);
  }
  if (m < 2.5) return vec4(.90, 1., .66, .3);
  float lif = smoothstep(.07, .0, abs(gurultu(p * 2.4 + 9.) - .5)), r = length(p.xy / uBoy);
  vec3 c = mix(vec3(.016, .100, .052), vec3(.004, .042, .030), smoothstep(.1, 1.1, r));
  return vec4(mix(c, vec3(.05, .21, .10), lif * .50) + vec3(.005, .022, .010) * doku(p * 6.), .96);
}`
  };

  // Sito'nun renk seçenekleri: aynı gövde, farklı renk
  const SITO_RENK = { deniz: ['.0, .22, .72', '.22, .70, 1.'], mor: ['.30, .04, .66', '.82, .48, 1.'], mercan: ['.78, .16, .06', '1., .62, .34'],
    pembe: ['.74, .08, .40', '1., .56, .82'], altin: ['.66, .40, .0', '1., .86, .30'] };
  Object.entries(SITO_RENK).forEach(([ad, [a, b]]) => {
    MODEL['sito-' + ad] = MODEL['sito-govde'].replace('mix(vec3(.0, .50, .46), vec3(.10, 1., .72)', `mix(vec3(${a}), vec3(${b})`);
  });

  const ANA = `
/* ---------- Işık ---------- */
vec3 yuzeyYonu(vec3 p) {
  vec2 e = vec2(.0012, -.0012);
  return normalize(e.xyy * harita(p + e.xyy).x + e.yyx * harita(p + e.yyx).x + e.yxy * harita(p + e.yxy).x + e.xxx * harita(p + e.xxx).x);
}
vec3 kabukYonu(vec3 p) {
  vec2 e = vec2(.002, -.002);
  return normalize(e.xyy * kabuk(p + e.xyy) + e.yyx * kabuk(p + e.yyx) + e.yxy * kabuk(p + e.yxy) + e.xxx * kabuk(p + e.xxx));
}
float golge(vec3 p, vec3 l) {
  float s = 1., t = .03;
  for (int i = 0; i < 18; i++) { float h = harita(p + l * t).x; s = min(s, 9. * h / t); t += clamp(h, .025, .16); if (s < .01 || t > 1.8) break; }
  return clamp(s, 0., 1.);
}
float kuytu(vec3 p, vec3 n) {   // köşe ve çukurlar daha karanlıktır
  float t = 0., k = 1.;
  for (int i = 1; i <= 5; i++) { float h = .035 * float(i); t += (h - harita(p + n * h).x) * k; k *= .78; }
  return clamp(1. - 2.1 * t, 0., 1.);
}
/** Parlak yüzeylerde görünen stüdyo ışıkları: büyük bir pencere, yandan camgöbeği, alttan sıcak ışık. */
vec3 cevre(vec3 d) {
  vec3 c = mix(vec3(.05, .06, .09), vec3(.30, .42, .52), smoothstep(-.5, .9, d.y));
  c += vec3(1.9, 1.85, 1.7) * smoothstep(.80, .93, dot(d, normalize(vec3(-.5, .75, .55))));
  c += vec3(.25, .75, .85) * smoothstep(.55, .95, dot(d, normalize(vec3(.95, .05, .1))));
  return c + vec3(.55, .22, .20) * smoothstep(.4, 1., dot(d, normalize(vec3(-.3, -.9, .2))));
}
vec3 isikla(vec3 p, vec3 n, vec3 v, vec4 m, mat3 D) {
  vec3 L = normalize(vec3(-.48, .78, .62)) * D, n2 = D * n;
  float nl = dot(n, L), kt = kuytu(p, n), gl = nl > -.1 ? golge(p + n * .012, L) : 0., nv = clamp(dot(n, v), 0., 1.);
  float ic = clamp(.5 + harita(p + L * .16).x / .32, 0., 1.);          // ışık ince yerlerin içinden geçer
  vec3 c = m.rgb * (1.75 * vec3(1., .95, .86) * clamp(nl * .85 + .15, 0., 1.) * mix(.16, 1., gl));
  c += m.rgb * kt * (mix(vec3(.16, .10, .20), vec3(.34, .48, .58), .5 + .5 * n2.y) * 1.05);
  c += m.rgb * m.rgb * ic * kt * .42;
  c += m.rgb * vec3(.30, .85, .95) * pow(clamp(dot(n2, normalize(vec3(.85, .1, -.15))), 0., 1.), 2.) * kt * .8;
  float fr = .04 + .96 * pow(1. - nv, 5.); vec3 y = D * reflect(-v, n);
  c += cevre(y) * mix(fr, .04, m.w) * (1. - m.w) * kt * 1.15;
  vec3 h = normalize(L + v); float us = mix(160., 12., m.w);
  c += vec3(1., .97, .9) * pow(clamp(dot(n, h), 0., 1.), us) * (1. - m.w) * .75 * gl;
  return c + mix(m.rgb, vec3(.7, .95, 1.), .5) * pow(1. - nv, 3.) * .34 * kt;
}
/** Film benzeri ton eğrisi; ardından renkler biraz doyurulur. */
vec3 ton(vec3 x) {
  x *= .74; x = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); x = pow(x, vec3(1. / 2.2));
  return clamp(mix(vec3(dot(x, vec3(.3, .55, .15))), x, 1.32), 0., 1.);
}

void main() {
  vec2 uv = (2. * gl_FragCoord.xy - uBoyut) / uBoyut.y * uOlcek;
  const float UZAK = 6.;
  vec3 ro = vec3(0, 0, UZAK) * uDon + uHedef, rd = normalize(vec3(uv, -UZAK)) * uDon;
  float m = uMenzil + length(uHedef), bas = max(.05, UZAK - m), t = bas, son = UZAK + m; vec2 h; bool degdi = false;
  for (int i = 0; i < 260; i++) {
    if (i >= uAdim) break;
    h = harita(ro + rd * t);
    if (h.x < .0011) { degdi = true; break; }
    t += h.x * .86; if (t > son) break;
  }
  if (!degdi && t < son && h.x < .012) degdi = true;
  vec4 c = vec4(0);
  if (degdi) { vec3 p = ro + rd * t, n = yuzeyYonu(p); c = vec4(isikla(p, n, -rd, renk(h.y, p), uDon), 1.); }
  // Saydam dış zar: ön yüzey, katı cisimlerin üstüne eklenir
  float tk = bas, dk; bool kd = false;
  for (int i = 0; i < 90; i++) { dk = kabuk(ro + rd * tk); if (dk < .0015) { kd = true; break; } tk += dk * .9; if (tk > son) break; }
  if (kd && tk < (degdi ? t : son)) {
    vec3 p = ro + rd * tk, n = kabukYonu(p), v = -rd, n2 = uDon * n; vec4 k = kabukRenk(p);
    float nv = clamp(dot(n, v), 0., 1.), kenar = pow(1. - nv, 2.2);
    vec3 L = normalize(vec3(-.48, .78, .62)) * uDon;
    vec3 govdeRengi = k.rgb * (.55 + .75 * clamp(dot(n, L) * .6 + .4, 0., 1.)) + k.rgb * k.rgb * .7 * pow(clamp(dot(n, -L) * .5 + .5, 0., 1.), 2.);
    govdeRengi += mix(k.rgb, vec3(1), .45) * kenar * .9;
    float a = clamp(k.a + kenar * .75, 0., .97);
    vec3 parla = cevre(uDon * reflect(rd, n)) * mix(vec3(1), k.rgb, .6) * (.04 + .45 * pow(1. - nv, 3.)) + vec3(1.) * pow(clamp(dot(n, normalize(L + v)), 0., 1.), 170.) * 1.3;
    parla += vec3(.9, 1., 1.) * smoothstep(.86, .93, dot(uDon * reflect(rd, n), normalize(vec3(-.5, .75, .55)))) * .42;
    float pa = clamp(max(parla.r, max(parla.g, parla.b)), 0., 1.);
    c = vec4(govdeRengi * a + c.rgb * mix(vec3(1), k.rgb * 1.5, .35) * (1. - a) + parla, 1. - (1. - a) * (1. - c.a) * (1. - pa));
    c.rgb /= max(c.a, .001);
  }
  cikti = vec4(ton(c.rgb) * c.a, c.a);
}`;

  const KOSE = '#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }';

  /** Derece cinsinden x ve y dönüşlerinden dönüş matrisi (sütun sırasıyla) üretir. */
  function donus(x, y) {
    const a = x * Math.PI / 180, b = y * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return [cb, sa * sb, -ca * sb, 0, ca, sa, sb, -sa * cb, ca * cb];
  }

  /** Verilen tuvale model çizebilen bir çizici hazırlar. Tarayıcı WebGL 2 desteklemiyorsa null döner. */
  function cizici(tuval) {
    const gl = tuval.getContext('webgl2', { antialias: false, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    const programlar = {};
    function derle(tur, metin) {
      const s = gl.createShader(tur);
      gl.shaderSource(s, metin); gl.compileShader(s);
      return s;
    }
    const bekleyen = {}, paralel = gl.getExtension('KHR_parallel_shader_compile');
    /** Derlemeyi başlatır ama sonucunu sormaz; sormak sayfayı derleme bitene kadar dondurur. */
    function baslat(ad) {
      if (bekleyen[ad]) return bekleyen[ad];
      const p = gl.createProgram(), parcalar = [derle(gl.VERTEX_SHADER, KOSE), derle(gl.FRAGMENT_SHADER, ORTAK + MODEL[ad] + ANA)];
      parcalar.forEach(s => gl.attachShader(p, s));
      gl.linkProgram(p);
      return bekleyen[ad] = { p, parcalar };
    }
    /** Model çizime hazır olunca çözülür. */
    async function hazirla(ad) {
      const { p } = baslat(ad);
      while (paralel && !gl.getProgramParameter(p, paralel.COMPLETION_STATUS_KHR) && !gl.isContextLost()) await new Promise(r => setTimeout(r, 25));
      program(ad);
    }
    function program(ad) {
      if (programlar[ad]) return programlar[ad];
      const { p, parcalar } = baslat(ad);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(parcalar.map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p) || 'WebGL');
      const yer = Object.fromEntries(['uBoyut', 'uDon', 'uOlcek', 'uKes', 'uZaman', 'uAdim', 'uBoy', 'uHedef', 'uMenzil', 'uEvre', 'uMayoz'].map(u => [u, gl.getUniformLocation(p, u)]));
      return programlar[ad] = { p, yer };
    }
    /** bolge: [x, y, g, yuk] verilirse yalnızca o parça çizilir (büyük resimler parça parça üretilir) */
    function ciz(ad, { don = donus(0, 0), kes = 1, olcek = 1.1, adim = 110, zaman = 0, boy = [1, 1], bolge = null, hedef = [0, 0, 0], menzil = 2.1, evre = 0, mayoz = 0 }) {
      const { p, yer } = program(ad);
      gl.viewport(0, 0, tuval.width, tuval.height);
      gl.useProgram(p);
      gl.uniform2f(yer.uBoyut, tuval.width, tuval.height);
      gl.uniformMatrix3fv(yer.uDon, false, don);
      gl.uniform1f(yer.uOlcek, olcek); gl.uniform1f(yer.uKes, kes); gl.uniform1f(yer.uZaman, zaman); gl.uniform1i(yer.uAdim, adim);
      if (yer.uBoy) gl.uniform2f(yer.uBoy, ...boy);
      gl.uniform3f(yer.uHedef, ...hedef); gl.uniform1f(yer.uMenzil, menzil);
      if (yer.uEvre) { gl.uniform1f(yer.uEvre, evre); gl.uniform1f(yer.uMayoz, mayoz); }
      if (bolge) { gl.enable(gl.SCISSOR_TEST); gl.scissor(...bolge); } else gl.disable(gl.SCISSOR_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const nokta = new Uint8Array(4);
    /** Ekran kartının çizimi bitirmesini bekler (hız ölçümü için). */
    const bekle = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, nokta);
    return { ciz, hazirla, bekle, bitir: () => gl.finish(), birak: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
  }

  /**
   * Birden çok modeli tek sahnede birleştirir (3B hücre yolculuğu).
   * govde: { model, boy }, parcalar: [{ model, yer: [x, y, z], olcek, don: [x, y], kes }]
   * Her modelin işlev adlarının sonuna bir ek konur; böylece aynı adlı işlevler birbirine karışmaz.
   * Uzaktaki organellerin ayrıntısı hesaplanmaz, yalnızca onları saran kürenin uzaklığı kullanılır; bu, sahneyi hızlandırır.
   */
  function sahneKur(ad, govde, parcalar) {
    const ekle = (metin, ek, sabit) => {
      const adlar = [...metin.matchAll(/^(?:float|vec2|vec3|vec4|mat2|mat3|bool)\s+(\w+)\s*\(/gm), ...metin.matchAll(/^const\s+\w+\s+(\w+)\s*=/gm)].map(m => m[1]);
      let t = metin.replace(/^uniform .*$/gm, '');
      Object.entries(sabit).forEach(([k, v]) => { t = t.replace(new RegExp(`\\b${k}\\b`, 'g'), v); });
      [...new Set(adlar)].forEach(a => { t = t.replace(new RegExp(`\\b${a}\\b`, 'g'), `${a}_${ek}`); });
      return t;
    };
    const kabuklu = p => !MODEL[p.model].includes('float kabuk(vec3 p) { return 9.; }');
    const sayi = x => Number(x).toFixed(4);
    const P = parcalar.map((p, i) => {
      const m = donus(...p.don);
      return { ...p, i, ek: 'P' + i, mat: `mat3(${m.map(sayi).join(', ')})`, c: `vec3(${p.yer.map(sayi).join(', ')})`, s: sayi(p.olcek) };
    });
    const yerel = p => `((p - ${p.c}) * ${p.mat} / ${p.s})`;
    let t = ekle(MODEL[govde.model], 'G', { uKes: '1.', uBoy: `vec2(${govde.boy.map(sayi).join(', ')})` });
    P.forEach(p => { t += ekle(MODEL[p.model], p.ek, { uKes: `(${sayi(p.kes)})` }); });
    t += `
vec2 harita(vec3 p) {
  vec2 r = harita_G(p); vec3 q; float b; vec2 h;
${P.map(p => `  q = ${yerel(p)}; b = (length(q) - 1.15) * ${p.s};
  if (b < r.x) { h = b > .3 ? vec2(b, ${p.i + 1}0.) : harita_${p.ek}(q) * vec2(${p.s}, 1.) + vec2(0., ${p.i + 1}0.); if (h.x < r.x) r = h; }`).join('\n')}
  return r;
}
vec4 renk(float m, vec3 p) {
  float k = floor(m / 10. + .001), y = m - k * 10.;
  if (k < .5) return renk_G(y, p);
${P.map(p => `  if (k < ${p.i + 1}.5) return renk_${p.ek}(y, ${yerel(p)});`).join('\n')}
  return vec4(1);
}
float kabuk(vec3 p) {
  float d = 9.;
${P.filter(kabuklu).map(p => `  d = min(d, kabuk_${p.ek}(${yerel(p)}) * ${p.s});`).join('\n')}
  return d;
}
vec4 kabukRenk(vec3 p) {
  float en = 9., d; vec4 c = vec4(0);
${P.filter(kabuklu).map(p => `  d = abs(kabuk_${p.ek}(${yerel(p)}) * ${p.s}); if (d < en) { en = d; c = kabukRenk_${p.ek}(${yerel(p)}); }`).join('\n')}
  return c;
}
`;
    MODEL[ad] = t;
  }

  return { cizici, donus, sahneKur, modeller: Object.keys(MODEL) };
})();
