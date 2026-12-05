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
let playing = false;
/** 用户亲手关过音乐后，不再自动起播，只等他再按按钮或 M 键 */
let userPaused = false;

export function initMusic() {
    if (!CONFIG.music?.enabled) return;
    audio = document.getElementById('bg-music');
    btn = document.getElementById('music-btn');
    if (!audio) return;

    audio.src = CONFIG.music.src;
    audio.volume = CONFIG.music.volume ?? 0.5;
    audio.loop = true;

    // 第一次用户手势就起播；被浏览器拦了就下次手势再试，不报错、不挡画面。
    // 监听不设 once：playing / userPaused 两个守卫本身就能挡住重复起播，
    // 这样点音乐按钮、按 M 键时跳过的那一次手势也不会把监听消耗掉。
    const tryStart = (e) => {
        if (playing || userPaused) return;
        if (e?.target?.closest?.('#music-btn')) return;
        if (e?.key && e.key.toLowerCase() === 'm') return;
        audio.play().then(() => {
            playing = true;
            updateBtn();
        }).catch(() => {
            // 浏览器拦了自动播放：等下一次用户手势再试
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
    } else {
        userPaused = false;
        audio.play().then(() => {
            playing = true;
            updateBtn();
        }).catch(() => {
            updateBtn();
        });
    }
}

function updateBtn() {
    if (btn) btn.textContent = playing ? '音乐：开' : '音乐：关';
}
