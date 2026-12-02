import { startRound, roundPrompt, scenesForVisit } from './games.js';
import { speak, fx, configureAudio, stopAudio } from './audio.js';

const LOCATIONS = {
  restaurant: {
    name: '萝卜餐厅', animal: 'rabbit',
    goals: ['按数取物', '逐个点数', '数与量连线', '按数取物', '数与量连线'],
  },
  parking: {
    name: '熊熊停车场', animal: 'bear',
    goals: ['比较数量', '比较数量', '辨认最大数', '辨认最小数', '分辨最大和最小'],
  },
  pets: {
    name: '魔法宠物屋', animal: 'owl',
    goals: ['辨认异类', '按颜色分类', '按大小分类', '按斑点分类', '按斑点分类'],
  },
};
const MODULES = Object.keys(LOCATIONS);
const LEVELS = [1, 2, 3, 4, 5];
const RANGES = [3, 5, 10];
const VERSION = 1;
const SAVE_KEY = 'forest-math.save';
const BACKUP_KEY = SAVE_KEY + '.backup';
const MAX_IMPORT_BYTES = 256 * 1024;
const main = document.querySelector('#app');
const headerControls = document.querySelector('.header-controls');
const dialog = document.querySelector('#parent-dialog');
const parentEntry = document.querySelector('#parent-entry');
const masterSound = document.querySelector('#master-sound');
const soundLabel = document.querySelector('#sound-label');
const announcement = document.querySelector('#shell-announcement');

let route = { moduleId: null, level: null };
let activeRound = null;
let visitScenes = [];
let hold = null;
let returnFocus = null;
let dialogPage = null;
let pendingImport = null;
let gateAnswer = null;
let restartOnClose = false;
let recoveryMessage = '';
let storageUnavailable = false;
let state = loadSave();

function freshSave() {
  return {
    version: VERSION,
    settings: {
      muted: false, voice: true, sound: true, music: false,
      autoDifficulty: true, maxNumber: 5, inputMode: 'both',
      enabled: Object.fromEntries(MODULES.map(id => [id, true])),
    },
    last: null,
    progress: Object.fromEntries(MODULES.map(id => [id, {
      completed: [], lastLevel: null, range: 3, recent: [],
      skills: Object.fromEntries([...new Set(LOCATIONS[id].goals)].map(goal => [goal, {
        attempts: 0, rounds: 0, independent: 0, withHints: 0,
      }])),
    }])),
  };
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function validateSave(value) {
  if (!isRecord(value) || value.version !== VERSION || !isRecord(value.settings) || !isRecord(value.progress)) {
    throw new Error('存档版本或格式不匹配。');
  }
  const clean = freshSave();
  const choices = value.settings;
  const flags = ['muted', 'voice', 'sound', 'music', 'autoDifficulty'];
  const validChoices = flags.every(key => typeof choices[key] === 'boolean')
    && RANGES.includes(choices.maxNumber) && ['both', 'tap'].includes(choices.inputMode)
    && isRecord(choices.enabled) && MODULES.every(id => typeof choices.enabled[id] === 'boolean')
    && MODULES.some(id => choices.enabled[id]);
  if (!validChoices) throw new Error('存档里的游戏设置有误。');
  for (const key of flags) clean.settings[key] = choices[key];
  clean.settings.maxNumber = choices.maxNumber;
  clean.settings.inputMode = choices.inputMode;

  for (const id of MODULES) {
    clean.settings.enabled[id] = choices.enabled[id];
    const progress = value.progress[id];
    const validProgress = isRecord(progress) && Array.isArray(progress.completed)
      && progress.completed.every(level => LEVELS.includes(level))
      && new Set(progress.completed).size === progress.completed.length
      && (progress.lastLevel === null || LEVELS.includes(progress.lastLevel))
      && RANGES.includes(progress.range) && Array.isArray(progress.recent) && progress.recent.length <= 8
      && progress.recent.every(row => isRecord(row) && typeof row.correct === 'boolean'
        && typeof row.hinted === 'boolean' && RANGES.includes(row.range)
        && (row.assisted === undefined || typeof row.assisted === 'boolean'))
      && isRecord(progress.skills);
    if (!validProgress) throw new Error('存档里的关卡记录有误。');

    const target = clean.progress[id];
    target.completed = [...progress.completed].sort((a, b) => a - b);
    target.lastLevel = progress.lastLevel;
    target.range = Math.min(progress.range, choices.maxNumber);
    target.recent = progress.recent.map(({ correct, hinted, range, assisted = false }) => ({ correct, hinted, range, assisted }));
    for (const goal of Object.keys(target.skills)) {
      const row = progress.skills[goal];
      if (!isRecord(row) || !Object.keys(target.skills[goal]).every(key => isCount(row[key]))
          || row.rounds > row.attempts || row.independent > row.rounds || row.withHints > row.attempts) {
        throw new Error('存档里的学习记录有误。');
      }
      target.skills[goal] = {
        attempts: row.attempts, rounds: row.rounds, independent: row.independent, withHints: row.withHints,
      };
    }
  }

  if (value.last !== null) {
    if (!isRecord(value.last) || !MODULES.includes(value.last.moduleId) || !LEVELS.includes(value.last.level)) {
      throw new Error('存档里的继续位置有误。');
    }
    clean.last = { moduleId: value.last.moduleId, level: value.last.level };
  }
  return clean;
}

function readStored(raw) {
  if (!raw) return null;
  try { return validateSave(JSON.parse(raw)); }
  catch { return null; }
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const primary = readStored(raw);
    if (primary) return primary;
    const rawBackup = localStorage.getItem(BACKUP_KEY);
    const backup = readStored(rawBackup);
    if (backup) {
      recoveryMessage = '本机存档已从可用备份恢复。';
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(backup)); }
      catch { storageUnavailable = true; }
      return backup;
    }
    if (raw !== null || rawBackup !== null) {
      recoveryMessage = '本机存档无法读取，已载入初始设置。';
    }
  } catch {
    storageUnavailable = true;
  }
  return freshSave();
}

function save() {
  try {
    const previous = localStorage.getItem(SAVE_KEY);
    const current = JSON.stringify(state);
    if (current !== previous) {
      if (readStored(previous)) {
        try { localStorage.setItem(BACKUP_KEY, previous); } catch { /* The primary write can still succeed. */ }
      }
      localStorage.setItem(SAVE_KEY, current);
    }
    storageUnavailable = false;
  } catch {
    storageUnavailable = true;
  }
}

function announce(message) {
  announcement.textContent = message;
}

function syncAudio() {
  const { muted, voice, sound, music } = state.settings;
  configureAudio({ voice: !muted && voice, sound: !muted && sound, music: !muted && music });
  const audible = !muted && (voice || sound || music);
  masterSound.setAttribute('aria-pressed', String(audible));
  soundLabel.textContent = audible ? '声音' : '静音';
  masterSound.setAttribute('aria-label', audible ? '关闭游戏声音' : muted ? '开启游戏声音' : '声音设置');
}

function usesFullCountingRange(moduleId, level) {
  return moduleId === 'restaurant' && (level === 1 || level === 2);
}

function effectiveRange(moduleId, level) {
  if (usesFullCountingRange(moduleId, level)) return 10;
  const { autoDifficulty, maxNumber } = state.settings;
  return autoDifficulty ? Math.min(maxNumber, state.progress[moduleId].range) : maxNumber;
}

function needsAssistance(moduleId) {
  if (!state.settings.autoDifficulty) return false;
  const recent = state.progress[moduleId].recent.slice(-3);
  if (recent.at(-1)?.assisted) return false;
  return recent.filter(row => !row.correct || (row.hinted && !row.assisted)).length >= 2;
}

function adapt(progress, range) {
  if (!state.settings.autoDifficulty) return;
  const tier = RANGES.indexOf(range);
  const sample = progress.recent.filter(row => row.range === range);
  const independent = row => row.correct && !row.hinted;

  const latest = sample.slice(-4);
  if (tier > 0 && latest.length === 4 && latest.filter(row => !independent(row)).length >= 3) {
    progress.range = RANGES[tier - 1];
    progress.recent = [];
  } else if (tier < RANGES.length - 1 && RANGES[tier + 1] <= state.settings.maxNumber
      && sample.length === 8 && sample.filter(independent).length >= 7
      && sample.slice(-3).every(independent)) {
    progress.range = RANGES[tier + 1];
    progress.recent = [];
  }
}

function bump(count) {
  return Math.min(Number.MAX_SAFE_INTEGER, count + 1);
}

function recordAttempt(session, detail) {
  if (activeRound !== session || session.finished || session.hasCorrect || typeof detail?.correct !== 'boolean') return;
  const { correct, hintsUsed } = detail;
  const hinted = Number(hintsUsed) > 0;
  const progress = state.progress[session.moduleId];
  const goal = LOCATIONS[session.moduleId].goals[session.level - 1];
  const skill = progress.skills[goal];
  skill.attempts = bump(skill.attempts);
  if (hinted) skill.withHints = bump(skill.withHints);
  if (!session.submitted) {
    session.submitted = true;
    skill.rounds = bump(skill.rounds);
    if (correct && !hinted) skill.independent = bump(skill.independent);
    if (!usesFullCountingRange(session.moduleId, session.level)) {
      progress.recent.push({ correct, hinted, range: session.range, assisted: session.assistance });
      if (progress.recent.length > 8) progress.recent.shift();
      if (session.moduleId !== 'pets') adapt(progress, session.range);
    }
  }
  session.hasCorrect = correct;
  save();
}

function rememberCompletion(session) {
  if (session.committed) return;
  session.committed = true;
  const { moduleId, level } = session;
  const progress = state.progress[moduleId];
  if (!progress.completed.includes(level)) {
    progress.completed = [...progress.completed, level].sort((a, b) => a - b);
  }
  const next = LEVELS.find(candidate => candidate > level && !progress.completed.includes(candidate)) ?? resumeLevel(moduleId);
  progress.lastLevel = next;
  state.last = { moduleId, level: next };
  save();
}

function resumeLevel(moduleId) {
  const { lastLevel, completed } = state.progress[moduleId];
  if (lastLevel && !completed.includes(lastLevel)) return lastLevel;
  return LEVELS.find(level => !completed.includes(level)) ?? 1;
}

function parseRoute(value) {
  const [moduleId, rawLevel, extra] = value.split('/');
  if (extra !== undefined || !MODULES.includes(moduleId) || !state.settings.enabled[moduleId]) {
    return { moduleId: null, level: null };
  }
  return { moduleId, level: /^[1-5]$/.test(rawLevel) ? Number(rawLevel) : 1 };
}

function routeValue({ moduleId, level }) {
  return moduleId ? moduleId + (level ? '/' + level : '') : '';
}

function disposeRound() {
  const session = activeRound;
  activeRound = null;
  if (session?.hasCorrect) rememberCompletion(session);
  try { session?.cleanup?.(); }
  finally { stopAudio(); }
}

function renderScene({ focus = true } = {}) {
  disposeRound();
  headerControls.parentElement.querySelector('.berry-progress')?.remove();
  if (!dialog.open && !document.hidden && state.settings.music) syncAudio();
  if (route.level) renderGame(route.moduleId, route.level);
  else renderMap();

  if (focus) {
    window.scrollTo(0, 0);
    main.querySelector('h1')?.focus({ preventScroll: true });
  }
}

function go(value, { replace = false, focus = true, force = false } = {}) {
  const next = parseRoute(value);
  const path = routeValue(next);
  // Advancing a question stays within the same visit and browser history entry.
  const hash = next.moduleId ? '#' + next.moduleId : '';
  if (location.hash !== hash) {
    history[replace ? 'replaceState' : 'pushState'](null, '', hash || location.pathname + location.search);
  }
  if (!force && path === routeValue(route)) return;
  if (next.moduleId && (next.moduleId !== route.moduleId || (next.level === 1 && route.level !== 1))) {
    visitScenes = scenesForVisit(next.moduleId);
  }
  route = next;
  renderScene({ focus });
}

function openAddress(focus) {
  const target = parseRoute(location.hash.slice(1));
  go(target.moduleId || '', { replace: true, force: true, focus });
}

function routeLink(path, label, classes, icon = '') {
  return `<a class="shell-button ${classes}" href="#${path}" data-route="${path}">${icon}${label}</a>`;
}

function renderMap() {
  const enabled = MODULES.filter(id => state.settings.enabled[id]);
  const last = enabled.includes(state.last?.moduleId) ? state.last.moduleId : enabled[0];
  const cards = enabled.map(id => {
    const { name, animal } = LOCATIONS[id];
    return `<a class="town-destination place-card--${id}${id === last ? ' hero-action' : ''}" href="#${id}" data-route="${id}">
      <span class="destination-art" aria-hidden="true"><img src="./assets/art/${id === 'restaurant' ? 'rabbit-market' : animal}.webp" alt=""></span>
      <span class="destination-name">${name}</span>
      <span class="destination-arrow" aria-hidden="true">›</span>
    </a>`;
  }).join('');
  main.className = 'town-frame town-main town-map town-chooser';
  main.innerHTML = `<h1 id="map-title" tabindex="-1">卷卷，去哪儿玩？</h1>
    <nav class="town-destinations" aria-label="选一个地点">${cards}</nav>`;
}

function lessonNavigation(level) {
  return `<nav class="berry-progress" aria-label="答题进度">
    <a href="#" data-route="" class="berry-exit" aria-label="回小镇" title="回小镇">×</a>
    <span class="berry-progress-track" aria-hidden="true"><i style="width:${level * 20}%"></i></span>
    <span class="berry-level-number" aria-label="第 ${level} 题，共 5 题">${level} / 5</span>
  </nav>`;
}

function gameSound(method, session, args) {
  if (activeRound !== session || dialog.open || document.hidden) return;
  return method(...args);
}

function advanceLesson() {
  if (!activeRound?.finished || activeRound.level >= 5 || dialog.open || document.hidden) return false;
  go(activeRound.moduleId + '/' + (activeRound.level + 1));
  return true;
}

function finishRound(session) {
  if (activeRound !== session || session.finished) return;
  session.finished = true;
  rememberCompletion(session);
  const { moduleId, level } = session;
  if (level < 5) {
    advanceLesson();
    return;
  }
  const result = main.querySelector('.shell-result');
  const message = moduleId === 'restaurant' ? '卷卷，收餐啦！' : '卷卷，通关啦！';
  result.innerHTML = `<strong>${message}</strong>
    <div class="result-actions">
      ${routeLink('', '回小镇', 'shell-back', '<span class="result-home" aria-hidden="true"></span>')}
      ${routeLink(moduleId, '再玩一次', 'shell-primary', '<span class="result-replay" aria-hidden="true">↻</span>')}
    </div>`;
  result.hidden = false;
  announce(message);
  if (!document.hidden && !dialog.open) {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    result.scrollIntoView({ block: 'nearest', behavior });
  }
}

function renderGame(moduleId, level) {
  const place = LOCATIONS[moduleId];
  const progress = state.progress[moduleId];
  const session = {
    moduleId, level, range: effectiveRange(moduleId, level), hasCorrect: false,
    submitted: false, finished: false, committed: false, cleanup: null,
    assistance: needsAssistance(moduleId),
  };
  activeRound = session;
  if (progress.lastLevel !== level || state.last?.moduleId !== moduleId || state.last.level !== level) {
    progress.lastLevel = level;
    state.last = { moduleId, level };
    save();
  }
  main.className = 'town-frame town-main town-game berry-lesson theme--' + moduleId;
  const toolbar = lessonNavigation(level) + `<h1 class="shell-sr-only" tabindex="-1">${place.name}，第 ${level} 题</h1>`;
  main.innerHTML = `${toolbar}
  <p class="game-notice" hidden></p>
  <div class="game-host" id="round-host"></div>
  <section class="shell-result" aria-label="关卡完成" hidden></section>`;

  headerControls.before(main.querySelector('.berry-progress'));
  const host = main.querySelector('#round-host');
  session.prompt = roundPrompt(moduleId, level);
  session.cleanup = startRound(host, {
    onPromptChange: prompt => { session.prompt = prompt; },
    moduleId, level, theme: visitScenes[level - 1], maxNumber: session.range, inputMode: state.settings.inputMode,
    speak: (...args) => gameSound(speak, session, args),
    fx: (name, count) => gameSound(fx, session, ['berry-' + name, count]),
    onAttempt: detail => recordAttempt(session, detail),
    onComplete: () => finishRound(session),
    autoDifficulty: state.settings.autoDifficulty,
    assistance: session.assistance,
  });
}

function replayPrompt() {
  const session = activeRound;
  if (!session || session.hasCorrect) return;
  const message = main.querySelector('.game-notice');
  const { muted, voice } = state.settings;
  if (muted || !voice) {
    message.textContent = muted ? '点右上角的小喇叭开声音。' : '请家长打开语音。';
    message.hidden = false;
    announce(message.textContent);
    return;
  }
  message.hidden = true;
  gameSound(speak, session, [session.prompt]);
}

function toggleMaster() {
  const choices = state.settings;
  if (!choices.voice && !choices.sound && !choices.music) {
    openParent();
    return;
  }
  choices.muted = !choices.muted;
  if (choices.muted) stopAudio();
  syncAudio();
  if (!choices.muted && route.level) main.querySelector('.game-notice').hidden = true;
  save();
}

function showParentPage(page, { takeFocus = true } = {}) {
  dialogPage = page;
  const screens = {
    gate: gateView,
    settings: settingsView,
    progress: progressView,
    import: () => confirmationView('import'),
    export: () => confirmationView('export'),
  };
  dialog.innerHTML = screens[page]();
  if (!dialog.open) {
    returnFocus = document.activeElement;
    stopAudio();
    dialog.showModal();
  }
  if (takeFocus) {
    dialog.scrollTop = 0;
    dialog.querySelector(page === 'gate' ? 'input' : '#parent-title')?.focus({ preventScroll: true });
  }
}

function dialogHeader(title, closeLabel = '关闭') {
  return `<header class="parent-head">
    <h2 id="parent-title" tabindex="-1">${title}</h2>
    <button type="button" class="shell-button utility-button dialog-close" data-dialog="close">${closeLabel}<i aria-hidden="true"></i></button>
  </header>`;
}

function openParent(verified = false) {
  if (dialog.open) return;
  if (verified) {
    showParentPage('settings');
    return;
  }
  const a = 12 + Math.floor(Math.random() * 8);
  const b = 4 + Math.floor(Math.random() * 6);
  gateAnswer = { a, b };
  showParentPage('gate');
}

function gateView() {
  const { a, b } = gateAnswer;
  return `${dialogHeader('请家长来一下')}
    <p class="parent-lead">长按入口 2 秒，或请家长回答。</p>
    <form class="parent-gate" id="parent-gate">
      <label for="adult-answer">${a} ＋ ${b} ＝</label>
      <input id="adult-answer" type="text" maxlength="2" inputmode="numeric" autocomplete="off" required>
      <button type="submit" class="shell-button shell-primary">进入</button>
    </form>
    <p class="parent-message" role="status"></p>`;
}

function checked(value) {
  return value ? ' checked' : '';
}

function settingToggle(key, label, value, attribute = 'data-setting') {
  return `<label class="setting-toggle">
    <span>${label}</span>
    <input type="checkbox" ${attribute}="${key}"${checked(value)}>
    <span class="setting-track" aria-hidden="true"></span>
  </label>`;
}

function settingRadio(key, value, label, selected) {
  return `<label class="setting-choice">
    <input type="radio" name="${key}" data-setting="${key}" value="${value}"${checked(value === selected)}>
    <span>${label}</span>
  </label>`;
}

function settingsView() {
  const settings = state.settings;
  const message = storageUnavailable
    ? '浏览器暂时无法保存，可导出存档。'
    : recoveryMessage;
  return `${dialogHeader('家长设置', '完成')}
    <div class="parent-options">
      <fieldset class="parent-group">
        <legend>数字范围</legend>
        <div class="setting-choices">${RANGES.map(value =>
          settingRadio('maxNumber', value, '1～' + value, settings.maxNumber)).join('')}</div>
        <p class="setting-note">${settings.autoDifficulty
          ? '这是自动难度的上限。各地点从 1～3 起步，按最近练习调整。'
          : '各地点使用这里选定的数字范围。'} 餐厅前两题固定在 1～10 内出题。</p>
        ${settingToggle('autoDifficulty', '自动难度', settings.autoDifficulty)}
      </fieldset>
      <fieldset class="parent-group">
        <legend>操作方式</legend>
        <div class="setting-choices">
          ${settingRadio('inputMode', 'both', '点击和拖动', settings.inputMode)}
          ${settingRadio('inputMode', 'tap', '仅点击', settings.inputMode)}
        </div>
      </fieldset>
      <fieldset class="parent-group">
        <legend>声音</legend>
        ${settingToggle('voice', '角色语音', settings.voice)}
        ${settingToggle('sound', '游戏音效', settings.sound)}
        ${settingToggle('music', '背景音乐', settings.music)}
      </fieldset>
      <fieldset class="parent-group">
        <legend>开放地点</legend>
        ${MODULES.map(id => settingToggle(id, LOCATIONS[id].name, settings.enabled[id], 'data-place')).join('')}
      </fieldset>
    </div>
    <div class="parent-footer">
      <button type="button" class="shell-button utility-button" data-dialog="progress">学习记录</button>
      <button type="button" class="shell-button utility-button" data-dialog="pick-file">导入存档</button>
      <button type="button" class="shell-button utility-button" data-dialog="export">导出存档</button>
      <input type="file" id="import-file" accept=".json,application/json" hidden>
    </div>
    <p class="parent-message" role="status">${message}</p>`;
}

function progressView() {
  const records = MODULES.map(id => {
    const progress = state.progress[id];
    const rows = Object.entries(progress.skills).map(([goal, metric]) => `<li>
      <strong>${goal}</strong>
      <span>${metric.rounds ? '首试独立完成 ' + metric.independent + ' / ' + metric.rounds : '还没练习'}</span>
      ${metric.withHints ? '<span>带提示提交 ' + metric.withHints + ' 次</span>' : ''}
    </li>`).join('');
    return `<section class="progress-section">
      <div class="progress-title">
        <h3>${LOCATIONS[id].name}</h3>
        <p>完成 ${progress.completed.length} / 5 关${id === 'pets' ? '' : (id === 'restaurant' ? ' · 前两题 1～10，后三题 1～' : ' · 练习范围 1～') + effectiveRange(id)}</p>
      </div>
      <ul>${rows}</ul>
    </section>`;
  }).join('');
  return `${dialogHeader('学习记录')}
    <p class="parent-lead">按学习目标记录每轮首次提交，独立完成指第一次提交正确且未使用提示。</p>
    <div class="parent-progress">${records}</div>
    <div class="parent-footer"><button type="button" class="shell-button utility-button" data-dialog="settings">返回设置</button></div>`;
}

function confirmationView(kind) {
  const importing = kind === 'import';
  return `${dialogHeader(importing ? '确认导入存档' : '确认导出存档')}
    <p class="parent-lead">${importing
      ? '要用已选文件替换这台设备的当前设置和学习记录吗？'
      : '下载的 JSON 文件包含当前设置和学习记录，可带到另一台设备导入。'}</p>
    <div class="parent-footer">
      <button type="button" class="shell-button utility-button" data-dialog="settings">取消</button>
      <button type="button" class="shell-button shell-primary" data-dialog="apply-${kind}">${importing ? '替换存档' : '下载存档'}</button>
    </div>`;
}

function parentMessage(message) {
  const node = dialog.querySelector('.parent-message');
  if (node) node.textContent = message;
}

function setPreference(control) {
  const key = control.dataset.setting;
  const place = control.dataset.place;
  const choices = state.settings;
  if (place) {
    if (!control.checked && MODULES.filter(id => choices.enabled[id]).length === 1) {
      control.checked = true;
      parentMessage('至少保留一个地点。');
      return;
    }
    choices.enabled[place] = control.checked;
  } else if (key === 'maxNumber') {
    choices.maxNumber = Number(control.value);
    for (const progress of Object.values(state.progress)) {
      if (progress.range > choices.maxNumber) {
        progress.range = choices.maxNumber;
        progress.recent = [];
      }
    }
    restartOnClose ||= !!activeRound && activeRound.range !== effectiveRange(activeRound.moduleId, activeRound.level);
  } else if (key === 'autoDifficulty') {
    choices.autoDifficulty = control.checked;
    restartOnClose ||= Boolean(activeRound);
  } else if (key === 'inputMode') {
    choices.inputMode = control.value;
    restartOnClose ||= Boolean(activeRound);
  } else {
    choices[key] = control.checked;
    if (control.checked) choices.muted = false;
    if (!control.checked) stopAudio();
  }
  save();
  syncAudio();
  if (key === 'autoDifficulty') {
    showParentPage('settings', { takeFocus: false });
    dialog.querySelector('[data-setting="autoDifficulty"]').focus({ preventScroll: true });
  }
  parentMessage(storageUnavailable ? '浏览器暂时无法保存，可导出存档。' : '');
}

async function readImport(input) {
  const [file] = input.files;
  if (!file) return;
  try {
    if (file.size > MAX_IMPORT_BYTES) throw new Error('存档文件太大。');
    let data;
    try { data = JSON.parse(await file.text()); }
    catch { throw new Error('无法读取这个 JSON 文件。'); }
    const imported = validateSave(data);
    if (!dialog.open || dialogPage !== 'settings' || !input.isConnected || input.files[0] !== file) return;
    pendingImport = imported;
    showParentPage('import');
  } catch (error) {
    if (!input.isConnected) return;
    input.value = '';
    parentMessage(error.message);
  }
}

function applyImport() {
  if (!pendingImport) return;
  disposeRound();
  state = pendingImport;
  pendingImport = null;
  recoveryMessage = '';
  restartOnClose = true;
  save();
  syncAudio();
  showParentPage('settings');
  parentMessage(storageUnavailable ? '已载入存档，但浏览器暂时无法保存。' : '已恢复导入的存档。');
}

function applyExport() {
  const data = new Blob([JSON.stringify(state, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = '森林小镇存档-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  showParentPage('settings');
  parentMessage('已发起存档下载。');
}

function clearHold() {
  if (hold) clearTimeout(hold.timer);
  hold = null;
  parentEntry.classList.remove('is-holding');
}

parentEntry.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || dialog.open) return;
  clearHold();
  parentEntry.setPointerCapture?.(event.pointerId);
  const { clientX: x, clientY: y } = event;
  const timer = setTimeout(() => {
    clearHold();
    openParent(true);
  }, 2000);
  hold = { x, y, timer };
  parentEntry.classList.add('is-holding');
});
parentEntry.addEventListener('pointermove', event => {
  if (hold && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 18) clearHold();
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  parentEntry.addEventListener(name, clearHold);
}
parentEntry.addEventListener('contextmenu', event => event.preventDefault());
parentEntry.addEventListener('click', () => openParent());
masterSound.addEventListener('click', toggleMaster);

dialog.addEventListener('submit', event => {
  if (event.target.id !== 'parent-gate') return;
  event.preventDefault();
  const answer = dialog.querySelector('#adult-answer');
  if (answer.value.trim() === String(gateAnswer.a + gateAnswer.b)) {
    gateAnswer = null;
    showParentPage('settings');
  } else {
    parentMessage('请家长再算一次。');
    answer.select();
  }
});

dialog.addEventListener('click', event => {
  const button = event.target.closest('button[data-dialog]');
  if (!button) return;
  const action = button.dataset.dialog;
  if (action === 'close') dialog.close();
  else if (action === 'pick-file') dialog.querySelector('#import-file').click();
  else if (action === 'apply-import') applyImport();
  else if (action === 'apply-export') applyExport();
  else {
    pendingImport = null;
    showParentPage(action);
  }
});

dialog.addEventListener('change', event => {
  const control = event.target;
  if (control.id === 'import-file') readImport(control);
  else if (control.dataset.setting || control.dataset.place) setPreference(control);
});

dialog.addEventListener('close', () => {
  const current = routeValue(route);
  const next = parseRoute(current);
  const changed = routeValue(next) !== current;
  const refresh = restartOnClose || (dialogPage !== 'gate' && !route.level);
  restartOnClose = false;
  pendingImport = null;
  gateAnswer = null;
  dialogPage = null;
  if (!advanceLesson()) go(current, { replace: changed, focus: false, force: refresh });
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  returnFocus = null;
});

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-route]');
  if (link && !event.defaultPrevented && !(event.metaKey || event.altKey || event.ctrlKey || event.shiftKey)) {
    event.preventDefault();
    go(link.dataset.route);
  }
});
main.addEventListener('click', event => {
  if (event.target.closest('[data-action="replay"]')) replayPrompt();
  else if (activeRound) main.querySelector('.game-notice').hidden = true;
});
window.addEventListener('hashchange', () => openAddress(true));
window.addEventListener('pageshow', event => {
  if (event.persisted && route.moduleId) openAddress(false);
});
window.addEventListener('pagehide', () => {
  if (activeRound?.hasCorrect) rememberCompletion(activeRound);
  stopAudio();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    advanceLesson();
    return;
  }
  clearHold();
  stopAudio();
});

syncAudio();
openAddress(false);
