'use client';

import { useEffect, useRef, useState } from 'react';


const Icon = ({ children }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true">{children}</svg>
);
const IconMenu = () => (<Icon><path d="M4 7h16M4 12h16M4 17h16" /></Icon>);
const IconHome = () => (<Icon><path d="M6 4l14 8-14 8z" fill="currentColor" /></Icon>);
const Trophy = () => (<Icon><path d="M6.5 4h11v5a5.5 5.5 0 0 1-11 0zM6 6H2v2q0 4 5 4M18 6h4v2q0 4-5 4M12 15v5m-4 0h8"/></Icon>);
const Wings = () => (
  <svg className="wings" viewBox="0 0 70 42" aria-hidden="true">
    <path d="M35 1 49 39 35 30 21 39Z" fill="#ff662a"/>
    <path d="M0 9h28l-3 7H7zm10 10h14l-3 7h-4zM70 9H42l3 7h18zM60 19H46l3 7h4Z" fill="#fff"/>
  </svg>
);
const Wordmark = () => (
  <svg viewBox="0 0 692 104" aria-label="Missile.io" role="img" className="wordmark">
    <g transform="translate(25 2) skewX(-14)" fill="currentColor">
      <path d="M0 100V0h33l17 44L68 0h33v100H74V46L58 84H41L27 46v54zM110 0h29v100h-29z"/>
      {[148,235].map(x=><path key={x} transform={`translate(${x})`} d="M79 0H15L0 15v36l12 11h39v13H0v25h65l14-14V51L68 39H28V25h51z"/>)}
      <path d="M323 0h29v100h-29zM361 0h29v74h36v26h-65zM434 0h70v24h-42v14h37v23h-37v15h42v24h-70z"/>
      <path fill="#ff682e" fillRule="evenodd" d="M514 75h23v25h-23zM546 0h29v100h-29zM598 0h52l15 15v70l-15 15h-52l-15-15V15zm13 25v50h26V25z"/>
    </g>
  </svg>
);
const IconPerson = () => (<Icon><circle cx="12" cy="8" r="3.6" /><path d="M4.8 20c1.6-3.6 4.2-5.2 7.2-5.2s5.6 1.6 7.2 5.2" /></Icon>);
const IconTune = () => (<Icon><path d="M4 8h16M4 16h16" /><circle cx="9.5" cy="8" r="2.4" fill="currentColor" stroke="none" /><circle cx="14.5" cy="16" r="2.4" fill="currentColor" stroke="none" /></Icon>);
const IconHelp = () => (<Icon><circle cx="12" cy="12" r="8.6" /><text x="12" y="16.6" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="currentColor" stroke="none">?</text></Icon>);

const NAV = [
  { id: 'home', label: 'Play', Icon: IconHome },
  { id: 'board', label: 'Top pilots', Icon: Trophy },
  { id: 'profile', label: 'Profile', Icon: IconPerson },
  { id: 'settings', label: 'Settings', Icon: IconTune },
  { id: 'help', label: 'Help', Icon: IconHelp },
];

// Renders the exact DOM the game engine expects, then boots the engine
// client-side only. The engine (lib/game.js) touches the DOM at import
// time, so it is dynamically imported inside useEffect — never SSR'd.
// All engine-wired controls stay mounted (pages toggle via .hidden),
// because game.js binds its listeners once at import.
export default function GameShell() {
  const booted = useRef(false);
  const [drawer, setDrawer] = useState(false);
  const [difficulty, setDifficulty] = useState('normal');
  const [page, setPage] = useState('home');

  useEffect(() => {
    // Lets the engine reset to the home page whenever it shows the menu.
    window.__menuNav = (p) => setPage(p);
    const onKey = (e) => { if (e.key === 'Escape') { if (document.getElementById('drawer').classList.contains('open')) setDrawer(false); else setPage('home'); } };
    window.addEventListener('keydown', onKey);
    if (!booted.current) {
      booted.current = true;
      (async () => {
        await import('../lib/game.js');
        setDifficulty(document.querySelector('.diff-btn.selected')?.dataset.diff || 'normal');
        await import('../lib/cloudflare-init.js');
      })();
    }
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (p) => { setPage(p); setDrawer(false); };

  return (
    <div id="wrap">
      <canvas id="game"></canvas>

      {/* HUD */}
      <div id="hud" className="hidden">
        <div id="hud-left">
          <div id="score">0 m</div>
          <div id="best">BEST 0 m</div>
        </div>
        <div id="hud-center">
          <div id="timer">2:00</div>
          <div id="incoming" className="hidden">INCOMING</div>
        </div>
        <div id="hud-right">
          <button id="btn-mute" className="icon-btn" title="Mute (M)"><Icon><path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/></Icon></button>
          <button id="btn-pause" className="icon-btn" title="Pause (P)"><Icon><path d="M8 5v14m8-14v14" strokeWidth="4"/></Icon></button>
        </div>
        <div id="hull-wrap">
          <div id="hearts"></div>
          <div id="buffs"></div>
        </div>
      </div>

      <div id="wavebanner" className="hidden"></div>
      <div id="combo" className="hidden"></div>

      {/* touch steering zones */}
      <div id="steerhint" className="hidden">
        <div className="steer-zone left">&#9664;</div>
        <div className="steer-zone right">&#9654;</div>
      </div>

      {/* Main menu */}
      <div id="menu" className="overlay">
        <div className="atmosphere" aria-hidden="true"><SpaceArt /></div>
        <div className="menu-panel">
          <header className="menu-topbar">
            <button id="btn-drawer" className="nav-btn" onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer}>
              <IconMenu />
            </button>
            <button className="brand" onClick={()=>go('home')} aria-label="Home"><Wings /></button>
            <nav className="tabs" aria-label="Main">
              {NAV.slice(0,-1).map(({ id,label,Icon: ItemIcon })=>(
                <button key={id} aria-current={page === id ? 'page' : undefined} onClick={()=>go(id)}><ItemIcon />{label}</button>
              ))}
            </nav>
            <div id="auth-area"></div>
          </header>

          <div id="page-home" className={'menu-page' + (page === 'home' ? '' : ' hidden')}>
            <div className="intro">
              <div className="eyebrow">Arcade survival</div>
              <h1><Wordmark /></h1>
              <p className="tagline">Dodge missiles. Collect cores.<br/>Survive <strong>2 minutes</strong> in space.</p>
              <div className="actions">
                <button id="btn-start" className="big-btn"><IconHome /> Launch</button>
                <button className="ghost-btn" onClick={()=>go('help')}><IconHelp />How to play</button>
              </div>
              <div className="best-line"><Trophy/><span id="menu-best"></span></div>
            </div>
            <footer>
              <div className="shortcuts"><span><kbd>←</kbd><kbd>→</kbd> Steer</span><span><kbd>P</kbd> Pause</span><span><kbd>M</kbd> Mute</span></div>
              <div className="touch-guide"><Icon><path d="M9 14V4a2 2 0 0 1 4 0v6l6 2q2 1 1 5l-1 4h-9l-6-7q-1-3 2-2z"/></Icon> Hold left or right to steer</div>
              <button className="difficulty-link" onClick={()=>go('settings')}><i aria-hidden="true"></i> Difficulty <b>{difficulty}</b><Icon><path d="m9 6 6 6-6 6" /></Icon></button>
            </footer>
          </div>

          {page !== 'home' && <button className="return-btn" onClick={()=>go('home')}><Icon><path d="M20 12H4m7-7-7 7 7 7"/></Icon> Back to play</button>}
          <div id="page-board" className={'menu-page' + (page === 'board' ? '' : ' hidden')}>
            <div className="board-wrap">
              <div className="board-head"><h2>Top pilots</h2><button id="btn-refresh-board" className="icon-btn" aria-label="Refresh leaderboard" title="Refresh"><Icon><path d="M20 10a8 8 0 1 0-1 6M20 4v6h-6"/></Icon></button></div>
              <div id="board-list"><div className="board-empty">Loading…</div></div>
            </div>
          </div>

          <div id="page-profile" className={'menu-page' + (page === 'profile' ? '' : ' hidden')}>
            <h2 className="page-title">Profile</h2>
            <div id="profile-card" className="m3-card"></div>
          </div>

          <div id="page-settings" className={'menu-page' + (page === 'settings' ? '' : ' hidden')}>
            <h2 className="page-title">Settings</h2>
            <div className="set-group">
              <div className="set-group-label">DIFFICULTY</div>
              <div className="diff-row" onClick={e=>{ if(e.target.dataset.diff) setDifficulty(e.target.dataset.diff); }}>
                <button className="diff-btn" data-diff="easy">EASY</button>
                <button className="diff-btn" data-diff="normal">NORMAL</button>
                <button className="diff-btn" data-diff="hard">HARD</button>
              </div>
              <p className="diff-note" id="diff-note"></p>
            </div>
            <div className="set-group">
              <div className="set-group-label">GRAPHICS</div>
              <div className="seg" id="seg-q">
                <button data-q="low">LOW</button><button data-q="med">MED</button><button data-q="high">HIGH</button>
              </div>
            </div>
            <div className="set-group">
              <div className="set-group-label">FPS METER</div>
              <div className="seg" id="seg-fps">
                <button data-fps="0">OFF</button><button data-fps="1">ON</button>
              </div>
            </div>
          </div>

          <div id="page-help" className={'menu-page' + (page === 'help' ? '' : ' hidden')}>
            <h2 className="page-title">How to play</h2>
            <div className="how">
              <div><b>&#9664; &#9654;</b> hold to turn — release to fly straight</div>
              <div><b>TOUCH</b> hold left / right half of the screen</div>
              <div><b>KEYS</b> &#8592; &#8594; or A / D &nbsp;·&nbsp; <b>PAUSE</b> P &nbsp;·&nbsp; <b>MUTE</b> M</div>
            </div>
            <p className="tip">Collect the glowing <b>cores</b> for score — chain them for streak bonuses. Homing missiles chase you: out-turn them, or lure them into asteroids.</p>
            <div className="how">
              <div><b>SHIELD</b> absorbs one hit &nbsp;·&nbsp; <b>HEART</b> repairs hull &nbsp;·&nbsp; <b>CLOCK</b> slows time</div>
              <div>Survive the full <b>2:00</b> to win. Sign in to post scores to TOP PILOTS.</div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile navigation */}
      <div id="drawer-scrim" className={drawer ? '' : 'hidden'} onClick={() => setDrawer(false)}></div>
      <nav id="drawer" className={drawer ? 'open' : ''} inert={!drawer} aria-hidden={!drawer} aria-label="Menu">
        <div className="drawer-head">
          <Wordmark /><button className="nav-btn" aria-label="Close menu" onClick={()=>setDrawer(false)}><Icon><path d="m6 6 12 12M6 18 18 6"/></Icon></button>
        </div>
        {NAV.map(({ id, label, Icon: ItemIcon }) => (
          <button key={id} className={'drawer-item' + (page === id ? ' active' : '')} onClick={() => go(id)}>
            <span className="drawer-icon"><ItemIcon /></span>
            <span className="drawer-label">{label}</span>
          </button>
        ))}
        <div className="drawer-foot">original game by Omdas11 · v1.0</div>
      </nav>

      {/* Pause */}
      <div id="paused" className="overlay hidden">
        <div className="panel">
          <Wings /><h2>Paused</h2>
          <button id="btn-resume" className="big-btn">RESUME</button>
          <button id="btn-quit" className="ghost-btn">QUIT TO MENU</button>
        </div>
      </div>

      {/* Game over */}
      <div id="over" className="overlay hidden">
        <div className="panel">
          <Wings /><h2 className="dead">SHOT DOWN</h2>
          <div className="stats">
            <div><span>SCORE</span><b id="final-score">0</b></div>
            <div><span>BEST</span><b id="final-best">0</b></div>
            <div><span>TIME</span><b id="final-wave">0:00</b></div>
            <div><span>CORES</span><b id="final-kills">0</b></div>
            <div><span>DODGED</span><b id="final-downed">0</b></div>
          </div>
          <div id="newbest" className="hidden">NEW BEST!</div>
          <div id="rank-line" className="rank-line hidden"></div>
          <button id="btn-retry" className="big-btn">FLY AGAIN</button>
          <button id="btn-menu" className="ghost-btn">MENU</button>
        </div>
      </div>
      <div id="toast" className="hidden"></div>
    </div>
  );
}

// Deterministic star positions keep server and client markup identical.
function starPath(count, seed) {
  let d = '';
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0; i<count; i++) d += 'M'+Math.round(next()*1800-900)+' '+Math.round(next()*1300-300)+'h.2';
  return d;
}
const stars = [starPath(1600,9), starPath(460,22), starPath(82,31)];

function SpaceArt() {
  return (
    <svg className="space-art" viewBox="0 0 800 720" fill="none">
      <defs>
        <radialGradient id="world" cx=".5" cy=".5" r=".5">
          <stop offset=".56" stopColor="#04081b"/><stop offset=".86" stopColor="#0a1843"/>
          <stop offset=".95" stopColor="#164bae"/><stop offset=".986" stopColor="#4494ff"/>
          <stop offset="1" stopColor="#c3faff"/>
        </radialGradient>
        <radialGradient id="sky">
          <stop stopColor="#367af0" stopOpacity=".56"/><stop offset="1" stopColor="#1836b5" stopOpacity="0"/>
        </radialGradient>
        <radialGradient id="fire">
          <stop stopColor="#ff9433"/><stop offset=".33" stopColor="#fa5221" stopOpacity=".6"/><stop offset="1" stopColor="#ff332a" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id="trail">
          <stop stopColor="#ff3716" stopOpacity="0"/><stop offset=".66" stopColor="#ff4b12"/><stop offset=".85" stopColor="#ffa034"/><stop offset="1" stopColor="#fffadb"/>
        </linearGradient>
        <linearGradient id="metal" x2=".2" y2="1">
          <stop stopColor="white"/><stop offset=".44" stopColor="#e1eeff"/><stop offset="1" stopColor="#708aba"/>
        </linearGradient>
        <linearGradient id="armor" x2=".25" y2="1">
          <stop stopColor="#7d93c4"/><stop offset=".42" stopColor="#26385d"/><stop offset="1" stopColor="#05081c"/>
        </linearGradient>
        <linearGradient id="glass" x2=".48" y2="1">
          <stop stopColor="#ddfeff"/><stop offset=".2" stopColor="#43e4ff"/><stop offset=".46" stopColor="#107abe"/><stop offset=".84" stopColor="#09254b"/><stop offset="1" stopColor="#040b22"/>
        </linearGradient>
        <filter id="cloud" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".015 .042" numOctaves="3" seed="12"/>
          <feColorMatrix values="0 0 0 0 .53 0 0 0 0 .77 0 0 0 0 1 3 0 0 0 -1.44"/>
        </filter>
        <clipPath id="limb"><circle cx="946" cy="1188" r="874"/></clipPath>
        <g id="plume">
          <ellipse cx="-121" rx="264" ry="57" fill="url(#fire)"/>
          <path d="M0 -15 -446 -3 -370 1 -491 6 0 15Z" fill="url(#trail)"/>
          <path d="M0 -11 -215 0 -91 4 -162 7 0 10Z" fill="url(#trail)"/>
          <path d="M0 -8 -113 0 -12 8 0 7Z" fill="#fffde6"/>
          <path d="M-42 -18h-67m68 34h-29m-40-4h-28m-1-23h-32m-53 21h-70" stroke="#ffad56" strokeWidth="1.4"/>
        </g>
        <g id="pursuer">
          <use href="#plume" transform="scale(.9 .44)"/>
          <path d="M0 -6 35 -6 61 0 35 7H0L6 0Z" fill="url(#metal)"/>
          <path d="M0 1H58L34 7H0Z" fill="#495078"/>
          <path d="M35 -6 62 0 35 6ZM2 -6 -5 -14H6L17 -6M2 6 -5 14H6L17 6" fill="#ff5425"/>
        </g>
        <g id="foil">
          <path d="M84 28 -201 216 -225 217 -189 111 -151 66 -167 24Z" fill="#0a1128"/>
          <path d="M82 23 -202 211 -224 212 -184 103 -143 42Z" fill="url(#metal)"/>
          <path d="M82 23 -156 156 -202 211Z" fill="#f7faff"/>
          <path d="M-185 103 -47 84 -143 143 -212 176Z" fill="#8099c6"/>
          <path d="M-191 119 -124 111 -170 138 -201 147Z" fill="#25324c"/>
          <path d="M-202 152 -119 147 -204 211 -224 212Z" fill="#ff5125"/>
          <path d="M-205 162 -148 158 -160 167 -209 172Z" fill="#ae271e"/>
          <path d="M-218 194 -160 178 -204 211 -224 212Z" fill="#17213f"/>
          <path d="M-226 212 -202 199 -148 192 -201 214 -226 218Z" fill="#101e3b"/>
          <path d="M-225 212 -201 202 -148 192 -202 208Z" fill="#abb9dc"/>
          <path d="M-226 212h14" stroke="#ff8953" strokeWidth="3"/>
          <path d="M-172 123 -104 103 -70 106M-200 195l13-33 47-5" stroke="#182740" opacity=".6"/>
          <path d="M-177 76 -218 123 -191 121 -85 82Z" fill="#0b132c"/>
          <path d="M-175 61 -214 114 -194 114 -87 81Z" fill="url(#metal)"/>
          <path d="M-196 89 -214 114 -194 114 -153 100Z" fill="#f95522"/>
        </g>
        <g id="engine">
          <path fill="#0a1023" d="M-193 -15 -145 -20 29 -13 54 0 11 17 -157 23 -193 14Z"/>
          <path fill="url(#armor)" d="M-189 -14h75v28h-75Z"/>
          <path stroke="#fa7d36" strokeWidth="3" d="M-187 -13v26m9-27v28m8-28v28"/>
          <path fill="url(#metal)" d="M-165 -18 -80 -23 62 -2 -44 14 -165 16 -155 0Z"/>
          <path fill="#fff" d="M-161 -17 -78 -23 62 -2 -86 -11Z"/>
          <path fill="#ff5423" d="M-145 -19 -117 -21 -106 -13 -115 15 -145 16 -135 0Z"/>
          <path fill="#152443" d="M-92 -4 30 0 -47 11 -101 10Z"/>
          <path stroke="#82f6ff" strokeWidth="3" d="M-90 2h20m3 0h11"/>
          <path fill="#3a5281" d="M-165 16 -44 14 62 -2 -25 20 -156 22Z"/>
        </g>
      </defs>
      <ellipse cx="490" cy="387" rx="642" ry="481" fill="url(#sky)"/>
      {stars.map((d,i)=><path key={i} d={d} stroke="#d5efff" strokeWidth={i+1} strokeLinecap="round" opacity={.47+.16*i}/>)}
      <g transform="rotate(-32 400 360)">
        {Array.from({length:55},(_,i)=><path key={i} d={`M${(i*181)%1391-352} ${(i*247)%1103-180}h${i%5===0?144:38}`} stroke="#b5dbff" opacity={i%5===0?.17:.29} strokeWidth={i%3===0?1.6:.8}/>)}
      </g>
      <circle cx="946" cy="1188" r="874" fill="url(#world)" stroke="#94e6ff" strokeWidth="2"/>
      <g clipPath="url(#limb)">
        <rect x="22" y="200" width="1300" height="1000" transform="rotate(-23 716 486)" filter="url(#cloud)" opacity=".4"/>
      </g>
      <use href="#pursuer" transform="translate(214 199) rotate(-21) scale(.74)"/>
      <use href="#pursuer" transform="translate(618 533) rotate(-38) scale(1.17)"/>
      <g className="fighter">
        <g transform="translate(455 349) rotate(-32) skewX(12)">
          <use href="#plume" transform="translate(-191 -53) scale(.82 .81)"/>
          <use href="#plume" transform="translate(-191 53) scale(.93 .91)"/>
          <use href="#plume" transform="translate(-164 0) scale(1.29 1.33)"/>
          <use href="#foil" transform="scale(1 -.9)"/>
          <use href="#foil"/>
          <use href="#engine" transform="translate(0 -53)"/>
          <path fill="url(#armor)" d="M-172 -18 -100 -50 42 -47 282 0 157 39 25 57 -104 54 -172 24Z"/>
          <path fill="#ec6b39" d="M-170 -17 -159 -17 -159 20 -170 20Z"/>
          <path fill="url(#metal)" d="M-155 -28 -72 -51 52 -43 168 -26 282 0 132 16 -64 38 -155 24 -141 0Z"/>
          <path fill="#fff" d="M-155 -28 -72 -51 52 -43 168 -26 282 0 67 -26 -90 -21Z"/>
          <path fill="#ff5823" d="M-111 -42 -84 -48 -109 -18 -110 31 -135 28 -134 -16Z"/>
          <path fill="#182a4c" d="M-155 24 -68 24 111 13 282 0 124 34 -60 46Z"/>
          <path fill="#ff5928" d="M178 -24 286 0 185 16 199 -4Z"/>
          <path fill="#bc301f" d="M199 -4 286 0 185 16Z"/>
          <path fill="#fff" d="M179 -24 250 -9 187 -19Z"/>
          <path fill="#667dab" d="M-117 -14 -61 -39 34 -31 0 12 -119 6Z"/>
          <path fill="url(#armor)" d="M-117 -14 -35 -22 40 -12 57 13 -118 9Z"/>
          <path fill="#17213a" d="M-44 -13Q18 -72 101 -39L157 -8 107 15 17 17Z"/>
          <path fill="url(#glass)" d="M-24 -16Q32 -61 94 -35L145 -9 101 7 22 9Z"/>
          <path fill="#b4faff" d="M-23 -16Q31 -61 94 -35L123 -20 79 -35 28 -30Z"/>
          <path fill="#16254a" d="M15 -37 37 -5 46 9 34 9 9 -35Z"/>
          <path fill="#506894" d="M17 16 104 12 157 -8 107 20 50 31Z"/>
          <path stroke="#455679" d="M172 -25 181 -5 166 18M159 -26 166 -6 156 16"/>
          <use href="#engine" transform="translate(0 53)"/>
          <path fill="#f3f8ff" d="M-93 32 -29 31 94 23 42 44 -4 48Z"/>
          <path fill="#ff5326" d="M-60 32 -21 32 1 46 -28 42Z"/>
          <g fill="#151b36">{[0,1,2,3].map(i=><path key={i} transform={`translate(${i*8} 0)`} d="M-91 -9h5l-5 11h-5Z"/>)}</g>
          <path fill="#fff" d="M-155 -28 -72 -51 -110 -36ZM-63 -49 44 -44 -24 -42Z"/>
        </g>
      </g>
    </svg>
  );
}
