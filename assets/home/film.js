/* Expiry, главная страница со скролл-анимацией. Без библиотек: одна функция render(T) ставит
   все предметы по времени T, а время T задаёт прокрутка. 1 единица = примерно один экран. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const io = t => t * t * (3 - 2 * t)                       // плавный вход и выход
const out = t => 1 - (1 - t) ** 3
const back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2  // лёгкий перелёт
const seg = (T, a, b, e = io) => e(clamp((T - a) / (b - a)))
// значение по ключевым кадрам [[время, значение], …]
const kf = (T, k, e = io) => {
  if (T <= k[0][0]) return k[0][1]
  for (let i = 1; i < k.length; i++) if (T <= k[i][0]) return mix(k[i - 1][1], k[i][1], e((T - k[i - 1][0]) / (k[i][0] - k[i - 1][0])))
  return k[k.length - 1][1]
}
const still = matchMedia('(prefers-reduced-motion: reduce)')
const LEN = 9
// тексты и магазины этой языковой версии; D = -1 для письма справа налево: сцена зеркальная
const X_ = window.EXPIRY, A = X_.base, D = X_.rtl ? -1 : 1, HERO = X_.tickets[0].p
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
// главный предмет языка встаёт на место кресла, кресло на его место; стакан с логотипом Starbucks только там, где он есть в купонах
const cup = X_.tickets.some(t => t.p === 'starbucks') ? 'starbucks' : 'cup'
const art = n => { n = n === 'armchair' ? HERO : n === HERO ? 'armchair' : n; return `${A}art-${n === 'starbucks' ? cup : n}.webp` }
const slim = n => n === 'starbucks' && cup === 'cup' ? .76 : 1   // у стакана без логотипа нет зёрен вокруг, иначе он крупнее соседей

/* ── Штрихкод EAN-13 ── */
const bars = (code => {
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
  const par = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][code[0]]
  const inv = s => s.replace(/./g, c => 1 - c), rev = s => [...s].reverse().join('')
  let m = '101'
  for (let i = 1; i < 7; i++) m += par[i - 1] === 'L' ? L[code[i]] : rev(inv(L[code[i]]))
  m += '01010'
  for (let i = 7; i < 13; i++) m += inv(L[code[i]])
  m += '101'
  return [...m.matchAll(/1+/g)].map(r => [r.index, r[0].length])
})('5412345678908')
const mini = () => `<div class="mini">${bars.map(([x, w]) => `<i style="left:${x / .95}%;width:${w / .95}%"></i>`).join('')}</div>`

/* ── Билеты ── */
const icon = '<svg viewBox="0 0 24 24"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16M8 9v6M12 9v6M16 9v6"/></svg>'
const copy = '<svg viewBox="0 0 24 24"><path d="M8 7V5.500A1.500 1.500 0 0 1 9.500 4h8A1.500 1.500 0 0 1 19 5.500v10a1.500 1.500 0 0 1-1.500 1.500H16M6.500 7.500h8A1.500 1.500 0 0 1 16 9v9.500a1.500 1.500 0 0 1-1.500 1.500h-8A1.500 1.500 0 0 1 5 18.500V9a1.500 1.500 0 0 1 1.500-1.500z"/></svg>'
const ticket = (id, extra = '') => {
  const t = X_.tickets[id]
  return `<div class="ticket t-${id}" style="--c1:${t.c[0]};--c2:${t.c[1]}"><div class="top"><div class="shop"><img src="${A}logo-${t.id}.webp" alt=""><b>${esc(t.n)}</b></div><div class="val">${esc(t.v)}</div><div class="note">${esc(t.d)}</div></div><div class="stub">${id === 2 ? copy : icon}<span>${esc(t.a)}</span><svg class="go" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>${id || extra === 'pic' ? `<img class="pic" src="${A}art-${t.p}.webp" alt="">` : ''}${id ? '' : extra}</div>`
}

/* ── Наполнение сцены ── */
const film = $('.film'), stage = $('.stage')
$('.rings').innerHTML = Array.from({ length: 13 }, (_, i) => `<circle r="${120 + i * 30}"/>`).join('')
// x, y в долях экрана от центра; z в глубину; размер в долях меньшей стороны; наклон
const OBJ = [
  ['art-burger', [-.355, -.25, 20, .31, -10], [-.3, -.345, 0, .44, -10]],
  ['art-headphones', [.335, -.27, 0, .31, 12], [.32, -.36, 0, .40, 12]],
  ['art-armchair', [.375, .2, 40, .40, 5], [.345, .365, 40, .50, 6]],
  ['art-starbucks', [-.385, .22, 40, .36, -9], [-.35, .36, 30, .42, -9]],
  ['art-hoodie', [-.19, .44, -170, .29, -7], [-.74, .1, -260, .36, -8]],
  ['art-sneaker', [.18, .45, -170, .28, 10], [.72, .1, -260, .40, 14]],
  ['art-gift', [-.17, -.49, -260, .24, 10], [.03, -.53, -220, .32, 8]],
  ['art-serum', [.13, -.5, -330, .24, 14], [-.74, -.13, -330, .34, -14]],
  ['art-parcel', [.62, -.03, -340, .22, -8], [.72, -.18, -360, .3, -8]],
  ['art-bag', [-.63, -.03, -340, .26, 8], [-.7, .16, -340, .34, 8]],
  ['blur-sneaker', [-.5, .5, 430, .2, -24], [-.5, .12, 430, .24, -24]],
  ['blur-gift', [.52, -.1, 420, .17, 20], [.54, -.2, 420, .2, 20]],
  ['blur-bag', [-.52, -.5, 460, .18, 16], [-.5, -.5, 460, .2, 16]],
  // дальний план: появляется уже в полёте
  ['art-parcel', [.16, -.15, -760, .3, 14], [.16, -.15, -760, .3, 14]],
  ['art-headphones', [-.19, .11, -840, .32, -16], [-.19, .11, -840, .32, -16]],
  ['art-burger', [.21, .15, -960, .32, 10], [.21, .15, -960, .32, 10]],
  ['art-serum', [-.12, -.2, -1040, .3, -20], [-.12, -.2, -1040, .3, -20]],
  ['art-starbucks', [.05, .24, -1160, .34, 12], [.05, .24, -1160, .34, 12]],
  ['art-hoodie', [-.24, -.04, -1240, .34, -10], [-.24, -.04, -1240, .34, -10]],
  ['art-sneaker', [.12, -.09, -1340, .32, 18], [.12, -.09, -1340, .32, 18]]
]
$('.objs').innerHTML = OBJ.map(o => `<div class="o"><img src="${o[0].startsWith('blur') ? A + o[0] + '.webp' : art(o[0].slice(4))}" alt=""${o[0] === 'art-starbucks' ? ` style="width:${slim('starbucks') * 100}%;margin:auto"` : ''}></div>`).join('')
const objs = $$('.o')

const phone = $('.phone')
// строки списка на снимке экрана: верх и низ в точках при высоте 844
const ROWS = X_.rows
phone.innerHTML = Array.from({ length: 7 }, (_, i) => `<div class="edge" style="transform:translateZ(${i * 3 - 12}px)"></div>`).join('') +
  `<div class="face"><div class="scr"><img src="${A}${X_.screens[0]}" alt="">${ROWS.map(([a, b], k) => `<div class="hide h-${k}" style="top:${a / 8.44}%;height:${(b - a) / 8.44}%"></div>`).join('')}<img class="s-rem" src="${A}${X_.screens[1]}" alt=""><div class="white"></div><div class="sheen"></div><div class="isle"></div></div></div>`

const paper = `<div class="paper"><b>${esc(X_.tickets[0].n)}</b><strong>${X_.paper[0]}</strong><em>${X_.paper[1]}<br>${X_.paper[2]}</em>${mini()}<span>5412345678908</span></div>`
$('.tickets').innerHTML = ticket(0, paper) + ticket(1) + ticket(2) + ticket(3)
stage.insertAdjacentHTML('beforeend', `<div class="chair" aria-hidden="true"><img src="${A}art-${HERO}.webp" alt=""></div>`)
const tk = [0, 1, 2, 3].map(i => $('.tickets .t-' + i))
const paperEl = $('.paper'), stub = $('.stub', tk[0]), chair = $('.chair'), finder = $('.finder'), beam = $('.beam')
const reads = $('.reads'), readLi = $$('li', reads), notif = $('.notif'), count = $('.count'), reel = $('.reel')
reel.innerHTML = '<div>' + [7, 6, 5, 4, 3, 2, 1].map(n => `<b>${n}</b>`).join('') + '</div>'
const till = $('.till'), barsEl = $('.bars', till), laser = $('.laser'), paid = $('.paid'), tillName = $('.till-name'), tillNum = $('.till-num')
barsEl.innerHTML = bars.map(([x, w]) => `<i style="left:${x / .95}%;width:${w / .95}%"></i>`).join('')
const barEls = $$('i', barsEl)
const steps = $$('.side', stage).map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out, ln: $$('.ln>span', el), p: $('p', el) }))
const hero = $('.hero'), heroLn = $$('.ln>span', hero), heroRest = $$('.hero>p,.hero>a,.hero>small'), hint = $('.hint')
const sky = { v: $('.violet'), t: $('.teal'), a: $('.amber'), r: $('.rings') }, header = $('.header')

/* ── Размеры ── */
let W, H, wide, PH, PW, TW, U, TH, base, run, mids
const pan = $('.pan'), track = $('.track'), panels = $$('.panel')
function layout() {
  W = stage.clientWidth; H = stage.clientHeight
  wide = W >= 900 || W > H * 1.25
  PH = wide ? Math.min(H * .84, 780) : Math.min(H * .7, W * 1.75)
  PW = PH * 390 / 844
  TW = wide ? Math.min(W * .36, H * .72, 520) : Math.min(W * .84, H * .6, 420)
  U = TW / 39
  TH = till.offsetHeight
  base = Math.min(W, H)
  const st = stage.style
  st.setProperty('--pw', PW + 'px'); st.setProperty('--ph', PH + 'px'); st.setProperty('--u', U + 'px'); st.setProperty('--tw', TW + 'px')
  st.setProperty('--digit', (wide ? Math.min(H * .74, W * .42) : Math.min(W * .86, H * .46)) + 'px')
  barsEl.style.width = W + 'px'; barsEl.style.height = TH + 'px'
  pan.style.setProperty('--w', W + 'px')
  const end = panels[panels.length - 1]; const p0 = panels[0], pos = el => D > 0 ? el.offsetLeft - p0.offsetLeft : p0.offsetLeft + p0.offsetWidth - el.offsetLeft - el.offsetWidth
  run = pos(end) + end.offsetWidth - W; mids = panels.map(el => [pos(el) + el.offsetWidth / 2, Math.max(W, el.offsetWidth)])
  objs.forEach((el, i) => { el.style.width = base * OBJ[i][wide ? 1 : 2][3] + 'px' })
}

const put = (el, x, y, s = 1, r = 0, o = 1, more = '') => {
  const show = o > .004 && s > .002
  el.style.visibility = show ? 'visible' : 'hidden'
  if (!show) return
  el.style.transform = `translate(-50%,-50%) translate3d(${(x * D).toFixed(2)}px,${y.toFixed(2)}px,0) ${more} rotate(${(r * D).toFixed(3)}deg) scale(${s.toFixed(4)})`
  el.style.opacity = o.toFixed(3)
}
const on = (el, v) => { el.style.visibility = v ? 'visible' : 'hidden' }

/* ── Кадр ── */
let born = 0, mx = 0, my = 0
function render(T, now) {
  const w = wide, age = still.matches ? 9 : (now - born) / 1000

  /* небо: фиолетовое, к последнему дню теплеет, после кассы снова спокойное */
  const dusk = kf(T, [[4.5, 0], [5.7, 1], [6.35, 1], [6.8, 0]])
  const dawn = T > 7.4 ? seg(T, 8.05, 8.6) : 1
  sky.v.style.transform = `translate3d(${kf(T, [[0, 0], [1.4, w ? .16 * W : 0], [4.4, -.1 * W], [9, .2 * W]])}px,${kf(T, [[0, .12 * H], [2, -.1 * H], [4, .2 * H], [9, .1 * H]])}px,0) scale(${kf(T, [[0, .8], [1.2, 1.15], [4, .9], [9, 1]])})`
  sky.v.style.opacity = (1 - dusk * .8) * dawn
  sky.t.style.transform = `translate3d(${kf(T, [[0, -.5 * W], [2.6, .5 * W], [9, -.4 * W]])}px,${.35 * H}px,0) scale(.7)`
  sky.t.style.opacity = (1 - dusk) * dawn * .9
  sky.a.style.transform = `translate3d(${w ? .14 * W : 0}px,${.2 * H}px,0) scale(${.55 + dusk * .35})`
  sky.a.style.opacity = dusk
  sky.r.style.transform = `translate3d(${kf(T, [[0, 0], [2, .25 * W], [5, -.2 * W], [9, .2 * W]])}px,${kf(T, [[0, 0], [5, .3 * H], [9, 0]])}px,0) scale(${1 + T * .16})`

  /* 0. Пролёт сквозь вещи */
  const cam = kf(T, [[0, 0], [1.24, 2330]], t => t ** 1.8)
  objs.forEach((el, i) => {
    const [x, y, z, , r] = OBJ[i][w ? 1 : 2]
    const k = out(clamp((age - .15 - i * .07) / 1.3)), P = 1000
    const depth = z + cam - (1 - k) * 1900
    if (depth > P * .94 || T > 1.4) return on(el, false)
    const s = P / (P - depth), bob = still.matches ? 0 : Math.sin(now / 1400 + i * 1.7) * 7 * (1 - clamp(T * 3))
    const par = (z + 500) / 900
    put(el, x * W * s / (P / (P - z)) * (1 + (s - 1) * .12) + mx * D * 22 * par, y * H * s / (P / (P - z)) + bob + my * 16 * par, s, r + T * (i % 2 ? 26 : -26) + (1 - k) * 40, k * (1 - clamp((depth - P * .62) / (P * .3))) * clamp((depth + 760 + 14) / 260 + (z > -500 ? 9 : 0)))
  })
  const gone = seg(T, .1, .62)
  on(hero, gone < 1)
  hero.style.transform = `translateY(-50%) scale(${1 + gone * .5})`; hero.style.opacity = 1 - gone
  hero.style.pointerEvents = gone > .4 ? 'none' : ''
  heroLn.forEach((l, i) => { l.style.transform = `translateY(${(1 - out(clamp((age - .1 - i * .12) / .9))) * 112}%)` })
  heroRest.forEach((l, i) => { l.style.opacity = clamp((age - .6 - i * .1) / .6) })
  hint.style.opacity = (1 - clamp(T * 5)) * clamp((age - 1.4) / .6)

  /* Тексты сцен */
  for (const s of steps) {
    const live = T > s.a - .02 && T < s.b + .02
    on(s.el, live)
    if (!live) continue
    s.ln.forEach((l, i) => { l.style.transform = `translateY(${(1 - seg(T, s.a + i * .05, s.a + .3 + i * .05, out)) * 112 - seg(T, s.b - .26 + i * .03, s.b - .03 + i * .03) * 118}%)` })
    s.p.style.opacity = seg(T, s.a + .16, s.a + .38) * (1 - seg(T, s.b - .26, s.b - .08))
    s.el.style.transform = w ? 'translateY(-50%)' : ''
  }

  /* 1. Бумажка превращается в билет */
  const X = w ? .21 * W : 0, scanY = w ? 0 : .12 * H
  const px = kf(T, [[2.55, X], [3.2, X]]), pyRest = w ? 0 : H * .5 - PH * .5 + PH * .2
  const rowW = PW * .94 * 354 / 390
  const rowAt = id => [px - rowW * .28, pyRest + ((ROWS[id][0] + ROWS[id][1]) / 2 / 844 - .5) * PH * .97]
  const cas = [[-.03, -.29, -4], [.05, -.1, 3], [-.04, .09, -3], [.03, .28, 4]]
  const from = [0, [-1.1, -.1, -40], [1.1, .3, 36], [-.7, 1.2, -30]]
  const wipe = seg(T, 1.5, 2.12, t => t)
  let ik = null
  if (T > .5 && T < 3.9) {
    const [rx, ry] = rowAt(0), land = seg(T, 3.32, 3.66)
    const c = cas[0], q = seg(T, 2.6, 3.08)
    ik = {
      x: mix(mix(mix(w ? .05 * W : 0, X, seg(T, .5, 1.25)), X + c[0] * PW, q), rx, land),
      y: mix(mix(mix(-.02 * H, scanY, seg(T, .5, 1.25)), pyRest + c[1] * PH, q), ry, land),
      s: mix(mix(kf(T, [[.5, .03], [1.25, 1.02], [1.5, 1]]), PW * 1.04 / TW, q), PW * .42 / TW, land),
      r: mix(mix(kf(T, [[.5, -70], [1.25, -6], [1.6, -3.5], [2.2, -3.5], [2.45, -5]]), c[2], q), 0, land),
      o: clamp((T - .5) * 6) * (1 - seg(T, 3.55, 3.68)),
      rx: kf(T, [[.5, 62], [1.3, 0]])
    }
  } else if (T > 8.02) {
    const q = seg(T, 8.05, 8.45, out)
    ik = { x: X, y: mix(1.0 * H, w ? .27 * H : .335 * H, q), s: w ? .92 : .86, r: mix(12, -5, q), o: 1, rx: 0 }
  }
  if (ik) put(tk[0], ik.x, ik.y, ik.s, ik.r, ik.o, ik.rx ? `perspective(1100px) rotateX(${ik.rx.toFixed(2)}deg)` : '')
  else on(tk[0], false)
  on(paperEl, ik && wipe < 1)
  const cut = (wipe * 102 - 1).toFixed(2)
  paperEl.style.clipPath = D > 0 ? `inset(-1% -1% -1% ${cut}%)` : `inset(-1% ${cut}% -1% -1%)`

  const fin = seg(T, 1.16, 1.44, out) * (1 - seg(T, 2.14, 2.3))
  put(finder, X, scanY, ik ? ik.s * mix(1.35, 1, fin) : 1, ik ? ik.r : 0, ik ? fin : 0)
  const a = (ik ? ik.r : 0) * Math.PI / 180, bx = (wipe * 39 - 19.5 - 4.3) * U
  put(beam, X + bx * Math.cos(a), scanY + bx * Math.sin(a), 1, ik ? ik.r : 0, wipe > 0 && wipe < 1 ? Math.min(1, wipe * 12, (1 - wipe) * 12) : 0)
  on(reads, T > 1.5 && T < 2.7)
  reads.style.left = reads.style.top = '50%'
  reads.style.transform = `translate(-50%,-18px) translate(${X * D}px,${scanY + 15.5 * U}px)`
  readLi.forEach((l, i) => { const k = seg(T, 1.6 + i * .17, 1.76 + i * .17, out); l.style.opacity = k * (1 - seg(T, 2.45, 2.6)); l.style.transform = `translateY(${(1 - k) * -26}px)` })

  /* кресло выпрыгивает из билета, а в конце встаёт в полный рост */
  if (ik) {
    const pop = T < 4 ? seg(T, 1.94, 2.2, back) : 1, grow = seg(T, 8.42, 8.92)
    const lx = 11.1 * U * ik.s, ly = -3.9 * U * ik.s, ra = ik.r * Math.PI / 180
    const cx = ik.x + lx * Math.cos(ra) - ly * Math.sin(ra), cy = ik.y + lx * Math.sin(ra) + ly * Math.cos(ra)
    const big = (w ? Math.min(.3 * W, .48 * H) : Math.min(.56 * W, .3 * H)) / (15.6 * U)
    put(chair, mix(cx, X, grow), mix(cy + (1 - Math.min(1, pop)) * 3 * U, w ? -.095 * H : .06 * H, grow), T > 1.94 ? mix(ik.s * mix(.35, .86, pop), big, grow) : 0, mix(ik.r, 0, grow), T > 1.94 ? ik.o * clamp((T < 4 ? (T - 1.94) * 14 : 1)) : 0)
  } else on(chair, false)

  /* отрыв корешка */
  const tear = seg(T, 8.55, 9, t => t * t)
  stub.style.transform = `translate(${tear * 2 * D}em,${tear * 26}em) rotate(${seg(T, 8.5, 8.95) * 24 * D}deg)`

  /* 2. Остальные билеты слетаются в телефон */
  ;[1, 2, 3].forEach((id, i) => {
    $('.h-' + id).style.opacity = 1 - seg(T, 3.6 + i * .09, 3.76 + i * .09)
    if (T < 2.6 || T > 4) return on(tk[id], false)
    const q = seg(T, 2.66 + i * .09, 3.14 + i * .06, out), l = seg(T, 3.4 + i * .09, 3.72 + i * .09), [rx, ry] = rowAt(id), c = cas[id], f = from[id]
    put(tk[id], mix(mix(f[0] * W, X + c[0] * PW, q), rx, l), mix(mix(f[1] * H, pyRest + c[1] * PH, q), ry, l), mix(PW * 1.04 / TW, PW * .42 / TW, l), mix(mix(f[2], c[2], q), 0, l), 1 - seg(T, 3.62 + i * .09, 3.74 + i * .09))
  })
  $('.h-0').style.opacity = 1 - seg(T, 3.52, 3.68)

  /* 3. Телефон */
  const day = kf(T, [[4.72, 0], [5.72, 6]], t => t), dayI = Math.min(6, Math.floor(day) + io(clamp((day % 1) * 1.7 - .35)))
  const tick = Math.sin((day % 1) * Math.PI) * (day > 0 && day < 6 ? 1 : 0)
  const pose = {
    x: kf(T, [[2.5, X], [4.25, X], [4.75, w ? .3 * W : .25 * W], [6.3, w ? .3 * W : .25 * W], [6.62, 0]]),
    y: kf(T, [[2.55, H * .5 + PH * .75], [3.1, pyRest], [4.3, pyRest], [4.75, w ? .02 * H : .24 * H], [6.3, w ? .02 * H : .24 * H], [6.62, w ? 0 : .06 * H]]) - tick * 5,
    s: kf(T, [[2.5, 1], [4.25, 1], [4.75, w ? .92 : .8], [6.3, w ? .92 : .8], [6.62, w ? 1 : .96]]),
    rx: kf(T, [[2.55, 58], [3.1, 14], [3.4, 0], [4.25, 0], [4.75, 7], [6.25, 5], [6.55, 0]]),
    ry: kf(T, [[2.55, -34], [3.1, -14], [3.4, 0], [4.05, 0], [4.75, -26], [5.72, w ? -15 : -18], [6.25, -13], [6.55, 0]]) + tick * 4,
    rz: kf(T, [[2.55, 12], [3.1, 2], [3.4, 0], [4.25, 0], [4.75, 5], [6.25, 4], [6.55, 0]])
  }
  const phoneOn = T > 2.5 && T < 7.06
  on(phone, phoneOn)
  if (phoneOn) {
    phone.style.transform = `translate(-50%,-50%) translate3d(${(pose.x * D).toFixed(2)}px,${pose.y.toFixed(2)}px,0) perspective(1300px) rotateX(${pose.rx.toFixed(2)}deg) rotateY(${(pose.ry * D).toFixed(2)}deg) rotateZ(${(pose.rz * D).toFixed(2)}deg) scale3d(${pose.s},${pose.s},1)`
    $('.s-rem').style.opacity = seg(T, 5.56, 5.74)
    $('.white').style.opacity = seg(T, 6.4, 6.56)
    $('.sheen').style.backgroundPosition = clamp(50 + pose.ry * 2.6, 0, 100) + '% 0'
  }

  /* обратный отсчёт */
  const cn = seg(T, 4.42, 4.8, out) * (1 - seg(T, 6.22, 6.45))
  on(count, cn > 0)
  if (cn > 0) {
    count.style.left = count.style.top = '50%'
    count.style.opacity = cn
    count.style.transform = `translate(-50%,-50%) translate3d(${(w ? .055 : -.22) * W * D}px,${(w ? .02 : .2) * H + (1 - seg(T, 4.42, 4.8, out)) * .3 * H}px,0)`
    reel.firstChild.style.transform = `translateY(${-dayI * .86}em)`
    const one = clamp(dayI - 5)
    $('.d-many').style.opacity = 1 - one; $('.d-one').style.opacity = one
  }

  /* уведомление */
  const nIn = seg(T, 5.74, 5.98, back), tap = Math.sin(seg(T, 6.18, 6.34, t => t) * Math.PI)
  put(notif, w ? .2 * W : 0, mix(-.75 * H, w ? -.2 * H : .02 * H, nIn), (w ? 1.12 : 1) * (1 - tap * .05), mix(-9, w ? -2.5 : -2, nIn), T > 5.74 ? 1 - seg(T, 6.36, 6.5) : 0)

  /* 4. Касса: белый экран телефона растёт до всего окна */
  const tillOn = T > 6.5 && T < 8.14
  on(till, tillOn)
  if (tillOn) {
    const e = seg(T, 6.62, 7.04), sc = pose.s, sw = PW * .948 * sc, sh = (PH - PW * .052) * sc, C = TH / 2
    const ix = mix((W - sw) / 2, 0, e), it = mix(C + pose.y - sh / 2, 0, e), ib = mix(C - pose.y - sh / 2, 0, e)
    till.style.clipPath = `inset(${it.toFixed(1)}px ${ix.toFixed(1)}px ${ib.toFixed(1)}px ${ix.toFixed(1)}px round ${(mix(PW * .13 * sc, 0, e)).toFixed(1)}px)`
    till.style.opacity = seg(T, 6.52, 6.62)
    const close = seg(T, 7.68, 8.0), bw = sw * .84, y0 = C + pose.y - 7 / 844 * PH, bh = 105 / 844 * PH * sc
    const topB = C + (w ? .05 : -.02) * H
    const bx0 = mix((W - bw) / 2, 0, e), by = mix(mix(y0, topB, e), 0, close)
    barsEl.style.transform = `translate3d(${bx0.toFixed(2)}px,${by.toFixed(2)}px,0) scale(${mix(bw / W, 1.002, e).toFixed(4)},${mix(bh / TH, 1, e).toFixed(4)})`
    barEls.forEach((b, i) => {
      const n = bars[i + 1], reach = n ? (n[0] - bars[i][0]) / bars[i][1] : 1.1
      const k = clamp(close * 1.35 - Math.abs(i / barEls.length - .5) * .7)
      b.style.transform = `scaleX(${mix(1, reach * 1.02, k).toFixed(3)})`
    })
    const f = 1 - seg(T, 6.62, 6.78)
    tillName.style.opacity = tillNum.style.opacity = f
    tillName.style.transform = `translate(${W / 2}px,${C + pose.y - 62 / 844 * PH}px) translate(-50%,-50%)`
    tillNum.style.transform = `translate(${W / 2}px,${C + pose.y + 128 / 844 * PH}px) translate(-50%,-50%)`
    const lz = seg(T, 7.02, 7.1) * (1 - seg(T, 7.42, 7.48))
    laser.style.opacity = lz * (still.matches ? 1 : .82 + .18 * Math.sin(now / 34))
    laser.style.transform = `translate3d(0,${(C + mix(w ? .08 : .04, w ? .27 : .24, seg(T, 7.04, 7.42)) * H).toFixed(1)}px,0)`
    const pd = seg(T, 7.4, 7.58, back)
    paid.style.visibility = T > 7.4 ? 'visible' : 'hidden'
    paid.style.transform = `translate(${W / 2}px,${C + (w ? .27 : .24) * H}px) translate(-50%,-50%) scale(${(pd * (1 - seg(T, 7.62, 7.74))).toFixed(3)})`
  } else paid.style.visibility = 'hidden'
  header.classList.toggle('clear', T > 6.55 && T < 8.05)
  header.classList.toggle('on-light', T > 6.98 && T < 7.93 && film.getBoundingClientRect().bottom > 80)
}

/* ── Панорама ── */
const scrap = (n, v) => `<div class="scrap${v.length > 4 ? ' long' : ''}"><b>${n}</b><strong>${v}</strong>${mini()}</div>`
const X2 = X_.tickets[2]
$('.p-mail .art').innerHTML = ticket(2) + `<div class="mail"><img src="${A}logo-${X2.id}.webp" alt=""><b>${esc(X2.n)}</b><small>${X_.mail[0]}</small><strong>${X_.mail[1]}</strong><u></u><u></u><i>${X_.mail[2]}</i></div>`
$('.p-ten .art').innerHTML = X_.scraps.map(c => scrap(...c.map(esc))).join('') + '<div class="badge" dir="ltr">×10</div>'
const wrow = (i, d, hot) => { const t = X_.tickets[i]; return `<div class="${hot ? 'hot' : ''}"><img src="${A}logo-${t.id}.webp" alt=""><b>${esc(t.n)}</b><span>${d}</span><strong>${X_.off[i]}</strong></div>` }
const [soon, d1, d3, d7, loyal] = X_.widget
$('.p-home .art').innerHTML = `<div class="wg list"><h4>${soon}</h4>${wrow(3, d1, 1)}${wrow(0, d3)}${wrow(1, d7)}</div><div class="wg code"><img src="${A}logo-${X_.card[1]}.webp" alt=""><b>${esc(X_.card[0])}</b><small>${loyal}</small><div>${mini()}</div></div>`
$('.p-fam .art').innerHTML = ticket(1) + ticket(3) + ['#a27aff', '#ffafc4', '#9cd8ff'].map((c, i) => `<div class="face-a" style="background:${c}"><b>${X_.family[i]}</b></div>`).join('')
$('.p-fam .t-1 .note').textContent = X_.shared[0]
$('.p-fam .t-3 .note').textContent = X_.shared[1]
const at = (el, x, y, r = 0, s = 1) => { el.style.transform = `translate(-50%,-50%) translate(${(x * D).toFixed(3)}em,${y.toFixed(3)}em) rotate(${(r * D).toFixed(2)}deg) scale(${s.toFixed(3)})` }
const pm = { mail: $('.mail'), t: $('.p-mail .ticket'), sc: $$('.scrap'), bd: $('.badge'), wl: $('.wg.list'), wc: $('.wg.code'), fa: $$('.face-a'), f1: $('.p-fam .t-1'), f2: $('.p-fam .t-3') }
$$('.pan .art>*').forEach(e => { e.style.position = 'absolute'; e.style.left = e.style.top = '50%'; e.style.margin = 0 })
function renderPan(p) {
  const x = p * run
  track.style.transform = `translate3d(${(-x * D).toFixed(2)}px,0,0)`
  // q: 1 панель ещё справа, 0 по центру, -1 ушла влево
  const q = mids.map(([m, w]) => clamp((m - x - W / 2) / w, -1.2, 1.2))
  const k0 = seg(-q[0], -.42, .02), k1 = seg(-q[1], -.75, -.05), k2 = seg(-q[2], -.8, -.05), k3 = seg(-q[3], -.8, -.05)
  at(pm.mail, -1, mix(-2, -11.5, k0), mix(3, -3.5, k0)); at(pm.t, 1.2, mix(0, 13.5, k0), mix(-2, 3, k0), mix(.86, 1, k0))
  pm.sc.forEach((e, i) => { const n = i - 4.5; at(e, n * mix(.15, wide ? 2.05 : 2.3, k1) + (wide ? 1.6 : 0), mix(i * -.25, Math.abs(n) * .55 + 1, k1), n * mix(.8, 8.2, k1) + q[1] * 10) })
  at(pm.bd, mix(2, 6.7, k1), mix(-2, -4.1, k1), 0, k1)
  const far = wide ? 1 : 0, low = wide ? 0 : 1   // на телефоне вещи поднимаются снизу, чтобы не залезать на соседнюю панель
  at(pm.wl, mix(10 * far, -.8, k2), -10.2 + low * (1 - k2) * 12, mix(9, -2, k2)); at(pm.wc, mix(-14 * far, .8, k2), 8.6 + low * (1 - k2) * 26, mix(-12, 1.6, k2))
  pm.fa.forEach((e, i) => at(e, (i - 1) * mix(2, 10.6, k3), mix(4, -17.5, k3) + (i === 1 ? -1 : 0), 0, mix(.6, 1, k3)))
  at(pm.f1, mix(16 * far, -.6, k3), low * (1 - k3) * 16, mix(16 * far, -4, k3), .92); at(pm.f2, mix(-16 * far, 1.4, k3), 17.2 + low * (1 - k3) * 26, mix(-16 * far, 3.5, k3), .92)
}

/* ── Карты лояльности и финал ── */
const deck = $('.deck')
deck.innerHTML = X_.deck.map((c, i) => `<div class="lcard" style="--c1:${c[2]};--c2:${c[3]}"><img src="${A}logo-${c[1]}.webp" alt=""><b>${esc(c[0])}</b><span dir="ltr">•••• ${[3310, '0274', 6641, 4567, 8908][i]}</span>${mini()}</div>`).join('')
const cards = $$('.lcard')
const pile = $('.pile')
const PILE = [['armchair', 0, -.25, .43, 0], ['starbucks', -.3, -.22, .36, -14], ['burger', .29, -.2, .38, 9], ['gift', -.17, -.12, .34, 7], ['sneaker', .15, -.08, .36, -10], ['headphones', -.45, -.12, .36, 16], ['hoodie', .45, -.14, .38, 12]]
pile.innerHTML = PILE.map(p => `<img src="${art(p[0])}" alt="" loading="lazy">`).join('')
const pileEls = $$('img', pile), cta = $('.final-cta')
function renderRest() {
  const d = deck.getBoundingClientRect()
  if (d.top < innerHeight && d.bottom > 0) {
    const k = still.matches ? 1 : io(clamp((innerHeight - d.top) / (innerHeight * .5 + d.height * .5))), n = cards.length
    cards.forEach((c, i) => {
      const t = i - (n - 1) / 2
      c.style.transform = wide ? `translate(${t * 3.4 * k * D}em,${t * 8.2 * k + (1 - k) * 12}em) rotate(${(mix(0, -9 + t * 3, k) + (1 - k) * 18) * D}deg)` : `translate(0,${t * 7.6 * k + (1 - k) * 14}em) rotate(${((1 - k) * 16 + t * -1.2 * k) * D}deg)`
    })
  }
  const c = cta.getBoundingClientRect()
  if (c.top < innerHeight && c.bottom > 0) {
    const k = still.matches ? 1 : out(clamp((innerHeight - c.top) / c.height * 1.15 - .15)), b = Math.min(c.width, c.height * (wide ? 1 : .62)), sp = wide ? Math.min(1, 1300 / c.width) : 1.05
    pileEls.forEach((e, i) => { const [, x, y, s, r] = PILE[i]; e.style.width = b * s * slim(PILE[i][0]) * (wide ? .92 : 1) + 'px'; e.style.zIndex = i ? 1 : 0; e.style.transform = `translate(-50%,-50%) translate(${x * c.width * sp}px,${mix(.5 + i * .16, y, k) * c.height * (wide ? .92 : .8)}px) rotate(${r + (1 - k) * (i % 2 ? 80 : -80)}deg)` })
  }
}

/* ── Цикл: прокрутка родная, сглаживается только картинка ── */
const at01 = el => { const r = el.getBoundingClientRect(), run = r.height - H; return clamp(-r.top / run) }
let T = 0, P = 0, last = 0, dirty = true
const rests = [0, 2.36, 4.0, 6.08, 7.6, 9]
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(.05, (now - last) / 1000); last = now
  let t = at01(film) * LEN, p = at01(pan)
  if (still.matches) { t = rests.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a); p = Math.round(p * 3) / 3 }
  const k = still.matches ? 1 : 1 - Math.exp(-dt * 11)
  const nT = Math.abs(t - T) < .0006 ? t : mix(T, t, k), nP = Math.abs(p - P) < .0003 ? p : mix(P, p, k)
  const idle = T < .4 && !still.matches || T > 6.9 && T < 7.5
  if (dirty || nT !== T || idle && film.getBoundingClientRect().bottom > 0) { T = nT; render(T, now) }
  if (dirty || nP !== P) { P = nP; renderPan(P) }
  if (dirty || scrollY !== frame.y) { frame.y = scrollY; renderRest() }
  dirty = false
}
const fit = () => $$('.ticket').forEach(t => { const v = $('.val', t); t.style.setProperty('--k', 1); t.style.setProperty('--k', Math.min(1, 20.2 / (v.offsetWidth / parseFloat(getComputedStyle(v).fontSize) * 4.2)).toFixed(3)) })
fit(); document.fonts?.ready.then(fit)
const lang = $('.lang')
addEventListener('click', e => { if (!lang.contains(e.target)) lang.open = false })
addEventListener('keydown', e => { if (e.key === 'Escape' && lang.open) { lang.open = false; $('summary', lang).focus() } })
layout(); born = performance.now() + 60
addEventListener('resize', () => { layout(); dirty = true })
still.addEventListener('change', () => { dirty = true })
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { mx = -(e.clientX / innerWidth - .5); my = -(e.clientY / innerHeight - .5) }, { passive: true })
// для проверки кадров: expiryFilm(5.9) или expiryFilm(null, .33) прокручивает к нужному месту без сглаживания
window.expiryFilm = (t, p) => { born = -1e5; const el = t != null ? film : pan, v = t != null ? t / LEN : p; scrollTo(0, el.offsetTop + v * (el.offsetHeight - H)); if (t != null) T = t; else P = p; dirty = true }
requestAnimationFrame(frame)
}
