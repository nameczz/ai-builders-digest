const CHINESE = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const ART = {
  rabbit: '🐰', bear: '🐻', owl: '🦉', fox: '🦊', cat: '🐱', squirrel: '🐿️',
  strawberry: '🍓', apple: '🍎', carrot: '🥕', car: '🚗',
};
const FRUITS = {
  strawberry: '草莓', apple: '苹果', banana: '香蕉', pear: '梨', orange: '橙子',
  watermelon: '西瓜', pineapple: '菠萝', peach: '桃子', plum: '李子', lemon: '柠檬',
};
const SERVING_PROMPT = '卷卷，看看图，把水果放进盘子吧。';
const PRAISE = [
  '卷卷，来击个掌！', '你看得真仔细！', '对啦，给你一颗星！', '卷卷，你找到啦！',
  '为你拍拍手！', '好样的，卷卷！', '嗯，就是这样！', '卷卷，你做到了！',
];
const PICK_TIP = '点一下你选的图。';
const PAINT_TIP = '先点颜色，再点车牌。';
const SORT_TIP = '先点小动物，再点它的窝。';
// Mouth positions are relative to the visible, bottom-aligned sprite.
const CAFE_SCENES = [
  { place: 'market', mouth: [.59, .40] },
  { place: 'garden' },
  { place: 'orchard' },
  { place: 'kitchen', mouth: [.63, .42] },
  { place: 'picnic', mouth: [.57, .40] },
];
const SCENES = {
  restaurant: CAFE_SCENES,
  parking: [
    { place: 'bus-stop', host: 'bear' },
    { place: 'bridge', host: 'fox' },
    { place: 'garage', host: 'cat' },
    { place: 'tunnel', host: 'squirrel' },
    { place: 'harbor', host: 'owl' },
  ],
  pets: [
    { place: 'treehouse', host: 'owl' },
    { place: 'pond', host: 'rabbit' },
    { place: 'meadow', host: 'squirrel' },
    { place: 'nursery', host: 'cat' },
    { place: 'camp', host: 'fox' },
  ],
};
const ROUND_INFO = {
  restaurant: [
    ['number_quantity', 'serve', '卷卷，点下面的水果。装够了，点勾勾送餐吧。'],
    ['count', 'count', '数一数，有几个水果呀？'],
    ['number_quantity', 'link', '点数字，再点一样多的水果。'],
    ['number_quantity', 'order', SERVING_PROMPT],
    ['number_quantity', 'linkOrder', '点数字，再点一样多的水果。'],
  ],
  parking: [
    ['compare_more', 'more', '卷卷，哪一排车更多呀？'],
    ['compare_less', 'less', '哪一排车更少呀？'],
    ['compare_more', 'big', '给最大的数字涂橙色吧。'],
    ['compare_less', 'small', '给最小的数字涂蓝色吧。'],
    ['order', 'bothEnds', '最大涂橙色，最小涂蓝色。'],
  ],
  pets: [
    ['classify_category', 'odd', '卷卷，哪个和其他的不一样？'],
    ['classify_color', 'color', '让颜色一样的住一起吧。'],
    ['classify_size', 'size', '大的住大窝，小的住小窝。'],
    ['classify_pattern', 'spots', '有斑点的住一窝，没有的住另一窝。'],
    ['classify_pattern', 'mixedSpots', '有斑点的住一窝，没有的住另一窝。'],
  ],
};
const TIPS = {
  serve: '点水果加一个，点减号拿回一个。', count: '数好啦，选个数字吧。',
  link: '点数字，再点一样多的水果。', linkOrder: '点数字，再点一样多的水果。',
  order: '点一下装盘，再点就拿回。',
  more: PICK_TIP, less: PICK_TIP, odd: PICK_TIP,
  big: PAINT_TIP, small: PAINT_TIP, bothEnds: PAINT_TIP,
  color: SORT_TIP, size: SORT_TIP, spots: SORT_TIP, mixedSpots: SORT_TIP,
};
const RETRY = '卷卷，再看看，试一试。';
const CAFE_RETRY = {
  unlinked: '再连一对吧。', mismatch: '数数水果，再连一次吧。',
  food: '看看盘里的水果，和订单一样吗？',
};
const COUNT_FINISHED = '数完这张图了。';
const BERRY_RETRY = { few: '少了，再检查一下吧。', many: '多了，再检查一下吧。' };
const FIRST_ORDER_LIMIT = 10;
const SUBMIT_TEXT = {
  serve: '送餐', count: '数好了', link: '连好了', order: '递给小兔',
  linkOrder: '递给小兔', more: '选好了', less: '选好了', big: '涂好了',
  small: '涂好了', bothEnds: '涂好了', odd: '我选好了', color: '请看看',
  size: '请看看', spots: '请看看', mixedSpots: '请看看',
};
const SCENE_TASK = {
  count: '有几个？', link: '找一样多',
  more: '哪排多？', less: '哪排少？', big: '涂最大的', small: '涂最小的', bothEnds: '找最大和最小',
  odd: '哪个不同？', color: '按颜色分', size: '按大小分', spots: '看斑点', mixedSpots: '看斑点',
};
const PAINT = { orange: '橙色', blue: '蓝色', erase: '橡皮' };
const ATTEMPT_COOLDOWN = 340;
let nextOddIsFood;
let fruitDeck = [];
let praiseDeck = [];
let recentPraise = [];
try {
  recentPraise = (sessionStorage.getItem('forest-math.recent-praise') || '').split('|').filter(line => PRAISE.includes(line)).slice(-4);
} catch {}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export function scenesForVisit(moduleId) {
  return moduleId === 'restaurant' ? CAFE_SCENES : shuffle(SCENES[moduleId]);
}

function nextPraise() {
  if (!praiseDeck.length) praiseDeck = shuffle(PRAISE);
  // Four recent phrases stay out of play even when a fresh deck begins.
  const index = praiseDeck.findIndex(line => !recentPraise.includes(line));
  const [line] = praiseDeck.splice(index, 1);
  recentPraise = [...recentPraise.slice(-3), line];
  try { sessionStorage.setItem('forest-math.recent-praise', recentPraise.join('|')); } catch {}
  return line;
}

function drawFruit() {
  if (!fruitDeck.length) fruitDeck = shuffle(Object.keys(FRUITS));
  return fruitDeck.pop();
}

function range(maxNumber) {
  return maxNumber === 5 || maxNumber === 10 ? maxNumber : 3;
}

function sampleNumbers(maximum, count) {
  return shuffle(Array.from({ length: maximum }, (_, i) => i + 1)).slice(0, count);
}

export function roundPrompt(moduleId, level) {
  return ROUND_INFO[moduleId]?.[level - 1]?.[2] ?? '';
}

export function roundVoices() {
  const voices = new Set([...PRAISE, RETRY, ...Object.values(TIPS), ...Object.values(CAFE_RETRY), ...CHINESE.slice(1), ...Object.values(BERRY_RETRY)]);
  for (const rounds of Object.values(ROUND_INFO)) {
    for (const [, , prompt] of rounds) {
      voices.add(prompt);
    }
  }
  return [...voices];
}

function div(className, label) {
  const element = document.createElement('div');
  element.className = className;
  if (label) element.textContent = label;
  return element;
}

function button(className, label, action) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  if (label) element.textContent = label;
  if (action) element.addEventListener('click', action);
  return element;
}

function pressed(element, value) {
  element.setAttribute('aria-pressed', String(value));
}

function art(name, className = '', asset = name) {
  const wrapper = div('gm-art ' + className);
  wrapper.setAttribute('aria-hidden', 'true');
  const fallback = document.createElement('span');
  fallback.className = 'gm-art-fallback';
  fallback.textContent = ART[name];
  const image = document.createElement('img');
  image.alt = '';
  image.draggable = false;
  image.addEventListener('load', () => wrapper.classList.add('gm-art-loaded'), { once: true });
  image.src = 'assets/art/' + asset + '.webp';
  wrapper.append(fallback, image);
  return wrapper;
}

function actionIcon(className) {
  const element = document.createElement('span');
  element.className = className;
  element.setAttribute('aria-hidden', 'true');
  return element;
}

function pointerControls(root, canStart, isTap) {
  const sources = new Map();
  let active;
  let clickToSkip;
  const eventAbort = new AbortController();
  const { signal } = eventAbort;
  const cancel = () => {
    if (!active) return;
    const { owner, id, gesture } = active;
    active = undefined;
    clickToSkip = id;
    gesture?.cancel();
    if (owner?.hasPointerCapture(id)) owner.releasePointerCapture(id);
  };

  window.addEventListener('pointerdown', event => {
    if (event.isPrimary) clickToSkip = undefined;
  }, { capture: true, signal });
  root.addEventListener('pointerdown', event => {
    if (isTap || active || !event.isPrimary || event.button !== 0 || !canStart()) return;
    const origin = event.target.closest('[data-gm-pointer]');
    const start = sources.get(origin);
    if (!start) return;
    const id = event.pointerId;
    const owner = event.target.hasPointerCapture(id) ? event.target : undefined;
    active = { owner, start, id, x: event.clientX, y: event.clientY };
  }, { signal });

  window.addEventListener('pointermove', event => {
    if (!active || active.id !== event.pointerId) return;
    if (!active.gesture) {
      if (Math.hypot(event.clientX - active.x, event.clientY - active.y) < 6) return;
      active.gesture = active.start(active.x, active.y);
      if (!active.gesture) { active = undefined; return; }
      root.setPointerCapture(active.id);
      // The previous implicit owner's loss bubbles through root during this handoff.
      if (root.hasPointerCapture(active.id)) active.owner = root;
    }
    event.preventDefault();
    active.gesture.move(event.clientX, event.clientY);
  }, { passive: false, signal });

  window.addEventListener('pointerup', event => {
    if (!active || active.id !== event.pointerId) return;
    const gesture = active;
    active = undefined;
    if (!gesture.gesture) return;
    clickToSkip = event.pointerId;
    gesture.gesture.end(event.clientX, event.clientY);
  }, { signal });

  window.addEventListener('pointercancel', event => { if (active?.id === event.pointerId) cancel(); }, { signal });
  root.addEventListener('lostpointercapture', event => {
    if (active?.id === event.pointerId && event.target === active.owner) cancel();
  }, { signal });
  window.addEventListener('blur', cancel, { signal });
  root.addEventListener('click', event => {
    if (event.detail === 0 || clickToSkip === undefined) return;
    if (event.pointerId >= 0 && event.pointerId !== clickToSkip) return;
    clickToSkip = undefined;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, { capture: true, signal });

  return {
    register(element, start) {
      element.dataset.gmPointer = '';
      sources.set(element, start);
    },
    cancel,
    destroy() { cancel(); eventAbort.abort(); },
  };
}

function targetAt(zones, x, y, padding = 14) {
  const exact = document.elementFromPoint(x, y);
  if (!exact) return null;
  let nearest = null;
  let distance = Infinity;
  for (const [target, element] of zones) {
    if (element.contains(exact)) return target;
    const bounds = element.getBoundingClientRect();
    if (!bounds.width || !bounds.height) continue;
    const dx = Math.max(bounds.left - x, 0, x - bounds.right);
    const dy = Math.max(bounds.top - y, 0, y - bounds.bottom);
    const candidate = Math.hypot(dx, dy);
    if (candidate <= padding && candidate < distance) {
      nearest = target;
      distance = candidate;
    }
  }
  return nearest;
}

function objectGesture(ctx, source, zones, makeGhost, drop, firstX, firstY) {
  const ghost = makeGhost();
  ghost.classList.add('gm-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  if ('inert' in ghost) ghost.inert = true;
  const bounds = source.getBoundingClientRect();
  ghost.style.width = bounds.width + 'px';
  ghost.style.height = bounds.height + 'px';
  ctx.root.append(ghost);
  source.classList.add('gm-lifted');
  ctx.fx('pick');
  let hovered;
  const move = (x, y) => {
    ghost.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-55%)';
    const target = zones.get(targetAt(zones, x, y));
    if (target === hovered) return;
    hovered?.classList.remove('gm-hover-drop');
    hovered = target;
    hovered?.classList.add('gm-hover-drop');
  };
  const clear = () => {
    hovered?.classList.remove('gm-hover-drop');
    source.classList.remove('gm-lifted');
    ghost.remove();
  };
  move(firstX, firstY);
  return {
    move,
    cancel: clear,
    end(x, y) {
      const target = targetAt(zones, x, y);
      clear();
      if (target !== null) drop(target);
    },
  };
}

function cafeHint(ctx, tip, close) {
  const hint = div('gm-hint cafe-hint');
  const dismiss = button('gm-hint-close', '×', () => close(false));
  dismiss.setAttribute('aria-label', '关闭提示');
  hint.append(div('gm-hint-copy', tip), dismiss);
  ctx.hint.replaceChildren(hint);
}

function cafeAwning() {
  const awning = div('berry-awning');
  for (let i = 0; i < 14; i++) awning.append(document.createElement('i'));
  return awning;
}

function cafeStage(theme, teacher = false) {
  const stage = div(teacher ? 'berry-cafe cafe-teacher' : 'berry-cafe');
  stage.dataset.place = theme.place;
  const backdrop = theme.place === 'market' ? cafeAwning() : div('cafe-backdrop');
  backdrop.setAttribute('aria-hidden', 'true');
  stage.append(backdrop, div('berry-counter'));
  return stage;
}

function cafeRabbit(theme, serving = false) {
  const host = serving ? button('berry-rabbit') : div('berry-rabbit');
  if (serving) host.setAttribute('aria-label', '小兔米米，放下盘子的地方');
  host.append(art('rabbit', 'berry-rabbit-art', 'rabbit-' + theme.place));
  return host;
}

function listenButton() {
  const listen = button('berry-listen');
  listen.dataset.action = 'replay';
  listen.setAttribute('aria-label', '重听题目');
  listen.innerHTML = '<span class="sound-icon" aria-hidden="true"><i></i></span>';
  return listen;
}

function foodArt(food) {
  const image = document.createElement('img');
  image.className = 'berry-fruit-art';
  image.src = './assets/art/' + (food === 'strawberry' ? 'serve-strawberry' : food) + '.webp';
  image.alt = '';
  image.draggable = false;
  return image;
}

function animateBerry(root, from, target, concealTarget = true) {
  const to = target.getBoundingClientRect();
  const sprite = target.cloneNode();
  sprite.classList.add('berry-in-flight');
  Object.assign(sprite.style, { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' });
  root.append(sprite);
  if (concealTarget) target.style.visibility = 'hidden';
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  const animation = sprite.animate([
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + from.height / to.height + ')' },
    { transform: 'translate(0, -3px)', offset: .84 },
    { transform: 'none' },
  ], { duration: 250, easing: 'cubic-bezier(.24,.66,.25,1)' });
  const finish = () => {
    animation.onfinish = null;
    animation.cancel();
    sprite.remove();
    if (concealTarget) target.style.visibility = '';
  };
  animation.onfinish = finish;
  return finish;
}

let lastBerryOrder;
function drawBerryOrder() {
  // Re-entering the lesson or refreshing the page should offer a fresh order.
  try { lastBerryOrder = Number(sessionStorage.getItem('forest-math.last-berry-order')); } catch {}
  const choices = Array.from({ length: FIRST_ORDER_LIMIT }, (_, i) => i + 1)
    .filter(quantity => quantity !== lastBerryOrder);
  lastBerryOrder = choices[Math.floor(Math.random() * choices.length)];
  try { sessionStorage.setItem('forest-math.last-berry-order', String(lastBerryOrder)); } catch {}
  return lastBerryOrder;
}

function celebrateBerries(stage, rabbit, contents, mouth) {
  const image = rabbit.querySelector('img');
  const box = image.getBoundingClientRect();
  const ratio = image.naturalWidth / image.naturalHeight || 1;
  const width = Math.min(box.width, box.height * ratio);
  const height = width / ratio;
  const mouthX = box.left + (box.width - width) / 2 + mouth[0] * width;
  const mouthY = box.bottom - (1 - mouth[1]) * height;
  const scene = stage.getBoundingClientRect();
  const hearts = div('berry-hearts');
  hearts.setAttribute('aria-hidden', 'true');
  hearts.style.left = mouthX - scene.left + 'px';
  hearts.style.top = mouthY - scene.top + 'px';
  for (let i = 0; i < 3; i++) hearts.append(div('berry-heart', '♥'));
  stage.append(hearts);

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fruits = contents.querySelectorAll('.berry-dish-fruit:not([hidden])');
  const biteDuration = 560;
  const stagger = Math.min(110, 360 / Math.max(1, fruits.length - 1));
  stage.style.setProperty('--last-bite', (biteDuration + (fruits.length - 1) * stagger) + 'ms');
  fruits.forEach((fruit, index) => {
    const start = fruit.getBoundingClientRect();
    const dx = mouthX - start.left - start.width / 2;
    const dy = mouthY - start.top - start.height / 2;
    const arc = Math.min(height * .23, 85);
    fruit.animate([
      { transform: 'none' },
      { transform: `translate(${dx * .42}px, ${dy * .55 - arc}px) rotate(-16deg) scale(1.15)`, offset: .48 },
      { transform: `translate(${dx}px, ${dy}px) rotate(12deg) scale(.2)`, opacity: 1, offset: .94 },
      { transform: `translate(${dx}px, ${dy}px) scale(0)`, opacity: 0 },
    ], { duration: biteDuration, delay: index * stagger, easing: 'ease-in-out', fill: 'forwards' });
  });
}

function servingRound(ctx, level, maximum, parent = ctx.scene) {
  const food = ctx.fruit;
  const refillable = level === 1;
  let targetQuantity;
  let pool;
  if (refillable) {
    targetQuantity = drawBerryOrder();
    pool = Array(FIRST_ORDER_LIMIT).fill(food);
  } else {
    const minimum = maximum === 10 ? 5 : maximum === 5 ? 3 : 2;
    targetQuantity = minimum + Math.floor(Math.random() * (maximum - minimum + 1));
    const others = Object.keys(FRUITS).filter(name => name !== food);
    const other = others[Math.floor(Math.random() * others.length)];
    pool = shuffle([...Array(targetQuantity + 1).fill(food), other, other]);
  }
  const activity = div('berry-activity');
  const stage = cafeStage(ctx.theme);
  const rabbit = cafeRabbit(ctx.theme, true);
  const speech = div('berry-order');
  speech.innerHTML = `<span class="shell-sr-only">订单，${FRUITS[food]}，数量 ${targetQuantity}</span><strong aria-hidden="true">${targetQuantity}</strong>
    <span class="berry-order-pictures" aria-hidden="true"></span>`;
  speech.append(listenButton());
  const pictures = speech.querySelector('.berry-order-pictures');
  pictures.style.setProperty('--order-columns', targetQuantity > 4 ? 5 : Math.min(2, targetQuantity));
  pictures.classList.toggle('cafe-order-many', targetQuantity > 4);
  pictures.append(...Array.from({ length: targetQuantity }, () => foodArt(food)));
  const dish = div('berry-dish');
  const dishSurface = button('berry-dish-surface', '', () => {
    if (!ctx.playing()) return;
    armDish(!armed);
  });
  dishSurface.setAttribute('aria-label', '选中餐盘，再点米米送餐');
  const contents = div('berry-contents');
  const guides = Array.from({ length: targetQuantity }, () => div('berry-guide'));
  contents.append(...guides);
  const correction = div('berry-correction');
  correction.setAttribute('aria-hidden', 'true');
  correction.hidden = true;
  dish.append(dishSurface, contents, correction);
  const count = div(refillable ? 'cafe-plate-count' : 'shell-sr-only');
  count.setAttribute('role', 'status');
  count.setAttribute('aria-atomic', 'true');
  count.innerHTML = '<span class="shell-sr-only">盘中有 </span><b></b><span class="shell-sr-only"> 个水果</span>';
  const currentQuantity = count.querySelector('b');
  dish.append(count);
  const frame = div('cafe-stage-content');
  frame.append(rabbit, speech, dish);
  stage.append(frame);

  const tray = div('berry-tray');
  const cards = div('berry-cards');
  cards.setAttribute('role', 'group');
  cards.setAttribute('aria-label', refillable ? '调整盘里的水果数量' : '点水果装盘，再点拿回');
  if (refillable) {
    activity.classList.add('cafe-single-order');
  } else {
    activity.classList.add('cafe-mixed');
    const rows = Math.ceil(pool.length / (pool.length > 9 ? 5 : 4));
    activity.style.setProperty('--rows', rows);
    activity.style.setProperty('--columns', Math.ceil(pool.length / rows));
  }
  tray.append(cards);
  activity.append(stage, tray);
  parent.append(activity);

  const destinations = new Map([['dish', dish], ['tray', tray]]);
  const pieces = [];
  const served = new Set();
  let supply, takeBack;
  if (refillable) {
    supply = button('berry-card cafe-supply', '', () => addOne());
    supply.setAttribute('aria-label', '加一个' + FRUITS[food]);
    const plus = actionIcon('cafe-add-mark');
    plus.textContent = '+1';
    supply.append(foodArt(food), plus);
    takeBack = button('cafe-take-back', '−1', () => move([...served].at(-1), false));
    takeBack.setAttribute('aria-label', '拿回一个' + FRUITS[food]);
    cards.append(takeBack, supply);
    ctx.pointer.register(supply, (x, y) => objectGesture(ctx, supply, destinations, () => foodArt(food),
      target => { if (target === 'dish') addOne(true); }, x, y));
  }
  function addOne(dragged = false) {
    move(pieces.find(piece => !served.has(piece)), true, dragged);
  }
  let armed = false;
  function armDish(value) {
    armed = value;
    pressed(dishSurface, armed);
    rabbit.classList.toggle('berry-is-ready', armed);
  }
  function refreshCount() {
    currentQuantity.textContent = String(served.size);
    contents.classList.toggle('cafe-dish-many', Math.max(served.size, targetQuantity) > 4);
    contents.style.setProperty('--dish-columns', refillable ? 5 : Math.ceil(Math.max(served.size, targetQuantity) / 2));
    dish.dataset.count = String(served.size);
    guides.forEach((slot, index) => { slot.hidden = index < served.size; });
    if (refillable) {
      supply.disabled = served.size === FIRST_ORDER_LIMIT;
      takeBack.disabled = !served.size;
    }
  }
  refreshCount();
  armDish(false);

  const flights = new Map();
  function finishFlights() {
    for (const finish of flights.values()) finish();
    flights.clear();
  }
  ctx.cleanup.push(finishFlights);
  function move(piece, toDish, dragged = false) {
    if (!piece || !ctx.playing() || served.has(piece) === toDish) return;
    flights.get(piece)?.();
    flights.delete(piece);
    const { card, fruit, name } = piece;
    const from = (toDish ? card : fruit).firstElementChild.getBoundingClientRect();
    if (toDish) served.add(piece);
    else served.delete(piece);
    correction.hidden = true;
    delete dish.dataset.review;
    armDish(false);
    if (!refillable) {
      pressed(card, toDish);
      card.setAttribute('aria-label', name + (toDish ? '已装盘，点一下拿回' : '，点一下装盘'));
    }
    fruit.hidden = !toDish;
    refreshCount();
    if (!dragged && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const target = (toDish ? fruit : card).firstElementChild;
      flights.set(piece, animateBerry(ctx.root, from, target, toDish || !refillable));
    }
    ctx.changed();
    ctx.fx(toDish ? 'drop' : 'return', served.size);
  }

  for (const [index, ingredient] of pool.entries()) {
    const name = FRUITS[ingredient] + (refillable ? '' : '，第 ' + (index + 1) + ' 张');
    const card = supply ?? button('berry-card', '', () => move(piece, !served.has(piece)));
    const fruit = button('berry-dish-fruit', '', () => {
      const returnFocus = document.activeElement === fruit;
      move(piece, false);
      if (returnFocus) card.focus({ preventScroll: true });
    });
    const piece = { card, fruit, ingredient, name };
    pieces.push(piece);
    if (!refillable) {
      const filled = actionIcon('berry-card-filled');
      filled.textContent = '✓';
      card.append(foodArt(ingredient), filled);
      card.setAttribute('aria-label', name + '，点一下装盘');
      pressed(card, false);
      cards.append(card);
      ctx.pointer.register(card, (x, y) => {
        if (served.has(piece)) return;
        return objectGesture(ctx, card, destinations, () => foodArt(ingredient),
          target => move(piece, target === 'dish', true), x, y);
      });
    }
    fruit.classList.toggle('cafe-other-fruit', ingredient !== food);
    fruit.append(foodArt(ingredient));
    fruit.setAttribute('aria-label', '拿回' + name);
    fruit.hidden = true;
    contents.insertBefore(fruit, guides[0]);

    ctx.pointer.register(fruit, (x, y) => objectGesture(ctx, fruit, destinations, () => foodArt(ingredient),
      target => move(piece, target === 'dish', true), x, y));
  }
  const rabbitZone = new Map([['rabbit', rabbit]]);
  window.addEventListener('resize', ctx.pointer.cancel);
  ctx.cleanup.push(() => window.removeEventListener('resize', ctx.pointer.cancel));
  ctx.pointer.register(dishSurface, (x, y) => objectGesture(ctx, dish, rabbitZone,
    () => dish.cloneNode(true), () => ctx.submit(), x, y));
  rabbit.addEventListener('click', () => { if (armed) ctx.submit(); });
  const hasOtherFood = () => [...served].some(piece => piece.ingredient !== food);
  return {
    correct: () => served.size === targetQuantity && !hasOtherFood(),
    retry() {
      const tooFew = served.size < targetQuantity;
      const wrongFood = hasOtherFood();
      dish.dataset.review = wrongFood ? 'food' : tooFew ? 'few' : 'many';
      correction.replaceChildren(div('shell-sr-only', wrongFood ? '看看水果' : tooFew ? '少了' : '多了'));
      correction.dataset.sign = wrongFood ? '' : tooFew ? '+' : '−';
      if (wrongFood) correction.append(foodArt(food));
      correction.hidden = false;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        dish.animate([0, -4, 4, -2, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), {
          duration: 300, easing: 'ease-in-out',
        });
      }
      return wrongFood ? CAFE_RETRY.food : tooFew ? BERRY_RETRY.few : BERRY_RETRY.many;
    },
    celebrate() {
      armDish(false);
      finishFlights();
      correction.hidden = true;
      speech.querySelector('strong').textContent = '✓';
      speech.querySelector('.shell-sr-only').textContent = '刚刚好！';
      speech.querySelector('.berry-listen').disabled = true;
      celebrateBerries(stage, rabbit, contents, ctx.theme.mouth);
    },
  };
}

function housePicture(feature) {
  return actionIcon('house-picture house-' + feature);
}

function rankPicture(highlight) {
  const bars = actionIcon('rank-picture rank-' + highlight);
  for (let i = 0; i < 3; i++) bars.append(document.createElement('i'));
  return bars;
}

function taskPicture(kind) {
  const cue = actionIcon('task-picture task-' + kind);
  switch (kind) {
    case 'size': cue.append(housePicture('small'), housePicture('large')); break;
    case 'spots':
    case 'mixedSpots': cue.append(housePicture('plain'), housePicture('spotted')); break;
    case 'color': cue.append(actionIcon('paint-swatches')); break;
    case 'more': cue.append(rankPicture('more')); break;
    case 'less': cue.append(rankPicture('less')); break;
    case 'big': cue.append(rankPicture('high')); break;
    case 'small': cue.append(rankPicture('low')); break;
    case 'bothEnds': cue.append(rankPicture('both')); break;
    case 'odd':
      for (const shape of ['circle', 'diamond', 'circle']) cue.append(actionIcon('odd-' + shape));
      break;
    case 'link': cue.append(actionIcon('link-picture')); break;
    case 'count': cue.textContent = '?'; break;
  }
  return cue;
}

function pictureDesk(parent, kind, theme) {
  const title = SCENE_TASK[kind];
  const desk = div('cafe-desk');
  const stage = cafeStage(theme, true);
  const speech = div('berry-order cafe-caption');
  const caption = div('cafe-caption-text shell-sr-only', title);
  const picture = taskPicture(kind);
  const feedback = actionIcon('task-feedback');
  feedback.hidden = true;
  speech.append(caption, picture, feedback, listenButton());
  const frame = div('cafe-stage-content');
  const guide = theme.host ? div('berry-rabbit') : cafeRabbit(theme);
  if (theme.host) guide.append(art(theme.host, 'berry-rabbit-art'));
  frame.append(guide, speech);
  stage.append(frame);
  const work = div('cafe-work');
  desk.append(stage, work);
  parent.append(desk);
  return {
    work, frame,
    prompt(text = title, retry = false) {
      caption.textContent = text;
      picture.hidden = retry;
      feedback.hidden = !retry;
      if (retry) feedback.textContent = text === '少了' ? '+' : text === '多了' ? '−' : '↻';
      speech.classList.toggle('cafe-try', retry);
    },
    celebrate() {
      caption.textContent = '✓';
      picture.hidden = true;
      feedback.hidden = false;
      feedback.textContent = '✓';
      speech.classList.remove('cafe-try');
      speech.querySelector('button').disabled = true;
      const star = div('cafe-gold-star', '★');
      star.setAttribute('aria-hidden', 'true');
      frame.append(star);
    },
  };
}

function resetControl(label, action) {
  const control = button('cafe-reset', '↺', action);
  control.setAttribute('aria-label', label);
  control.title = label;
  return control;
}

function countRound(ctx) {
  const quantity = 1 + Math.floor(Math.random() * 10);
  const others = Array.from({ length: 10 }, (_, i) => i + 1).filter(n => n !== quantity);
  const choices = shuffle([quantity, ...shuffle(others).slice(0, 2)]);
  const desk = pictureDesk(ctx.scene, 'count', ctx.theme);
  const tray = div('gm-count-tray cafe-count-work');
  tray.setAttribute('role', 'list');
  tray.setAttribute('aria-label', FRUITS[ctx.fruit]);
  const columns = Math.min(quantity, quantity > 6 ? 5 : 3);
  tray.style.setProperty('--columns', columns);
  tray.style.setProperty('--rows', Math.ceil(quantity / columns));
  for (let i = 0; i < quantity; i++) {
    const item = div('cafe-picture-fruit');
    item.setAttribute('role', 'listitem');
    const picture = foodArt(ctx.fruit);
    picture.alt = FRUITS[ctx.fruit];
    item.append(picture);
    tray.append(item);
  }
  desk.work.append(tray);

  const answers = div('gm-answer-row');
  answers.setAttribute('role', 'group');
  answers.setAttribute('aria-label', '选择水果的数量');
  let selected;
  let answer;
  for (const number of choices) {
    const choice = button('gm-number-choice', String(number), () => {
      if (!ctx.playing() || selected === choice) return;
      if (selected) pressed(selected, false);
      selected = choice;
      answer = number;
      pressed(choice, true);
      ctx.changed();
      ctx.submit();
    });
    pressed(choice, false);
    answers.append(choice);
  }
  ctx.tools.append(answers);

  return {
    correct: () => answer === quantity,
    retry() {
      const few = answer < quantity;
      desk.prompt(few ? '少了' : '多了', true);
      return few ? BERRY_RETRY.few : BERRY_RETRY.many;
    },
    celebrate() {
      for (const choice of answers.children) choice.disabled = true;
      desk.celebrate();
    },
  };
}

function linkRound(ctx, maximum, advanced, parent = ctx.scene) {
  const groups = sampleNumbers(maximum, advanced && maximum > 3 ? 4 : 3);
  const pictureOrder = shuffle(groups);
  const fruit = ctx.fruit;
  const linked = new Map();
  const left = new Map();
  const right = new Map();
  const nodes = { left, right };
  const desk = pictureDesk(parent, 'link', ctx.theme);
  const play = div('cafe-link-work');
  const board = div('gm-link-board');
  const numbers = div('gm-link-column gm-link-numbers');
  const pictures = div('gm-link-column gm-link-pictures');
  const threads = div('gm-threads');
  threads.setAttribute('aria-hidden', 'true');
  board.append(numbers, pictures, threads);
  let selected;
  let loose;
  const countStatus = div('shell-sr-only');
  countStatus.setAttribute('role', 'status');

  function point(element) {
    const anchor = element.querySelector('.gm-link-anchor').getBoundingClientRect();
    return [anchor.left + anchor.width / 2, anchor.top + anchor.height / 2];
  }

  function draw(line, from, to, bounds) {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    line.style.left = from[0] - bounds.left + 'px';
    line.style.top = from[1] - bounds.top + 'px';
    line.style.width = Math.hypot(dx, dy) + 'px';
    line.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
  }

  function redraw() {
    const bounds = threads.getBoundingClientRect();
    if (!bounds.width) return;
    for (const [number, { quantity, line }] of linked) {
      draw(line, point(left.get(number)), point(right.get(quantity)), bounds);
    }
    if (loose) draw(loose.line, point(loose.origin), loose.to, bounds);
  }

  function removeLink(number) {
    linked.get(number)?.line.remove();
    linked.delete(number);
  }

  function refresh() {
    board.classList.remove('cafe-link-review');
    for (const side of ['left', 'right']) {
      for (const [value, item] of nodes[side]) {
        item.classList.remove('cafe-review-card');
        pressed(item, selected?.side === side && selected.value === value);
        const owner = side === 'left' ? value : [...linked].find(([, entry]) => entry.quantity === value)?.[0];
        item.classList.toggle('cafe-connected', linked.has(owner));
      }
    }
    desk.prompt();
    clearButton.disabled = !linked.size;
    board.dataset.next = selected ? (selected.side === 'left' ? 'right' : 'left') : '';
    redraw();
  }

  function connect(firstSide, first, second) {
    if (!ctx.playing()) return;
    const [number, quantity] = firstSide === 'left' ? [first, second] : [second, first];
    const existing = linked.get(number)?.quantity;
    const other = [...linked].find(([, entry]) => entry.quantity === quantity)?.[0];
    removeLink(number);
    if (existing !== quantity) {
      if (other !== undefined) removeLink(other);
      const line = div('gm-string');
      threads.append(line);
      linked.set(number, { quantity, line });
    }
    selected = undefined;
    refresh();
    ctx.changed();
    ctx.fx('drop');
  }

  function choose(side, value) {
    if (!ctx.playing()) return;
    if (selected && selected.side !== side) { connect(selected.side, selected.value, value); return; }
    selected = selected?.value === value ? undefined : { side, value };
    if (selected) ctx.fx('pick');
    refresh();
  }

  function endpoint(side, value) {
    const item = button('gm-link-card', '', () => choose(side, value));
    const anchor = actionIcon('gm-link-anchor');
    if (side === 'left') {
      item.append(div('gm-link-number', String(value)), anchor);
      item.setAttribute('aria-label', '数字 ' + value);
    } else {
      const fruitGroup = div('gm-picture-group');
      fruitGroup.style.setProperty('--fruit-cols', Math.min(value, value > 6 ? 5 : 3));
      for (let index = 0; index < value; index++) fruitGroup.append(foodArt(fruit));
      item.append(fruitGroup, anchor);
      item.setAttribute('aria-label', '第 ' + (pictureOrder.indexOf(value) + 1) + ' 张图，' + FRUITS[fruit]);
    }
    const targets = nodes[side === 'left' ? 'right' : 'left'];
    ctx.pointer.register(item, (x, y) => {
      const line = div('gm-string');
      threads.append(line);
      loose = { line, origin: item, to: [x, y] };
      ctx.fx('pick');
      const clear = () => { line.remove(); loose = undefined; };
      return {
        move(clientX, clientY) { loose.to = [clientX, clientY]; redraw(); },
        cancel: clear,
        end(clientX, clientY) {
          const target = targetAt(targets, clientX, clientY, 15);
          clear();
          if (target !== null) connect(side, value, target);
        },
      };
    });
    nodes[side].set(value, item);
    return item;
  }

  for (const number of groups) numbers.append(endpoint('left', number));
  for (const [index, quantity] of pictureOrder.entries()) {
    let counted = 0;
    const explore = button('gm-subtle shell-sr-only', '逐个数第 ' + (index + 1) + ' 张图的' + FRUITS[fruit], () => {
      if (!ctx.playing()) return;
      counted = counted % quantity + 1;
      const word = CHINESE[counted];
      countStatus.textContent = word + (counted === quantity ? '，' + COUNT_FINISHED : '');
      ctx.speak(word);
    });
    explore.addEventListener('focus', () => explore.classList.remove('shell-sr-only'));
    explore.addEventListener('blur', () => explore.classList.add('shell-sr-only'));
    const picture = div('gm-picture-card');
    picture.append(endpoint('right', quantity), explore);
    pictures.append(picture);
  }

  const clearButton = resetControl('重新连线', () => {
    if (!ctx.playing() || !linked.size) return;
    for (const number of linked.keys()) removeLink(number);
    selected = undefined;
    refresh();
    ctx.changed();
    ctx.fx('drop');
  });
  play.append(board, countStatus);
  desk.work.append(play);
  ctx.tools.append(clearButton);
  const observer = new ResizeObserver(redraw);
  observer.observe(board);
  for (const element of [...left.values(), ...right.values()]) observer.observe(element);
  ctx.cleanup.push(() => observer.disconnect());
  refresh();
  return {
    correct: () => groups.every(number => linked.get(number)?.quantity === number),
    retry() {
      const unfinished = linked.size < groups.length;
      board.classList.add('cafe-link-review');
      for (const [number, item] of left) {
        const pair = linked.get(number);
        const revisit = unfinished ? !pair : pair.quantity !== number;
        item.classList.toggle('cafe-review-card', revisit);
        if (pair) pair.line.classList.toggle('cafe-review-line', revisit);
      }
      desk.prompt(unfinished ? '再连一对' : '再数一数', true);
      return unfinished ? CAFE_RETRY.unlinked : CAFE_RETRY.mismatch;
    },
    celebrate: desk.celebrate,
    redraw, reset: clearButton,
  };
}

function linkedMeal(ctx, maximum) {
  const linkPanel = div('cafe-step');
  const mealPanel = div('cafe-step');
  ctx.scene.append(linkPanel, mealPanel);
  const links = linkRound(ctx, maximum, true, linkPanel);
  const meal = servingRound(ctx, 5, maximum, mealPanel);
  const back = button('cafe-reset cafe-back-step', '↶', () => {
    if (!ctx.playing()) return;
    open(true);
    ctx.speak(TIPS.linkOrder);
    linkPanel.querySelector('.gm-link-card').focus({ preventScroll: true });
  });
  back.setAttribute('aria-label', '返回连线');
  back.title = '返回连线';
  ctx.tools.append(back);
  let linking;
  function open(showLinks) {
    ctx.pointer.cancel();
    linking = showLinks;
    linkPanel.hidden = !linking;
    mealPanel.hidden = linking;
    links.reset.hidden = !linking;
    back.hidden = linking;
    ctx.changed();
    ctx.setStage(linking ? 'linkOrder' : 'order',
      linking ? TIPS.linkOrder : SERVING_PROMPT);
    if (linking) links.redraw();
  }
  open(true);
  return {
    correct: () => linking ? links.correct() : meal.correct(),
    retry: () => linking ? links.retry() : meal.retry(),
    advance() {
      if (!linking) return false;
      open(false);
      ctx.fx('success');
      ctx.speak(SERVING_PROMPT);
      mealPanel.querySelector('.berry-card').focus({ preventScroll: true });
      return true;
    },
    celebrate: meal.celebrate,
  };
}

function compareRound(ctx, maximum, more) {
  const amounts = sampleNumbers(maximum, 2);
  const lanes = [];
  const play = div('gm-workbench gm-compare');
  let answer = -1;
  for (const [index, amount] of amounts.entries()) {
    const lane = button('gm-lane', '', () => {
      if (!ctx.playing() || answer === index) return;
      answer = index;
      lanes.forEach((element, position) => pressed(element, position === index));
      ctx.changed();
      ctx.fx('pick');
      ctx.submit();
    });
    lane.setAttribute('aria-label', index === 0 ? '第一排车' : '第二排车');
    pressed(lane, false);
    const slots = div('gm-lane-slots');
    const largest = Math.max(...amounts);
    const columns = Math.min(largest, 5);
    slots.style.setProperty('--gm-columns', String(columns));
    const capacity = columns * Math.ceil(largest / columns);
    for (let slotIndex = 0; slotIndex < capacity; slotIndex++) {
      const slot = div('gm-lane-slot');
      if (slotIndex < amount) slot.append(art('car', 'gm-moving-car'));
      slots.append(slot);
    }
    lane.append(slots);
    lanes.push(lane);
    play.append(lane);
  }
  ctx.scene.append(play);
  return {
    correct: () => amounts[answer] === (more ? Math.max(...amounts) : Math.min(...amounts)),
    celebrate() { lanes[answer].classList.add('gm-driving'); },
  };
}

function paintRound(ctx, maximum, mode) {
  const count = maximum === 3 ? 2 + Math.floor(Math.random() * 2) : maximum === 5 ? 4 : 5;
  const values = sampleNumbers(maximum, count);
  const options = mode === 'bothEnds' ? ['orange', 'blue', 'erase'] : [mode === 'big' ? 'orange' : 'blue', 'erase'];
  const history = [];
  const cards = new Map();
  const tools = new Map();
  const svgNS = 'http://www.w3.org/2000/svg';
  let tool = options[0];
  const play = div('gm-workbench gm-paint');
  const palette = div('gm-palette');
  const cardsRow = div('gm-paint-cards');
  const undo = button('gm-subtle gm-undo', '↶', () => {
    if (!ctx.playing() || !history.length) return;
    const { value, added, removed } = history.pop();
    added?.remove();
    if (removed) cards.get(value).ink.append(...removed);
    updateAnswer(value);
  });
  undo.setAttribute('aria-label', '撤销');
  undo.disabled = true;

  function updateAnswer(value) {
    const { card, ink } = cards.get(value);
    const color = ink.lastElementChild?.dataset.color;
    card.dataset.gmPaint = color || '';
    card.setAttribute('aria-label', '车牌 ' + value + '，' + (PAINT[color] || '未涂色'));
    undo.disabled = !history.length;
    ctx.changed();
    ctx.fx('drop');
  }

  function erase(value) {
    const { ink } = cards.get(value);
    if (!ink.childElementCount) return;
    history.push({ value, removed: Array.from(ink.children) });
    ink.replaceChildren();
    updateAnswer(value);
  }

  function addStroke(value, shape) {
    const node = document.createElementNS(svgNS, shape);
    node.dataset.color = tool;
    cards.get(value).ink.append(node);
    return node;
  }

  function brush(value, firstX, firstY) {
    if (tool === 'erase') {
      return { move() {}, cancel() {}, end() { erase(value); } };
    }
    const { ink } = cards.get(value);
    const stroke = addStroke(value, 'polyline');
    // Use the plate as the coordinate system even when the pointer leaves it.
    const move = (x, y) => {
      const point = ink.createSVGPoint();
      point.x = x;
      point.y = y;
      const local = point.matrixTransform(ink.getScreenCTM().inverse());
      const points = stroke.points;
      const previous = points.numberOfItems && points.getItem(points.numberOfItems - 1);
      if (previous && previous.x === local.x && previous.y === local.y) return;
      points.appendItem(local);
      if (points.numberOfItems === 1) {
        const tip = ink.createSVGPoint();
        tip.x = local.x + .01;
        tip.y = local.y;
        points.appendItem(tip);
      }
    };
    const finish = () => {
      history.push({ value, added: stroke });
      updateAnswer(value);
    };
    move(firstX, firstY);
    return { move, cancel: finish, end(x, y) { move(x, y); finish(); } };
  }

  function tap(value, event) {
    if (!ctx.playing()) return;
    if (tool === 'erase') { erase(value); return; }
    if (event.detail && !ctx.root.classList.contains('gm-tap-only')) {
      brush(value, event.clientX, event.clientY).end(event.clientX, event.clientY);
      return;
    }
    // A keyboard activation or tap-only selection colors the plate in one action.
    const fill = addStroke(value, 'rect');
    fill.setAttribute('width', '100%');
    fill.setAttribute('height', '100%');
    fill.setAttribute('rx', '42');
    history.push({ value, added: fill });
    updateAnswer(value);
  }

  for (const option of options) {
    const item = button('gm-paint-tool gm-tool-' + option, '', () => {
      if (!ctx.playing() || tool === option) return;
      tool = option;
      for (const [name, element] of tools) pressed(element, name === option);
      ctx.fx('pick');
    });
    item.setAttribute('aria-label', PAINT[option]);
    item.append(actionIcon('gm-pen'));
    if (option !== 'erase') {
      const largest = option === 'orange';
      item.setAttribute('aria-label', PAINT[option] + (largest ? '，涂最大的数字' : '，涂最小的数字'));
      item.append(rankPicture(largest ? 'high' : 'low'));
    }
    pressed(item, tool === option);
    tools.set(option, item);
    palette.append(item);
  }
  palette.append(undo);

  for (const value of values) {
    const card = button('gm-car-card', '', event => tap(value, event));
    const plate = div('gm-car-plate');
    const ink = document.createElementNS(svgNS, 'svg');
    ink.classList.add('gm-brush-ink');
    ink.setAttribute('viewBox', '0 0 1000 1000');
    ink.setAttribute('preserveAspectRatio', 'none');
    ink.setAttribute('aria-hidden', 'true');
    plate.append(ink, div('gm-car-value', String(value)));
    card.append(art('car', 'gm-parked-car'), plate);
    cards.set(value, { card, ink });
    card.setAttribute('aria-label', '车牌 ' + value + '，未涂色');
    ctx.pointer.register(card, (x, y) => brush(value, x, y));
    cardsRow.append(card);
  }

  cardsRow.style.setProperty('--card-columns', values.length < 4 ? values.length : values.length === 4 ? 2 : 3);
  play.append(palette, cardsRow);
  ctx.scene.append(play);
  return {
    correct() {
      const expected = new Map();
      if (mode !== 'small') expected.set(Math.max(...values), 'orange');
      if (mode !== 'big') expected.set(Math.min(...values), 'blue');
      return values.every(value => (cards.get(value).card.dataset.gmPaint || '') === (expected.get(value) || ''));
    },
    celebrate() { play.classList.add('gm-driving'); },
  };
}

function oddRound(ctx) {
  const play = div('gm-workbench gm-odd');
  const foods = shuffle(Object.entries(FRUITS));
  const animals = shuffle([['squirrel', '松鼠'], ['cat', '小猫'], ['fox', '小狐狸'], ['rabbit', '小兔'], ['bear', '小熊'], ['owl', '猫头鹰']]);
  const oddIsFood = nextOddIsFood ?? (Math.random() < .5);
  nextOddIsFood = !oddIsFood;
  const odd = (oddIsFood ? foods : animals)[0];
  const pair = (oddIsFood ? animals : foods).slice(0, 2);
  const options = shuffle([odd, ...pair]);
  const buttons = new Map();
  let selected;
  for (const [id, name] of options) {
    const item = button('gm-odd-item', '', () => {
      if (!ctx.playing() || selected === id) return;
      selected = id;
      for (const [choice, element] of buttons) pressed(element, choice === id);
      ctx.changed();
      ctx.fx('pick');
      ctx.submit();
    });
    item.setAttribute('aria-label', name);
    item.append(Object.hasOwn(FRUITS, id) ? foodArt(id) : art(id));
    pressed(item, false);
    buttons.set(id, item);
    play.append(item);
  }
  ctx.scene.append(play);
  return {
    correct: () => selected === odd[0],
    celebrate: () => buttons.get(selected).classList.add('gm-odd-found'),
  };
}

const CREATURE_COLORS = { red: '红色', blue: '蓝色', green: '绿色' };
const SIZE_LABELS = { small: '小', large: '大' };
const PATTERN_LABELS = { plain: '没有斑点', spotted: '有斑点' };

function creature({ color = 'green', size = 'large', pattern = 'plain' }) {
  const holder = div('gm-creature gm-creature-' + color + ' gm-creature-' + size);
  holder.setAttribute('aria-hidden', 'true');
  const body = div('gm-creature-body');
  body.append(actionIcon('gm-creature-ear gm-ear-left'), actionIcon('gm-creature-ear gm-ear-right'),
    actionIcon('gm-creature-eye gm-eye-left'), actionIcon('gm-creature-eye gm-eye-right'), actionIcon('gm-creature-mouth'));
  if (pattern === 'spotted') {
    for (let index = 1; index <= 3; index++) body.append(actionIcon('gm-spot gm-spot-' + index));
  }
  holder.append(body);
  return holder;
}

function sortRound(ctx, mode) {
  const colors = shuffle(Object.keys(CREATURE_COLORS));
  const byColor = mode === 'color';
  const bySize = mode === 'size';
  const labels = byColor ? CREATURE_COLORS : bySize ? SIZE_LABELS : PATTERN_LABELS;
  const destinations = byColor ? colors.slice(0, 2) : Object.keys(labels);
  let pets;
  if (mode === 'mixedSpots') {
    // Each color occurs with both patterns, so color alone never solves this round.
    pets = colors.slice(0, 2 + Math.floor(Math.random() * 2)).flatMap(color =>
      destinations.map(pattern => ({ key: pattern, appearance: { color, pattern } })));
  } else {
    const total = 4 + Math.floor(Math.random() * 2);
    const keys = [...destinations, ...Array.from({ length: total - 2 }, () => destinations[Math.floor(Math.random() * 2)])];
    pets = keys.map(key => ({
      key, appearance: byColor ? { color: key } : bySize ? { size: key, color: colors[0] } : { pattern: key, color: colors[0] },
    }));
  }
  pets = shuffle(pets);
  const play = div('gm-workbench gm-sort');
  const yard = div('gm-yard gm-drop');
  const yardButton = button('gm-zone-title', '↶', () => sendSelected('yard'));
  const available = div('gm-creature-row');
  yardButton.setAttribute('aria-label', '放回院子');
  yard.append(yardButton, available);
  const nests = div('gm-nests');
  const zones = new Map([['yard', yard]]);
  const contents = new Map([['yard', available]]);
  const location = pets.map(() => 'yard');
  const itemButtons = [];
  let selected;

  function refresh() {
    for (const [index, item] of itemButtons.entries()) pressed(item, selected === index);
    yardButton.hidden = selected === undefined || location[selected] === 'yard';
    for (const [key, zone] of zones) zone.classList.toggle('gm-open-zone', selected !== undefined && key !== location[selected]);
  }

  function sendSelected(destination) {
    if (selected !== undefined) move(selected, destination);
  }

  function move(index, destination) {
    if (!ctx.playing()) return;
    if (location[index] !== destination) {
      location[index] = destination;
      contents.get(destination).append(itemButtons[index]);
      ctx.changed();
      ctx.fx('drop');
    }
    selected = undefined;
    refresh();
  }

  yard.addEventListener('click', event => {
    if (event.target === yard || event.target === available) sendSelected('yard');
  });

  for (const destination of shuffle(destinations)) {
    const nest = div('gm-nest gm-drop gm-nest-' + (mode === 'color' ? destination : 'neutral'));
    const title = button('gm-nest-title', '', () => sendSelected(destination));
    const occupants = div('gm-creature-row gm-occupants');
    const label = labels[destination] + (mode === 'size' ? '窝' : '的窝');
    const symbol = housePicture(destination);
    symbol.classList.add('gm-symbol-' + destination);
    title.setAttribute('aria-label', label);
    title.append(symbol);
    nest.append(title, occupants);
    nest.addEventListener('click', event => {
      if (event.target === nest || event.target === occupants) sendSelected(destination);
    });
    contents.set(destination, occupants);
    zones.set(destination, nest);
    nests.append(nest);
  }

  for (const [index, { appearance }] of pets.entries()) {
    const item = button('gm-creature-button', '', () => {
      if (!ctx.playing()) return;
      if (selected !== undefined && location[selected] !== location[index]) {
        move(selected, location[index]);
        return;
      }
      selected = selected === index ? undefined : index;
      if (selected !== undefined) ctx.fx('pick');
      refresh();
    });
    const characteristics = [CREATURE_COLORS[appearance.color], SIZE_LABELS[appearance.size], PATTERN_LABELS[appearance.pattern]].filter(Boolean);
    item.setAttribute('aria-label', '宠物 ' + (index + 1) + '，' + characteristics.join('，'));
    item.append(creature(appearance));
    ctx.pointer.register(item, (x, y) => objectGesture(ctx, item, zones, () => creature(appearance),
      destination => move(index, destination), x, y));
    itemButtons.push(item);
    available.append(item);
  }

  refresh();
  play.append(yard, nests);
  ctx.scene.append(play);
  return {
    correct: () => pets.every(({ key }, index) => key === location[index]),
    celebrate: () => nests.classList.add('gm-nests-home'),
  };
}

function buildRound(ctx, moduleId, level, maximum, kind) {
  if (moduleId === 'restaurant') {
    if (level === 2) return countRound(ctx);
    if (level === 3) return linkRound(ctx, maximum, false);
    if (level === 5) return linkedMeal(ctx, maximum);
    return servingRound(ctx, level, maximum);
  }
  if (moduleId === 'parking') {
    return level < 3 ? compareRound(ctx, maximum, level === 1) : paintRound(ctx, maximum, kind);
  }
  return level === 1 ? oddRound(ctx) : sortRound(ctx, kind);
}

export function startRound(host, {
  moduleId, level, theme = SCENES[moduleId]?.[level - 1], maxNumber = 3, inputMode = 'both', speak = () => {}, fx = () => {},
  onComplete = () => {}, onAttempt = () => {}, onPromptChange = () => {}, autoDifficulty = false, assistance = false,
}) {
  const info = ROUND_INFO[moduleId]?.[level - 1];
  const [skill, kind] = info || [];
  if (!kind) throw new RangeError('Unknown forest round: ' + moduleId + ' / ' + level);
  const maximum = range(maxNumber);
  const restaurant = moduleId === 'restaurant';
  const directChoice = ['count', 'more', 'less', 'odd'].includes(kind);
  const root = div('gm-round gm-lesson gm-' + moduleId + ' gm-round-' + kind);
  if (inputMode === 'tap') root.classList.add('gm-tap-only');
  root.dataset.level = String(level);
  root.classList.toggle('gm-direct-choice', directChoice);
  const scene = div('cafe-floor');
  const desk = restaurant ? null : pictureDesk(scene, kind, theme);
  const footer = div('gm-footer');
  const hint = div('gm-hint-slot');
  const status = div('gm-reaction');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  let locked = false;
  let disposed = false;
  let lastAttempt = -Infinity;
  let misses = 0;
  let hintsUsed = 0;
  let showingHint = false;
  let completion;
  let hintKind = kind;
  const tools = div('cafe-tools');

  const pointer = pointerControls(root, () => ctx.playing(), inputMode === 'tap');
  const help = button('gm-help', '?', () => showHint(!showingHint, true));
  help.setAttribute('aria-label', '怎么玩');
  help.setAttribute('aria-expanded', 'false');
  const submitButton = button('gm-submit', '', submit);
  submitButton.setAttribute('aria-label', SUBMIT_TEXT[kind]);
  submitButton.append(actionIcon('berry-submit-tick'));
  if (kind === 'serve') submitButton.append('送餐');
  const ctx = {
    root, scene: desk?.work ?? scene, hint, tools, pointer, speak, fx, cleanup: [],
    theme, fruit: restaurant ? drawFruit() : null,
    playing: () => !locked && !disposed,
    changed() {
      desk?.prompt();
      root.classList.remove('gm-try-again');
      status.textContent = '';
      lastAttempt = -Infinity;
    },
    setStage(stage, prompt) {
      hintKind = stage;
      onPromptChange(prompt);
      submitButton.setAttribute('aria-label', stage === 'linkOrder' ? '检查连线，去装盘' : '送餐');
      showHint(false);
    },
    submit,
  };

  function showHint(visible, speakTip) {
    if (visible && !ctx.playing()) return;
    const tip = TIPS[hintKind];
    showingHint = visible;
    help.setAttribute('aria-expanded', String(visible));
    hint.replaceChildren();
    if (!visible) return;
    hintsUsed++;
    cafeHint(ctx, tip, showHint);
    if (speakTip) speak(tip);
  }

  function afterCelebration(narration) {
    const finish = () => {
      completion = undefined;
      if (!disposed) onComplete();
    };
    // Keep the visual celebration on screen even when narration is muted.
    const earliest = performance.now() + (matchMedia('(prefers-reduced-motion: reduce)').matches ? 950 : 1650);
    completion = setTimeout(finish, 4500);
    Promise.resolve(narration).then(() => {
      if (disposed || completion === undefined) return;
      clearTimeout(completion);
      completion = setTimeout(finish, Math.max(0, earliest - performance.now()));
    });
  }

  function submit() {
    if (!ctx.playing() || performance.now() - lastAttempt < ATTEMPT_COOLDOWN) return;
    pointer.cancel();
    lastAttempt = performance.now();
    const correct = round.correct();
    if (correct) {
      if (round.advance?.()) return;
      locked = true;
      root.classList.add('gm-success');
      submitButton.disabled = true;
      help.disabled = true;
      showHint(false, false);
      round.celebrate?.();
      desk?.celebrate();
      const success = nextPraise();
      status.textContent = success;
      fx('success');
      afterCelebration(speak(success));
    } else {
      misses++;
      if (desk) {
        root.classList.add('gm-try-again');
        desk.prompt('再看看', true);
      }
      status.textContent = round.retry?.() ?? RETRY;
      fx('gentle');
    }
    onAttempt({ correct, skill, hintsUsed });
    if (!correct && !disposed) {
      const offerHint = !restaurant && autoDifficulty && misses === 2 && hintsUsed === 0;
      if (offerHint) showHint(true, true);
      else speak(status.textContent);
    }
  }

  root.append(scene, footer);
  footer.append(status, hint, div('gm-footer-actions'));
  if (desk && directChoice) {
    help.classList.add('scene-help');
    desk.frame.append(help);
  } else {
    footer.lastElementChild.append(help);
  }
  footer.lastElementChild.append(tools);
  if (!directChoice) footer.lastElementChild.append(submitButton);
  host.replaceChildren(root);
  const round = buildRound(ctx, moduleId, level, maximum, kind);
  if (assistance) showHint(true, false);
  speak(roundPrompt(moduleId, level));

  return () => {
    if (disposed) return;
    disposed = true;
    clearTimeout(completion);
    pointer.destroy();
    for (const clean of ctx.cleanup) clean();
    root.remove();
  };
}
