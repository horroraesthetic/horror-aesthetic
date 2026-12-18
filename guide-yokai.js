/* Chōchin-obake, the Guide's paper lantern. The local SVG paint servers are
   scoped to each shadow tree so the chat and the home scene can coexist. */
(() => {
  const art = document.createElement('template');
  art.innerHTML = `
<style>
  :host {display:inline-block;flex:none;pointer-events:none}
  svg {display:block;width:100%;height:100%;overflow:visible}
  .lamp,.tassel,.eye,.fire,.tongue,.shine,.iris {transform-box:view-box}
  .lamp {transform-origin:70px 5px;animation:swing 5.2s ease-in-out infinite}
  .tassel {transform-origin:70px 100px;animation:trail 5.2s ease-in-out -.32s infinite}
  .tongue {transform-origin:70px 84px;animation:trail 3.8s ease-in-out -.7s infinite}
  .eye {transform-origin:70px 56px;animation:blink 6.4s ease-in-out infinite}
  .iris {animation:look 8s ease-in-out infinite}
  .fire {animation:drift 4.5s ease-in-out infinite alternate}
  .second {animation-duration:3.3s;animation-delay:-2.2s}
  .shine {animation:glow 2.8s ease-in-out infinite alternate}
  @keyframes swing {
    0%,100% {transform:rotate(-4deg) translateY(-2px)}
    50% {transform:rotate(4deg) translateY(3px)}
  }
  @keyframes trail {0%,100%{transform:rotate(11deg)}50%{transform:rotate(-12deg)}}
  @keyframes blink {
    0%,37%,41%,86%,90%,100% {transform:scaleY(1)}
    39%,88% {transform:scaleY(.04)}
  }
  @keyframes look {
    0%,18%,74%,100% {transform:translate(1px,0)}
    25%,46% {transform:translate(6px,-1px)}
    54%,68% {transform:translate(-5px,1px)}
  }
  @keyframes drift {from{transform:translate(-2px,-4px)}to{transform:translate(2px,5px)}}
  @keyframes glow {from{opacity:.42}to{opacity:.95}}
  * {animation-play-state:var(--guide-motion,running)!important}
  @media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<svg viewBox="0 0 140 128" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="paper" cx=".49" cy=".38" r=".59">
      <stop stop-color="#ffeb94"/><stop offset=".34" stop-color="#ff9b32"/>
      <stop offset=".65" stop-color="#ef3b11"/><stop offset=".86" stop-color="#b00d1c"/><stop offset="1" stop-color="#4a0617"/>
    </radialGradient>
    <linearGradient id="brass">
      <stop stop-color="#68381a"/><stop offset=".2" stop-color="#d39241"/>
      <stop offset=".43" stop-color="#ffeda4"/><stop offset=".74" stop-color="#b56a25"/><stop offset="1" stop-color="#773318"/>
    </linearGradient>
    <radialGradient id="iris">
      <stop offset=".35" stop-color="#ffde7b"/><stop offset=".58" stop-color="#8ef9cd"/>
      <stop offset=".88" stop-color="#08959b"/><stop offset="1" stop-color="#061922"/>
    </radialGradient>
    <radialGradient id="warm">
      <stop stop-color="#ff9d37"/><stop offset=".55" stop-color="#ff5716" stop-opacity=".51"/>
      <stop offset="1" stop-color="#ec3821" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="blue">
      <stop stop-color="#a1ffeb"/><stop offset=".22" stop-color="#27f4dd" stop-opacity=".78"/>
      <stop offset="1" stop-color="#0ac9eb" stop-opacity="0"/>
    </radialGradient>
    <g id="wisp">
      <circle r="20" fill="url(#blue)" opacity=".8"/>
      <path d="M-1 8C-13 6-7-7-3-10Q-4-7-1-6C5-13-5-13 3-24C0-16 13-14 6-4Q9-6 10-9C12 0 6 8-1 8" fill="#30e4cd"/>
      <path d="M0 6Q-8 2-1-4Q2-6 3-12C9-6 2-4 5-2Q7 4 0 6" fill="#d2fff5"/>
    </g>
    <path id="body" d="M48 26Q70 22 92 26C111 32 118 68 103 88Q97 96 90 98H50Q41 96 35 85C23 62 29 35 48 26Z"/>
    <clipPath id="folds"><use href="#body"/></clipPath>
  </defs>
  <g class="fire"><use href="#wisp" transform="translate(17 75) scale(.8)"/>
    <circle cx="10" cy="51" r="1.25" fill="#adffdf"/><circle cx="21" cy="43" r=".9" fill="#6dfbe9"/></g>
  <g class="fire second"><use href="#wisp" transform="translate(122 49) scale(-.71 .71)"/>
    <circle cx="132" cy="32" r="1" fill="#adffdf"/><circle cx="119" cy="22" r="1.5" fill="#6dfbe9"/></g>
  <g class="lamp">
    <g class="shine"><ellipse cx="70" cy="63" rx="66" ry="62" fill="url(#warm)"/></g>
    <path d="M54 23C54 3 86 3 86 23" fill="none" stroke="#432519" stroke-width="6"/>
    <path d="M54 23C54 3 86 3 86 23" fill="none" stroke="url(#brass)" stroke-width="2.6"/>
    <g class="tassel">
      <path d="M70 97V113" stroke="#fdad4d" stroke-width="2"/>
      <path d="M70 110Q62 113 65 124L68 120L70 125L72 120L76 124Q77 113 70 110" fill="#e33221"/>
      <circle cx="70" cy="108" r="3.5" fill="url(#brass)"/>
    </g>
    <use href="#body" stroke="#2b1010" stroke-width="5"/><use href="#body" fill="url(#paper)" stroke="#ff9d3e" stroke-width="1.4"/>
    <g clip-path="url(#folds)" fill="none">
      <path d="M26 33Q70 28 114 33M26 39Q70 35 114 39M26 45Q70 42 114 45M26 51Q70 49 114 51M26 57H114M26 63Q70 65 114 63M26 69Q70 72 114 69M26 75Q70 79 114 75M26 81Q70 86 114 81M26 87Q70 92 114 87M26 93Q70 98 114 93" stroke="#680813" stroke-opacity=".62" stroke-width="1.7"/>
      <path d="M47 25C31 42 32 74 45 93M94 26C110 46 107 77 94 93" stroke="#ffe182" stroke-opacity=".35" stroke-width="2"/>
      <g class="shine" stroke="#ffde6e" stroke-width="2"><path d="M38 43Q47 27 60 33M101 43Q94 31 84 32M34 66Q35 76 41 82"/></g>
    </g>
    <g fill="#19111a" stroke="url(#brass)" stroke-width="1.6">
      <rect x="45" y="18" width="50" height="10" rx="3"/><rect x="48" y="95" width="44" height="8" rx="2.5"/>
      <path d="M45 25H95M49 98H91"/>
    </g>
    <path d="M40 43Q46 41 46 38Q55 39 61 43M100 43Q94 41 94 38Q85 39 79 43" fill="#351018"/>
    <g class="eye">
      <path d="M40 54Q46 55 48 51C57 32 86 33 94 52L100 50Q95 59 91 63C80 77 53 73 47 60Z" fill="#280914"/>
      <path d="M49 55C56 37 84 36 91 55C85 72 56 74 49 55Z" fill="#fff5c3"/>
      <g class="iris">
        <circle cx="70" cy="55" r="13.4" fill="url(#iris)" stroke="#1b1514" stroke-width="1.7"/>
        <ellipse cx="70" cy="55" rx="6.4" ry="10.8" fill="#080c15"/>
        <circle cx="66" cy="50" r="3.3" fill="white"/><circle cx="75" cy="58" r="1.4" fill="#f3ffff"/>
      </g>
    </g>
    <path d="M42 67Q66 85 98 66Q86 91 68 90Q54 89 42 67" fill="#290817"/>
    <path d="M49 72L55 75L55 81ZM83 75L91 72L84 82Z" fill="#ffefb0"/>
    <g class="tongue">
      <path d="M62 88Q66 81 74 83C85 84 81 95 92 92Q92 101 81 100C70 99 72 86 62 88" fill="#fb4961" stroke="#661331" stroke-width="2"/>
      <path d="M71 86Q75 86 78 92" fill="none" stroke="#ffd19e" stroke-width="1.7" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;
  customElements.define('ha-yokai', class extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({mode:'open'}).append(art.content.cloneNode(true));
    }
  });
})();
