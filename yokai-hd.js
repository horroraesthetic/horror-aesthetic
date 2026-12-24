/* High-detail animated yokai for the gallery (viewBox 160x160). Gradients + layered shapes; animation is transform/opacity only. */
(function(){
 var H={};
 /* ---------- 1. Kasa-obake ---------- */
 H.karakasa='<defs><radialGradient id="kkA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a48" stop-opacity=".5"/><stop offset="1" stop-color="#ff3a48" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="kkP" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#b3262f"/><stop offset=".55" stop-color="#6e1019"/><stop offset="1" stop-color="#2c0509"/></linearGradient>'+
 '<linearGradient id="kkH" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
 '<radialGradient id="kkE" cx=".42" cy=".4" r=".7"><stop offset="0" stop-color="#fffdf6"/><stop offset=".7" stop-color="#eadfd0"/><stop offset="1" stop-color="#b9a590"/></radialGradient>'+
 '<radialGradient id="kkI" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffb08a"/><stop offset=".45" stop-color="#e5362f"/><stop offset="1" stop-color="#6b0a14"/></radialGradient>'+
 '<linearGradient id="kkT" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff7c88"/><stop offset="1" stop-color="#b3182a"/></linearGradient>'+
 '<linearGradient id="kkL" x1="0" x2="1"><stop offset="0" stop-color="#efe6d6"/><stop offset="1" stop-color="#9c8d78"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="76" r="76" fill="url(#kkA)"/>'+
 '<g class="yd-orbit"><g transform="translate(80 18)"><path class="yd-fl" d="M0 -9Q5 -3 3.4 2.4 2 5.4 0 5.4-2 5.4-3.4 2.4-5-3 0 -9Z" fill="#bff7ee" opacity=".9"/><circle r="9" fill="#7fe8d0" opacity=".16"/></g></g>'+
 '<ellipse class="yd-shadow" cx="80" cy="152" rx="28" ry="4.4" fill="#000" opacity=".4"/>'+
 '<g class="yd-hop"><path d="M79 126V150" stroke="url(#kkL)" stroke-width="5" stroke-linecap="round"/><path d="M79 126V150" stroke="#fff" stroke-width="1" opacity=".35" stroke-linecap="round" transform="translate(-1 0)"/>'+
  '<path d="M66 148Q66 143 74 143H92Q98 143 98 148Z" fill="#6b3d1c"/><rect x="69" y="148" width="5" height="6" rx="1" fill="#4a2a12"/><rect x="88" y="148" width="5" height="6" rx="1" fill="#4a2a12"/><path d="M80 143L72 140M80 143L88 140" stroke="#d8232b" stroke-width="1.4" stroke-linecap="round"/>'+
  '<g class="yd-tongue"><path d="M88 88C86 108 106 110 102 128 99 138 89 138 89 128 89 116 82 112 84 88Z" fill="url(#kkT)" stroke="#7a0e1c" stroke-width=".8"/><path d="M92 96Q96 112 96 126" stroke="#8d1426" stroke-width=".8" fill="none" opacity=".7"/></g>'+
  '<path d="M80 18C46 22 18 48 14 88Q30 78 38 88 48 78 58 88 68 78 80 88 92 78 102 88 112 78 122 88 130 78 146 88C142 48 114 22 80 18Z" fill="url(#kkP)"/>'+
  '<path d="M80 18C46 22 18 48 14 88Q30 78 38 88 48 78 58 88 68 78 80 88Z" fill="url(#kkH)"/>'+
  '<g stroke="#e0b88a" stroke-width="1.1" opacity=".7" fill="none"><path d="M80 18Q50 50 38 86M80 18Q66 50 58 86M80 18V86M80 18Q94 50 102 86M80 18Q110 50 122 86M80 18Q40 36 14 86M80 18Q120 36 146 86"/></g>'+
  '<path d="M104 36l8 10-6 4 6 8-10 2z" fill="#14040a" opacity=".55"/><path d="M40 56l12 2-3 6z" fill="#14040a" opacity=".4"/>'+
  '<circle cx="80" cy="16" r="4" fill="#3a1d0e"/><path d="M80 10V4" stroke="#3a1d0e" stroke-width="2.4" stroke-linecap="round"/>'+
  '<g class="yd-eye"><ellipse cx="80" cy="56" rx="22" ry="15" fill="url(#kkE)" stroke="#4a0a12" stroke-width="1.6"/><g stroke="#d8453f" stroke-width=".6" fill="none" opacity=".7"><path d="M60 56Q66 54 70 52M60 59Q66 59 70 58M100 56Q94 54 90 52M100 59Q94 59 90 58"/></g>'+
   '<g class="yd-look"><circle cx="80" cy="56" r="10.4" fill="url(#kkI)"/><circle cx="80" cy="56" r="10.4" fill="none" stroke="#4a0a12" stroke-width=".8"/><ellipse cx="80" cy="56" rx="2.8" ry="8" fill="#050203"/><circle cx="75.4" cy="51.6" r="2.6" fill="#fff" opacity=".9"/><circle cx="84.6" cy="60.6" r="1.1" fill="#fff" opacity=".6"/></g>'+
   '<path class="yd-lid" d="M57 56Q80 30 103 56Q80 41 57 56Z" fill="#3a0a10"/></g></g>';
 /* ---------- 2. Bakeneko ---------- */
 H.bakeneko='<defs><radialGradient id="bkM" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8e4ff" stop-opacity=".34"/><stop offset="1" stop-color="#e8e4ff" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="bkF" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#3b3050"/><stop offset=".6" stop-color="#150f20"/><stop offset="1" stop-color="#05030a"/></radialGradient>'+
 '<radialGradient id="bkY" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#fbff9a"/><stop offset=".6" stop-color="#c7e000"/><stop offset="1" stop-color="#6a7a00"/></radialGradient>'+
 '<radialGradient id="bkG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8ff4d" stop-opacity=".55"/><stop offset="1" stop-color="#e8ff4d" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="bkK" x1="0" x2="1"><stop offset="0" stop-color="#8d1626"/><stop offset="1" stop-color="#3a060f"/></linearGradient>'+
 '<radialGradient id="bkB" cx=".5" cy=".6" r=".5"><stop offset="0" stop-color="#e6fffb"/><stop offset=".45" stop-color="#7fe8d0" stop-opacity=".8"/><stop offset="1" stop-color="#7fe8d0" stop-opacity="0"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="70" r="58" fill="url(#bkM)"/>'+
 '<g class="yd-tail"><path d="M50 146C20 146 12 112 26 92 32 84 38 88 34 96" fill="none" stroke="#0c0714" stroke-width="9" stroke-linecap="round"/><path d="M50 146C20 146 12 112 26 92" fill="none" stroke="#4b3f66" stroke-width="1" opacity=".6" transform="translate(-2 -1)"/><g transform="translate(33 90)"><g class="yd-fl"><circle r="12" fill="url(#bkB)"/><path d="M0 -10Q5 -4 3.4 1.4 2 4.4 0 4.4-2 4.4-3.4 1.4-5-4 0 -10Z" fill="#effffb"/></g></g></g>'+
 '<g class="yd-tail2"><path d="M54 150C30 160 8 140 8 116" fill="none" stroke="#0c0714" stroke-width="8" stroke-linecap="round"/><g transform="translate(8 112)"><g class="yd-fl" style="animation-delay:-.7s"><circle r="12" fill="url(#bkB)"/><path d="M0 -10Q5 -4 3.4 1.4 2 4.4 0 4.4-2 4.4-3.4 1.4-5-4 0 -10Z" fill="#effffb"/></g></g></g>'+
 '<path d="M36 160Q38 112 62 104H98Q122 112 124 160Z" fill="url(#bkF)"/><path d="M62 104L80 134 98 104" fill="none" stroke="url(#bkK)" stroke-width="7" stroke-linejoin="round"/><path d="M62 104L80 134 98 104" fill="none" stroke="#e6405a" stroke-width="1" opacity=".6"/>'+
 '<g class="yd-wave"><path d="M112 124Q128 114 134 92" fill="none" stroke="#0c0714" stroke-width="13" stroke-linecap="round"/><ellipse cx="135" cy="84" rx="10.4" ry="11.6" fill="url(#bkF)"/><g stroke="#3b3050" stroke-width="1" fill="none"><path d="M131 88q0-5 0-6M135 88v-7M139 88q0-5 0-6"/></g><ellipse cx="135" cy="90" rx="4.6" ry="3.4" fill="#6a2036"/></g>'+
 '<path d="M46 56L42 18 70 38Z" fill="url(#bkF)"/><path d="M114 56L118 18 90 38Z" fill="url(#bkF)"/><path d="M49 50L47 26 63 38Z" fill="#6a2036"/><path d="M111 50L113 26 97 38Z" fill="#6a2036"/>'+
 '<ellipse cx="80" cy="72" rx="36" ry="30" fill="url(#bkF)"/><ellipse cx="80" cy="72" rx="36" ry="30" fill="none" stroke="#5a4c7c" stroke-width=".8" opacity=".6"/>'+
 '<circle class="yd-pulse2" cx="64" cy="70" r="16" fill="url(#bkG)"/><circle class="yd-pulse2" cx="96" cy="70" r="16" fill="url(#bkG)"/>'+
 '<g class="yd-blink"><path d="M50 70Q64 56 78 70Q64 82 50 70Z" fill="url(#bkY)" stroke="#1b2200" stroke-width="1"/><path d="M82 70Q96 56 110 70Q96 82 82 70Z" fill="url(#bkY)" stroke="#1b2200" stroke-width="1"/><ellipse cx="64" cy="70" rx="2.4" ry="9.4" fill="#050203"/><ellipse cx="96" cy="70" rx="2.4" ry="9.4" fill="#050203"/><circle cx="60.4" cy="66" r="1.6" fill="#fff" opacity=".85"/><circle cx="92.4" cy="66" r="1.6" fill="#fff" opacity=".85"/></g>'+
 '<path d="M76 82H84L80 87Z" fill="#c75a7a"/><path d="M80 87Q76 93 70 90M80 87Q84 93 90 90" fill="none" stroke="#c9bfe0" stroke-width="1.1" stroke-linecap="round"/><path d="M74 90l1.6 5 1.6-4.6M82.8 90.4l1.6 4.6 1.6-5" fill="#fff" stroke="#bdb2d4" stroke-width=".4"/>'+
 '<g class="yd-whisk" stroke="#e8e2f4" stroke-width="1" stroke-linecap="round" opacity=".85" fill="none"><path d="M54 80Q36 76 22 80M54 86Q38 88 24 94M106 80Q124 76 138 80M106 86Q122 88 136 94"/></g>';
 /* ---------- 3. Teru-teru-bozu ---------- */
 H.teruteru='<defs><linearGradient id="ttW" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1b2b3c"/><stop offset="1" stop-color="#090e16"/></linearGradient>'+
 '<radialGradient id="ttC" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e6dfd2"/><stop offset="1" stop-color="#b5ab9b"/></radialGradient>'+
 '<linearGradient id="ttB" x1="0" x2="1"><stop offset="0" stop-color="#e03a46"/><stop offset="1" stop-color="#8a0f1c"/></linearGradient></defs>'+
 '<rect x="14" y="4" width="132" height="152" rx="3" fill="url(#ttW)" stroke="#5a6b80" stroke-width="3"/><path d="M80 4V156M14 80H146" stroke="#5a6b80" stroke-width="3"/>'+
 '<rect class="yd-flash" x="17" y="7" width="126" height="146" fill="#cfe6ff" opacity="0"/>'+
 '<g stroke="#9ab4d0" stroke-linecap="round" opacity=".55">'+(function(){var s='',i;for(i=0;i<16;i++){s+='<path class="yd-rain" style="--d:-'+(i*.31).toFixed(2)+'s;--t:'+(1.1+(i%4)*.2).toFixed(2)+'s" stroke-width="'+(i%3?1:1.6)+'" d="M'+(22+i*7.5)+' 6v'+(10+i%3*4)+'"/>'}return s})()+'</g>'+
 '<g class="yd-sway"><path d="M80 4V36" stroke="#d9c9a8" stroke-width="1.6"/><circle cx="80" cy="6" r="3" fill="#d9c9a8"/>'+
  '<path d="M66 66Q58 100 46 132Q56 128 62 136 70 128 80 136 90 128 98 136 104 128 114 132 102 100 94 66Z" fill="url(#ttC)" stroke="#8c8272" stroke-width="1" stroke-linejoin="round"/>'+
  '<g stroke="#a89f8e" stroke-width="1" fill="none" opacity=".7"><path d="M72 76Q68 104 60 128M80 78V132M88 76Q92 104 100 128"/></g>'+
  '<circle cx="80" cy="50" r="19" fill="url(#ttC)" stroke="#8c8272" stroke-width="1"/><path d="M63 46Q80 30 97 46" fill="none" stroke="#fff" stroke-width="2" opacity=".5" stroke-linecap="round"/>'+
  '<path d="M64 66Q80 76 96 66" fill="none" stroke="url(#ttB)" stroke-width="6" stroke-linecap="round"/><path d="M80 71q-8 6-14 2M80 71q8 6 14 2" fill="none" stroke="#e03a46" stroke-width="4" stroke-linecap="round"/><circle cx="80" cy="71" r="3" fill="#b01a2a"/>'+
  '<ellipse cx="72" cy="50" rx="3.4" ry="4.4" fill="#0a0608"/><ellipse cx="88" cy="50" rx="3.4" ry="4.4" fill="#0a0608"/><circle cx="71" cy="48.6" r="1" fill="#fff" opacity=".7"/><circle cx="87" cy="48.6" r="1" fill="#fff" opacity=".7"/>'+
  '<path class="yd-drip" d="M72 54v18" stroke="#0a0608" stroke-width="1.6" stroke-linecap="round"/><path class="yd-drip" style="--d:-2.4s" d="M88 54v22" stroke="#0a0608" stroke-width="1.6" stroke-linecap="round"/>'+
  '<path d="M71 61Q80 57 89 61" fill="none" stroke="#0a0608" stroke-width="1.4" stroke-linecap="round"/><g stroke="#0a0608" stroke-width="1"><path d="M73 59.6v3M77 58.6v3M81 58.4v3M85 58.6v3M88 59.6v3"/></g>'+
  '<path class="yd-seep" d="M84 84Q90 98 86 118" fill="none" stroke="#a5101f" stroke-width="2" stroke-linecap="round" opacity="0"/></g>';
 /* ---------- 4. Jizo ---------- */
 H.jizo='<defs><radialGradient id="jzH" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="jzS" x1="0" x2="1"><stop offset="0" stop-color="#a9a6a1"/><stop offset=".5" stop-color="#78746f"/><stop offset="1" stop-color="#3d3a37"/></linearGradient>'+
 '<linearGradient id="jzR" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#e5303c"/><stop offset="1" stop-color="#7d0c18"/></linearGradient>'+
 '<radialGradient id="jzF" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd36b" stop-opacity=".9"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="56" r="52" fill="url(#jzH)"/>'+
 '<path class="yd-smoke" d="M132 112Q122 98 134 86Q144 74 132 62" fill="none" stroke="#cfc7ba" stroke-width="3" stroke-linecap="round" opacity=".0"/><path class="yd-smoke" style="--d:-3s" d="M134 112Q146 98 134 86Q124 74 136 62" fill="none" stroke="#cfc7ba" stroke-width="2.4" stroke-linecap="round" opacity=".0"/>'+
 '<path d="M24 150L34 132H126L136 150Z" fill="url(#jzS)"/><path d="M34 132H126" stroke="#bfbbb4" stroke-width="1.4" opacity=".6"/><path d="M40 140q6-3 10 0 5 3 9 0" stroke="#4f7a38" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/><path d="M100 146q8-4 14 0" stroke="#4f7a38" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>'+
 '<path d="M50 134Q48 98 60 80 80 70 100 80 112 98 110 134Z" fill="url(#jzS)"/><path d="M60 82Q58 108 62 132M100 82Q102 108 98 132" stroke="#2e2c2a" stroke-width="1.4" fill="none" opacity=".5"/><path d="M66 96Q80 108 94 96" stroke="#2e2c2a" stroke-width="1.2" fill="none" opacity=".45"/>'+
 '<circle cx="80" cy="58" r="19" fill="url(#jzS)"/><path d="M60 58Q58 66 62 74M100 58Q102 66 98 74" stroke="#6c6863" stroke-width="3" fill="none" stroke-linecap="round"/>'+
 '<path d="M61 52Q62 28 80 26 98 28 99 52Q80 44 61 52Z" fill="url(#jzR)"/><path d="M61 52Q80 44 99 52" fill="none" stroke="#ff7a84" stroke-width="1" opacity=".6"/><g stroke="#5a0a14" stroke-width=".8" opacity=".5" fill="none"><path d="M70 30v12M80 28v14M90 30v12"/></g><circle cx="80" cy="25" r="2.6" fill="#ff7a84"/>'+
 '<path d="M68 59q4 3.4 8 0M84 59q4 3.4 8 0" stroke="#26231f" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M75 68q5 3 10 0" stroke="#26231f" stroke-width="1.3" fill="none" stroke-linecap="round"/><circle cx="80" cy="63" r="1.2" fill="#e7e2da" opacity=".7"/>'+
 '<g class="yd-bib"><path d="M64 78Q80 100 96 78L94 108Q80 122 66 108Z" fill="url(#jzR)"/><path d="M70 90q10 8 20 0M68 100q12 9 24 0" stroke="#5a0a14" stroke-width=".9" fill="none" opacity=".6"/><path d="M80 82v34" stroke="#ff7a84" stroke-width=".6" opacity=".5"/></g>'+
 '<g class="yd-ring"><path d="M118 44V134" stroke="#c9a14a" stroke-width="2.4" stroke-linecap="round"/><circle cx="118" cy="40" r="8" fill="none" stroke="#d9b45a" stroke-width="2.2"/><circle cx="111" cy="40" r="2.4" fill="#d9b45a"/><circle cx="125" cy="40" r="2.4" fill="#d9b45a"/><path d="M118 32v-6" stroke="#d9b45a" stroke-width="2"/></g>'+
 '<g fill="url(#jzS)" stroke="#2e2c2a" stroke-width=".6"><ellipse cx="38" cy="128" rx="9" ry="4.4"/><ellipse cx="38" cy="120.6" rx="6.6" ry="3.6"/><ellipse cx="38" cy="114.4" rx="4.4" ry="3"/></g>'+
 '<g transform="translate(136 124)"><g class="yd-fl"><circle r="14" fill="url(#jzF)"/><rect x="-2.4" y="0" width="4.8" height="12" fill="#efe6d2"/><path d="M0 -10Q5 -3 3 1.4 1.8 3.4 0 3.4-1.8 3.4-3 1.4-5-3 0 -10Z" fill="#ffb347"/></g></g>'+
 '<g transform="translate(24 70)"><g class="yd-fl" style="animation-delay:-1.2s"><circle r="9" fill="url(#jzF)" opacity=".4"/></g></g>';
 /* ---------- 5. Daruma ---------- */
 H.daruma='<defs><radialGradient id="drB" cx=".35" cy=".3" r=".95"><stop offset="0" stop-color="#ff5a52"/><stop offset=".5" stop-color="#c0141d"/><stop offset="1" stop-color="#5a0710"/></radialGradient>'+
 '<radialGradient id="drF" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#fffaf0"/><stop offset=".8" stop-color="#ecdfc8"/><stop offset="1" stop-color="#c9b496"/></radialGradient>'+
 '<radialGradient id="drG" cx=".3" cy=".25" r=".4"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'+
 '<ellipse class="yd-shadow" cx="80" cy="152" rx="46" ry="5" fill="#000" opacity=".4"/>'+
 '<g class="yd-rock"><path d="M80 14C120 14 138 50 136 92 134 128 114 148 80 148 46 148 26 128 24 92 22 50 40 14 80 14Z" fill="url(#drB)"/>'+
  '<path d="M34 104Q50 120 80 118 110 120 126 104M30 118Q50 136 80 132 110 136 130 118" stroke="#f2c94c" stroke-width="1.4" fill="none" opacity=".75" stroke-linecap="round"/><path d="M44 130q6-6 14-2M102 128q8-4 14 2" stroke="#f2c94c" stroke-width="1.2" fill="none" opacity=".7"/>'+
  '<path d="M44 52Q80 22 116 52Q126 84 102 96Q80 104 58 96Q34 84 44 52Z" fill="url(#drF)" stroke="#7a1a1a" stroke-width="1.4"/>'+
  '<path d="M44 46Q50 28 70 40 78 46 78 56 62 44 44 46Z M116 46Q110 28 90 40 82 46 82 56 98 44 116 46Z" fill="#120808"/>'+
  '<g fill="none" stroke="#120808" stroke-width="2" stroke-linecap="round"><path d="M80 80Q64 72 50 82Q44 90 52 94M80 80Q96 72 110 82Q116 90 108 94"/><path d="M66 94Q80 100 94 94" stroke-width="1.6"/></g>'+
  '<path d="M72 98Q80 108 88 98" fill="none" stroke="#120808" stroke-width="1.2" opacity=".6"/>'+
  '<circle cx="63" cy="64" r="10.6" fill="#fff" stroke="#120808" stroke-width="1.4"/><circle cx="63" cy="64" r="6.4" fill="#120808"/><circle cx="60.6" cy="61.4" r="2" fill="#fff"/>'+
  '<circle cx="97" cy="64" r="10.6" fill="#fff" stroke="#120808" stroke-width="1.4"/><circle class="yd-iris" cx="97" cy="64" r="6.4" fill="#120808"/><circle class="yd-iris" style="animation-delay:.02s" cx="94.6" cy="61.4" r="2" fill="#fff"/>'+
  '<rect x="58" y="104" width="44" height="30" rx="4" fill="#7a0b14" stroke="#f2c94c" stroke-width="1.4"/><text x="80" y="128" text-anchor="middle" font-size="26" font-weight="700" fill="#f2c94c" style="font-family:var(--ja,serif)">願</text>'+
  '<ellipse cx="54" cy="40" rx="18" ry="10" fill="url(#drG)" transform="rotate(-30 54 40)"/></g>';
 /* ---------- 6. Nopperabo ---------- */
 H.nopperabo='<defs><radialGradient id="npM" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d9d6ff" stop-opacity=".3"/><stop offset="1" stop-color="#d9d6ff" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="npP" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#ebe3d9"/><stop offset="1" stop-color="#b9ad9f"/></radialGradient>'+
 '<linearGradient id="npK" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#262a52"/><stop offset="1" stop-color="#0c0e22"/></linearGradient>'+
 '<linearGradient id="npH" x1="0" x2="1"><stop offset="0" stop-color="#2a2433"/><stop offset=".5" stop-color="#050307"/><stop offset="1" stop-color="#1c1724"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="64" r="64" fill="url(#npM)"/>'+
 '<path d="M24 160Q28 120 56 108L80 130 104 108Q132 120 136 160Z" fill="url(#npK)"/><path d="M56 108L80 138 104 108" fill="none" stroke="#f1ece4" stroke-width="5" stroke-linejoin="round"/><path d="M56 108L80 138 104 108" fill="none" stroke="#c12a38" stroke-width="1.4" transform="translate(0 4)"/>'+
 '<g stroke="#4a5090" stroke-width=".8" opacity=".5" fill="none"><path d="M40 140l8 8M52 134l8 8M120 140l-8 8M108 134l-8 8"/></g>'+
 '<path d="M70 98V118Q80 126 90 118V98Z" fill="#e6ddd1"/>'+
 '<g class="yd-hairL"><path d="M54 60C38 92 46 130 34 160" fill="none" stroke="url(#npH)" stroke-width="12" stroke-linecap="round"/><path d="M52 66C44 96 50 128 42 156" fill="none" stroke="#3a3248" stroke-width="1" opacity=".6"/></g>'+
 '<g class="yd-hairR"><path d="M106 60C122 92 114 130 126 160" fill="none" stroke="url(#npH)" stroke-width="12" stroke-linecap="round"/><path d="M108 66C116 96 110 128 118 156" fill="none" stroke="#3a3248" stroke-width="1" opacity=".6"/></g>'+
 '<g class="yd-head"><path d="M80 22C108 22 114 56 108 82 104 102 92 110 80 110 68 110 56 102 52 82 46 56 52 22 80 22Z" fill="url(#npP)" stroke="#a89c8e" stroke-width="1"/>'+
  '<path d="M48 64C42 30 60 12 80 12 100 12 118 30 112 64 108 44 98 34 80 34 62 34 52 44 48 64Z" fill="url(#npH)"/><path d="M80 12V34" stroke="#3a3248" stroke-width="1" opacity=".7"/><path d="M60 24Q80 14 100 24" fill="none" stroke="#5a4c78" stroke-width="1" opacity=".5"/>'+
  '<g class="yd-kan"><path d="M104 30L118 18" stroke="#c9a14a" stroke-width="1.4"/><circle cx="104" cy="31" r="3.6" fill="#d8232b"/><path class="yd-bead" d="M118 18v10" stroke="#c9a14a" stroke-width="1"/><circle class="yd-bead" cx="118" cy="30" r="2.6" fill="#d8232b"/></g>'+
  '<g fill="none" stroke="#2a2433"><path class="yd-feat" d="M60 62Q68 56 76 62Q68 66 60 62ZM84 62Q92 56 100 62Q92 66 84 62Z" stroke-width=".8"/><path class="yd-feat" style="--d:-3.6s" d="M72 86Q80 90 88 86" stroke-width=".8"/></g>'+
  '<g fill="none" stroke="#2a2433" stroke-width=".7"><ellipse class="yd-rip" cx="68" cy="62" rx="8" ry="4"/><ellipse class="yd-rip" style="--d:-1.2s" cx="92" cy="62" rx="8" ry="4"/><ellipse class="yd-rip" style="--d:-2.4s" cx="80" cy="86" rx="9" ry="3"/></g>'+
  '<path class="yd-tear" d="M92 66V96" stroke="#7a0e1c" stroke-width="1.6" stroke-linecap="round" fill="none"/></g>';
 /* ---------- 7. Kitsune ---------- */
 H.kitsune='<defs><radialGradient id="ksA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb347" stop-opacity=".42"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="ksT" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stop-color="#b8480f"/><stop offset=".6" stop-color="#f09a35"/><stop offset=".86" stop-color="#ffe2b0"/><stop offset="1" stop-color="#fff"/></linearGradient>'+
 '<radialGradient id="ksH" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#ffc468"/><stop offset=".7" stop-color="#e5832a"/><stop offset="1" stop-color="#a8420e"/></radialGradient>'+
 '<radialGradient id="ksW" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f2e2cc"/></radialGradient>'+
 '<radialGradient id="ksE" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#fff4a8"/><stop offset=".6" stop-color="#ffb800"/><stop offset="1" stop-color="#a85a00"/></radialGradient>'+
 '<radialGradient id="ksF" cx=".5" cy=".6" r=".5"><stop offset="0" stop-color="#e6fffb"/><stop offset=".45" stop-color="#6fd8ff" stop-opacity=".8"/><stop offset="1" stop-color="#6fd8ff" stop-opacity="0"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="76" fill="url(#ksA)"/>'+
 '<g transform="rotate(-48 80 142)"><g class="yd-t1"><path d="M80 142C54 124 52 72 80 24 108 72 106 124 80 142Z" fill="url(#ksT)"/><path d="M80 140C70 110 72 70 80 40" stroke="#fff" stroke-width="1" fill="none" opacity=".35"/></g></g>'+
 '<g transform="rotate(48 80 142)"><g class="yd-t2"><path d="M80 142C54 124 52 72 80 24 108 72 106 124 80 142Z" fill="url(#ksT)"/><path d="M80 140C90 110 88 70 80 40" stroke="#fff" stroke-width="1" fill="none" opacity=".35"/></g></g>'+
 '<g transform="rotate(0 80 142)"><g class="yd-t3"><path d="M80 142C58 126 56 78 80 28 104 78 102 126 80 142Z" fill="url(#ksT)"/></g></g>'+
 '<g transform="translate(26 44)"><g class="yd-fl yd-hit"><circle r="15" fill="url(#ksF)"/><path d="M0 -11Q6 -4 4 2 2.4 5.4 0 5.4-2.4 5.4-4 2-6-4 0 -11Z" fill="#eaffff"/></g></g>'+
 '<g transform="translate(136 40)"><g class="yd-fl yd-hit" style="animation-delay:-.6s"><circle r="12" fill="url(#ksF)"/><path d="M0 -9Q5 -3 3.4 1.6 2 4.4 0 4.4-2 4.4-3.4 1.6-5-3 0 -9Z" fill="#eaffff"/></g></g>'+
 '<path d="M42 160Q46 124 80 118 114 124 118 160Z" fill="#f4ece0"/><path d="M62 120L80 146 98 120" fill="none" stroke="#c4181f" stroke-width="6" stroke-linejoin="round"/><path d="M80 146V160" stroke="#c4181f" stroke-width="5"/><path d="M48 150H112" stroke="#c4181f" stroke-width="2" opacity=".5"/>'+
 '<g class="yd-ear"><path d="M45 80L38 30 72 62Z" fill="url(#ksH)"/><path d="M48 70L45 42 64 62Z" fill="#2a0c06"/></g><path d="M115 80L122 30 88 62Z" fill="url(#ksH)"/><path d="M112 70L115 42 96 62Z" fill="#2a0c06"/>'+
 '<path d="M40 80Q80 62 120 80 114 114 80 128 46 114 40 80Z" fill="url(#ksH)"/>'+
 '<path d="M58 96Q80 88 102 96 94 126 80 128 66 126 58 96Z" fill="url(#ksW)"/><path d="M40 84Q54 100 62 108M120 84Q106 100 98 108" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".92"/>'+
 '<g fill="none" stroke="#c4181f" stroke-width="2.6" stroke-linecap="round"><path d="M50 86Q38 82 32 70M110 86Q122 82 128 70M60 96Q50 100 44 112M100 96Q110 100 116 112"/></g><path d="M80 68l5 8-5 8-5-8Z" fill="#c4181f"/>'+
 '<g class="yd-blink2"><path d="M50 92Q62 82 76 94Q62 98 50 92Z" fill="url(#ksE)" stroke="#2a0c06" stroke-width="1.2"/><path d="M110 92Q98 82 84 94Q98 98 110 92Z" fill="url(#ksE)" stroke="#2a0c06" stroke-width="1.2"/><ellipse cx="63" cy="92" rx="2" ry="5.2" fill="#050203"/><ellipse cx="97" cy="92" rx="2" ry="5.2" fill="#050203"/><circle cx="59" cy="89.4" r="1.4" fill="#fff"/><circle cx="93" cy="89.4" r="1.4" fill="#fff"/></g>'+
 '<path d="M74 108H86L80 115Z" fill="#14070a"/><path d="M80 115Q75 122 69 119M80 115Q85 122 91 119" fill="none" stroke="#2a0c06" stroke-width="1.4" stroke-linecap="round"/>';
 /* ---------- 8. Kappa ---------- */
 H.kappa='<defs><radialGradient id="kpA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5fe0c8" stop-opacity=".36"/><stop offset="1" stop-color="#5fe0c8" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="kpG" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#9ad468"/><stop offset=".6" stop-color="#4f9a3a"/><stop offset="1" stop-color="#1f4a22"/></radialGradient>'+
 '<linearGradient id="kpS" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8a6a2e"/><stop offset="1" stop-color="#3a2810"/></linearGradient>'+
 '<linearGradient id="kpB" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffd24a"/><stop offset="1" stop-color="#c8801a"/></linearGradient>'+
 '<radialGradient id="kpD" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#e8fff8"/><stop offset=".7" stop-color="#9ad8d0"/><stop offset="1" stop-color="#4a8f8a"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#kpA)"/>'+
 '<g fill="none" stroke="#7fe8d0" stroke-width="1.4" opacity=".7"><ellipse class="yd-rip" cx="80" cy="148" rx="46" ry="7"/><ellipse class="yd-rip" style="--d:-1.8s" cx="80" cy="148" rx="46" ry="7"/></g>'+
 '<ellipse cx="80" cy="124" rx="46" ry="34" fill="url(#kpS)"/><g stroke="#1e1408" stroke-width="1.2" fill="none" opacity=".7"><path d="M52 112Q80 104 108 112M48 128Q80 120 112 128M80 96V150M62 100L58 146M98 100L102 146"/></g>'+
 '<path d="M50 160Q48 120 80 114 112 120 110 160Z" fill="url(#kpG)"/><path d="M62 128Q80 140 98 128" fill="none" stroke="#1f4a22" stroke-width="1.6" opacity=".6"/>'+
 '<g transform="rotate(-28 126 118)"><rect x="104" y="108" width="50" height="17" rx="8.5" fill="#4a9a2e" stroke="#1f4a22" stroke-width="1.2"/><g fill="#86c85a"><circle cx="116" cy="112" r="1.2"/><circle cx="128" cy="113" r="1.2"/><circle cx="140" cy="112" r="1.2"/><circle cx="122" cy="121" r="1.2"/><circle cx="134" cy="121" r="1.2"/></g><path d="M150 116.5q6 0 6-3" stroke="#e8d84a" stroke-width="2" fill="none"/></g>'+
 '<path d="M96 124Q108 128 112 120" fill="none" stroke="#2f6a2c" stroke-width="10" stroke-linecap="round"/><circle cx="114" cy="118" r="6" fill="url(#kpG)"/>'+
 '<g class="yd-bow"><path d="M48 66C48 40 112 40 112 66 112 96 98 106 80 106 62 106 48 96 48 66Z" fill="url(#kpG)"/>'+
  '<path d="M46 62C50 44 66 40 80 40 94 40 110 44 114 62 108 52 98 50 80 50 62 50 52 52 46 62Z" fill="#0d0a10"/>'+
  '<ellipse cx="80" cy="42" rx="21" ry="7.4" fill="#2f6a2c" stroke="#1f4a22" stroke-width="1"/><ellipse cx="80" cy="42.6" rx="17" ry="5.2" fill="url(#kpD)"/><ellipse class="yd-glint" cx="74" cy="41.4" rx="6" ry="1.6" fill="#fff" opacity=".8"/>'+
  '<path class="yd-drip" d="M96 46V60" stroke="#9ad8d0" stroke-width="2.2" stroke-linecap="round"/>'+
  '<g class="yd-blink2" style="transform-origin:80px 72px"><circle cx="64" cy="72" r="10.6" fill="#fff" stroke="#14280e" stroke-width="1.4"/><circle cx="96" cy="72" r="10.6" fill="#fff" stroke="#14280e" stroke-width="1.4"/><circle cx="66" cy="73" r="5.4" fill="#0a0a0a"/><circle cx="94" cy="73" r="5.4" fill="#0a0a0a"/><circle cx="64.4" cy="70.6" r="1.8" fill="#fff"/><circle cx="92.4" cy="70.6" r="1.8" fill="#fff"/></g>'+
  '<path d="M52 62Q64 66 74 62M108 62Q96 66 86 62" fill="none" stroke="#14280e" stroke-width="2.6" stroke-linecap="round"/>'+
  '<path d="M62 88Q80 80 98 88 98 102 80 104 62 102 62 88Z" fill="url(#kpB)" stroke="#6a4208" stroke-width="1"/><path d="M64 94Q80 98 96 94" fill="none" stroke="#6a4208" stroke-width="1.2"/><circle cx="75" cy="87" r="1.2" fill="#6a4208"/><circle cx="85" cy="87" r="1.2" fill="#6a4208"/></g>';
 /* ---------- 9. Rokurokubi ---------- */
 H.rokurokubi='<defs><radialGradient id="rkM" cx=".5" cy=".4" r=".55"><stop offset="0" stop-color="#e2dcff" stop-opacity=".32"/><stop offset="1" stop-color="#e2dcff" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="rkK" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#5a2a5e"/><stop offset="1" stop-color="#1c0c24"/></linearGradient>'+
 '<linearGradient id="rkN" x1="0" x2="1"><stop offset="0" stop-color="#d8cfc4"/><stop offset=".5" stop-color="#f6efe6"/><stop offset="1" stop-color="#bfb3a6"/></linearGradient>'+
 '<radialGradient id="rkP" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff8ee"/><stop offset=".8" stop-color="#eadcca"/><stop offset="1" stop-color="#bba890"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="60" r="74" fill="url(#rkM)"/>'+
 '<path d="M30 160Q34 122 66 106H94Q126 122 130 160Z" fill="url(#rkK)"/><path d="M66 106L80 132 94 106" fill="none" stroke="#f1ece4" stroke-width="5" stroke-linejoin="round"/><path d="M40 138Q80 150 120 138" stroke="#c4181f" stroke-width="9" fill="none" opacity=".85"/><path d="M80 140V160" stroke="#8a1018" stroke-width="2"/><g fill="#e8a8d0" opacity=".5"><circle cx="48" cy="150" r="3"/><circle cx="112" cy="152" r="3"/><circle cx="64" cy="158" r="2.4"/><circle cx="96" cy="158" r="2.4"/></g>'+
 '<g class="yd-neck"><path d="M74 108C68 92 92 84 84 68 82 62 80 60 80 56" fill="none" stroke="url(#rkN)" stroke-width="15" stroke-linecap="round"/><path d="M74 108C68 92 92 84 84 68" fill="none" stroke="#bfb3a6" stroke-width="1" opacity=".6" transform="translate(-4 0)"/></g>'+
 '<g class="yd-necktop"><g class="yd-head"><path d="M58 32C48 70 44 86 40 100" fill="none" stroke="#050307" stroke-width="12" stroke-linecap="round" opacity=".0"/>'+
  '<path d="M80 6C62 6 56 22 56 38 56 60 66 72 80 72 94 72 104 60 104 38 104 22 98 6 80 6Z" fill="url(#rkP)" stroke="#a8967c" stroke-width="1"/>'+
  '<path d="M54 40C50 14 64 2 80 2 96 2 110 14 106 40 102 24 94 16 80 16 66 16 58 24 54 40Z" fill="#050307"/>'+
  '<g class="yd-hairL"><path d="M56 30C44 56 52 86 42 112" fill="none" stroke="#050307" stroke-width="9" stroke-linecap="round"/></g><g class="yd-hairR"><path d="M104 30C116 56 108 86 118 112" fill="none" stroke="#050307" stroke-width="9" stroke-linecap="round"/></g>'+
  '<circle cx="80" cy="2" r="6" fill="#050307"/><path d="M92 2L108 -2" stroke="#c9a14a" stroke-width="1.6"/><circle cx="109" cy="-2" r="2.8" fill="#c4181f"/>'+
  '<g class="yd-blink2" style="transform-origin:80px 42px"><path d="M60 42Q68 36 76 42Q68 46 60 42Z" fill="#fff" stroke="#14070a" stroke-width="1"/><path d="M84 42Q92 36 100 42Q92 46 84 42Z" fill="#fff" stroke="#14070a" stroke-width="1"/><circle cx="72" cy="41.6" r="2.6" fill="#050203"/><circle cx="96" cy="41.6" r="2.6" fill="#050203"/></g>'+
  '<path d="M60 34Q68 31 76 35M84 35Q92 31 100 34" stroke="#14070a" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M80 44v8" stroke="#bba890" stroke-width="1"/><path d="M66 58Q80 66 94 58" fill="none" stroke="#a5101f" stroke-width="2.4" stroke-linecap="round"/><path d="M69 59.4l1.6 3 1.6-2.2M88 60l1.8 2.6 1.4-3" fill="#fff" stroke="#fff" stroke-width=".4"/></g></g>';
 /* ---------- 10. Kuchisake-onna ---------- */
 H.kuchisake='<defs><radialGradient id="kcL" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#ffd98a" stop-opacity=".34"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="kcC" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#cdb89a"/><stop offset="1" stop-color="#6e5c46"/></linearGradient>'+
 '<radialGradient id="kcP" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff8ee"/><stop offset=".8" stop-color="#ecdccb"/><stop offset="1" stop-color="#b9a48c"/></radialGradient>'+
 '<linearGradient id="kcS" x1="0" x2="1"><stop offset="0" stop-color="#7d8794"/><stop offset=".45" stop-color="#f2f6fa"/><stop offset="1" stop-color="#8f99a6"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="56" r="76" fill="url(#kcL)"/>'+
 '<g class="yd-hairS"><path d="M52 40C32 76 40 130 24 160H60L64 70Z" fill="#050307"/><path d="M108 40C128 76 120 130 136 160H100L96 70Z" fill="#050307"/></g>'+
 '<path d="M28 160Q32 118 64 106L80 124 96 106Q128 118 132 160Z" fill="url(#kcC)"/><path d="M64 106L76 140 56 160M96 106L84 140 104 160" fill="none" stroke="#3e3226" stroke-width="2.4" stroke-linejoin="round"/><path d="M80 124V160" stroke="#3e3226" stroke-width="1.4"/><circle cx="76" cy="146" r="1.8" fill="#3e3226"/><circle cx="76" cy="154" r="1.8" fill="#3e3226"/>'+
 '<rect x="70" y="92" width="20" height="18" fill="#e6d6c2"/>'+
 '<path d="M80 26C62 26 54 42 54 58 54 84 64 98 80 98 96 98 106 84 106 58 106 42 98 26 80 26Z" fill="url(#kcP)" stroke="#a8967c" stroke-width="1"/>'+
 '<path d="M52 60C46 26 62 12 80 12 98 12 114 26 108 60 106 40 98 30 80 30 62 30 54 40 52 60Z" fill="#050307"/><path d="M80 12V30" stroke="#3a3248" stroke-width="1"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 58px"><path d="M60 58Q68 51 76 58Q68 63 60 58Z" fill="#fff" stroke="#14070a" stroke-width="1"/><path d="M84 58Q92 51 100 58Q92 63 84 58Z" fill="#fff" stroke="#14070a" stroke-width="1"/><circle cx="68" cy="57.4" r="3.2" fill="#050203"/><circle cx="92" cy="57.4" r="3.2" fill="#050203"/><circle cx="67" cy="56.2" r="1" fill="#fff"/><circle cx="91" cy="56.2" r="1" fill="#fff"/></g><path d="M60 50Q68 46 77 51M84 51Q92 46 100 50" fill="none" stroke="#14070a" stroke-width="1.4" stroke-linecap="round"/>'+
 '<path d="M62 72L50 82M98 72L110 82" stroke="#a5101f" stroke-width="2" stroke-linecap="round"/>'+
 '<path d="M54 76Q80 106 106 76" fill="none" stroke="#c4181f" stroke-width="5" stroke-linecap="round"/><path d="M60 82l3 4 3-3.4 3 5 3-4 3 5 3-4.4 3 5 3-4.4 3 4 3-3.6 3 3.4 3-3.6" fill="none" stroke="#fff" stroke-width="1.4" stroke-linejoin="round" opacity=".9"/>'+
 '<g class="yd-mask"><path d="M56 66Q80 60 104 66 106 90 80 99 54 90 56 66Z" fill="#f4f6f8" stroke="#a9b2bc" stroke-width="1"/><g stroke="#cdd4dc" stroke-width="1" fill="none"><path d="M58 74Q80 80 102 74M58 82Q80 89 102 82"/></g><path d="M56 68Q46 62 44 54M104 68Q114 62 116 54" fill="none" stroke="#e8edf2" stroke-width="1.2"/></g>'+
 '<g transform="translate(124 104)"><g class="yd-snip1"><path d="M0 0L-6 -62 6 -62Z" fill="url(#kcS)" stroke="#59616b" stroke-width=".8"/><path d="M-2 -6L-3 -50" stroke="#fff" stroke-width="1" opacity=".7"/><path d="M0 0C-12 12 -22 30 -12 40" fill="none" stroke="#3a3f47" stroke-width="5" stroke-linecap="round"/><ellipse cx="-12" cy="46" rx="8" ry="10" fill="none" stroke="#c4181f" stroke-width="3.4"/></g><g class="yd-snip2"><path d="M0 0L6 -62 -6 -62Z" fill="url(#kcS)" stroke="#59616b" stroke-width=".8" opacity=".95"/><path d="M0 0C12 12 22 30 12 40" fill="none" stroke="#3a3f47" stroke-width="5" stroke-linecap="round"/><ellipse cx="12" cy="46" rx="8" ry="10" fill="none" stroke="#c4181f" stroke-width="3.4"/></g><circle r="3.4" fill="#8f99a6" stroke="#3a3f47" stroke-width="1"/><path class="yd-glint" d="M-1 -10L0 -60" stroke="#fff" stroke-width="1.6" opacity="0"/></g>';
 /* ---------- 11. Yuki-onna ---------- */
 H.yukionna=(function(){var sn='',i;for(i=0;i<22;i++){sn+='<circle class="yd-snow" style="--d:-'+(i*.43).toFixed(2)+'s;--t:'+(3.4+(i%5)*.5).toFixed(1)+'s;--x:'+((i%2?1:-1)*(6+i%4*4))+'px" cx="'+(8+i*7)+'" cy="4" r="'+(1+i%3*.6).toFixed(1)+'" fill="#e8f6ff"/>'}
 return '<defs><radialGradient id="ynM" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfe8ff" stop-opacity=".5"/><stop offset="1" stop-color="#cfe8ff" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="ynK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b8cfe6"/></linearGradient>'+
 '<radialGradient id="ynP" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#f4fbff"/><stop offset=".8" stop-color="#cfe2f2"/><stop offset="1" stop-color="#93aecb"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="56" r="60" fill="url(#ynM)"/><circle cx="80" cy="56" r="34" fill="#eaf6ff" opacity=".12"/>'+
 '<g class="yd-hairL"><path d="M54 40C34 80 46 130 28 160H56L62 70Z" fill="#05070d"/></g><g class="yd-hairR"><path d="M106 40C126 80 114 130 132 160H104L98 70Z" fill="#05070d"/></g>'+
 '<path d="M30 160Q34 122 64 108L80 130 96 108Q126 122 130 160Z" fill="url(#ynK)"/><path d="M64 108L80 140 96 108" fill="none" stroke="#7fa4cc" stroke-width="3"/><path d="M44 148H116" stroke="#9db8d6" stroke-width="1.4"/><g fill="#9fd0f4" opacity=".7"><path d="M52 132l4 4-4 4-4-4ZM108 136l4 4-4 4-4-4ZM80 148l3 3-3 3-3-3Z"/></g>'+
 '<rect x="71" y="92" width="18" height="18" fill="#c4d8ea"/>'+
 '<g class="yd-head"><path d="M80 24C62 24 54 40 54 56 54 80 64 92 80 92 96 92 106 80 106 56 106 40 98 24 80 24Z" fill="url(#ynP)" stroke="#86a4c2" stroke-width="1"/>'+
 '<path d="M52 58C46 22 62 10 80 10 98 10 114 22 108 58 106 38 98 28 80 28 62 28 54 38 52 58Z" fill="#05070d"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 56px"><path d="M60 56Q68 49 76 56Q68 61 60 56Z" fill="#fff" stroke="#14202e" stroke-width="1"/><path d="M84 56Q92 49 100 56Q92 61 84 56Z" fill="#fff" stroke="#14202e" stroke-width="1"/><circle cx="68" cy="55.6" r="3" fill="#7fd0ff"/><circle cx="92" cy="55.6" r="3" fill="#7fd0ff"/><circle cx="68" cy="55.6" r="1.3" fill="#050a12"/><circle cx="92" cy="55.6" r="1.3" fill="#050a12"/></g>'+
 '<path d="M60 48Q68 44 76 49M84 49Q92 44 100 48" fill="none" stroke="#14202e" stroke-width="1.2" stroke-linecap="round"/><path d="M80 58v8" stroke="#86a4c2" stroke-width="1"/><path d="M71 76Q80 82 89 76" fill="none" stroke="#3f6ea8" stroke-width="3" stroke-linecap="round"/>'+
 '<path class="yd-breath" d="M80 82Q74 96 84 104Q96 112 90 124" fill="none" stroke="#dff2ff" stroke-width="5" stroke-linecap="round" opacity="0"/></g>'+
 '<g>'+sn+'</g>'})();
 /* ---------- 12. Tsuchigumo ---------- */
 H.tsuchigumo=(function(){var L='',i,ys=[52,70,88,106];
 for(i=0;i<4;i++){var y=ys[i],c=(i%2?'yd-leg1':'yd-leg2');
  L+='<g transform="translate(60 '+(y+8)+')"><g class="'+c+'"><path d="M0 0C-26 '+(-18+i*4)+' -44 '+(-8+i*6)+' -50 '+(24+i*6)+'" fill="none" stroke="#1a0c10" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 0C-26 '+(-18+i*4)+' -44 '+(-8+i*6)+' -50 '+(24+i*6)+'" fill="none" stroke="#6a3a46" stroke-width="1" opacity=".6"/></g></g>';
  L+='<g transform="translate(100 '+(y+8)+') scale(-1 1)"><g class="'+(i%2?'yd-leg2':'yd-leg1')+'"><path d="M0 0C-26 '+(-18+i*4)+' -44 '+(-8+i*6)+' -50 '+(24+i*6)+'" fill="none" stroke="#1a0c10" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 0C-26 '+(-18+i*4)+' -44 '+(-8+i*6)+' -50 '+(24+i*6)+'" fill="none" stroke="#6a3a46" stroke-width="1" opacity=".6"/></g></g>'}
 return '<defs><radialGradient id="tgA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a01028" stop-opacity=".4"/><stop offset="1" stop-color="#a01028" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="tgB" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#4a3038"/><stop offset=".6" stop-color="#1c0e14"/><stop offset="1" stop-color="#07030a"/></radialGradient>'+
 '<radialGradient id="tgE" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#ff9a8a"/><stop offset=".5" stop-color="#e5182e"/><stop offset="1" stop-color="#5a0510"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="76" fill="url(#tgA)"/>'+
 '<g stroke="#cfc8d8" stroke-width=".8" opacity=".5" fill="none"><path d="M80 0V30M80 0L30 40M80 0L130 40M10 20L150 20"/><path d="M30 40Q80 52 130 40"/></g>'+
 '<g class="yd-hop2">'+L+
 '<ellipse cx="80" cy="112" rx="26" ry="32" fill="url(#tgB)" stroke="#4a2a34" stroke-width="1"/><g stroke="#e5182e" stroke-width="1.6" fill="none" opacity=".75"><path d="M80 90V134M68 100Q80 108 92 100M66 116Q80 124 94 116"/></g>'+
 '<ellipse cx="80" cy="74" rx="22" ry="20" fill="url(#tgB)" stroke="#4a2a34" stroke-width="1"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 70px"><circle cx="72" cy="68" r="5" fill="url(#tgE)"/><circle cx="88" cy="68" r="5" fill="url(#tgE)"/><circle cx="80" cy="62" r="3.2" fill="url(#tgE)"/><circle cx="66" cy="76" r="2.4" fill="url(#tgE)"/><circle cx="94" cy="76" r="2.4" fill="url(#tgE)"/><circle cx="70.6" cy="66.6" r="1.2" fill="#fff"/><circle cx="86.6" cy="66.6" r="1.2" fill="#fff"/></g>'+
 '<path d="M72 84Q80 90 88 84" fill="none" stroke="#e8e0d8" stroke-width="1.4"/><path d="M73 83L70 96 76 85M87 83L90 96 84 85" fill="#efe6d8" stroke="#a89c88" stroke-width=".6"/>'+
 '<path d="M64 52L60 40M96 52L100 40" stroke="#2a1218" stroke-width="3" stroke-linecap="round"/></g>'})();
 /* ---------- 13. Jorogumo ---------- */
 H.jorogumo=(function(){var L='',i;
 for(i=0;i<4;i++){var a=-70+i*22;
  L+='<g transform="rotate('+a+' 80 108)"><g class="'+(i%2?'yd-lj1':'yd-lj2')+'" style="transform-origin:80px 108px"><path d="M80 108C84 80 92 52 96 22" fill="none" stroke="#150a18" stroke-width="5" stroke-linecap="round"/><path d="M96 22L102 8" fill="none" stroke="#150a18" stroke-width="3.2" stroke-linecap="round"/></g></g>';
  L+='<g transform="rotate('+(-a)+' 80 108)"><g class="'+(i%2?'yd-lj2':'yd-lj1')+'" style="transform-origin:80px 108px"><path d="M80 108C76 80 68 52 64 22" fill="none" stroke="#150a18" stroke-width="5" stroke-linecap="round"/><path d="M64 22L58 8" fill="none" stroke="#150a18" stroke-width="3.2" stroke-linecap="round"/></g></g>'}
 return '<defs><radialGradient id="jgA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9a3cff" stop-opacity=".34"/><stop offset="1" stop-color="#9a3cff" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="jgK" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#6a2a78"/><stop offset=".6" stop-color="#2a0e3a"/><stop offset="1" stop-color="#0c0414"/></linearGradient>'+
 '<radialGradient id="jgP" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff6ee"/><stop offset=".8" stop-color="#ecd9ca"/><stop offset="1" stop-color="#b8a090"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="80" r="78" fill="url(#jgA)"/>'+
 '<g stroke="#d8d0e8" stroke-width=".8" opacity=".55" fill="none"><path d="M0 20Q40 40 80 30 120 40 160 20M20 0Q40 60 80 56M140 0Q120 60 80 56M0 70Q40 80 60 96M160 70Q120 80 100 96"/></g>'+
 L+
 '<path d="M36 160Q42 126 66 112L80 132 94 112Q118 126 124 160Z" fill="url(#jgK)"/><path d="M66 112L80 142 94 112" fill="none" stroke="#f1ece4" stroke-width="4"/><path d="M42 146Q80 158 118 146" stroke="#c4181f" stroke-width="8" fill="none" opacity=".9"/><g fill="#e8a8d0" opacity=".55"><circle cx="54" cy="136" r="2.6"/><circle cx="106" cy="138" r="2.6"/></g>'+
 '<rect x="72" y="92" width="16" height="22" fill="#e6d4c4"/>'+
 '<g class="yd-head"><path d="M80 22C64 22 56 38 56 54 56 76 66 90 80 90 94 90 104 76 104 54 104 38 96 22 80 22Z" fill="url(#jgP)" stroke="#a8967c" stroke-width="1"/>'+
 '<path d="M54 56C48 22 62 10 80 10 98 10 112 22 106 56 104 36 96 26 80 26 64 26 56 36 54 56Z" fill="#0a050c"/><circle cx="80" cy="8" r="7" fill="#0a050c"/><path d="M92 8L112 2" stroke="#c9a14a" stroke-width="1.6"/><circle cx="113" cy="2" r="3" fill="#c4181f"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 54px"><path d="M60 54Q68 47 76 54Q68 59 60 54Z" fill="#fff" stroke="#14070a" stroke-width="1"/><path d="M84 54Q92 47 100 54Q92 59 84 54Z" fill="#fff" stroke="#14070a" stroke-width="1"/><ellipse cx="68" cy="53.4" rx="1.8" ry="4.6" fill="#a60fc4"/><ellipse cx="92" cy="53.4" rx="1.8" ry="4.6" fill="#a60fc4"/></g>'+
 '<path d="M60 46Q68 42 77 47M84 47Q92 42 100 46" fill="none" stroke="#14070a" stroke-width="1.2" stroke-linecap="round"/><path d="M64 72Q80 84 96 72" fill="none" stroke="#a5101f" stroke-width="2.6" stroke-linecap="round"/><path d="M68 74l2 3 2-2.6M88 75l2 2.6 2-3.2" fill="#fff"/></g>'})();
 /* ---------- 14. Aka Manto ---------- */
 H.akamanto='<defs><radialGradient id="amA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e5182e" stop-opacity=".4"/><stop offset="1" stop-color="#e5182e" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="amC" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ff3a4a"/><stop offset=".5" stop-color="#b3101f"/><stop offset="1" stop-color="#4a0610"/></linearGradient>'+
 '<linearGradient id="amD" x1="0" x2="1"><stop offset="0" stop-color="#5a6a62"/><stop offset="1" stop-color="#26302c"/></linearGradient>'+
 '<radialGradient id="amM" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d4cdc0"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="76" fill="url(#amA)"/>'+
 '<rect x="16" y="6" width="128" height="152" rx="3" fill="url(#amD)" stroke="#161d1a" stroke-width="3"/><path d="M80 6V158M16 40H144" stroke="#161d1a" stroke-width="2" opacity=".7"/><circle cx="30" cy="84" r="3.4" fill="#c4b8a0"/><rect x="22" y="12" width="116" height="24" fill="#0a0f0d" opacity=".8"/>'+
 '<g class="yd-sway2"><path d="M80 30C46 30 28 60 24 160H136C132 60 114 30 80 30Z" fill="url(#amC)"/><path d="M80 34C70 70 70 120 76 160M80 34C90 70 90 120 84 160" stroke="#4a0610" stroke-width="1.4" fill="none" opacity=".6"/>'+
 '<path d="M44 46L36 24Q60 38 80 46 100 38 124 24L116 46Q98 58 80 58 62 58 44 46Z" fill="#7a0b18" stroke="#3a0408" stroke-width="1"/>'+
 '<path d="M80 52C62 52 56 66 56 78 56 96 66 108 80 108 94 108 104 96 104 78 104 66 98 52 80 52Z" fill="url(#amM)" stroke="#8c8272" stroke-width="1"/>'+
 '<path d="M54 74C50 48 66 36 80 36 94 36 110 48 106 74 104 56 96 48 80 48 64 48 56 56 54 74Z" fill="#14070a"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 76px"><ellipse cx="69" cy="76" rx="6" ry="3.4" fill="#050203"/><ellipse cx="91" cy="76" rx="6" ry="3.4" fill="#050203"/><circle cx="69" cy="76" r="1.4" fill="#e5182e"/><circle cx="91" cy="76" r="1.4" fill="#e5182e"/></g>'+
 '<path d="M66 92Q80 100 94 92" fill="none" stroke="#050203" stroke-width="2.2" stroke-linecap="round"/><path d="M72 94v3M78 96v3M84 96v3M90 94v3" stroke="#050203" stroke-width="1.2"/></g>'+
 '<g class="yd-paper"><rect x="100" y="112" width="22" height="30" rx="1" fill="#d8232b" transform="rotate(8 111 127)"/><text x="111" y="132" font-size="12" text-anchor="middle" fill="#fff" transform="rotate(8 111 127)" style="font-family:var(--ja,serif)">赤</text></g><g class="yd-paper" style="animation-delay:-1.4s"><rect x="40" y="114" width="22" height="30" rx="1" fill="#2a6ad8" transform="rotate(-8 51 129)"/><text x="51" y="134" font-size="12" text-anchor="middle" fill="#fff" transform="rotate(-8 51 129)" style="font-family:var(--ja,serif)">青</text></g>';
 /* ---------- 15. Okiku ---------- */
 H.okiku=(function(){var P='',i;for(i=0;i<5;i++){var x=22+i*29,y=28+(i%2)*12;P+='<g transform="translate('+x+' '+y+')"><g class="yd-plate" style="--d:-'+(i*.8).toFixed(1)+'s"><ellipse rx="12" ry="4.4" fill="#e6f0ee" stroke="#7fa8a0" stroke-width="1"/><ellipse rx="8" ry="2.4" fill="none" stroke="#3a6a8a" stroke-width=".9"/>'+(i==2?'<path d="M-6 -2L2 2 6 -3" stroke="#222" stroke-width="1.2" fill="none"/>':'')+'</g></g>'}
 return '<defs><radialGradient id="okA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7fe8d0" stop-opacity=".32"/><stop offset="1" stop-color="#7fe8d0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="okW" x1="0" x2="1"><stop offset="0" stop-color="#6a645c"/><stop offset=".5" stop-color="#8a847a"/><stop offset="1" stop-color="#3a3630"/></linearGradient>'+
 '<linearGradient id="okK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#bcc8c4"/></linearGradient>'+
 '<radialGradient id="okP" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#f6f4ee"/><stop offset="1" stop-color="#b8b0a2"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="80" r="76" fill="url(#okA)"/>'+P+
 '<g class="yd-sway2" style="transform-origin:80px 150px">'+
 '<path d="M50 150Q54 104 80 96 106 104 110 150Z" fill="url(#okK)"/><path d="M64 98L80 126 96 98" fill="none" stroke="#98a8a4" stroke-width="3"/>'+
 '<g class="yd-head"><path d="M80 52C66 52 60 64 60 76 60 94 68 102 80 102 92 102 100 94 100 76 100 64 94 52 80 52Z" fill="url(#okP)" stroke="#9a9284" stroke-width="1"/>'+
 '<path d="M58 78C50 46 64 38 80 38 96 38 110 46 102 78 100 62 94 56 82 56 64 58 60 64 58 78Z" fill="#050307"/><path d="M62 70C58 96 64 124 56 150M98 70C102 96 96 124 104 150" fill="none" stroke="#050307" stroke-width="9" stroke-linecap="round"/>'+
 '<path d="M84 60C78 70 82 82 76 88" stroke="#050307" stroke-width="12" stroke-linecap="round" fill="none"/>'+
 '<circle cx="88" cy="76" r="3.2" fill="#fff" stroke="#14070a" stroke-width="1"/><circle cx="88" cy="76" r="1.5" fill="#050203"/><path d="M82 70Q88 67 94 70" stroke="#14070a" stroke-width="1.2" fill="none"/><path d="M80 92Q86 96 92 92" stroke="#7a1a22" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></g>'+
 '<path d="M24 160Q24 132 40 128H120Q136 132 136 160Z" fill="url(#okW)"/><g stroke="#2a2824" stroke-width="1.2" opacity=".7" fill="none"><path d="M24 148H136M52 128V160M80 128V160M108 128V160"/></g><ellipse cx="80" cy="128" rx="40" ry="6" fill="#050a0c"/>'+
 '<g transform="translate(130 100)"><g class="yd-fl"><circle r="12" fill="#7fe8d0" opacity=".24"/><path d="M0 -10Q5 -3 3.4 2 2 5 0 5-2 5-3.4 2-5-3 0 -10Z" fill="#d0fff4"/></g></g>'})();
 /* ---------- 16. Oni ---------- */
 H.oni='<defs><radialGradient id="onA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a2a" stop-opacity=".45"/><stop offset="1" stop-color="#ff3a2a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="onS" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#e2574a"/><stop offset=".6" stop-color="#a02620"/><stop offset="1" stop-color="#4a0d0e"/></radialGradient>'+
 '<linearGradient id="onH" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f6ecc8"/><stop offset="1" stop-color="#8a7a50"/></linearGradient>'+
 '<linearGradient id="onW" x1="0" x2="1"><stop offset="0" stop-color="#6a4a2a"/><stop offset="1" stop-color="#2a1a0e"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#onA)"/>'+
 '<g class="yd-wave"><g transform="translate(18 2) rotate(-22 124 132)"><rect x="118" y="62" width="13" height="88" rx="5.5" fill="url(#onW)" stroke="#120a05" stroke-width="1"/><path d="M114 62Q124 46 135 62Z" fill="#4a3a2a"/><g fill="#8a8a90" stroke="#1a1a1e" stroke-width=".8"><circle cx="118" cy="72" r="3.4"/><circle cx="131" cy="74" r="3.4"/><circle cx="118" cy="88" r="3.4"/><circle cx="131" cy="90" r="3.4"/><circle cx="124.5" cy="58" r="3.4"/></g></g></g>'+
 '<path d="M38 74C26 46 50 22 80 24 110 22 134 46 122 74 114 54 100 48 80 48 60 48 46 54 38 74Z" fill="#0d0a10"/><g stroke="#0d0a10" stroke-width="3" stroke-linecap="round" fill="none"><path d="M44 52L30 40M52 42L44 26M108 42L116 26M116 52L130 40"/></g>'+
 '<path d="M30 160Q32 124 80 118 128 124 130 160Z" fill="url(#onS)"/><path d="M38 134Q80 152 122 134L126 152Q80 170 34 152Z" fill="#e8b23a"/><g stroke="#2a1608" stroke-width="3" stroke-linecap="round"><path d="M52 140L56 152M68 144L70 156M86 146L88 158M102 144L104 156M116 140L118 152"/></g>'+
 '<path d="M58 46Q46 22 60 6Q64 26 72 44Z" fill="url(#onH)" stroke="#5a4a2a" stroke-width="1"/><path d="M102 46Q114 22 100 6Q96 26 88 44Z" fill="url(#onH)" stroke="#5a4a2a" stroke-width="1"/>'+
 '<path d="M44 74C44 46 116 46 116 74 116 102 102 120 80 120 58 120 44 102 44 74Z" fill="url(#onS)"/>'+
 '<path d="M48 66Q64 76 76 66M112 66Q96 76 84 66" fill="none" stroke="#3a0608" stroke-width="4.4" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 76px"><ellipse cx="63" cy="77" rx="8.4" ry="6" fill="#ffe566" stroke="#3a0608" stroke-width="1.2"/><ellipse cx="97" cy="77" rx="8.4" ry="6" fill="#ffe566" stroke="#3a0608" stroke-width="1.2"/><path d="M63 71v12M97 71v12" stroke="#0a0505" stroke-width="3.4" stroke-linecap="round"/></g>'+
 '<path d="M80 78V92" stroke="#4a0d0e" stroke-width="2.4" stroke-linecap="round"/><path d="M73 94Q80 98 87 94" fill="none" stroke="#3a0608" stroke-width="2.4"/>'+
 '<path d="M56 100Q80 112 104 100 102 116 80 118 58 116 56 100Z" fill="#2a0508"/><g fill="#fff6e0"><path d="M60 102l3 12 3-9ZM100 102l-3 12-3-9ZM72 107l2 7 3-5ZM88 107l-2 7-3-5Z"/></g>';

 /* ---------- 17. Tengu ---------- */
 H.tengu='<defs><radialGradient id="tnA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb04a" stop-opacity=".38"/><stop offset="1" stop-color="#ffb04a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="tnS" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#e85a3e"/><stop offset=".6" stop-color="#b02a1e"/><stop offset="1" stop-color="#5a0e0c"/></radialGradient>'+
 '<linearGradient id="tnW" x1="0" x2="1"><stop offset="0" stop-color="#1c1a24"/><stop offset="1" stop-color="#4a4658"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#tnA)"/>'+
 '<g class="yd-sway2"><path d="M70 100Q20 110 6 70 30 78 40 60 34 84 70 88Z" fill="url(#tnW)" stroke="#0c0b12" stroke-width="1.2"/><path d="M90 100Q140 110 154 70 130 78 120 60 126 84 90 88Z" fill="url(#tnW)" stroke="#0c0b12" stroke-width="1.2"/><g stroke="#8a86a0" stroke-width="1" opacity=".6" fill="none"><path d="M12 72Q36 82 60 92M22 80Q44 90 64 96M148 72Q124 82 100 92M138 80Q116 90 96 96"/></g></g>'+
 '<path d="M32 160Q34 126 80 120 126 126 128 160Z" fill="#2a2a3a"/><path d="M56 122L80 150 104 122" fill="none" stroke="#e8e0d0" stroke-width="5" stroke-linejoin="round"/><g fill="#f4efe2" stroke="#9a9484" stroke-width=".8"><circle cx="66" cy="136" r="5.4"/><circle cx="80" cy="144" r="5.4"/><circle cx="94" cy="136" r="5.4"/></g>'+
 '<path d="M34 72C32 38 62 22 80 24 100 24 124 40 122 72 122 98 104 116 80 116 56 116 36 100 34 72Z" fill="#e8e4ee"/><path d="M42 74C42 52 62 40 80 40 100 40 116 52 116 74 116 98 100 112 80 112 60 112 42 98 42 74Z" fill="url(#tnS)"/>'+
 '<path d="M66 44Q80 30 94 44 94 52 80 50 66 52 66 44Z" fill="#0d0a10"/><rect x="76" y="40" width="8" height="12" rx="2" fill="#0d0a10" stroke="#e8e0d0" stroke-width="1.2"/>'+
 '<path d="M52 66Q62 60 74 68M108 66Q98 60 86 68" fill="none" stroke="#f4f0f8" stroke-width="5" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 76px"><ellipse cx="64" cy="76" rx="6.6" ry="5" fill="#fff6d0" stroke="#2a0a08" stroke-width="1.2"/><ellipse cx="96" cy="76" rx="6.6" ry="5" fill="#fff6d0" stroke="#2a0a08" stroke-width="1.2"/><circle cx="65" cy="76.4" r="2.8" fill="#0a0a0a"/><circle cx="95" cy="76.4" r="2.8" fill="#0a0a0a"/></g>'+
 '<path d="M72 82Q80 78 88 82 86 112 80 130 74 112 72 82Z" fill="url(#tnS)" stroke="#5a0e0c" stroke-width="1.4"/><path d="M80 84V124" stroke="#5a0e0c" stroke-width="1" opacity=".5"/>'+
 '<path d="M62 104Q80 98 98 104" fill="none" stroke="#3a0808" stroke-width="2.2" stroke-linecap="round"/>'+
 '<g class="yd-wave"><g transform="rotate(14 120 120)"><path d="M114 112 120 70 136 70 142 112Z" fill="#f4efe2" stroke="#8a8474" stroke-width="1"/><g stroke="#b8b2a0" stroke-width="1"><path d="M122 112L126 72M128 112L128 72M134 112L131 72"/></g><rect x="125" y="112" width="6" height="34" rx="2" fill="#5a3a1a"/></g></g>';

 /* ---------- 18. Hitotsume-kozo ---------- */
 H.hitotsume='<defs><radialGradient id="hiA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9a6aff" stop-opacity=".34"/><stop offset="1" stop-color="#9a6aff" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="hiE" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#ffd8a0"/><stop offset=".5" stop-color="#b8402a"/><stop offset="1" stop-color="#2a0808"/></radialGradient>'+
 '<linearGradient id="hiK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4a4a6a"/><stop offset="1" stop-color="#1c1c2e"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#hiA)"/>'+
 '<path d="M36 160Q36 120 80 114 124 120 124 160Z" fill="url(#hiK)"/><path d="M62 116L80 148 98 116" fill="none" stroke="#c8c0e0" stroke-width="3" stroke-linejoin="round"/><path d="M36 146H124" stroke="#2a2a44" stroke-width="2"/>'+
 '<path d="M46 74C46 40 114 40 114 74 114 102 100 116 80 116 60 116 46 102 46 74Z" fill="#e8d4c0" stroke="#5a4636" stroke-width="1.4"/>'+
 '<path d="M52 52Q80 36 108 52" fill="none" stroke="#8a7a68" stroke-width="1" opacity=".6"/>'+
 '<g class="yd-look"><ellipse cx="80" cy="72" rx="24" ry="19" fill="#fff" stroke="#3a1a1a" stroke-width="2"/><circle cx="80" cy="72" r="13" fill="url(#hiE)"/><circle cx="80" cy="72" r="6" fill="#050303"/><circle cx="76" cy="67" r="3" fill="#fff"/></g>'+
 '<g class="yd-lid" style="transform-origin:80px 54px"><path d="M56 70Q80 40 104 70Q80 56 56 70Z" fill="#d4b8a0" stroke="#5a4636" stroke-width="1.2"/></g>'+
 '<path d="M52 104Q80 116 108 104 104 124 80 126 56 124 52 104Z" fill="#3a0a0c"/><g fill="#fff6e8"><path d="M58 106l3 7 3-5ZM96 106l-3 7-3-5Z"/></g>'+
 '<g class="yd-tongue"><path d="M70 116Q80 118 90 116 92 140 80 146 68 140 70 116Z" fill="#d83a4a" stroke="#6a0e18" stroke-width="1.2"/><path d="M80 118V138" stroke="#8a1422" stroke-width="1.2"/></g>'+
 '<g class="yd-sway2"><path d="M128 88V104" stroke="#3a2a1a" stroke-width="1.6"/><path d="M118 104H138L140 128Q128 134 116 128Z" fill="#f4e2b8" stroke="#6a4a1a" stroke-width="1.2"/><circle class="yd-fl" cx="128" cy="118" r="5" fill="#ffd24a" opacity=".85"/></g>';

 /* ---------- 19. Chochin-obake ---------- */
 H.chochin='<defs><radialGradient id="chA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff5a3a" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a3a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="chL" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#ff9a5a"/><stop offset=".6" stop-color="#d03a24"/><stop offset="1" stop-color="#6a0e0a"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="90" r="74" fill="url(#chA)"/>'+
 '<g class="yd-sway"><path d="M80 0V30" stroke="#2a1608" stroke-width="2"/><rect x="58" y="28" width="44" height="10" rx="3" fill="#1a0e08" stroke="#5a4a2a" stroke-width="1"/>'+
 '<path d="M58 38Q30 80 58 128H102Q130 80 102 38Z" fill="url(#chL)" stroke="#2a0a06" stroke-width="1.6"/>'+
 '<g stroke="#2a0a06" stroke-width="2" fill="none" opacity=".8"><path d="M50 56H110M44 76H116M44 96H116M50 116H110"/></g>'+
 '<rect x="58" y="126" width="44" height="10" rx="3" fill="#1a0e08" stroke="#5a4a2a" stroke-width="1"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 68px"><ellipse cx="80" cy="68" rx="19" ry="13" fill="#fff" stroke="#1a0606" stroke-width="2"/><circle cx="80" cy="68" r="8.4" fill="#2a0808"/><circle cx="80" cy="68" r="3.4" fill="#000"/><circle cx="76.4" cy="64" r="2.4" fill="#fff"/></g>'+
 '<path d="M54 94Q80 120 106 94 104 124 80 126 56 124 54 94Z" fill="#2a0508" stroke="#1a0606" stroke-width="1.4"/><g fill="#fff6e0"><path d="M62 98l3 9 3-6ZM98 98l-3 9-3-6Z"/></g></g>'+
 '<g class="yd-tongue" style="transform-origin:80px 110px"><path d="M72 108Q80 112 88 108 92 138 80 150 68 138 72 108Z" fill="#e0405a" stroke="#6a0e18" stroke-width="1.2"/></g>'+
 '<g class="yd-fl"><ellipse cx="80" cy="100" rx="10" ry="5" fill="#ffd24a" opacity=".35"/></g>';

 /* ---------- 20. Nurikabe ---------- */
 H.nurikabe='<defs><radialGradient id="nuA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8aa0c0" stop-opacity=".3"/><stop offset="1" stop-color="#8aa0c0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="nuW" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#c4c4d2"/><stop offset=".6" stop-color="#7a7a8c"/><stop offset="1" stop-color="#3c3c4a"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="80" r="74" fill="url(#nuA)"/>'+
 '<g><path d="M30 158V28Q30 12 46 12H114Q130 12 130 28V158Z" fill="url(#nuW)" stroke="#d8d8e8" stroke-width="2"/>'+
 '<g stroke="#2a2a38" stroke-width="1.8" opacity=".85" fill="none"><path d="M30 44H130M30 76H130M30 108H130M30 140H130M62 12V44M98 44V76M62 76V108M98 108V140M62 140V158M46 44V76M80 44V76M114 44V76M46 108V140M80 108V140M114 108V140"/></g>'+
 '<path d="M30 40Q80 66 130 40" fill="none" stroke="#12121a" stroke-width="1" opacity=".4"/></g>'+
 '<g class="yd-look"><ellipse cx="58" cy="60" rx="14" ry="9" fill="#fff6d0" stroke="#0a0a10" stroke-width="2"/><ellipse cx="102" cy="60" rx="14" ry="9" fill="#fff6d0" stroke="#0a0a10" stroke-width="2"/><circle cx="60" cy="61" r="5" fill="#000"/><circle cx="100" cy="61" r="5" fill="#000"/></g>'+
 '<path d="M42 48Q58 56 72 50M118 48Q102 56 88 50" fill="none" stroke="#0a0a10" stroke-width="4.4" stroke-linecap="round"/>'+
 '<path d="M52 98Q80 124 108 98 104 132 80 134 56 132 52 98Z" fill="#1a0608" stroke="#0a0a10" stroke-width="1.6"/><g fill="#e8e4d8"><path d="M58 102l4 12 4-9ZM94 105l4 9 4-12ZM76 108l4 10 4-10Z"/></g>'+
 '<g class="yd-smoke" style="--d:0s" fill="#aab4c8" opacity=".5"><ellipse cx="30" cy="150" rx="22" ry="6"/></g><g class="yd-smoke" style="--d:-2s" fill="#aab4c8" opacity=".5"><ellipse cx="132" cy="152" rx="24" ry="6"/></g>';

 /* ---------- 21. Futakuchi-onna ---------- */
 H.futakuchi='<defs><radialGradient id="fuA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e83a5a" stop-opacity=".36"/><stop offset="1" stop-color="#e83a5a" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="fuK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e8e0e8"/><stop offset="1" stop-color="#8a8494"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#fuA)"/>'+
 '<path d="M28 160Q30 118 80 112 130 118 132 160Z" fill="url(#fuK)" stroke="#3a3444" stroke-width="1.2"/><path d="M58 112Q80 126 102 112" fill="none" stroke="#b02a3a" stroke-width="5"/>'+
 '<path d="M44 80C40 44 62 20 80 20 98 20 122 44 116 80 114 104 100 116 80 116 60 116 46 104 44 80Z" fill="#0d0a12"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 110px"><path d="M44 84C36 110 40 140 52 154M116 84C124 110 120 140 108 154M52 90C48 116 54 136 62 150" fill="none" stroke="#0d0a12" stroke-width="7" stroke-linecap="round"/></g>'+
 '<path d="M80 26C74 46 76 62 80 70 84 62 86 46 80 26Z" fill="#050408"/>'+
 '<g><path d="M56 78Q80 62 104 78 100 100 80 102 60 100 56 78Z" fill="#3a0810" stroke="#1a0408" stroke-width="1.6"/><g fill="#fff6e8"><path d="M62 80l3 9 3-6ZM74 76l3 10 3-8ZM86 76l3 8 3-9ZM98 80l-3 9-3-6Z"/></g>'+
 '<g class="yd-tongue" style="transform-origin:80px 90px"><path d="M68 90Q80 96 92 90 94 112 80 120 66 112 68 90Z" fill="#e0405a" stroke="#6a0e18" stroke-width="1.2"/></g></g>'+
 '<g class="yd-hair" style="transform-origin:80px 70px"><path d="M56 96Q36 104 30 128M104 96Q124 104 130 128" fill="none" stroke="#0d0a12" stroke-width="4" stroke-linecap="round"/><circle cx="30" cy="132" r="9" fill="#f4efe2" stroke="#8a8474" stroke-width="1.2"/><circle cx="130" cy="132" r="9" fill="#f4efe2" stroke="#8a8474" stroke-width="1.2"/><path d="M26 130Q30 124 34 130" stroke="#3a3a3a" stroke-width="1" fill="none"/></g>';

 /* ---------- 22. Ittan-momen ---------- */
 H.ittan='<defs><radialGradient id="itA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c8d8ff" stop-opacity=".34"/><stop offset="1" stop-color="#c8d8ff" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="itC" x1="0" x2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#b8b0a0"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="80" r="74" fill="url(#itA)"/>'+
 '<g fill="#fff" opacity=".85"><circle cx="24" cy="30" r="1.6"/><circle cx="130" cy="22" r="1.4"/><circle cx="144" cy="64" r="1.2"/><circle cx="18" cy="118" r="1.3"/></g>'+
 '<circle cx="124" cy="36" r="14" fill="#f0ecd8" opacity=".9"/><circle cx="119" cy="32" r="3" fill="#cfc8ae"/>'+
 '<g class="yd-hop2"><path d="M12 112Q30 84 52 96 72 108 94 82 114 58 148 76 144 100 120 92 100 84 82 110 60 134 36 122 22 116 12 112Z" fill="url(#itC)" stroke="#6a6458" stroke-width="1.4" stroke-linejoin="round"/>'+
 '<g stroke="#a89f8c" stroke-width="1" opacity=".7" fill="none"><path d="M30 106Q50 100 70 112M60 124Q80 112 98 92M104 76Q124 72 138 82"/></g>'+
 '<g class="yd-blink2" style="transform-origin:112px 78px"><ellipse cx="116" cy="78" rx="8" ry="6" fill="#fff" stroke="#1a1a1a" stroke-width="1.6"/><circle cx="118" cy="78" r="3.6" fill="#050505"/></g>'+
 '<path d="M106 90Q118 98 130 90" fill="none" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round"/><path d="M100 70Q108 66 114 70M126 70Q132 66 138 70" fill="none" stroke="#1a1a1a" stroke-width="2.2" stroke-linecap="round"/>'+
 '<path d="M14 112Q4 120 8 132M22 116Q14 128 20 138" fill="none" stroke="#e8e0d0" stroke-width="3.4" stroke-linecap="round" class="yd-whisk"/></g>'+
 '<g fill="#12121a" opacity=".85"><path d="M0 160V140L14 132 26 140V160ZM40 160V146H66V160ZM120 160V138L134 128 148 138V160Z"/></g>';

 /* ---------- 23. Gashadokuro ---------- */
 H.gasha='<defs><radialGradient id="gaM" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe0c0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe0c0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="gaB" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f4f0e0"/><stop offset=".6" stop-color="#b8b09a"/><stop offset="1" stop-color="#5a5446"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="64" r="70" fill="url(#gaM)"/>'+
 '<g class="yd-head" style="transform-origin:80px 100px"><path d="M40 66C40 30 66 14 80 14 94 14 120 30 120 66 120 82 112 90 106 94V108H54V94C48 90 40 82 40 66Z" fill="url(#gaB)" stroke="#2a261a" stroke-width="1.6"/>'+
 '<g stroke="#5a5446" stroke-width="1" fill="none" opacity=".7"><path d="M52 34Q64 28 74 32M96 28Q108 30 112 42M80 14V30"/></g>'+
 '<ellipse cx="62" cy="62" rx="13" ry="15" fill="#0a0806"/><ellipse cx="98" cy="62" rx="13" ry="15" fill="#0a0806"/><circle class="yd-pulse2" cx="62" cy="64" r="4" fill="#ff3a2a"/><circle class="yd-pulse2" cx="98" cy="64" r="4" fill="#ff3a2a"/>'+
 '<path d="M80 74L72 90H88Z" fill="#0a0806"/>'+
 '<path d="M54 94H106V112H54Z" fill="#e8e2cc" stroke="#2a261a" stroke-width="1.4"/><g stroke="#2a261a" stroke-width="1.4"><path d="M62 94V112M70 94V112M78 94V112M86 94V112M94 94V112M102 94V112"/></g><path d="M54 100H106" stroke="#0a0806" stroke-width="1.4"/></g>'+
 '<path d="M22 160Q22 124 54 122H106Q138 124 138 160" fill="url(#gaB)" stroke="#2a261a" stroke-width="1.4"/><g stroke="#2a261a" stroke-width="1.6" fill="none" opacity=".8"><path d="M44 134Q80 148 116 134M40 146Q80 160 120 146"/></g>'+
 '<g fill="#050408" opacity=".9"><path d="M0 160V150L10 142 20 150V160ZM132 160V148L144 138 156 148V160Z"/></g>';

 /* ---------- 24. Nure-onna ---------- */
 H.nureonna='<defs><radialGradient id="neA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4ad8b8" stop-opacity=".34"/><stop offset="1" stop-color="#4ad8b8" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="neS" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#3a7a62"/><stop offset=".6" stop-color="#1a3a34"/><stop offset="1" stop-color="#0a1a18"/></linearGradient>'+
 '<linearGradient id="neK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d8e0e8"/><stop offset="1" stop-color="#7a8a98"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#neA)"/>'+
 '<g fill="none" stroke="#7fe8d0" stroke-width="1.4" opacity=".7"><ellipse class="yd-rip" cx="80" cy="150" rx="56" ry="8"/><ellipse class="yd-rip" style="--d:-1.8s" cx="80" cy="150" rx="56" ry="8"/></g>'+
 '<path d="M80 96C50 104 30 124 46 140 62 152 96 150 120 140 134 134 128 118 108 120 90 122 70 134 82 142" fill="none" stroke="url(#neS)" stroke-width="22" stroke-linecap="round"/>'+
 '<path d="M80 96C50 104 30 124 46 140 62 152 96 150 120 140 134 134 128 118 108 120 90 122 70 134 82 142" fill="none" stroke="#6ad8b0" stroke-width="1.2" stroke-dasharray="2 6" opacity=".6" stroke-linecap="round"/>'+
 '<path d="M60 100Q80 90 100 100 104 118 80 122 56 118 60 100Z" fill="url(#neK)" stroke="#3a4a58" stroke-width="1.2"/>'+
 '<path d="M44 52C40 28 62 14 80 14 98 14 120 28 116 52 118 76 112 96 106 118 100 100 98 92 98 80H62C62 92 60 100 54 118 48 96 42 76 44 52Z" fill="#0a0e14"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 20px"><path d="M48 70Q34 96 40 128M112 70Q126 96 120 128M58 84Q50 106 56 132" fill="none" stroke="#0a0e14" stroke-width="6" stroke-linecap="round"/></g>'+
 '<path d="M56 54C56 38 66 32 80 32 94 32 104 38 104 54 104 74 94 86 80 86 66 86 56 74 56 54Z" fill="#e8eef4" stroke="#3a4a58" stroke-width="1.2"/>'+
 '<path d="M56 50Q64 38 80 40 96 38 104 50 96 44 80 46 64 44 56 50Z" fill="#0a0e14"/><path class="yd-drip" d="M66 60V74M94 62V78" stroke="#7fe8d0" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 58px"><ellipse cx="68" cy="58" rx="5.6" ry="4.4" fill="#0a0a0a" stroke="#102020" stroke-width="1"/><ellipse cx="92" cy="58" rx="5.6" ry="4.4" fill="#0a0a0a" stroke="#102020" stroke-width="1"/><circle cx="69" cy="57" r="1.4" fill="#7fe8d0"/><circle cx="93" cy="57" r="1.4" fill="#7fe8d0"/></g>'+
 '<path d="M72 74Q80 80 88 74" fill="none" stroke="#7a1a2a" stroke-width="2.2" stroke-linecap="round"/>';

 /* ---------- 25. Umibozu ---------- */
 H.umibozu='<defs><radialGradient id="umA" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#6a8ac8" stop-opacity=".4"/><stop offset="1" stop-color="#6a8ac8" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="umH" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#2a3446"/><stop offset=".7" stop-color="#0c1018"/><stop offset="1" stop-color="#020306"/></radialGradient>'+
 '<linearGradient id="umS" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1a3a5a"/><stop offset="1" stop-color="#050a14"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="70" r="74" fill="url(#umA)"/><circle cx="130" cy="26" r="11" fill="#e8e8d8" opacity=".85"/>'+
 '<g class="yd-head" style="transform-origin:80px 120px"><path d="M30 120C24 64 52 22 80 22 108 22 136 64 130 120Z" fill="url(#umH)"/>'+
 '<ellipse class="yd-pulse2" cx="62" cy="68" rx="9" ry="6" fill="#fffbe0"/><ellipse class="yd-pulse2" cx="98" cy="68" rx="9" ry="6" fill="#fffbe0"/><ellipse cx="62" cy="68" rx="3" ry="5" fill="#0a0a0a"/><ellipse cx="98" cy="68" rx="3" ry="5" fill="#0a0a0a"/>'+
 '<path d="M52 98Q80 112 108 98" fill="none" stroke="#e8e4d0" stroke-width="2" opacity=".6"/></g>'+
 '<g class="yd-sway2"><path d="M0 116Q20 104 40 116 60 128 80 116 100 104 120 116 140 128 160 116V160H0Z" fill="url(#umS)"/><path d="M0 128Q20 118 40 128 60 138 80 128 100 118 120 128 140 138 160 128" fill="none" stroke="#6a8ac8" stroke-width="1.4" opacity=".6"/><path d="M0 142Q20 132 40 142 60 152 80 142 100 132 120 142 140 152 160 142" fill="none" stroke="#6a8ac8" stroke-width="1.2" opacity=".4"/></g>'+
 '<g class="yd-sway2" style="transform-origin:120px 146px"><path d="M104 142Q120 150 138 142L132 132H110Z" fill="#3a2a1a" stroke="#120a05" stroke-width="1"/><path d="M121 96V132" stroke="#2a1a0a" stroke-width="2"/><path d="M121 100L136 128H121Z" fill="#e8e0c8" stroke="#8a8068" stroke-width="1"/><circle class="yd-fl" cx="112" cy="126" r="3.2" fill="#ffd24a"/></g>'+
 '<g stroke="#a8c0f0" stroke-width="1.2" opacity=".6" stroke-linecap="round"><path class="yd-rain" style="--t:1.1s;--d:0s" d="M20 10L16 22"/><path class="yd-rain" style="--t:1.3s;--d:-.4s" d="M50 4L46 16"/><path class="yd-rain" style="--t:1.2s;--d:-.8s" d="M140 8L136 20"/><path class="yd-rain" style="--t:1.4s;--d:-.2s" d="M150 50L146 62"/></g>';

 /* ---------- 26. Yamauba ---------- */
 H.yamauba='<defs><radialGradient id="yaA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7ad850" stop-opacity=".3"/><stop offset="1" stop-color="#7ad850" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="yaS" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#d8c2a0"/><stop offset=".7" stop-color="#9a8062"/><stop offset="1" stop-color="#4a3826"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#yaA)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 40px"><path d="M30 80C14 40 44 8 80 8 116 8 146 40 130 80 138 110 128 140 118 156 120 124 114 100 108 88H52C46 100 40 124 42 156 32 140 22 110 30 80Z" fill="#e8e4ea" stroke="#8a8694" stroke-width="1.2"/><g stroke="#b8b4c0" stroke-width="1.4" fill="none" stroke-linecap="round"><path d="M44 36L30 64M60 22L54 54M100 22L106 54M116 36L130 64M26 90L18 130M134 90L142 130"/></g></g>'+
 '<path d="M30 160Q32 130 80 124 128 130 130 160Z" fill="#4a3a3a" stroke="#1a1212" stroke-width="1.2"/><g stroke="#1a1212" stroke-width="1" opacity=".6"><path d="M50 134L46 154M76 130L76 156M104 132L108 154"/></g>'+
 '<path d="M48 70C46 42 62 34 80 34 98 34 114 42 112 70 112 98 98 118 80 118 62 118 48 98 48 70Z" fill="url(#yaS)" stroke="#4a3826" stroke-width="1.4"/>'+
 '<g stroke="#5a4630" stroke-width="1.4" fill="none" opacity=".8" stroke-linecap="round"><path d="M56 56Q66 52 74 56M86 56Q94 52 104 56M54 72Q60 76 66 72M94 72Q100 76 106 72M60 88Q66 92 72 88M88 88Q94 92 100 88"/></g>'+
 '<path d="M52 58Q64 66 76 60M108 58Q96 66 84 60" fill="none" stroke="#f0eef4" stroke-width="5" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 70px"><ellipse cx="64" cy="70" rx="7" ry="5" fill="#ffe040" stroke="#3a2a10" stroke-width="1.2"/><ellipse cx="96" cy="70" rx="7" ry="5" fill="#ffe040" stroke="#3a2a10" stroke-width="1.2"/><path d="M64 65v10M96 65v10" stroke="#0a0a0a" stroke-width="2.6" stroke-linecap="round"/></g>'+
 '<path d="M80 72Q76 86 80 90 86 90 82 74" fill="none" stroke="#6a5238" stroke-width="2"/>'+
 '<path d="M54 98Q80 112 106 98 102 118 80 120 58 118 54 98Z" fill="#2a0a0e"/><g fill="#f6eed8"><path d="M58 100l3 10 3-8ZM68 103l2 8 3-6ZM96 103l-2 8-3-6ZM102 100l-3 10-3-8Z"/></g>'+
 '<g class="yd-wave" style="transform-origin:118px 136px"><g transform="rotate(-20 122 120)"><rect x="118" y="86" width="7" height="46" rx="2" fill="#5a3a1a"/><path d="M118 90Q122 34 134 54 130 80 125 90Z" fill="#d8dce8" stroke="#6a7080" stroke-width="1"/><path d="M123 58Q126 76 124 88" stroke="#fff" stroke-width="1" opacity=".7" fill="none"/></g></g>';

 /* ---------- 27. Zashiki-warashi ---------- */
 H.zashiki='<defs><radialGradient id="zaA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd24a" stop-opacity=".4"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="zaK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e03a4a"/><stop offset="1" stop-color="#7a1018"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#zaA)"/>'+
 '<path d="M0 138H160V160H0Z" fill="#3a2e1c"/><g stroke="#1a1208" stroke-width="1.2" opacity=".7"><path d="M0 138H160M30 138V160M80 138V160M130 138V160M0 148H160"/></g>'+
 '<path d="M36 148Q36 112 80 108 124 112 124 148Q80 160 36 148Z" fill="url(#zaK)" stroke="#3a0810" stroke-width="1.4"/><path d="M62 110L80 140 98 110" fill="none" stroke="#f4efe2" stroke-width="3" stroke-linejoin="round"/><path d="M36 134Q80 144 124 134" fill="none" stroke="#f0c060" stroke-width="3"/>'+
 '<g class="yd-head" style="transform-origin:80px 100px"><path d="M46 70C44 38 62 30 80 30 98 30 116 38 114 70 114 96 100 108 80 108 60 108 46 96 46 70Z" fill="#f2dcc8" stroke="#8a6a50" stroke-width="1.2"/>'+
 '<path d="M42 78C34 44 58 22 80 22 102 22 126 44 118 78 116 60 106 48 96 46 88 52 72 52 64 46 54 48 44 60 42 78Z" fill="#0d0a10"/><path d="M62 52Q80 44 98 52" fill="none" stroke="#0d0a10" stroke-width="6"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 76px"><path d="M58 76Q66 70 74 76M86 76Q94 70 102 76" fill="none" stroke="#2a1a14" stroke-width="2.4" stroke-linecap="round"/></g>'+
 '<circle cx="58" cy="88" r="6" fill="#f08a8a" opacity=".5"/><circle cx="102" cy="88" r="6" fill="#f08a8a" opacity=".5"/><path d="M70 92Q80 100 90 92" fill="none" stroke="#8a2a2a" stroke-width="2.2" stroke-linecap="round"/></g>'+
 '<g class="yd-hop2"><circle cx="126" cy="128" r="12" fill="#f0e0a0" stroke="#8a6a1a" stroke-width="1.2"/><g stroke="#d8402a" stroke-width="2" fill="none"><path d="M116 124Q126 116 136 124M114 132Q126 140 138 132"/></g><path d="M126 116V140" stroke="#3a6ad8" stroke-width="1.6"/></g>';

 /* ---------- 28. Kodama ---------- */
 H.kodama='<defs><radialGradient id="koA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9aff9a" stop-opacity=".3"/><stop offset="1" stop-color="#9aff9a" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="koT" x1="0" x2="1"><stop offset="0" stop-color="#5a4a36"/><stop offset=".5" stop-color="#3a2e22"/><stop offset="1" stop-color="#1a140e"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#koA)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 70px"><g fill="#c83a2a" opacity=".9"><path d="M20 56Q36 24 62 34 54 56 20 56Z"/><path d="M140 56Q124 24 98 34 106 56 140 56Z"/><path d="M50 30Q80 0 110 30 96 46 50 30Z" fill="#e8602a"/><path d="M32 74Q22 50 46 50 48 70 32 74Z" fill="#a82a1a"/><path d="M128 74Q138 50 114 50 112 70 128 74Z" fill="#a82a1a"/></g></g>'+
 '<path d="M42 160Q52 120 50 70 48 50 60 40H100Q112 50 110 70 108 120 118 160Z" fill="url(#koT)" stroke="#0a0806" stroke-width="1.6"/><g stroke="#0a0806" stroke-width="1.2" opacity=".7" fill="none"><path d="M60 50Q56 90 62 150M74 46Q72 100 76 156M92 46Q96 100 90 156M104 50Q108 90 100 150"/></g>'+
 '<path d="M44 160Q36 150 24 154M118 160Q130 150 142 154" fill="none" stroke="#2a2016" stroke-width="5" stroke-linecap="round"/>'+
 '<ellipse cx="80" cy="84" rx="21" ry="24" fill="#070504"/><g class="yd-blink2" style="transform-origin:80px 76px"><ellipse class="yd-pulse2" cx="71" cy="76" rx="5" ry="4" fill="#dfffd0"/><ellipse class="yd-pulse2" cx="89" cy="76" rx="5" ry="4" fill="#dfffd0"/></g><ellipse cx="80" cy="96" rx="5" ry="7" fill="#dfffd0" opacity=".85"/>'+
 '<g class="yd-fl"><circle cx="30" cy="110" r="5" fill="#dfffd0" opacity=".85"/><circle cx="130" cy="96" r="4" fill="#dfffd0" opacity=".8"/><circle cx="24" cy="76" r="3" fill="#dfffd0" opacity=".7"/><circle cx="138" cy="126" r="3.4" fill="#dfffd0" opacity=".7"/></g>';

 /* ---------- 29. Hannya ---------- */
 H.hannya='<defs><radialGradient id="hnA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a5a" stop-opacity=".4"/><stop offset="1" stop-color="#ff3a5a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="hnS" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#f2ece0"/><stop offset=".6" stop-color="#d6a08e"/><stop offset="1" stop-color="#8a3a34"/></radialGradient>'+
 '<linearGradient id="hnH" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f0d890"/><stop offset="1" stop-color="#a87a30"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#hnA)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 40px"><path d="M40 80C22 50 40 18 80 14 120 18 138 50 120 80 126 110 118 140 110 158 112 124 106 104 100 92H60C54 104 48 124 50 158 42 140 34 110 40 80Z" fill="#0a0810"/><g stroke="#3a3448" stroke-width="1.2" fill="none"><path d="M36 100Q32 130 40 152M124 100Q128 130 120 152"/></g></g>'+
 '<path d="M56 38Q44 18 56 4 62 22 72 34Z" fill="url(#hnH)" stroke="#6a4a18" stroke-width="1"/><path d="M104 38Q116 18 104 4 98 22 88 34Z" fill="url(#hnH)" stroke="#6a4a18" stroke-width="1"/>'+
 '<path d="M44 72C44 40 116 40 116 72 116 100 102 124 80 134 58 124 44 100 44 72Z" fill="url(#hnS)" stroke="#5a2a24" stroke-width="1.4"/>'+
 '<path d="M50 62Q64 72 76 60M110 62Q96 72 84 60" fill="none" stroke="#3a0a0a" stroke-width="4.4" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 76px"><ellipse cx="63" cy="75" rx="9" ry="6.4" fill="url(#hnH)" stroke="#3a1a08" stroke-width="1.4"/><ellipse cx="97" cy="75" rx="9" ry="6.4" fill="url(#hnH)" stroke="#3a1a08" stroke-width="1.4"/><circle cx="63" cy="75" r="2.6" fill="#0a0504"/><circle cx="97" cy="75" r="2.6" fill="#0a0504"/></g>'+
 '<path d="M80 78V94" stroke="#7a3a30" stroke-width="2.4" stroke-linecap="round"/><path d="M74 96Q80 100 86 96" fill="none" stroke="#7a3a30" stroke-width="2"/>'+
 '<path d="M52 104Q80 124 108 104 106 124 80 130 54 124 52 104Z" fill="#1a0406" stroke="#3a0a0c" stroke-width="1.2"/><g fill="url(#hnH)" stroke="#6a4a18" stroke-width=".8"><path d="M58 106l4 12 3-10ZM70 111l3 13 3-12ZM90 111l-3 13-3-12ZM102 106l-4 12-3-10Z"/></g>'+
 '<g class="yd-fl"><circle cx="40" cy="132" r="3.4" fill="#ff3a5a" opacity=".8"/><circle cx="122" cy="128" r="2.8" fill="#ff3a5a" opacity=".7"/></g>';

 /* ---------- 30. Akaname ---------- */
 H.akaname='<defs><radialGradient id="akA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8ac8a0" stop-opacity=".28"/><stop offset="1" stop-color="#8ac8a0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="akS" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#8a9a6a"/><stop offset="1" stop-color="#3a4a2e"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#akA)"/>'+
 '<path d="M0 0H160V160H0Z" fill="#101a1a" opacity=".6"/><g stroke="#4a6a60" stroke-width="1.4" opacity=".7"><path d="M0 40H160M0 80H160M0 120H160M40 0V160M80 0V160M120 0V160"/></g>'+
 '<g fill="#3a4a2a" opacity=".55"><path d="M0 120Q30 130 40 160H0Z"/><path d="M120 160Q130 128 160 120V160Z"/></g>'+
 '<path d="M38 160Q36 118 62 100 80 92 100 100 124 118 122 160Z" fill="url(#akS)" stroke="#1a2412" stroke-width="1.4"/><g stroke="#1a2412" stroke-width="1.2" opacity=".6" fill="none"><path d="M50 126Q60 120 70 128M88 126Q98 118 108 128M66 148Q80 140 94 148"/></g>'+
 '<path d="M52 66C48 42 66 30 80 30 94 30 112 42 108 66 108 86 96 98 80 98 64 98 52 86 52 66Z" fill="url(#akS)" stroke="#1a2412" stroke-width="1.4"/>'+
 '<path d="M54 44Q50 32 62 24M106 44Q110 32 98 24" fill="none" stroke="#1a2412" stroke-width="3" stroke-linecap="round"/>'+
 '<g class="yd-look"><circle cx="66" cy="62" r="9" fill="#fff6d0" stroke="#1a2412" stroke-width="1.4"/><circle cx="94" cy="62" r="9" fill="#fff6d0" stroke="#1a2412" stroke-width="1.4"/><circle cx="68" cy="64" r="4" fill="#000"/><circle cx="92" cy="64" r="4" fill="#000"/></g>'+
 '<path d="M56 52Q66 56 74 52M104 52Q94 56 86 52" fill="none" stroke="#1a2412" stroke-width="2.6" stroke-linecap="round"/>'+
 '<path d="M62 80Q80 88 98 80 96 94 80 96 64 94 62 80Z" fill="#3a0a10"/>'+
 '<g class="yd-tongue" style="transform-origin:80px 88px"><path d="M70 88Q80 94 90 88 96 120 84 150 76 156 70 148 66 118 70 88Z" fill="#e8506a" stroke="#6a0e1c" stroke-width="1.4"/><path d="M80 92Q82 120 80 148" stroke="#a02038" stroke-width="1.2" fill="none"/><g fill="#a02038" opacity=".6"><circle cx="76" cy="110" r="1.4"/><circle cx="84" cy="124" r="1.4"/><circle cx="77" cy="138" r="1.4"/></g></g>';

 /* ---------- 31. Onibi ---------- */
 H.onibi='<defs><radialGradient id="obA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5ab8ff" stop-opacity=".34"/><stop offset="1" stop-color="#5ab8ff" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="obF" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#a8e0ff"/><stop offset="1" stop-color="#2a6ad8"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="70" r="74" fill="url(#obA)"/>'+
 '<g fill="#e8e8f0" opacity=".85"><circle cx="20" cy="22" r="1.4"/><circle cx="140" cy="18" r="1.2"/><circle cx="150" cy="60" r="1.3"/><circle cx="12" cy="64" r="1.2"/></g>'+
 '<g fill="#0a0c14"><path d="M0 160V146H160V160Z"/><path d="M22 146V124Q22 118 32 118 42 118 42 124V146Z"/><path d="M60 146V128L66 120 72 128V146Z" opacity=".9"/><path d="M118 146V122Q118 116 128 116 138 116 138 122V146Z"/></g><g stroke="#2a3040" stroke-width="1" opacity=".8"><path d="M28 124V140M124 122V140"/></g>'+
 '<g class="yd-hop2"><g class="yd-fl"><path d="M80 18Q104 46 98 70 94 86 80 86 66 86 62 70 56 46 80 18Z" fill="url(#obF)"/></g><path d="M96 80Q118 88 134 80" fill="none" stroke="#5ab8ff" stroke-width="3" stroke-linecap="round" opacity=".5"/><ellipse cx="73" cy="64" rx="3.6" ry="5" fill="#0a1a3a"/><ellipse cx="88" cy="64" rx="3.6" ry="5" fill="#0a1a3a"/><path d="M72 76Q80 82 88 76" fill="none" stroke="#0a1a3a" stroke-width="2" stroke-linecap="round"/></g>'+
 '<g class="yd-hop2" style="animation-delay:-1s"><g class="yd-fl"><path d="M36 58Q50 74 46 90 42 100 36 100 30 100 26 90 22 74 36 58Z" fill="url(#obF)" opacity=".9"/></g><ellipse cx="32" cy="88" rx="2.2" ry="3" fill="#0a1a3a"/><ellipse cx="41" cy="88" rx="2.2" ry="3" fill="#0a1a3a"/></g>'+
 '<g class="yd-hop2" style="animation-delay:-1.6s"><g class="yd-fl"><path d="M126 52Q140 68 136 84 132 94 126 94 120 94 116 84 112 68 126 52Z" fill="url(#obF)" opacity=".9"/></g><ellipse cx="122" cy="82" rx="2.2" ry="3" fill="#0a1a3a"/><ellipse cx="131" cy="82" rx="2.2" ry="3" fill="#0a1a3a"/></g>';


 /* ---------- 33. Ushi-oni ---------- */
 H.ushioni='<defs><radialGradient id="usA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff4a3a" stop-opacity=".3"/><stop offset="1" stop-color="#ff4a3a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="usH" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#6a4a4a"/><stop offset=".7" stop-color="#2a1a1c"/><stop offset="1" stop-color="#0a0606"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#usA)"/>'+
 '<g stroke="#1a1012" stroke-width="5" stroke-linecap="round" fill="none"><path d="M40 104L14 132 22 156M50 112L30 150M120 104L146 132 138 156M110 112L130 150"/></g>'+
 '<ellipse cx="80" cy="118" rx="34" ry="24" fill="#1a1012"/>'+
 '<path d="M44 50C20 52 12 28 22 14 24 32 38 38 50 38ZM116 50C140 52 148 28 138 14 136 32 122 38 110 38Z" fill="#e8dcc0" stroke="#5a4a38" stroke-width="1.2"/>'+
 '<path d="M44 44C44 22 62 14 80 14 98 14 116 22 116 44 116 76 104 100 80 104 56 100 44 76 44 44Z" fill="url(#usH)" stroke="#000" stroke-width="1.2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 50px"><path d="M54 48L72 54 70 62 56 58ZM106 48L88 54 90 62 104 58Z" fill="#ff3a2a"/><circle class="yd-pulse2" cx="63" cy="57" r="2.4" fill="#fff0c0"/><circle class="yd-pulse2" cx="97" cy="57" r="2.4" fill="#fff0c0"/></g>'+
 '<ellipse cx="80" cy="84" rx="20" ry="14" fill="#4a2a2a"/><ellipse cx="72" cy="84" rx="3.4" ry="5" fill="#0a0606"/><ellipse cx="88" cy="84" rx="3.4" ry="5" fill="#0a0606"/>'+
 '<path d="M60 96Q80 108 100 96" fill="none" stroke="#e8dcc0" stroke-width="2.4" stroke-dasharray="3 3"/>';

 /* ---------- 34. Kamaitachi ---------- */
 H.kamaitachi='<defs><radialGradient id="ktA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9ad8e8" stop-opacity=".28"/><stop offset="1" stop-color="#9ad8e8" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="ktF" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#b88a58"/><stop offset="1" stop-color="#4a3018"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#ktA)"/>'+
 '<g fill="none" stroke="#bfeaf4" stroke-width="1.6" stroke-linecap="round" opacity=".7"><path class="yd-smoke" d="M8 40Q40 28 70 40" /><path class="yd-smoke" style="--d:-1.6s" d="M10 128Q50 114 90 128"/><path class="yd-smoke" style="--d:-3s" d="M92 22Q124 12 152 26"/></g>'+
 '<g class="yd-hop2"><path d="M148 120C140 100 124 98 110 104" fill="none" stroke="url(#ktF)" stroke-width="9" stroke-linecap="round"/>'+
 '<ellipse cx="86" cy="106" rx="44" ry="22" fill="url(#ktF)"/><ellipse cx="86" cy="116" rx="34" ry="10" fill="#e8d0a8" opacity=".8"/>'+
 '<path d="M48 96C40 76 50 62 66 62 80 62 88 74 82 90Z" fill="url(#ktF)"/><path d="M52 64L48 50 60 58ZM66 62L66 48 74 60Z" fill="#6a4a28"/>'+
 '<circle cx="56" cy="76" r="3" fill="#ffe8a0"/><circle class="yd-pulse2" cx="56" cy="76" r="1.4" fill="#2a0a0a"/><ellipse cx="46" cy="86" rx="3" ry="2.2" fill="#2a1a10"/>'+
 '<path d="M50 94Q58 98 64 92" stroke="#2a1a10" stroke-width="1.4" fill="none"/>'+
 '<g class="yd-snip1" style="transform-origin:70px 120px"><path d="M62 112C56 126 50 134 36 136 44 126 46 118 52 110Z" fill="#d8e4ea" stroke="#5a6a78" stroke-width="1.2"/></g>'+
 '<g class="yd-snip2" style="transform-origin:90px 120px"><path d="M84 114C86 128 84 136 74 142 76 130 74 122 74 112Z" fill="#d8e4ea" stroke="#5a6a78" stroke-width="1.2"/></g>'+
 '<path d="M30 134L40 132" stroke="#fff" stroke-width="1.6" class="yd-glint"/></g>';

 /* ---------- 36. Sunakake-baba ---------- */
 H.sunakake='<defs><radialGradient id="skA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d8b868" stop-opacity=".26"/><stop offset="1" stop-color="#d8b868" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="skK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6a5a48"/><stop offset="1" stop-color="#2a2018"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#skA)"/>'+
 '<g fill="#e8c878"><circle class="yd-smoke" cx="112" cy="70" r="1.8"/><circle class="yd-smoke" style="--d:-.8s" cx="124" cy="60" r="1.4"/><circle class="yd-smoke" style="--d:-1.6s" cx="118" cy="84" r="1.6"/><circle class="yd-smoke" style="--d:-2.4s" cx="134" cy="76" r="1.2"/><circle class="yd-smoke" style="--d:-3.2s" cx="106" cy="96" r="1.4"/></g>'+
 '<path d="M34 160C26 126 38 98 60 92L96 92C112 100 118 130 112 160Z" fill="url(#skK)"/><path d="M56 110Q70 118 88 110" stroke="#8a7a60" fill="none" stroke-width="1.2" opacity=".6"/>'+
 '<g class="yd-sway2" style="transform-origin:90px 110px"><path d="M96 104C112 98 122 92 130 84" fill="none" stroke="#c8a888" stroke-width="7" stroke-linecap="round"/><circle cx="132" cy="82" r="6" fill="#c8a888"/></g>'+
 '<path d="M40 60C40 40 56 30 70 30 86 30 98 42 96 62 94 82 84 94 68 94 52 92 40 78 40 60Z" fill="#d8c0a0" stroke="#4a3a28" stroke-width="1.2"/>'+
 '<path d="M38 56C32 32 54 20 70 22 90 22 104 38 96 52 96 40 84 34 70 34 54 34 44 42 38 56Z" fill="#c8c0b8"/><path d="M40 60C34 78 44 92 56 98 46 84 44 74 44 64Z" fill="#c8c0b8"/>'+
 '<g class="yd-blink2" style="transform-origin:68px 58px"><path d="M52 58Q58 52 64 58M74 58Q80 52 86 58" stroke="#1a1208" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>'+
 '<path d="M56 78Q68 90 82 76" fill="#3a0a12" stroke="#2a0a10" stroke-width="1.2"/><path d="M60 78L62 82M68 80L68 85M76 79L76 83" stroke="#e8dcc0" stroke-width="1.6"/>';

 /* ---------- 37. Jinmenju ---------- */
 H.jinmenju='<defs><radialGradient id="jmA" cx=".5" cy=".4" r=".55"><stop offset="0" stop-color="#8ad870" stop-opacity=".26"/><stop offset="1" stop-color="#8ad870" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="jmT" x1="0" x2="1"><stop offset="0" stop-color="#2a1a12"/><stop offset=".5" stop-color="#5a3a24"/><stop offset="1" stop-color="#1a0e08"/></linearGradient>'+
 '<radialGradient id="jmF" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#f0dcc4"/><stop offset="1" stop-color="#a88a6c"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="70" r="74" fill="url(#jmA)"/>'+
 '<path d="M70 160C72 120 66 96 74 70H88C96 96 90 120 94 160Z" fill="url(#jmT)"/><path d="M76 100Q60 84 44 80M86 90Q104 76 122 76M80 122Q58 120 40 130M86 124Q108 126 124 136" stroke="#3a2418" stroke-width="5" fill="none" stroke-linecap="round"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 150px"><ellipse cx="80" cy="42" rx="52" ry="34" fill="#2a5a2a" opacity=".85"/><ellipse cx="46" cy="64" rx="28" ry="18" fill="#3a6a30" opacity=".8"/><ellipse cx="116" cy="62" rx="28" ry="18" fill="#3a6a30" opacity=".8"/></g>'+
 '<g class="yd-hop2" style="animation-delay:-.4s"><circle cx="44" cy="84" r="11" fill="url(#jmF)" stroke="#5a4028" stroke-width="1"/><path d="M39 82h4M47 82h4" stroke="#1a0a08" stroke-width="2"/><path d="M41 90Q44 93 48 90" stroke="#7a1a1a" stroke-width="1.6" fill="none"/></g>'+
 '<g class="yd-hop2" style="animation-delay:-1.2s"><circle cx="122" cy="76" r="11" fill="url(#jmF)" stroke="#5a4028" stroke-width="1"/><circle cx="118" cy="74" r="2" fill="#1a0a08"/><circle cx="126" cy="74" r="2" fill="#1a0a08"/><ellipse cx="122" cy="83" rx="3" ry="2.4" fill="#5a0a0a"/></g>'+
 '<g class="yd-hop2" style="animation-delay:-2s"><circle cx="80" cy="30" r="12" fill="url(#jmF)" stroke="#5a4028" stroke-width="1"/><path d="M74 28h5M83 28h5" stroke="#1a0a08" stroke-width="2.2" stroke-linecap="round"/><path d="M75 36Q80 40 86 36" stroke="#7a1a1a" stroke-width="1.6" fill="none"/></g>'+
 '<g class="yd-hop2" style="animation-delay:-2.8s"><circle cx="110" cy="40" r="9" fill="url(#jmF)" stroke="#5a4028" stroke-width="1"/><circle cx="107" cy="39" r="1.6" fill="#1a0a08"/><circle cx="113" cy="39" r="1.6" fill="#1a0a08"/><path d="M106 45Q110 48 114 45" stroke="#7a1a1a" stroke-width="1.4" fill="none"/></g>'+
 '<g class="yd-hop2" style="animation-delay:-3.4s"><circle cx="52" cy="38" r="9" fill="url(#jmF)" stroke="#5a4028" stroke-width="1"/><path d="M48 37h3M54 37h3" stroke="#1a0a08" stroke-width="2"/><ellipse cx="52" cy="45" rx="2.4" ry="2" fill="#5a0a0a"/></g>';

 /* ---------- 38. Mokumokuren ---------- */
 H.mokumoku='<defs><radialGradient id="mmA" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#e8d098" stop-opacity=".22"/><stop offset="1" stop-color="#e8d098" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="mmP" x1="0" x2="1"><stop offset="0" stop-color="#d8c8a0"/><stop offset="1" stop-color="#a89870"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="82" r="74" fill="url(#mmA)"/>'+
 '<rect x="22" y="12" width="116" height="136" fill="url(#mmP)" stroke="#2a1a0a" stroke-width="4"/>'+
 '<path d="M22 46H138M22 80H138M22 114H138M60 12V148M99 12V148" stroke="#2a1a0a" stroke-width="2.4"/>'+
 '<g stroke="#2a1a0a" stroke-width="1.2" fill="#f4ecd0"><g class="yd-blink2" style="transform-origin:42px 30px"><ellipse cx="42" cy="30" rx="8" ry="5.4"/><circle class="yd-look" cx="42" cy="30" r="3" fill="#a81a1a"/></g>'+
 '<g class="yd-blink2" style="transform-origin:80px 62px;animation-delay:-1s"><ellipse cx="80" cy="62" rx="9" ry="6"/><circle class="yd-look" cx="80" cy="62" r="3.4" fill="#a81a1a"/></g>'+
 '<g class="yd-blink2" style="transform-origin:118px 28px;animation-delay:-2s"><ellipse cx="118" cy="28" rx="7" ry="5"/><circle class="yd-look" cx="118" cy="28" r="2.8" fill="#a81a1a"/></g>'+
 '<g class="yd-blink2" style="transform-origin:42px 98px;animation-delay:-3s"><ellipse cx="42" cy="98" rx="8" ry="5.6"/><circle class="yd-look" cx="42" cy="98" r="3" fill="#a81a1a"/></g>'+
 '<g class="yd-blink2" style="transform-origin:118px 96px;animation-delay:-.5s"><ellipse cx="118" cy="96" rx="8.6" ry="5.8"/><circle class="yd-look" cx="118" cy="96" r="3.2" fill="#a81a1a"/></g>'+
 '<g class="yd-blink2" style="transform-origin:80px 132px;animation-delay:-2.6s"><ellipse cx="80" cy="132" rx="8" ry="5.4"/><circle class="yd-look" cx="80" cy="132" r="3" fill="#a81a1a"/></g></g>';

 /* ---------- 39. Shuten-doji ---------- */
 H.shuten='<defs><radialGradient id="sdA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a3a" stop-opacity=".32"/><stop offset="1" stop-color="#ff3a3a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="sdH" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#e85a4a"/><stop offset=".7" stop-color="#8a1a1a"/><stop offset="1" stop-color="#3a0808"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="82" r="74" fill="url(#sdA)"/>'+
 '<path d="M34 160C34 130 52 116 80 116 108 116 126 130 126 160Z" fill="#1a0a14"/><path d="M60 118L80 140 100 118" stroke="#d8a838" stroke-width="2" fill="none"/>'+
 '<path d="M46 40C34 30 36 12 46 4 48 18 56 24 64 28ZM114 40C126 30 124 12 114 4 112 18 104 24 96 28Z" fill="#f0e0b8" stroke="#6a5a38" stroke-width="1.2"/>'+
 '<path d="M42 56C42 32 58 22 80 22 102 22 118 32 118 56 118 90 104 112 80 112 56 112 42 90 42 56Z" fill="url(#sdH)" stroke="#2a0404" stroke-width="1.4"/>'+
 '<path d="M44 46C38 70 44 96 54 108 46 90 46 68 48 52ZM116 46C122 70 116 96 106 108 114 90 114 68 112 52Z" fill="#c8c0b8" opacity=".9"/>'+
 '<path d="M52 56L72 62 70 70 54 66ZM108 56L88 62 90 70 106 66Z" fill="#f4e8c0"/><g class="yd-blink2" style="transform-origin:80px 64px"><circle cx="63" cy="65" r="3" fill="#ffcc20"/><circle cx="97" cy="65" r="3" fill="#ffcc20"/><circle cx="63" cy="65" r="1.2" fill="#000"/><circle cx="97" cy="65" r="1.2" fill="#000"/></g>'+
 '<path d="M62 92Q80 104 98 92 92 98 80 98 68 98 62 92Z" fill="#2a0404"/><path d="M66 93L68 100M94 93L92 100" stroke="#f4e8c0" stroke-width="2.4" stroke-linecap="round"/>'+
 '<g class="yd-sway2" style="transform-origin:128px 130px"><path d="M118 120H146L142 146Q132 152 122 146Z" fill="#d8a838" stroke="#6a4a10" stroke-width="1.2"/><ellipse cx="132" cy="120" rx="14" ry="3.4" fill="#e8d8a8"/><ellipse class="yd-pulse2" cx="132" cy="120" rx="10" ry="2" fill="#b81a1a"/></g>';


 /* ---------- 32. Bake-danuki ---------- */
 H.tanuki='<defs><radialGradient id="tnkA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8b858" stop-opacity=".28"/><stop offset="1" stop-color="#e8b858" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="tnkF" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#9a7a58"/><stop offset="1" stop-color="#3a2a1a"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#tnkA)"/>'+
 '<ellipse cx="80" cy="156" rx="40" ry="5" fill="#000" opacity=".5"/>'+
 '<path d="M120 126C148 130 152 100 140 92 138 108 128 112 118 112Z" fill="url(#tnkF)"/>'+
 '<ellipse cx="80" cy="116" rx="40" ry="38" fill="url(#tnkF)"/><ellipse cx="80" cy="122" rx="28" ry="28" fill="#e8d4b0"/>'+
 '<g class="yd-hop2"><ellipse cx="80" cy="124" rx="24" ry="24" fill="none"/></g>'+
 '<path d="M60 132Q80 150 100 132" stroke="#8a6a48" fill="none" stroke-width="1.6" opacity=".6"/>'+
 '<path d="M40 52L36 30 56 42ZM120 52L124 30 104 42Z" fill="#4a3220" stroke="#1a1008" stroke-width="1.2"/>'+
 '<ellipse cx="80" cy="62" rx="40" ry="34" fill="url(#tnkF)" stroke="#1a1008" stroke-width="1.2"/>'+
 '<path d="M46 64C46 48 62 46 66 60 62 76 48 78 46 64ZM114 64C114 48 98 46 94 60 98 76 112 78 114 64Z" fill="#1a1008"/>'+
 '<ellipse cx="80" cy="76" rx="22" ry="16" fill="#e8d4b0"/><ellipse cx="80" cy="70" rx="5" ry="3.6" fill="#0a0604"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 60px"><circle cx="56" cy="62" r="2.4" fill="#fff0c0"/><circle cx="104" cy="62" r="2.4" fill="#fff0c0"/></g>'+
 '<path d="M72 80Q80 86 88 80" stroke="#3a1a10" stroke-width="1.8" fill="none" stroke-linecap="round"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 36px"><path d="M62 38Q80 14 98 38Q80 30 62 38Z" fill="#4a8a3a" stroke="#1a3a10" stroke-width="1.2"/></g>';

 /* ---------- 33. Nuppeppo ---------- */
 H.nuppeppo='<defs><radialGradient id="nupA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d8b0a0" stop-opacity=".26"/><stop offset="1" stop-color="#d8b0a0" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="nupB" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#d8b8a0"/><stop offset=".7" stop-color="#9a7a68"/><stop offset="1" stop-color="#4a3228"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#nupA)"/>'+
 '<ellipse cx="80" cy="154" rx="46" ry="5" fill="#000" opacity=".5"/>'+
 '<g class="yd-hop2"><path d="M26 140C14 108 22 62 48 40 66 24 96 24 114 42 142 66 148 108 134 140 120 156 40 156 26 140Z" fill="url(#nupB)" stroke="#2a1a12" stroke-width="1.4"/>'+
 '<path d="M36 128Q44 118 52 126M110 134Q122 126 128 138M54 54Q66 44 80 48" stroke="#5a4034" stroke-width="2" fill="none" opacity=".7"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 84px"><ellipse cx="58" cy="82" rx="7" ry="4" fill="#f4e8d0" stroke="#2a1a12"/><circle cx="58" cy="82" r="2.2" fill="#0a0604"/><ellipse cx="102" cy="84" rx="5" ry="3" fill="#f4e8d0" stroke="#2a1a12"/><circle cx="102" cy="84" r="1.8" fill="#0a0604"/></g>'+
 '<path d="M54 112Q80 130 108 108" fill="#3a0a12" stroke="#2a1a12" stroke-width="1.4"/><path d="M62 114L64 120M76 120L76 126M90 118L90 124" stroke="#e8dcc0" stroke-width="2"/></g>';

 /* ---------- 40. Tekeke ---------- */
 H.tekeke='<defs><radialGradient id="tkA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff5a5a" stop-opacity=".26"/><stop offset="1" stop-color="#ff5a5a" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="tkB" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e8e4dc"/><stop offset="1" stop-color="#8a8480"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#tkA)"/>'+
 '<path d="M10 150H150" stroke="#3a1a1a" stroke-width="2"/>'+
 '<path d="M54 150C54 120 60 104 80 100 100 104 106 120 106 150Z" fill="url(#tkB)"/><path d="M62 150C62 134 66 124 74 118M98 150C98 134 94 124 86 118" stroke="#a81a1a" stroke-width="3" fill="none" opacity=".8"/>'+
 '<path class="yd-drip" d="M60 148V158M80 148V160M100 148V158" stroke="#a81a1a" stroke-width="3" stroke-linecap="round"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 120px"><path d="M62 112L40 132M98 112L120 132" stroke="#d8d0c4" stroke-width="7" stroke-linecap="round"/>'+
 '<path d="M52 56C52 34 64 26 80 26 96 26 108 34 108 56 108 78 96 96 80 96 64 96 52 78 52 56Z" fill="#efe8dc" stroke="#4a4038" stroke-width="1.2"/>'+
 '<path d="M48 60C40 30 62 18 80 18 100 18 120 32 112 62 112 42 100 34 80 34 62 34 52 42 48 60ZM48 60C46 90 56 110 60 118 52 104 50 82 54 66Z M112 62C114 90 104 110 100 118 108 104 110 82 106 66Z" fill="#0a0a0e"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 58px"><ellipse cx="68" cy="58" rx="5" ry="3.6" fill="#0a0a0a"/><ellipse cx="92" cy="58" rx="5" ry="3.6" fill="#0a0a0a"/><circle cx="69" cy="57" r="1.2" fill="#ff6a6a"/><circle cx="93" cy="57" r="1.2" fill="#ff6a6a"/></g>'+
 '<path d="M68 78Q80 90 92 78" fill="#5a0a12" stroke="#3a0a10" stroke-width="1.2"/></g>';

 /* ---------- 41. Kasha ---------- */
 H.kasha='<defs><radialGradient id="kshA" cx=".5" cy=".6" r=".55"><stop offset="0" stop-color="#ff7a2a" stop-opacity=".34"/><stop offset="1" stop-color="#ff7a2a" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="kshF" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe070"/><stop offset=".5" stop-color="#ff7a20"/><stop offset="1" stop-color="#a81a0a"/></linearGradient>'+
 '<linearGradient id="kshC" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#5a5a62"/><stop offset="1" stop-color="#1a1a20"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="96" r="74" fill="url(#kshA)"/>'+
 '<path d="M20 150C30 140 40 146 50 138 70 150 90 140 110 148 124 142 134 146 144 142V158H20Z" fill="#0a0a10"/>'+
 '<g class="yd-fl" style="transform-origin:80px 140px"><path d="M22 136C20 112 40 108 38 84 52 96 52 108 58 100 56 80 72 66 70 44 86 62 82 84 96 88 98 74 108 70 112 56 126 82 134 104 126 132 120 142 28 142 22 136Z" fill="url(#kshF)" opacity=".95"/></g>'+
 '<path d="M44 128L54 108 74 112 82 128ZM74 112L86 98 108 104 112 128 82 128Z" fill="url(#kshC)" stroke="#000" stroke-width="1.2"/>'+
 '<path d="M52 108C40 96 44 76 60 68 76 62 96 66 104 80 108 92 100 104 88 106Z" fill="#2a2a32" stroke="#000" stroke-width="1.2"/>'+
 '<path d="M60 72L56 52 70 66ZM96 74L104 54 90 68Z" fill="#2a2a32" stroke="#000" stroke-width="1.2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 84px"><path d="M64 84L74 88 72 94 62 90ZM96 84L86 88 88 94 98 90Z" fill="#ffd020"/><circle class="yd-pulse2" cx="68" cy="90" r="1.6" fill="#000"/><circle class="yd-pulse2" cx="92" cy="90" r="1.6" fill="#000"/></g>'+
 '<path d="M70 98Q80 104 90 98" fill="#6a0a12"/><path d="M72 98L74 103M88 98L86 103" stroke="#f0e8d0" stroke-width="1.6"/>';

 /* ---------- 42. Nurarihyon ---------- */
 H.nurarihyon='<defs><radialGradient id="nrA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d8c868" stop-opacity=".22"/><stop offset="1" stop-color="#d8c868" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="nrK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4a3a6a"/><stop offset="1" stop-color="#14101c"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#nrA)"/>'+
 '<path d="M24 160C24 130 48 116 80 116 112 116 136 130 136 160Z" fill="url(#nrK)"/><path d="M80 116L64 160M80 116L96 160" stroke="#d8c868" stroke-width="1.2" opacity=".5"/>'+
 '<path d="M44 58C20 54 18 32 34 22 42 30 48 40 52 48ZM116 58C140 54 142 32 126 22 118 30 112 40 108 48Z" fill="none"/>'+
 '<path d="M52 48C42 26 58 4 80 4 102 4 118 26 108 48 114 66 104 84 94 92 88 100 72 100 66 92 56 84 46 66 52 48Z" fill="#e8d8c0" stroke="#4a3a28" stroke-width="1.2"/>'+
 '<path d="M52 40C60 20 70 12 80 12 90 12 100 20 108 40 98 26 90 24 80 24 70 24 62 26 52 40Z" fill="#c8c8d0"/>'+
 '<path d="M54 58Q60 50 70 56M90 56Q100 50 106 58" stroke="#8a8a92" stroke-width="3" fill="none" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 62px"><path d="M58 64Q64 60 72 64M88 64Q96 60 102 64" stroke="#1a1208" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>'+
 '<path d="M72 72Q80 84 88 72" fill="none" stroke="#7a3a2a" stroke-width="2.2" stroke-linecap="round"/><path d="M62 92Q80 110 98 92" stroke="#c8c8d0" stroke-width="3" fill="none" opacity=".9"/>'+
 '<g class="yd-smoke"><path d="M118 118Q128 108 122 98" fill="none" stroke="#c8c8d8" stroke-width="2" opacity=".6"/></g>';

 /* ---------- 43. Baku ---------- */
 H.baku='<defs><radialGradient id="bkuA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a890ff" stop-opacity=".3"/><stop offset="1" stop-color="#a890ff" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="bkuF" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#c8c0d0"/><stop offset="1" stop-color="#5a5468"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#bkuA)"/>'+
 '<g fill="#e8e0ff"><circle class="yd-smoke" cx="22" cy="40" r="3"/><circle class="yd-smoke" style="--d:-1.4s" cx="32" cy="22" r="2"/><circle class="yd-smoke" style="--d:-2.8s" cx="16" cy="62" r="2.4"/></g>'+
 '<ellipse cx="80" cy="140" rx="46" ry="14" fill="url(#bkuF)"/>'+
 '<path d="M44 90C36 60 54 34 82 34 108 34 126 56 120 84 114 108 96 122 72 118Z" fill="url(#bkuF)" stroke="#2a2438" stroke-width="1.2"/>'+
 '<path d="M54 94C30 96 18 112 28 128 38 138 56 126 62 108Z" fill="#a898b8" stroke="#2a2438" stroke-width="1.2"/><path class="yd-tongue" style="transform-origin:44px 112px" d="M30 120Q22 124 20 134" stroke="#8a7898" stroke-width="3" fill="none"/>'+
 '<path d="M96 40L104 20 112 44ZM74 38L72 20 86 38Z" fill="#8a8498" stroke="#2a2438" stroke-width="1.2"/>'+
 '<g class="yd-blink2" style="transform-origin:90px 66px"><circle cx="90" cy="66" r="7" fill="#f4f0ff"/><circle cx="91" cy="66" r="3.4" fill="#4a2aa8"/><circle cx="92" cy="65" r="1" fill="#fff"/></g>'+
 '<path d="M104 80Q110 84 112 92" stroke="#2a2438" stroke-width="1.6" fill="none"/>'+
 '<circle cx="28" cy="130" r="2" fill="#2a2438"/><circle cx="36" cy="132" r="2" fill="#2a2438"/>';

 /* ---------- 44. Ubume ---------- */
 H.ubume='<defs><radialGradient id="ubA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a8c8e8" stop-opacity=".3"/><stop offset="1" stop-color="#a8c8e8" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="ubK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f0f4f8"/><stop offset="1" stop-color="#6a7a8a" stop-opacity=".3"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#ubA)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 150px"><path d="M44 160C44 120 56 98 80 92 104 98 116 120 116 160Z" fill="url(#ubK)" opacity=".9"/>'+
 '<path d="M62 160C62 130 70 114 80 106M98 160C98 130 90 114 80 106" stroke="#a8c8e8" stroke-width="1.2" fill="none" opacity=".7"/>'+
 '<path d="M54 44C52 24 66 14 80 14 94 14 108 24 106 44 110 60 108 80 100 100 96 84 98 70 96 58H64C62 70 64 84 60 100 52 80 50 60 54 44Z" fill="#101420"/>'+
 '<path d="M62 48C62 36 70 32 80 32 90 32 98 36 98 48 98 62 90 70 80 70 70 70 62 62 62 48Z" fill="#eef2f6" stroke="#4a5a6a" stroke-width="1.2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 50px"><path d="M68 50Q72 46 76 50M84 50Q88 46 92 50" stroke="#1a1a24" stroke-width="2" fill="none" stroke-linecap="round"/></g><path d="M76 60Q80 63 84 60" stroke="#6a2a3a" stroke-width="1.6" fill="none"/>'+
 '<path class="yd-drip" d="M70 54V64" stroke="#a8c8e8" stroke-width="1.4" opacity=".8"/>'+
 '<g transform="translate(96 108)"><ellipse cx="0" cy="8" rx="12" ry="18" fill="#e0d4c0" stroke="#6a5a48" stroke-width="1.2"/><circle cx="0" cy="-12" r="8" fill="#f0e4d0" stroke="#6a5a48" stroke-width="1.2"/><path d="M-4 -12h2M2 -12h2" stroke="#2a1a10" stroke-width="1.4"/></g></g>';

 /* ---------- 45. Nekomata ---------- */
 H.nekomata='<defs><radialGradient id="nkA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8aa8ff" stop-opacity=".28"/><stop offset="1" stop-color="#8aa8ff" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="nkF" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#6a6a78"/><stop offset="1" stop-color="#1a1a24"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#nkA)"/>'+
 '<ellipse cx="80" cy="154" rx="36" ry="5" fill="#000" opacity=".5"/>'+
 '<ellipse cx="76" cy="128" rx="30" ry="26" fill="url(#nkF)"/>'+
 '<g class="yd-tail" style="transform-origin:104px 132px"><path d="M104 140C132 140 138 112 126 94" fill="none" stroke="url(#nkF)" stroke-width="9" stroke-linecap="round"/></g>'+
 '<g class="yd-tail2" style="transform-origin:104px 132px"><path d="M104 136C136 138 150 116 148 92" fill="none" stroke="url(#nkF)" stroke-width="9" stroke-linecap="round"/></g>'+
 '<path d="M44 60L40 28 64 44ZM112 60L116 28 92 44Z" fill="#2a2a34" stroke="#000" stroke-width="1.2"/><path d="M46 52L46 38 56 46ZM110 52L110 38 100 46Z" fill="#a85a6a"/>'+
 '<ellipse cx="78" cy="70" rx="38" ry="32" fill="url(#nkF)" stroke="#000" stroke-width="1.2"/>'+
 '<g class="yd-blink2" style="transform-origin:78px 66px"><path d="M52 62Q60 52 70 64 60 72 52 62ZM104 62Q96 52 86 64 96 72 104 62Z" fill="#8aa8ff"/><ellipse cx="62" cy="64" rx="1.6" ry="5" fill="#000"/><ellipse cx="94" cy="64" rx="1.6" ry="5" fill="#000"/></g>'+
 '<path d="M74 78L82 78 78 83Z" fill="#c86a7a"/><path d="M78 83Q70 90 64 84M78 83Q86 90 92 84" stroke="#e8e0d0" stroke-width="1.6" fill="none"/>'+
 '<path d="M34 76L56 80M34 86L56 84M122 76L100 80M122 86L100 84" stroke="#c8c8d0" stroke-width="1" opacity=".7"/>';

 /* ---------- 46. Onyudo ---------- */
 H.onyudo='<defs><radialGradient id="oyA" cx=".5" cy=".4" r=".55"><stop offset="0" stop-color="#8a8aa8" stop-opacity=".3"/><stop offset="1" stop-color="#8a8aa8" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="oyH" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d8c0a0"/><stop offset="1" stop-color="#8a6a50"/></linearGradient>'+
 '<linearGradient id="oyR" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a2a38"/><stop offset="1" stop-color="#08080e"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="70" r="74" fill="url(#oyA)"/><circle cx="124" cy="26" r="10" fill="#e8e8d8" opacity=".8"/>'+
 '<path d="M10 160C14 120 40 100 80 100 120 100 146 120 150 160Z" fill="url(#oyR)"/>'+
 '<g class="yd-head" style="transform-origin:80px 110px"><path d="M40 56C38 26 58 10 80 10 102 10 122 26 120 56 120 88 104 108 80 108 56 108 42 88 40 56Z" fill="url(#oyH)" stroke="#2a1a10" stroke-width="1.4"/>'+
 '<path d="M44 40C54 22 68 16 80 16 92 16 106 22 116 40 104 30 92 28 80 28 68 28 56 30 44 40Z" fill="#c8a888" opacity=".7"/>'+
 '<path d="M46 52Q54 46 70 52M90 52Q106 46 114 52" stroke="#2a1a10" stroke-width="3" fill="none" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 62px"><ellipse cx="62" cy="62" rx="8" ry="5.4" fill="#f4ecd0" stroke="#2a1a10"/><circle class="yd-look" cx="62" cy="62" r="3" fill="#8a1a1a"/><ellipse cx="98" cy="62" rx="8" ry="5.4" fill="#f4ecd0" stroke="#2a1a10"/><circle class="yd-look" cx="98" cy="62" r="3" fill="#8a1a1a"/></g>'+
 '<path d="M76 66Q80 80 84 66" fill="none" stroke="#6a4a30" stroke-width="1.6"/>'+
 '<path d="M54 88Q80 108 106 88Q80 98 54 88Z" fill="#3a0a12" stroke="#2a1a10" stroke-width="1.2"/></g>';

 /* ---------- 47. Tsuchinoko ---------- */
 H.tsuchinoko='<defs><radialGradient id="tcA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c8d070" stop-opacity=".26"/><stop offset="1" stop-color="#c8d070" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="tcB" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#a89a50"/><stop offset="1" stop-color="#4a4018"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#tcA)"/>'+
 '<ellipse cx="80" cy="150" rx="56" ry="6" fill="#000" opacity=".45"/>'+
 '<g class="yd-hop2"><path d="M18 138C18 118 38 108 58 108 74 108 80 98 92 88 106 78 122 80 130 92 138 104 130 114 118 112 108 110 106 100 100 102 94 108 100 124 80 134 62 142 30 150 18 138Z" fill="url(#tcB)" stroke="#2a2408" stroke-width="1.4"/>'+
 '<path d="M32 124L38 134M46 118L52 130M60 116L66 126M76 120L80 124M44 130L48 138" stroke="#2a2408" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>'+
 '<ellipse cx="122" cy="94" rx="14" ry="12" fill="#b8aa60" stroke="#2a2408" stroke-width="1.2"/>'+
 '<g class="yd-blink2" style="transform-origin:122px 90px"><circle cx="118" cy="90" r="3.4" fill="#ffe070"/><circle cx="118" cy="90" r="1.2" fill="#000"/></g>'+
 '<path d="M130 98Q142 100 144 94" stroke="#6a1a1a" stroke-width="2" fill="none"/><path class="yd-tongue" style="transform-origin:140px 98px" d="M144 98L152 100M152 100L156 96M152 100L156 104" stroke="#c82a3a" stroke-width="1.6" fill="none"/></g>';

 /* ---------- 48. Yamata-no-Orochi ---------- */
 H.orochi='<defs><radialGradient id="orA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5ae8a8" stop-opacity=".28"/><stop offset="1" stop-color="#5ae8a8" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="orS" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4a9a5a"/><stop offset="1" stop-color="#0a2a1a"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#orA)"/>'+
 '<ellipse cx="80" cy="146" rx="50" ry="14" fill="url(#orS)"/>'+
 '<g stroke="url(#orS)" stroke-width="9" stroke-linecap="round" fill="none"><g class="yd-sway2" style="transform-origin:80px 140px"><path d="M60 140C44 110 36 84 40 56"/><path d="M72 140C66 106 62 76 70 42"/><path d="M88 140C94 106 100 76 92 42"/><path d="M100 140C116 110 124 84 120 56"/></g></g>'+
 '<g fill="#3a8a4a" stroke="#0a2a1a" stroke-width="1.2"><ellipse cx="40" cy="52" rx="11" ry="8"/><ellipse cx="70" cy="38" rx="11" ry="8"/><ellipse cx="92" cy="38" rx="11" ry="8"/><ellipse cx="120" cy="52" rx="11" ry="8"/></g>'+
 '<g class="yd-blink2" style="transform-origin:80px 46px"><circle cx="37" cy="50" r="2.4" fill="#ff3a3a"/><circle cx="67" cy="36" r="2.4" fill="#ff3a3a"/><circle cx="89" cy="36" r="2.4" fill="#ff3a3a"/><circle cx="117" cy="50" r="2.4" fill="#ff3a3a"/></g>'+
 '<path d="M32 56L26 60M62 42L58 48M96 42L100 48M126 56L132 60" stroke="#c82a3a" stroke-width="1.6" stroke-linecap="round"/>';

 /* ---------- 49. Bake-kujira ---------- */
 H.bakekujira='<defs><radialGradient id="bjA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#bfe8f0" stop-opacity=".26"/><stop offset="1" stop-color="#bfe8f0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="bjW" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1a3a5a"/><stop offset="1" stop-color="#050a14"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#bjA)"/>'+
 '<rect x="0" y="100" width="160" height="60" fill="url(#bjW)"/><path d="M0 106Q20 98 40 106 60 114 80 106 100 98 120 106 140 114 160 106" fill="none" stroke="#7ab0d0" stroke-width="1.6"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 120px"><path d="M26 112C28 76 56 52 90 54 120 56 136 80 134 112Z" fill="#e8ece8" stroke="#6a7a80" stroke-width="1.2"/>'+
 '<path d="M50 112L52 90M62 112L64 80M74 112L76 74M86 112L88 74M98 112L100 80M110 112L112 90" stroke="#6a7a80" stroke-width="2.4"/>'+
 '<path d="M30 100Q60 108 96 100" fill="none" stroke="#6a7a80" stroke-width="1.4"/>'+
 '<circle cx="46" cy="76" r="8" fill="#0a0a10" stroke="#6a7a80" stroke-width="1.2"/><circle class="yd-pulse2" cx="46" cy="76" r="2.4" fill="#5ae8f0"/>'+
 '<path d="M134 112C146 96 150 80 142 68 154 74 156 96 148 112Z" fill="#e8ece8" stroke="#6a7a80" stroke-width="1.2"/></g>'+
 '<path class="yd-rip" d="M30 112Q80 120 130 112" fill="none" stroke="#bfe8f0" stroke-width="1.2" opacity=".6"/>';

 /* ---------- 50. Obariyon ---------- */
 H.obariyon='<defs><radialGradient id="obrA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8a0a0" stop-opacity=".24"/><stop offset="1" stop-color="#e8a0a0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="obrK" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3048"/><stop offset="1" stop-color="#0e0a14"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#obrA)"/>'+
 '<path d="M56 160L56 120C56 100 66 94 80 94 94 94 104 100 104 120L104 160Z" fill="url(#obrK)"/>'+
 '<g class="yd-hop2"><path d="M52 94C40 90 36 70 46 62L114 62C124 70 120 90 108 94 100 108 60 108 52 94Z" fill="#c8b8a8" stroke="#2a1a14" stroke-width="1.2"/>'+
 '<path d="M44 64C42 40 60 30 80 30 100 30 118 40 116 64 108 50 96 44 80 44 64 44 52 50 44 64Z" fill="#0a0a10"/>'+
 '<path d="M52 56C52 44 64 38 80 38 96 38 108 44 108 56 108 74 96 88 80 88 64 88 52 74 52 56Z" fill="#f0e4d8" stroke="#4a3a30" stroke-width="1.2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 62px"><path d="M62 62Q68 56 74 62M86 62Q92 56 98 62" stroke="#1a1010" stroke-width="2" fill="none" stroke-linecap="round"/></g>'+
 '<path d="M64 74Q80 90 96 74Q80 80 64 74Z" fill="#6a0a1a"/></g>'+
 '<g class="yd-sway2" style="transform-origin:80px 100px"><path d="M60 96L40 124M100 96L120 124" stroke="#d8c8b8" stroke-width="7" stroke-linecap="round"/></g>';

 /* ---------- 51. Okubi ---------- */
 H.okubi='<defs><radialGradient id="okbA" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#ff6a4a" stop-opacity=".28"/><stop offset="1" stop-color="#ff6a4a" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="okbH" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#e8cdb0"/><stop offset=".7" stop-color="#a88060"/><stop offset="1" stop-color="#4a3020"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="82" r="76" fill="url(#okbA)"/>'+
 '<g class="yd-head" style="transform-origin:80px 100px"><path d="M12 84C12 38 44 10 80 10 116 10 148 38 148 84 148 124 118 150 80 150 42 150 12 124 12 84Z" fill="url(#okbH)" stroke="#2a1a10" stroke-width="1.6"/>'+
 '<path d="M14 70C20 30 50 12 80 12 110 12 140 30 146 70 130 40 108 30 80 30 52 30 30 40 14 70Z" fill="#0a0a10"/>'+
 '<path d="M30 62Q48 52 66 62M94 62Q112 52 130 62" stroke="#1a0a08" stroke-width="5" fill="none" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 78px"><ellipse cx="48" cy="78" rx="12" ry="8" fill="#f8f0d8" stroke="#2a1a10" stroke-width="1.4"/><circle class="yd-look" cx="48" cy="78" r="5" fill="#a81a1a"/><ellipse cx="112" cy="78" rx="12" ry="8" fill="#f8f0d8" stroke="#2a1a10" stroke-width="1.4"/><circle class="yd-look" cx="112" cy="78" r="5" fill="#a81a1a"/></g>'+
 '<path d="M72 92Q80 110 88 92" fill="none" stroke="#6a4028" stroke-width="2"/>'+
 '<path d="M34 112Q80 150 126 112Q80 124 34 112Z" fill="#3a0a12" stroke="#2a1a10" stroke-width="1.4"/><path d="M48 116L50 124M64 120L65 130M80 122L80 132M96 120L95 130M112 116L110 124" stroke="#f0e8d0" stroke-width="3"/></g>';

 /* ---------- 52. Yobuko ---------- */
 H.yobuko='<defs><radialGradient id="ybA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a8d8a0" stop-opacity=".26"/><stop offset="1" stop-color="#a8d8a0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="ybF" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8a7a58"/><stop offset="1" stop-color="#3a3018"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#ybA)"/>'+
 '<path d="M0 118L26 70 40 100 60 52 82 100 104 60 124 100 144 76 160 118V160H0Z" fill="#1a2a1a"/>'+
 '<g fill="none" stroke="#c8e8c0" stroke-width="2" stroke-linecap="round" opacity=".7"><path class="yd-rip" d="M26 54Q40 44 52 54" /><path class="yd-rip" style="--d:-.8s" d="M16 44Q38 28 58 44"/><path class="yd-rip" style="--d:-1.6s" d="M108 50Q120 40 134 50"/><path class="yd-rip" style="--d:-2.4s" d="M100 36Q122 20 144 36"/></g>'+
 '<g class="yd-hop2"><ellipse cx="80" cy="124" rx="26" ry="24" fill="url(#ybF)" stroke="#1a1408" stroke-width="1.2"/><ellipse cx="80" cy="130" rx="16" ry="14" fill="#c8b890" opacity=".7"/>'+
 '<path d="M56 108L50 86 66 98ZM104 108L110 86 94 98Z" fill="url(#ybF)" stroke="#1a1408" stroke-width="1.2"/>'+
 '<ellipse cx="80" cy="102" rx="26" ry="20" fill="url(#ybF)" stroke="#1a1408" stroke-width="1.2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 98px"><circle cx="68" cy="98" r="4" fill="#f4ecd0"/><circle cx="92" cy="98" r="4" fill="#f4ecd0"/><circle cx="69" cy="98" r="2" fill="#000"/><circle cx="93" cy="98" r="2" fill="#000"/></g>'+
 '<ellipse cx="80" cy="112" rx="8" ry="6" fill="#3a0a12"/></g>';

 /* ---------- 53. Tofu-kozo ---------- */
 H.tofukozo='<defs><radialGradient id="tfA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f0e8d0" stop-opacity=".24"/><stop offset="1" stop-color="#f0e8d0" stop-opacity="0"/></radialGradient>'+
 '<linearGradient id="tfT" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f8f4e8"/><stop offset="1" stop-color="#c8c0a8"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#tfA)"/>'+
 '<ellipse cx="80" cy="152" rx="36" ry="5" fill="#000" opacity=".45"/>'+
 '<path d="M62 146L56 160M98 146L104 160" stroke="#d8ccb0" stroke-width="6" stroke-linecap="round"/>'+
 '<g class="yd-hop2"><path d="M44 140L116 140 124 100 52 100Z" fill="url(#tfT)" stroke="#6a6048" stroke-width="1.2"/>'+
 '<path d="M52 100L88 78 124 100Z" fill="#fffbe8" stroke="#6a6048" stroke-width="1.2"/>'+
 '<path d="M52 100L44 140M124 100L116 140" stroke="#a89878" stroke-width="1" opacity=".6"/>'+
 '<path d="M60 70C60 56 70 48 80 48 90 48 100 56 100 70 100 82 92 90 80 90 68 90 60 82 60 70Z" fill="#e8d8c0" stroke="#4a3a28" stroke-width="1.2"/>'+
 '<path d="M62 62C66 48 76 44 82 46 90 44 98 50 100 62 94 54 86 52 80 52 72 52 66 56 62 62Z" fill="#1a1408"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 72px"><circle cx="72" cy="72" r="2.6" fill="#1a1008"/><circle cx="88" cy="72" r="2.6" fill="#1a1008"/></g><path d="M74 80Q80 85 86 80" stroke="#7a2a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>'+
 '<g class="yd-sway2" style="transform-origin:116px 108px"><path d="M114 106L130 98" stroke="#e8d8c0" stroke-width="6" stroke-linecap="round"/><path d="M122 92H146V100H122Z" fill="#fffbe8" stroke="#6a6048"/><path class="yd-drip" d="M134 100V106" stroke="#e8e0c8" stroke-width="2"/></g></g>';

 /* ---------- 54. Kurobozu ---------- */
 H.kurobozu='<defs><radialGradient id="kbA" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6a6a88" stop-opacity=".3"/><stop offset="1" stop-color="#6a6a88" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="kbB" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#2a2a38"/><stop offset="1" stop-color="#020204"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#kbA)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 160px"><path d="M34 160C28 110 44 72 60 56 52 30 66 14 80 14 94 14 108 30 100 56 116 72 132 110 126 160Z" fill="url(#kbB)"/>'+
 '<path d="M62 28Q80 8 98 28" fill="none" stroke="#4a4a60" stroke-width="1.4" opacity=".6"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 34px"><ellipse cx="70" cy="34" rx="4" ry="2.6" fill="#f4f0d0"/><ellipse cx="90" cy="34" rx="4" ry="2.6" fill="#f4f0d0"/><circle cx="70" cy="34" r="1" fill="#000"/><circle cx="90" cy="34" r="1" fill="#000"/></g>'+
 '<path d="M64 120Q80 112 96 120" fill="none" stroke="#3a3a50" stroke-width="1.4" opacity=".7"/>'+
 '<g class="yd-smoke"><path d="M44 120Q36 106 42 92" stroke="#8a8aa8" stroke-width="2" fill="none" opacity=".5"/></g><g class="yd-smoke" style="--d:-2s"><path d="M116 120Q124 106 118 92" stroke="#8a8aa8" stroke-width="2" fill="none" opacity=".5"/></g></g>';

H.bakezori='<defs><radialGradient id="bz6A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c8a060" stop-opacity=".25"/><stop offset="1" stop-color="#c8a060" stop-opacity="0"/></radialGradient><linearGradient id="bz6B" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d8b878"/><stop offset="1" stop-color="#7a5a30"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="72" fill="url(#bz6A)"/><ellipse class="yd-shadow" cx="80" cy="150" rx="26" ry="5" fill="#000" opacity=".4"/>'+
 '<g class="yd-hop" style="transform-origin:80px 150px"><path d="M56 148C50 116 52 70 66 40 72 24 90 24 96 40 108 70 110 116 104 148Z" fill="url(#bz6B)" stroke="#4a3418" stroke-width="2"/>'+
 '<path d="M64 52Q80 40 98 52M60 78Q80 66 102 78M58 104Q80 92 104 104" fill="none" stroke="#5a4020" stroke-width="1.2" opacity=".6"/>'+
 '<path d="M72 30Q80 4 88 30" fill="none" stroke="#e8d0a0" stroke-width="4" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:82px 78px"><ellipse cx="82" cy="78" rx="12" ry="8" fill="#f4ecd0"/><circle class="yd-look" cx="82" cy="78" r="4" fill="#a02020"/><circle cx="82" cy="78" r="1.6" fill="#000"/></g>'+
 '<path d="M72 106Q82 112 92 106" fill="none" stroke="#3a2410" stroke-width="2"/>'+
 '<path d="M54 90Q40 84 38 72M108 90Q122 84 124 72" fill="none" stroke="#d8b878" stroke-width="3" stroke-linecap="round"/></g>';
H.ningyo='<defs><radialGradient id="ng6A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4a90b0" stop-opacity=".3"/><stop offset="1" stop-color="#4a90b0" stop-opacity="0"/></radialGradient><linearGradient id="ng6B" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9ac8d8"/><stop offset="1" stop-color="#3a6a88"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="72" fill="url(#ng6A)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 150px"><path d="M80 24C58 24 50 50 54 70 56 96 54 124 70 142L80 154 90 142C106 124 104 96 106 70 110 50 102 24 80 24Z" fill="url(#ng6B)" stroke="#1e4058" stroke-width="2"/>'+
 '<path d="M60 70Q80 58 100 70M58 96Q80 84 102 96M62 120Q80 110 98 120" fill="none" stroke="#e8f4f8" stroke-width="1.2" opacity=".45"/>'+
 '<path d="M80 154L58 164 80 148 102 164Z" fill="#6aa0b8"/><path d="M58 56Q44 62 42 84M102 56Q116 62 118 84" fill="none" stroke="#6aa0b8" stroke-width="3" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 46px"><ellipse cx="70" cy="46" rx="4.5" ry="3" fill="#f4f0e0"/><ellipse cx="90" cy="46" rx="4.5" ry="3" fill="#f4f0e0"/><circle cx="70" cy="46" r="1.4" fill="#000"/><circle cx="90" cy="46" r="1.4" fill="#000"/></g>'+
 '<path d="M72 58Q80 63 88 58" fill="none" stroke="#1e4058" stroke-width="1.8"/>'+
 '<path class="yd-tear" d="M68 52Q66 62 68 68" fill="none" stroke="#bfe8f4" stroke-width="2" stroke-linecap="round"/></g>';
H.yamabiko='<defs><radialGradient id="yb6A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8a7a58" stop-opacity=".28"/><stop offset="1" stop-color="#8a7a58" stop-opacity="0"/></radialGradient><linearGradient id="yb6B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6a40"/><stop offset="1" stop-color="#3a2a18"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="72" fill="url(#yb6A)"/>'+
 '<g class="yd-ring"><circle cx="80" cy="64" r="34" fill="none" stroke="#c8b888" stroke-width="1.2" opacity=".4"/></g><g class="yd-ring" style="--d:-1.4s"><circle cx="80" cy="64" r="50" fill="none" stroke="#c8b888" stroke-width="1" opacity=".25"/></g>'+
 '<path d="M30 156C32 120 52 100 80 100 108 100 128 120 130 156Z" fill="url(#yb6B)"/>'+
 '<g class="yd-head" style="transform-origin:80px 100px"><path d="M52 72L46 36 68 54Q80 48 92 54L114 36 108 72C112 96 96 112 80 112 64 112 48 96 52 72Z" fill="url(#yb6B)" stroke="#2a1a0a" stroke-width="2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 76px"><ellipse cx="68" cy="76" rx="4" ry="3" fill="#f0e0a0"/><ellipse cx="92" cy="76" rx="4" ry="3" fill="#f0e0a0"/><circle cx="68" cy="76" r="1.3" fill="#000"/><circle cx="92" cy="76" r="1.3" fill="#000"/></g>'+
 '<ellipse cx="80" cy="92" rx="7" ry="5" fill="#1a0e06"/><path class="yd-lj1" d="M70 100Q80 112 90 100" fill="#6a1a1a" stroke="#1a0e06" stroke-width="1.4"/></g>';
H.shirime='<defs><radialGradient id="sr6A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9a3050" stop-opacity=".28"/><stop offset="1" stop-color="#9a3050" stop-opacity="0"/></radialGradient><linearGradient id="sr6B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a4a"/><stop offset="1" stop-color="#0c0c14"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#sr6A)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 160px"><path d="M62 24C62 12 98 12 98 24 100 40 104 60 120 160H40C56 60 60 40 62 24Z" fill="url(#sr6B)" stroke="#000" stroke-width="2"/>'+
 '<path d="M66 20Q80 6 94 20" fill="#e8d8c0" stroke="#000" stroke-width="1.4"/>'+
 '<path d="M70 44Q80 50 90 44" fill="none" stroke="#e8d8c0" stroke-width="2"/>'+
 '<path d="M80 48L56 160M80 48L104 160" stroke="#1a1a26" stroke-width="1.2" opacity=".7"/>'+
 '<ellipse cx="80" cy="100" rx="22" ry="26" fill="#f4e8e0" stroke="#5a1a2a" stroke-width="2"/>'+
 '<g class="yd-look" style="transform-origin:80px 100px"><circle cx="80" cy="100" r="14" fill="#d84050"/><circle cx="80" cy="100" r="7" fill="#1a0408"/><circle cx="77" cy="96" r="2.2" fill="#fff"/></g></g>'+
 '<path d="M62 24Q56 18 60 12M98 24Q104 18 100 12" stroke="#000" stroke-width="2" fill="none"/>';
H.wanyudo='<defs><radialGradient id="wy6A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff7a20" stop-opacity=".35"/><stop offset="1" stop-color="#ff7a20" stop-opacity="0"/></radialGradient><radialGradient id="wy6B" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8c8a0"/><stop offset="1" stop-color="#a07850"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="76" fill="url(#wy6A)"/>'+
 '<g class="yd-rock" style="transform-origin:80px 84px"><circle cx="80" cy="84" r="60" fill="none" stroke="#3a2010" stroke-width="10"/>'+
 '<g stroke="#3a2010" stroke-width="5"><path d="M80 24V144M20 84H140M38 42L122 126M122 42L38 126"/></g>'+
 '<g class="yd-flash"><path d="M80 18C70 6 76 -2 74 -8 86 -2 92 8 80 18Z M136 70C150 62 156 66 160 60 158 76 150 80 136 70Z M24 100C10 108 6 104 0 110 4 94 12 90 24 100Z" fill="#ff8a30" opacity=".85"/></g></g>'+
 '<circle cx="80" cy="84" r="26" fill="url(#wy6B)" stroke="#3a2010" stroke-width="2"/>'+
 '<path d="M64 74L74 78M96 74L86 78" stroke="#2a1608" stroke-width="3" stroke-linecap="round"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 84px"><circle cx="70" cy="84" r="3.5" fill="#fff"/><circle cx="90" cy="84" r="3.5" fill="#fff"/><circle cx="70" cy="84" r="1.4" fill="#000"/><circle cx="90" cy="84" r="1.4" fill="#000"/></g>'+
 '<path d="M68 98Q80 92 92 98" fill="none" stroke="#2a1608" stroke-width="2.4"/><path d="M72 104H88" stroke="#2a1608" stroke-width="1.4"/>';
H.amabie='<defs><radialGradient id="am6A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3aa8b0" stop-opacity=".3"/><stop offset="1" stop-color="#3aa8b0" stop-opacity="0"/></radialGradient><linearGradient id="am6B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d8c0"/><stop offset="1" stop-color="#6ab0a8"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#am6A)"/>'+
 '<g class="yd-sway" style="transform-origin:80px 150px"><path d="M30 80Q40 40 50 44 54 70 60 92 46 120 34 118Z M130 80Q120 40 110 44 106 70 100 92 114 120 126 118Z" fill="#1a1a28" opacity=".9"/>'+
 '<path d="M62 100C58 130 62 148 80 158 98 148 102 130 98 100Z" fill="url(#am6B)" stroke="#2a5058" stroke-width="2"/>'+
 '<g class="yd-t1"><path d="M70 150L60 164M80 154V166M90 150L100 164" stroke="#6ab0a8" stroke-width="3" stroke-linecap="round"/></g>'+
 '<path d="M64 100Q80 92 96 100 96 64 80 52 64 64 64 100Z" fill="#f0d8c0" stroke="#2a5058" stroke-width="2"/>'+
 '<path d="M72 78H88L80 88Z" fill="#e8a020" stroke="#7a4a08" stroke-width="1.4"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 68px"><circle cx="72" cy="68" r="3.4" fill="#fff"/><circle cx="88" cy="68" r="3.4" fill="#fff"/><circle cx="72" cy="68" r="1.4" fill="#000"/><circle cx="88" cy="68" r="1.4" fill="#000"/></g></g>';
H.aburasumashi='<defs><radialGradient id="ab6A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8a5a20" stop-opacity=".3"/><stop offset="1" stop-color="#8a5a20" stop-opacity="0"/></radialGradient><linearGradient id="ab6B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5028"/><stop offset="1" stop-color="#2a1e0c"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="74" fill="url(#ab6A)"/><path d="M0 150Q80 136 160 150V160H0Z" fill="#14100a"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 160px"><path d="M58 70C54 100 50 130 44 156H116C110 130 106 100 102 70Z" fill="#241a10" stroke="#000" stroke-width="2"/>'+
 '<path d="M20 62Q80 -6 140 62Q80 48 20 62Z" fill="url(#ab6B)" stroke="#1a1208" stroke-width="2"/>'+
 '<path d="M36 56Q80 20 124 56M50 50Q80 28 110 50" fill="none" stroke="#a88848" stroke-width="1.2" opacity=".5"/>'+
 '<ellipse cx="80" cy="76" rx="20" ry="14" fill="#0c0806"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 74px"><ellipse cx="70" cy="74" rx="4.5" ry="2.6" fill="#ff3020"/><ellipse cx="90" cy="74" rx="4.5" ry="2.6" fill="#ff3020"/></g>'+
 '<path d="M66 92L40 126M94 92L120 126" stroke="#241a10" stroke-width="5" stroke-linecap="round"/>'+
 '<ellipse cx="122" cy="132" rx="9" ry="5" fill="#d0a040" opacity=".8"/><ellipse cx="38" cy="132" rx="9" ry="5" fill="#d0a040" opacity=".5"/></g>';
H.yanari='<defs><radialGradient id="ya6A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a03020" stop-opacity=".3"/><stop offset="1" stop-color="#a03020" stop-opacity="0"/></radialGradient><linearGradient id="ya6B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c84030"/><stop offset="1" stop-color="#701810"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="86" r="72" fill="url(#ya6A)"/>'+
 '<path d="M8 150Q80 60 152 150Z" fill="#1c1410" stroke="#3a2a1a" stroke-width="2"/><path d="M30 130L130 130M44 110L116 110M58 92L102 92" stroke="#3a2a1a" stroke-width="1.4" opacity=".6"/>'+
 '<g class="yd-t1"><rect x="20" y="150" width="120" height="8" rx="2" fill="#5a4028"/></g>'+
 '<g class="yd-hop2" style="transform-origin:56px 110px"><circle cx="56" cy="98" r="12" fill="url(#ya6B)" stroke="#2a0a06" stroke-width="1.6"/><path d="M50 88L48 78M62 88L64 78" stroke="#f0e0c0" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="98" r="2" fill="#ffe060"/><circle cx="60" cy="98" r="2" fill="#ffe060"/><path d="M52 105Q56 108 60 105" fill="none" stroke="#2a0a06" stroke-width="1.4"/><path d="M48 110L40 124M64 110L72 124" stroke="#c84030" stroke-width="3" stroke-linecap="round"/></g>'+
 '<g class="yd-hop" style="transform-origin:104px 112px"><circle cx="104" cy="102" r="10" fill="url(#ya6B)" stroke="#2a0a06" stroke-width="1.6"/><path d="M99 94L97 85M109 94L111 85" stroke="#f0e0c0" stroke-width="2.6" stroke-linecap="round"/><circle cx="100" cy="102" r="1.8" fill="#ffe060"/><circle cx="108" cy="102" r="1.8" fill="#ffe060"/><path d="M100 108Q104 111 108 108" fill="none" stroke="#2a0a06" stroke-width="1.4"/><path d="M98 112L92 124M110 112L116 124" stroke="#c84030" stroke-width="3" stroke-linecap="round"/></g>';
H.nue='<defs><radialGradient id="nu7A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5a5a78" stop-opacity=".3"/><stop offset="1" stop-color="#5a5a78" stop-opacity="0"/></radialGradient><linearGradient id="nu7B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a7a60"/><stop offset="1" stop-color="#3a3024"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#nu7A)"/><path d="M0 128Q40 112 80 120 120 112 160 128V160H0Z" fill="#1a1a26"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 150px"><path d="M30 142C30 108 50 92 80 92 110 92 130 108 130 142Z" fill="url(#nu7B)" stroke="#1a1208" stroke-width="2"/>'+
 '<path d="M44 112H116M40 126H120" stroke="#1a1208" stroke-width="2" opacity=".5"/>'+
 '<path class="yd-tail" d="M128 130C150 128 156 108 142 96 152 104 146 120 132 124" fill="none" stroke="#5a8a50" stroke-width="5" stroke-linecap="round"/><circle cx="142" cy="95" r="4" fill="#5a8a50"/>'+
 '<ellipse cx="80" cy="66" rx="26" ry="28" fill="#b88858" stroke="#2a1a0a" stroke-width="2"/>'+
 '<path d="M56 54Q80 30 104 54Q80 46 56 54Z" fill="#6a4a28"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 66px"><ellipse cx="70" cy="66" rx="4.5" ry="3.2" fill="#f8f0c0"/><ellipse cx="90" cy="66" rx="4.5" ry="3.2" fill="#f8f0c0"/><circle cx="70" cy="66" r="1.5" fill="#000"/><circle cx="90" cy="66" r="1.5" fill="#000"/></g>'+
 '<ellipse cx="80" cy="82" rx="10" ry="7" fill="#d8a878"/><path d="M72 88Q80 96 88 88" fill="#6a1a1a" stroke="#2a1a0a" stroke-width="1.4"/></g>';
H.hakutaku='<defs><radialGradient id="hk7A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8e8f8" stop-opacity=".3"/><stop offset="1" stop-color="#e8e8f8" stop-opacity="0"/></radialGradient><linearGradient id="hk7B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4fa"/><stop offset="1" stop-color="#9a9ab4"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#hk7A)"/>'+
 '<g class="yd-sway" style="transform-origin:80px 150px"><path d="M26 150C24 112 46 96 80 96 114 96 136 112 134 150Z" fill="url(#hk7B)" stroke="#4a4a68" stroke-width="2"/>'+
 '<path d="M60 52L48 20 68 34M100 52L112 20 92 34" fill="url(#hk7B)" stroke="#4a4a68" stroke-width="2"/>'+
 '<ellipse cx="80" cy="68" rx="30" ry="34" fill="url(#hk7B)" stroke="#4a4a68" stroke-width="2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 56px"><ellipse cx="68" cy="58" rx="4" ry="2.6" fill="#1a1a30"/><ellipse cx="92" cy="58" rx="4" ry="2.6" fill="#1a1a30"/><ellipse cx="80" cy="44" rx="4.4" ry="3" fill="#c02040"/><circle cx="80" cy="44" r="1.4" fill="#000"/></g>'+
 '<g fill="#1a1a30"><circle cx="58" cy="72" r="3"/><circle cx="102" cy="72" r="3"/><circle cx="48" cy="112" r="3.4"/><circle cx="112" cy="112" r="3.4"/><circle cx="70" cy="124" r="3.4"/><circle cx="90" cy="124" r="3.4"/></g>'+
 '<path d="M72 84Q80 90 88 84" fill="none" stroke="#4a4a68" stroke-width="2"/></g>';
H.isonade='<defs><radialGradient id="is7A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2a6a98" stop-opacity=".3"/><stop offset="1" stop-color="#2a6a98" stop-opacity="0"/></radialGradient><linearGradient id="is7B" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a7a90"/><stop offset="1" stop-color="#1e3448"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#is7A)"/>'+
 '<g class="yd-rock" style="transform-origin:80px 100px"><path d="M10 96Q50 58 100 76 128 86 150 70 138 98 150 128 124 114 96 118 50 126 10 96Z" fill="url(#is7B)" stroke="#0c1a28" stroke-width="2"/>'+
 '<path d="M62 74L68 54 84 78" fill="#1e3448" stroke="#0c1a28" stroke-width="2"/>'+
 '<path d="M36 96Q44 90 52 96M44 106Q52 100 60 106" fill="none" stroke="#8aa8bc" stroke-width="1.4" opacity=".6"/>'+
 '<g class="yd-blink2" style="transform-origin:34px 96px"><circle cx="32" cy="96" r="3.4" fill="#f8f0c0"/><circle cx="32" cy="96" r="1.4" fill="#000"/></g>'+
 '<path d="M20 106Q30 112 40 108" fill="none" stroke="#0c1a28" stroke-width="2"/></g>'+
 '<g class="yd-rip"><path d="M4 134Q30 126 56 134T108 134T156 134" fill="none" stroke="#8ac8e8" stroke-width="2" opacity=".7"/></g><g class="yd-rip" style="--d:-1.6s"><path d="M10 146Q34 140 58 146T106 146T154 146" fill="none" stroke="#8ac8e8" stroke-width="1.6" opacity=".45"/></g>';
H.funayurei='<defs><radialGradient id="fy7A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8ab8d0" stop-opacity=".3"/><stop offset="1" stop-color="#8ab8d0" stop-opacity="0"/></radialGradient><linearGradient id="fy7B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcebf4" stop-opacity=".95"/><stop offset="1" stop-color="#6a98b0" stop-opacity=".1"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#fy7A)"/><rect x="0" y="130" width="160" height="30" fill="#0c1e2c"/>'+
 '<g class="yd-sway" style="transform-origin:80px 140px"><path d="M52 138C46 98 54 56 80 48 106 56 114 98 108 138Z" fill="url(#fy7B)"/>'+
 '<path d="M64 52C58 40 70 30 80 30 92 30 102 40 96 52Z" fill="#101c26"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 70px"><ellipse cx="70" cy="68" rx="4" ry="5" fill="#0a1218"/><ellipse cx="90" cy="68" rx="4" ry="5" fill="#0a1218"/></g>'+
 '<ellipse cx="80" cy="86" rx="5" ry="7" fill="#0a1218"/>'+
 '<path d="M60 96Q48 84 44 70M100 96Q112 84 116 70" stroke="#dcebf4" stroke-width="5" stroke-linecap="round" fill="none" opacity=".85"/>'+
 '<g class="yd-t2"><ellipse cx="42" cy="66" rx="10" ry="6" fill="#7a5a30" stroke="#2a1a08" stroke-width="1.6"/><path d="M30 62L16 52" stroke="#7a5a30" stroke-width="4" stroke-linecap="round"/></g></g>'+
 '<g class="yd-rip"><path d="M4 140Q30 132 56 140T108 140T156 140" fill="none" stroke="#8ac8e8" stroke-width="2" opacity=".6"/></g>';
H.ashiarai='<defs><radialGradient id="as7A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9a7a3a" stop-opacity=".3"/><stop offset="1" stop-color="#9a7a3a" stop-opacity="0"/></radialGradient><linearGradient id="as7B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c89868"/><stop offset="1" stop-color="#6a4a28"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#as7A)"/>'+
 '<rect x="0" y="0" width="160" height="22" fill="#1c140c"/><path d="M0 22H160" stroke="#3a2a18" stroke-width="2"/><path d="M0 150H160V160H0Z" fill="#241a10"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 22px"><path d="M56 22C54 60 52 90 50 110 46 130 62 142 80 142 100 142 114 130 108 110 106 90 104 60 104 22Z" fill="url(#as7B)" stroke="#2a1a08" stroke-width="2"/>'+
 '<g fill="#e8d0a8" stroke="#2a1a08" stroke-width="1.4"><ellipse cx="58" cy="136" rx="7" ry="9"/><ellipse cx="72" cy="140" rx="6.5" ry="9"/><ellipse cx="86" cy="141" rx="6.5" ry="9"/><ellipse cx="99" cy="138" rx="6.5" ry="9"/><ellipse cx="108" cy="128" rx="5" ry="7"/></g>'+
 '<path d="M62 100Q80 108 96 98" fill="none" stroke="#4a2a10" stroke-width="2" opacity=".5"/>'+
 '<g class="yd-drip"><path d="M70 146Q68 152 70 156" stroke="#5a4a38" stroke-width="3" stroke-linecap="round" fill="none"/></g></g>';
H.honeonna='<defs><radialGradient id="ho7A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#40c8a0" stop-opacity=".32"/><stop offset="1" stop-color="#40c8a0" stop-opacity="0"/></radialGradient><linearGradient id="ho7B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4ee"/><stop offset="1" stop-color="#8a8a80"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="76" fill="url(#ho7A)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 160px"><path d="M44 160C48 124 54 104 80 100 106 104 112 124 116 160Z" fill="#242438" stroke="#0a0a14" stroke-width="2"/>'+
 '<path d="M62 100Q80 108 98 100M66 114Q80 120 94 114M70 128Q80 132 90 128" fill="none" stroke="url(#ho7B)" stroke-width="3"/>'+
 '<ellipse cx="80" cy="52" rx="22" ry="26" fill="url(#ho7B)" stroke="#3a3a38" stroke-width="2"/>'+
 '<path d="M56 48C56 20 104 20 104 48 96 34 64 34 56 48Z" fill="#0a0a14"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 54px"><ellipse cx="71" cy="54" rx="5" ry="6" fill="#0a0a14"/><ellipse cx="89" cy="54" rx="5" ry="6" fill="#0a0a14"/><circle cx="71" cy="54" r="1.6" fill="#40e8b8"/><circle cx="89" cy="54" r="1.6" fill="#40e8b8"/></g>'+
 '<path d="M76 66L80 62 84 66Z" fill="#0a0a14"/><path d="M70 72H90M72 72V77M78 72V78M84 72V78M90 72V77" stroke="#3a3a38" stroke-width="1.6"/>'+
 '<path d="M110 104L130 92" stroke="url(#ho7B)" stroke-width="5" stroke-linecap="round"/>'+
 '<g class="yd-flash"><path d="M130 76Q120 86 122 92H138Q140 86 130 76Z" fill="#40e8b8"/></g><path d="M124 92H136V104H124Z" fill="#4a3a28" stroke="#1a1208" stroke-width="1.4"/></g>';
H.raiju='<defs><radialGradient id="ra7A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8e060" stop-opacity=".3"/><stop offset="1" stop-color="#e8e060" stop-opacity="0"/></radialGradient><linearGradient id="ra7B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a7a98"/><stop offset="1" stop-color="#2a2a3c"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="76" fill="url(#ra7A)"/>'+
 '<g class="yd-flash"><path d="M104 0L84 38 98 38 76 78 92 78 70 120" fill="none" stroke="#f8f090" stroke-width="3.4" stroke-linejoin="round"/></g>'+
 '<g class="yd-hop" style="transform-origin:80px 150px"><path d="M30 150C26 118 44 96 76 96 108 96 128 112 130 150Z" fill="url(#ra7B)" stroke="#12121e" stroke-width="2"/>'+
 '<path d="M56 100L50 76 70 90M100 100L108 76 88 90" fill="url(#ra7B)" stroke="#12121e" stroke-width="2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 112px"><ellipse cx="66" cy="114" rx="4.4" ry="3.2" fill="#f8f060"/><ellipse cx="94" cy="114" rx="4.4" ry="3.2" fill="#f8f060"/><circle cx="66" cy="114" r="1.4" fill="#000"/><circle cx="94" cy="114" r="1.4" fill="#000"/></g>'+
 '<path d="M72 126Q80 132 88 126" fill="none" stroke="#12121e" stroke-width="2"/>'+
 '<path d="M126 140C150 140 154 116 140 108" fill="none" stroke="#5a5a78" stroke-width="6" stroke-linecap="round"/>'+
 '<g class="yd-flash"><path d="M44 130L38 142 46 142 40 154" fill="none" stroke="#f8f090" stroke-width="2.4"/></g></g>';
H.betobeto='<defs><radialGradient id="bt7A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7a6aa8" stop-opacity=".28"/><stop offset="1" stop-color="#7a6aa8" stop-opacity="0"/></radialGradient><linearGradient id="bt7B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a58" stop-opacity=".0"/><stop offset="1" stop-color="#9a9ac0" stop-opacity=".5"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="76" fill="url(#bt7A)"/>'+
 '<path d="M0 118H160V160H0Z" fill="#14121e"/><path d="M0 118H160" stroke="#3a3650" stroke-width="2"/>'+
 '<g class="yd-sway" style="transform-origin:80px 118px"><path d="M60 118C58 70 64 36 80 30 96 36 102 70 100 118Z" fill="url(#bt7B)" stroke="#8a8ab0" stroke-width="1.4" stroke-dasharray="4 4" opacity=".8"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 66px"><ellipse cx="72" cy="66" rx="2.4" ry="3.4" fill="#d8d8f8" opacity=".8"/><ellipse cx="88" cy="66" rx="2.4" ry="3.4" fill="#d8d8f8" opacity=".8"/></g></g>'+
 '<g class="yd-t1"><ellipse cx="50" cy="132" rx="8" ry="4" fill="#4a3a60" stroke="#1a1228" stroke-width="1.4"/><path d="M50 136Q50 142 52 146" stroke="#6a5a88" stroke-width="2" fill="none"/></g>'+
 '<g class="yd-t2"><ellipse cx="82" cy="140" rx="8" ry="4" fill="#4a3a60" stroke="#1a1228" stroke-width="1.4"/><path d="M82 144Q82 150 84 154" stroke="#6a5a88" stroke-width="2" fill="none"/></g>'+
 '<g class="yd-t3"><ellipse cx="114" cy="132" rx="8" ry="4" fill="#4a3a60" stroke="#1a1228" stroke-width="1.4"/><path d="M114 136Q114 142 116 146" stroke="#6a5a88" stroke-width="2" fill="none"/></g>';
H.yamawaro='<defs><radialGradient id="yw8A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5a9a58" stop-opacity=".3"/><stop offset="1" stop-color="#5a9a58" stop-opacity="0"/></radialGradient><linearGradient id="yw8B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b08860"/><stop offset="1" stop-color="#6a4a2c"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#yw8A)"/><path d="M0 130Q50 100 90 120 130 100 160 118V160H0Z" fill="#1a2a18"/>'+
 '<g class="yd-hop" style="transform-origin:80px 148px"><path d="M60 148L66 110M66 110Q54 108 56 90 58 70 80 66 102 70 104 90 106 108 94 110L98 120" fill="url(#yw8B)" stroke="#2a1a0a" stroke-width="2"/>'+
 '<ellipse cx="80" cy="64" rx="26" ry="24" fill="url(#yw8B)" stroke="#2a1a0a" stroke-width="2"/>'+
 '<path d="M54 54Q80 30 106 54Q80 46 54 54Z" fill="#2a1a0a"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 62px"><ellipse cx="80" cy="62" rx="9" ry="7" fill="#f8f0d0"/><circle cx="80" cy="62" r="4" fill="#a02818"/><circle cx="80" cy="62" r="1.6" fill="#000"/></g>'+
 '<path d="M68 78Q80 86 92 78" fill="#5a1a1a" stroke="#2a1a0a" stroke-width="1.6"/>'+
 '<path d="M56 96Q40 100 34 116M104 96Q120 100 126 112" fill="none" stroke="#b08860" stroke-width="4" stroke-linecap="round"/></g>';
H.tsurube='<defs><radialGradient id="ts8A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#6a6aa0" stop-opacity=".28"/><stop offset="1" stop-color="#6a6aa0" stop-opacity="0"/></radialGradient><linearGradient id="ts8B" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6a40"/><stop offset="1" stop-color="#4a3418"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#ts8A)"/>'+
 '<path d="M0 0H160V14Q100 30 60 18 30 12 0 22Z" fill="#14201a"/><path d="M0 12Q60 4 100 24" stroke="#3a2a18" stroke-width="5" fill="none"/>'+
 '<g class="yd-sway" style="transform-origin:80px 22px"><path d="M80 22V62" stroke="#6a5a38" stroke-width="3"/>'+
 '<path d="M52 62H108L100 128Q80 136 60 128Z" fill="url(#ts8B)" stroke="#1a1208" stroke-width="2"/>'+
 '<path d="M52 76H108M55 96H105M58 114H102" stroke="#2a1a08" stroke-width="2" opacity=".6"/><ellipse cx="80" cy="62" rx="28" ry="6" fill="#0c0806"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 90px"><ellipse cx="70" cy="92" rx="5" ry="4" fill="#f8f0c0"/><ellipse cx="90" cy="92" rx="5" ry="4" fill="#f8f0c0"/><circle cx="70" cy="92" r="1.8" fill="#000"/><circle cx="90" cy="92" r="1.8" fill="#000"/></g>'+
 '<path d="M68 108Q80 118 92 108" fill="#5a1a1a" stroke="#1a1208" stroke-width="1.6"/>'+
 '<g class="yd-drip"><path d="M80 134Q78 142 80 148" stroke="#8ac8e8" stroke-width="3" stroke-linecap="round" fill="none"/></g></g>';
H.biwa='<defs><radialGradient id="bw8A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c8a050" stop-opacity=".28"/><stop offset="1" stop-color="#c8a050" stop-opacity="0"/></radialGradient><linearGradient id="bw8B" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a5a30"/><stop offset="1" stop-color="#3a1e0e"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#bw8A)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 150px"><path d="M80 148C48 148 40 116 52 92 58 80 66 76 72 64L72 20 88 20 88 64C94 76 102 80 108 92 120 116 112 148 80 148Z" fill="url(#bw8B)" stroke="#1a0c04" stroke-width="2"/>'+
 '<rect x="70" y="10" width="20" height="14" rx="3" fill="#2a1408" stroke="#1a0c04" stroke-width="1.6"/><path d="M76 24V92M80 24V92M84 24V92" stroke="#e8d8a8" stroke-width="1.2"/>'+
 '<path d="M62 96Q80 90 98 96" fill="none" stroke="#e8c880" stroke-width="2" opacity=".6"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 112px"><ellipse cx="68" cy="112" rx="5" ry="4" fill="#f8f0c0"/><ellipse cx="92" cy="112" rx="5" ry="4" fill="#f8f0c0"/><circle cx="68" cy="112" r="1.8" fill="#000"/><circle cx="92" cy="112" r="1.8" fill="#000"/></g>'+
 '<path d="M70 128Q80 136 90 128" fill="none" stroke="#1a0c04" stroke-width="2.4"/>'+
 '<path d="M52 108Q36 100 32 84M108 108Q124 100 128 84" fill="none" stroke="#9a5a30" stroke-width="4" stroke-linecap="round"/></g>'+
 '<g class="yd-smoke"><path d="M124 70Q130 60 124 50M136 76Q144 64 138 54" stroke="#e8c880" stroke-width="2" fill="none" opacity=".5"/></g>';
H.konaki='<defs><radialGradient id="kn8A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8aa0c0" stop-opacity=".28"/><stop offset="1" stop-color="#8aa0c0" stop-opacity="0"/></radialGradient><linearGradient id="kn8B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8d8c8"/><stop offset="1" stop-color="#8a7a68"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#kn8A)"/>'+
 '<g class="yd-rock" style="transform-origin:80px 150px"><path d="M36 150C34 112 52 96 80 96 108 96 126 112 124 150Z" fill="#6a5a8a" stroke="#1a1228" stroke-width="2"/>'+
 '<path d="M50 110H110M48 124H112" stroke="#9a8aba" stroke-width="2" opacity=".5"/>'+
 '<ellipse cx="80" cy="64" rx="30" ry="32" fill="url(#kn8B)" stroke="#3a2a1a" stroke-width="2"/>'+
 '<path d="M54 52Q52 36 68 32M106 52Q108 36 92 32" fill="none" stroke="#e8e8f0" stroke-width="3" stroke-linecap="round"/>'+
 '<path d="M62 56Q68 52 74 56M86 56Q92 52 98 56" fill="none" stroke="#3a2a1a" stroke-width="2.4" stroke-linecap="round"/>'+
 '<ellipse cx="80" cy="80" rx="10" ry="12" fill="#2a0e0e"/><ellipse cx="80" cy="86" rx="5" ry="5" fill="#8a2a2a"/>'+
 '<path class="yd-tear" d="M62 62Q60 72 62 80" fill="none" stroke="#9ac8f0" stroke-width="2.4" stroke-linecap="round"/><path class="yd-tear" d="M98 62Q100 72 98 80" fill="none" stroke="#9ac8f0" stroke-width="2.4" stroke-linecap="round" style="animation-delay:-1s"/>'+
 '<path d="M48 120Q36 104 44 88M112 120Q124 104 116 88" fill="none" stroke="#d8c0a0" stroke-width="5" stroke-linecap="round"/></g>';
H.ippon='<defs><radialGradient id="ip8A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8f0ff" stop-opacity=".3"/><stop offset="1" stop-color="#e8f0ff" stop-opacity="0"/></radialGradient><linearGradient id="ip8B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5a8a"/><stop offset="1" stop-color="#2a2038"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="76" fill="url(#ip8A)"/><g class="yd-snow"><circle cx="20" cy="30" r="2" fill="#fff"/><circle cx="130" cy="20" r="2" fill="#fff"/><circle cx="144" cy="80" r="2" fill="#fff"/><circle cx="14" cy="100" r="2" fill="#fff"/><circle cx="100" cy="50" r="1.6" fill="#fff"/></g>'+
 '<path d="M0 144Q50 128 100 140 140 134 160 142V160H0Z" fill="#c8d4e8"/>'+
 '<g class="yd-sway" style="transform-origin:80px 146px"><path d="M64 146C62 120 58 96 56 76 54 50 66 34 80 34 94 34 106 50 104 76 102 96 100 120 100 146Z" fill="url(#ip8B)" stroke="#12101c" stroke-width="2"/>'+
 '<path d="M62 40L56 20 72 32M98 40L104 20 88 32" fill="#e8e8f0" stroke="#12101c" stroke-width="1.6"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 58px"><ellipse cx="80" cy="58" rx="12" ry="9" fill="#f8f4d0"/><circle cx="80" cy="58" r="5.4" fill="#c02820"/><circle cx="80" cy="58" r="2" fill="#000"/></g>'+
 '<path d="M64 80Q80 92 96 80" fill="#3a0e0e" stroke="#12101c" stroke-width="2"/><path d="M68 80L72 86 76 80 80 86 84 80 88 86 92 80" stroke="#f8f0d0" stroke-width="1.6" fill="none"/>'+
 '<path d="M104 104L126 86" stroke="#4a3a28" stroke-width="5" stroke-linecap="round"/><polygon points="127.1,63.1 148.5,81.1 136.9,94.9 115.5,76.9" fill="#8a8a98" stroke="#12101c" stroke-width="2" stroke-linejoin="round"/></g>';
H.sazaeoni='<defs><radialGradient id="sz8A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3a98a0" stop-opacity=".3"/><stop offset="1" stop-color="#3a98a0" stop-opacity="0"/></radialGradient><linearGradient id="sz8B" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8a878"/><stop offset="1" stop-color="#5a4020"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#sz8A)"/>'+
 '<g class="yd-sway2" style="transform-origin:80px 154px"><path d="M30 150C30 100 54 56 92 44 122 36 140 62 136 90 134 116 118 150 80 152Z" fill="url(#sz8B)" stroke="#2a1a08" stroke-width="2"/>'+
 '<path d="M92 44C74 56 62 82 60 120M108 40C92 62 84 90 86 130M126 52C112 74 106 100 108 138" fill="none" stroke="#3a2810" stroke-width="2" opacity=".6"/>'+
 '<path d="M92 44Q80 34 92 24 100 36 92 44Z M118 42Q114 30 126 28 126 38 118 42Z" fill="#c8a878" stroke="#2a1a08" stroke-width="1.6"/>'+
 '<path d="M38 140C34 118 40 96 54 86 62 100 62 124 56 144Z" fill="#e8d0c0" stroke="#4a2a18" stroke-width="2"/>'+
 '<g class="yd-blink2" style="transform-origin:48px 106px"><ellipse cx="50" cy="106" rx="4" ry="3.4" fill="#fff"/><circle cx="50" cy="106" r="1.8" fill="#a02020"/></g>'+
 '<path d="M44 124Q52 130 58 122" fill="#5a1a1a" stroke="#4a2a18" stroke-width="1.4"/>'+
 '<path d="M46 86Q50 70 62 70" fill="none" stroke="#2a1a28" stroke-width="5" stroke-linecap="round"/></g>'+
 '<g class="yd-rip"><path d="M4 150Q30 142 56 150T108 150T156 150" fill="none" stroke="#8ae0e8" stroke-width="2" opacity=".6"/></g>';
H.kamikiri='<defs><radialGradient id="km8A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a0a0c0" stop-opacity=".28"/><stop offset="1" stop-color="#a0a0c0" stop-opacity="0"/></radialGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#km8A)"/>'+
 '<g class="yd-sway" style="transform-origin:80px 150px"><path d="M60 150C58 116 62 76 80 62 98 76 102 116 100 150Z" fill="#14142a" opacity=".35" stroke="#8a8ab0" stroke-dasharray="3 4" stroke-width="1.4"/>'+
 '<path d="M64 62C52 40 70 18 80 18 90 18 108 40 96 62 92 50 68 50 64 62Z" fill="#0a0a14" stroke="#3a3a58" stroke-width="2"/>'+
 '<path d="M96 40Q108 52 106 76M92 36Q114 48 112 84" stroke="#0a0a14" stroke-width="4" stroke-linecap="round" fill="none"/></g>'+
 '<g class="yd-snip1" style="transform-origin:92px 108px"><path d="M92 108L128 76" stroke="#d8d8e8" stroke-width="4" stroke-linecap="round"/><circle cx="88" cy="114" r="6" fill="none" stroke="#d8d8e8" stroke-width="3"/></g>'+
 '<g class="yd-snip2" style="transform-origin:92px 108px"><path d="M92 108L134 96" stroke="#d8d8e8" stroke-width="4" stroke-linecap="round"/><circle cx="86" cy="116" r="6" fill="none" stroke="#d8d8e8" stroke-width="3"/></g>'+
 '<g class="yd-hair"><path d="M126 120Q134 130 128 142M118 126Q122 138 114 148" stroke="#0a0a14" stroke-width="3" stroke-linecap="round" fill="none"/></g>';
H.shoukera='<defs><radialGradient id="sk8A" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8a9ab8" stop-opacity=".28"/><stop offset="1" stop-color="#8a9ab8" stop-opacity="0"/></radialGradient><linearGradient id="sk8B" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0dcd4"/><stop offset="1" stop-color="#8a8680"/></linearGradient></defs>'+
 '<circle class="yd-pulse" cx="80" cy="84" r="74" fill="url(#sk8A)"/>'+
 '<rect x="20" y="40" width="120" height="100" fill="#0e0c14" stroke="#4a3a28" stroke-width="5"/><path d="M80 40V140M20 90H140" stroke="#4a3a28" stroke-width="3"/>'+
 '<path d="M0 40L80 0 160 40" fill="#2a2018" stroke="#1a1208" stroke-width="2"/>'+
 '<g class="yd-head" style="transform-origin:80px 30px"><path d="M50 34C46 54 56 78 80 82 104 78 114 54 110 34Q80 24 50 34Z" fill="url(#sk8B)" stroke="#3a3228" stroke-width="2"/>'+
 '<g class="yd-blink2" style="transform-origin:80px 54px"><ellipse cx="68" cy="54" rx="8" ry="10" fill="#fff"/><ellipse cx="92" cy="54" rx="8" ry="10" fill="#fff"/><circle class="yd-look" cx="68" cy="56" r="4.4" fill="#2a1a0a"/><circle class="yd-look" cx="92" cy="56" r="4.4" fill="#2a1a0a"/></g>'+
 '<path d="M70 70Q80 76 90 70" fill="none" stroke="#3a3228" stroke-width="2"/>'+
 '<path d="M54 36Q80 24 106 36" fill="none" stroke="#6a6258" stroke-width="2"/></g>'+
 '<path d="M30 140H130" stroke="#2a2018" stroke-width="2"/>';
 window.YK_HD=H;
})();
