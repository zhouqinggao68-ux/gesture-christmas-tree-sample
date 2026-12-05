/**
 * 背景音乐：点「开始」或第一次点页面后播放，循环；右上角按钮 / M 键开关。
 * 浏览器禁止无手势自动播放声音，所以不要在 boot() 里直接 play()，
 * 等用户第一次点按（点「开始」也算）再起播。
 * 换音乐：把 mp3 放进 assets/，改 js/config.js 里 music.src 即可。
 *
 * 注意两个容易打架的地方（2026-12-06 实测修过）：
 * 1. 点音乐按钮、按 M 键的手势不归 tryStart 管，只归 toggle 管，
 *    否则同一次操作里起播和开关会互相抵消，按钮看着像点不动。
 * 2. toggle 恢复播放时，playing 要在 play() 的 then 里才变 true，
 *    updateBtn() 必须也放在 then 里，否则标签永远回不到“开”。
 */
import { CONFIG } from './config.js';

let audio = null;
let btn = null;
let dbg = null;
let playing = false;
/** 用户亲手关过音乐后，不再自动起播，只等他再按按钮或 M 键 */
let userPaused = false;

/** 临时诊断：把音乐状态写到页面右下角（修好后删除） */
function log(msg) {
    if (!dbg) return;
    const t = (performance.now() / 1000).toFixed(1);
    const state = audio
        ? `flag=${playing} paused=${audio.paused} t=${audio.currentTime.toFixed(1)} rs=${audio.readyState} ns=${audio.networkState} buf=${audio.buffered.length ? audio.buffered.end(audio.buffered.length - 1).toFixed(1) : 0} err=${audio.error ? audio.error.code : '-'}`
        : 'no-audio';
    const lines = (dbg.textContent || '').split('\n');
    lines.push(`[${t}s] ${msg} | ${state}`);
    dbg.textContent = lines.slice(-6).join('\n');
}

export function initMusic() {
    if (!CONFIG.music?.enabled) return;
    audio = document.getElementById('bg-music');
    btn = document.getElementById('music-btn');
    dbg = document.getElementById('music-debug');
    if (!audio) return;

    audio.src = CONFIG.music.src;
    audio.volume = CONFIG.music.volume ?? 0.5;
    audio.loop = true;
    log('init ok, src=' + CONFIG.music.src);
    for (const ev of ['playing', 'pause', 'waiting', 'stalled', 'error', 'suspend']) {
        audio.addEventListener(ev, () => log('event:' + ev));
    }

    // 第一次用户手势就起播；被浏览器拦了就下次手势再试，不报错、不挡画面。
    // 监听不设 once：playing / userPaused 两个守卫本身就能挡住重复起播，
    // 这样点音乐按钮、按 M 键时跳过的那一次手势也不会把监听消耗掉。
    const tryStart = (e) => {
        if (playing || userPaused) { log('tryStart skip: playing/userPaused'); return; }
        if (e?.target?.closest?.('#music-btn')) { log('tryStart skip: on music-btn'); return; }
        if (e?.key && e.key.toLowerCase() === 'm') { log('tryStart skip: M key'); return; }
        log('tryStart play() called');
        audio.play().then(() => {
            playing = true;
            updateBtn();
            log('tryStart play() resolved');
        }).catch((err) => {
            log('tryStart play() REJECTED: ' + (err?.name || '?') + ' ' + (err?.message || ''));
        });
    };
    document.addEventListener('pointerdown', tryStart);
    document.addEventListener('keydown', tryStart);

    btn?.addEventListener('click', toggleMusic);
    updateBtn();
}

export function toggleMusic() {
    if (!audio) return;
    if (playing) {
        audio.pause();
        playing = false;
        userPaused = true;
        updateBtn();
        log('toggle: paused by user');
    } else {
        userPaused = false;
        log('toggle: resume play() called');
        audio.play().then(() => {
            playing = true;
            updateBtn();
            log('toggle: resume play() resolved');
        }).catch((err) => {
            log('toggle: resume play() REJECTED: ' + (err?.name || '?') + ' ' + (err?.message || ''));
            updateBtn();
        });
    }
}

function updateBtn() {
    if (btn) btn.textContent = playing ? '音乐：开' : '音乐：关';
}
