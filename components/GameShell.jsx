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
const Wings = () => <img data-art="ship" className="wings" alt="" />;
const Wordmark = () => <span className="wordmark">MISSILE<span>.IO</span></span>;
function SpaceArt() {
  return <div className="squad">
    <img data-art="ship" alt="" className="ace" />
    <img data-art="missile" alt="" className="chaser" />
    <img data-art="missile" alt="" className="wingman" />
    <img data-art="core" alt="" className="gem" />
  </div>;
}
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
              <div className="eyebrow">OD STUDIOS · ARCADE 01</div>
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
            <button className="ghost-btn" id="btn-music">Music on</button>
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
