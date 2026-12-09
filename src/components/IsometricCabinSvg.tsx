import React from "react";

const RAIN_STREAKS = [
  { left: "14%", top: "-6%", delay: "0s", duration: "1.35s" },
  { left: "30%", top: "4%", delay: "-0.5s", duration: "1.55s" },
  { left: "48%", top: "-4%", delay: "-0.9s", duration: "1.4s" },
  { left: "66%", top: "8%", delay: "-0.25s", duration: "1.6s" },
  { left: "80%", top: "-2%", delay: "-1.1s", duration: "1.45s" },
  { left: "24%", top: "24%", delay: "-0.75s", duration: "1.5s" },
] as const;

/**
 * Memoized 2.5D isometric rainy-night cedar cabin background.
 * Full-bleed walls and honey-oak floor (zero dark corner voids),
 * static pixel-art SVG so Realtime Presence updates never repaint the room.
 */
export const IsometricCabinSvg = React.memo(function IsometricCabinSvg() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pixel-art-svg absolute inset-0 h-full w-full"
      >
        <defs>
          {/* Multi-layered fireplace glow */}
          <radialGradient id="hearthGlowOuter" cx="25%" cy="56%" r="44%">
            <stop offset="0%" stopColor="rgba(255, 140, 66, 0.30)" />
            <stop offset="42%" stopColor="rgba(255, 166, 77, 0.16)" />
            <stop offset="100%" stopColor="rgba(255, 166, 77, 0)" />
          </radialGradient>

          <radialGradient id="hearthGlowCore" cx="24%" cy="58%" r="16%">
            <stop offset="0%" stopColor="rgba(255, 209, 102, 0.36)" />
            <stop offset="65%" stopColor="rgba(255, 140, 66, 0.14)" />
            <stop offset="100%" stopColor="rgba(255, 140, 66, 0)" />
          </radialGradient>

          {/* Desk lamp warm pool */}
          <radialGradient id="lampGlowPool" cx="76%" cy="66%" r="28%">
            <stop offset="0%" stopColor="rgba(255, 209, 102, 0.30)" />
            <stop offset="50%" stopColor="rgba(255, 166, 77, 0.14)" />
            <stop offset="100%" stopColor="rgba(255, 166, 77, 0)" />
          </radialGradient>

          {/* Subtle warm room vignette */}
          <radialGradient id="cabinVignette" cx="50%" cy="50%" r="68%">
            <stop offset="62%" stopColor="rgba(20, 11, 7, 0)" />
            <stop offset="100%" stopColor="rgba(20, 11, 7, 0.36)" />
          </radialGradient>
        </defs>

        {/* Warm dark cedar base behind full-bleed walls */}
        <rect x="0" y="0" width="640" height="360" fill="#4a2b1a" />

        {/* ================================================================ */}
        {/* 1. FULL-BLEED CEDAR WALLS & EXTENDED HONEY-OAK FLOOR             */}
        {/* ================================================================ */}
        {/* Left Cedar Wall — fills all the way to top-left (y=0) */}
        <polygon points="0,0 320,0 320,196 0,294" fill="#6b412a" />
        <polygon points="0,68 320,-30 320,0 0,98" fill="#5e3722" />
        <polygon points="0,128 320,30 320,60 0,158" fill="#75482f" />
        <polygon points="0,188 320,90 320,120 0,218" fill="#643c26" />
        {/* Left Cedar Plank Seams */}
        <line x1="0" y1="38" x2="124" y2="0" stroke="#4a2b1a" strokeWidth="2" />
        <line x1="0" y1="68" x2="222" y2="0" stroke="#4a2b1a" strokeWidth="2" />
        <line x1="0" y1="98" x2="320" y2="0" stroke="#4a2b1a" strokeWidth="2" />
        <line x1="0" y1="128" x2="320" y2="30" stroke="#4a2b1a" strokeWidth="2" />
        <line x1="0" y1="158" x2="320" y2="60" stroke="#4a2b1a" strokeWidth="2" />
        <line x1="0" y1="188" x2="320" y2="90" stroke="#4a2b1a" strokeWidth="2" />
        <line x1="0" y1="218" x2="320" y2="120" stroke="#4a2b1a" strokeWidth="2" />
        <line x1="0" y1="248" x2="320" y2="150" stroke="#4a2b1a" strokeWidth="2" />
        {/* Subtle cedar wood grain knots */}
        <rect x="64" y="108" width="12" height="2" fill="#573420" />
        <rect x="206" y="64" width="14" height="2" fill="#573420" />
        <rect x="266" y="46" width="10" height="2" fill="#825337" />
        {/* Left Wainscoting & Baseboard */}
        <polygon points="0,262 320,164 320,196 0,294" fill="#492a1a" />
        <line x1="0" y1="262" x2="320" y2="164" stroke="#8c583a" strokeWidth="3" />
        <line x1="0" y1="265" x2="320" y2="167" stroke="#2c1910" strokeWidth="2" />

        {/* Right Cedar Wall — fills all the way to top-right (y=0) */}
        <polygon points="320,0 640,0 640,294 320,196" fill="#7a4c32" />
        <polygon points="320,-30 640,68 640,98 320,0" fill="#6d422a" />
        <polygon points="320,30 640,128 640,158 320,60" fill="#845338" />
        <polygon points="320,90 640,188 640,218 320,120" fill="#70442c" />
        {/* Right Cedar Plank Seams */}
        <line x1="516" y1="0" x2="640" y2="38" stroke="#53311f" strokeWidth="2" />
        <line x1="418" y1="0" x2="640" y2="68" stroke="#53311f" strokeWidth="2" />
        <line x1="320" y1="0" x2="640" y2="98" stroke="#53311f" strokeWidth="2" />
        <line x1="320" y1="30" x2="640" y2="128" stroke="#53311f" strokeWidth="2" />
        <line x1="320" y1="60" x2="640" y2="158" stroke="#53311f" strokeWidth="2" />
        <line x1="320" y1="90" x2="640" y2="188" stroke="#53311f" strokeWidth="2" />
        <line x1="320" y1="120" x2="640" y2="218" stroke="#53311f" strokeWidth="2" />
        <line x1="320" y1="150" x2="640" y2="248" stroke="#53311f" strokeWidth="2" />
        <rect x="348" y="54" width="12" height="2" fill="#633a24" />
        <rect x="568" y="132" width="14" height="2" fill="#633a24" />
        {/* Right Wainscoting & Baseboard */}
        <polygon points="320,164 640,262 640,294 320,196" fill="#533220" />
        <line x1="320" y1="164" x2="640" y2="262" stroke="#966141" strokeWidth="3" />
        <line x1="320" y1="167" x2="640" y2="265" stroke="#2c1910" strokeWidth="2" />

        {/* Upper Angled Ceiling Rafters & Center Corner Pillar */}
        <polygon points="0,34 112,0 160,0 0,49" fill="#3b261c" />
        <polygon points="480,0 528,0 640,34 640,49" fill="#4b3022" />
        <rect x="313" y="0" width="14" height="198" fill="#3b261c" />
        <rect x="317" y="0" width="3" height="196" fill="#5c3b2a" />
        {/* Corner AO shadows beside pillar */}
        <polygon points="304,0 313,0 313,198 304,201" fill="rgba(26, 14, 9, 0.28)" />
        <polygon points="327,0 336,0 336,201 327,198" fill="rgba(26, 14, 9, 0.2)" />

        {/* Extended Honey-Oak Isometric Floor — reaches all bottom edges cleanly */}
        <polygon points="0,294 320,196 640,294 640,360 0,360" fill="#ac7143" />
        {/* Alternating honey-oak floor plank bands */}
        <polygon points="0,294 320,196 372,212 0,326" fill="#9c6337" />
        <polygon points="104,360 424,228 476,244 208,360" fill="#9e6539" />
        <polygon points="312,360 528,260 580,276 416,360" fill="#975f34" />
        <polygon points="520,360 632,292 640,294 640,360" fill="#9c6337" />
        {/* Isometric Floor Plank Seam Lines extending edge-to-edge */}
        <line x1="372" y1="212" x2="0" y2="326" stroke="#754725" strokeWidth="2" />
        <line x1="424" y1="228" x2="104" y2="360" stroke="#754725" strokeWidth="2" />
        <line x1="476" y1="244" x2="208" y2="360" stroke="#754725" strokeWidth="2" />
        <line x1="528" y1="260" x2="312" y2="360" stroke="#754725" strokeWidth="2" />
        <line x1="580" y1="276" x2="416" y2="360" stroke="#754725" strokeWidth="2" />
        <line x1="632" y1="292" x2="520" y2="360" stroke="#754725" strokeWidth="2" />
        {/* Staggered Floor Plank End Joints */}
        <line x1="228" y1="244" x2="278" y2="259" stroke="#754725" strokeWidth="1.5" />
        <line x1="392" y1="278" x2="442" y2="293" stroke="#754725" strokeWidth="1.5" />
        <line x1="146" y1="308" x2="196" y2="323" stroke="#754725" strokeWidth="1.5" />
        <line x1="522" y1="316" x2="572" y2="331" stroke="#754725" strokeWidth="1.5" />
        {/* Baseboard-to-Floor Seam Shadow */}
        <polyline
          points="0,294 320,196 640,294"
          fill="none"
          stroke="#3b261c"
          strokeWidth="4"
        />

        {/* ================================================================ */}
        {/* 2. LEFT WALL: PAINTING, STONE HEARTH, FIREWOOD, OAK BOOKSHELF    */}
        {/* ================================================================ */}
        {/* Framed Mountain Sunset Painting + Cast Shadow */}
        <g>
          <polygon points="108,96 178,75 178,124 108,145" fill="rgba(26, 14, 9, 0.35)" />
          <polygon points="102,92 174,70 174,120 102,142" fill="#3b261c" />
          <polygon points="105,95 171,75 171,117 105,137" fill="#8c583a" />
          <polygon points="109,98 167,80 167,114 109,132" fill="#ff8c42" />
          <polygon points="109,98 167,80 167,96 109,114" fill="#ffd166" />
          <rect x="148" y="90" width="6" height="6" fill="#fff3b0" />
          <polygon points="109,116 130,100 146,108 167,94 167,114 109,132" fill="#3b5249" />
          <polygon points="109,125 167,107 167,114 109,132" fill="#23362f" />
        </g>

        {/* Stone Hearth / Fireplace with Cobblestone Texture & Cast Floor Shadow */}
        <g>
          <polygon points="116,268 224,235 238,244 130,277" fill="rgba(30, 16, 10, 0.35)" />
          <polygon points="98,146 178,121 196,128 116,153" fill="#7c736b" />
          <polygon points="98,146 116,153 116,254 98,246" fill="#524b45" />
          <polygon points="116,153 196,128 196,230 116,254" fill="#6c635c" />
          {/* Layered cobblestone bricks */}
          <polygon points="120,159 148,150 148,162 120,171" fill="#887f76" />
          <polygon points="152,149 190,137 190,149 152,161" fill="#797068" />
          <polygon points="120,175 158,163 158,176 120,188" fill="#5e5650" />
          <polygon points="162,162 192,153 192,165 162,174" fill="#857c73" />
          <polygon points="119,204 128,201 128,218 119,221" fill="#827970" />
          <polygon points="119,224 128,221 128,241 119,244" fill="#5b534d" />
          <polygon points="184,183 194,180 194,198 184,201" fill="#827970" />
          <polygon points="184,204 194,201 194,224 184,227" fill="#5b534d" />

          {/* Oak Mantle + Candle & Tiny Pot */}
          <polygon points="92,184 198,151 206,157 100,190" fill="#966141" stroke="#3b261c" strokeWidth="1.5" />
          <polygon points="100,190 206,157 206,166 100,199" fill="#4f2f1e" />
          <rect x="122" y="168" width="5" height="9" fill="#faf3e6" />
          <rect x="123" y="164" width="3" height="4" fill="#ffd166" />
          <rect x="176" y="150" width="8" height="7" fill="#c84b31" />
          <rect x="175" y="144" width="10" height="6" fill="#4e8b57" />

          {/* Stone Hearth Base Platform */}
          <polygon points="96,251 198,219 220,228 118,260" fill="#887f76" stroke="#3b261c" strokeWidth="1.5" />
          <polygon points="118,260 220,228 220,239 118,271" fill="#4e4741" />

          {/* Firebox Dark Recess & Glowing Pixel Fire */}
          <polygon points="128,200 184,183 184,231 128,248" fill="#1b0e0a" />
          <polygon points="133,233 179,219 179,231 133,245" fill="#8c2d19" />
          <polygon points="138,233 174,222 174,230 138,241" fill="#ff8c42" />
          <polygon points="136,235 170,224 172,229 138,240" fill="#4a2b1a" />
          <rect x="141" y="212" width="8" height="19" fill="#ff8c42" />
          <rect x="146" y="203" width="11" height="26" fill="#ff8c42" />
          <rect x="157" y="208" width="10" height="20" fill="#ff8c42" />
          <rect x="162" y="200" width="7" height="23" fill="#ffd166" />
          <rect x="149" y="208" width="9" height="20" fill="#ffd166" />
          <rect x="152" y="217" width="6" height="11" fill="#fff3b0" />
          <rect x="163" y="212" width="4" height="10" fill="#fff3b0" />
          <rect x="148" y="196" width="4" height="5" fill="#ffd166" />
        </g>

        {/* Stacked Firewood Logs beside Hearth */}
        <g>
          <polygon points="50,256 92,243 106,251 64,264" fill="rgba(26, 14, 9, 0.35)" />
          <polygon points="52,251 90,239 102,246 64,258" fill="#6b4226" />
          <polygon points="56,243 94,231 102,237 64,249" fill="#845433" />
          <rect x="58" y="251" width="8" height="7" fill="#cfa072" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="68" y="248" width="8" height="7" fill="#cfa072" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="63" y="241" width="8" height="7" fill="#deb284" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="73" y="238" width="8" height="7" fill="#cfa072" stroke="#3b261c" strokeWidth="1.5" />
        </g>

        {/* Isometric Oak Bookshelf + Trailing Ivy + Cast Shadow */}
        <g>
          <polygon points="222,212 308,185 322,194 236,221" fill="rgba(26, 14, 9, 0.32)" />
          <polygon points="216,112 296,87 310,94 230,119" fill="#966141" stroke="#3b261c" strokeWidth="1.5" />
          <polygon points="216,112 230,119 230,212 216,204" fill="#593623" />
          <polygon points="230,119 310,94 310,188 230,212" fill="#3f2316" />
          <line x1="230" y1="148" x2="310" y2="123" stroke="#8c583a" strokeWidth="4" />
          <line x1="230" y1="178" x2="310" y2="153" stroke="#8c583a" strokeWidth="4" />
          <rect x="234" y="95" width="12" height="10" fill="#c84b31" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="232" y="88" width="16" height="8" fill="#4e8b57" />
          <rect x="236" y="85" width="8" height="5" fill="#6eb378" />
          <rect x="230" y="96" width="4" height="12" fill="#4e8b57" />
          <polygon points="236,126 245,123 245,142 236,145" fill="#c84b31" />
          <polygon points="247,121 256,118 256,139 247,142" fill="#4e8b57" />
          <polygon points="258,120 266,117 266,136 258,139" fill="#d97724" />
          <polygon points="268,115 278,112 278,132 268,135" fill="#4a7c9b" />
          <polygon points="282,112 293,109 293,128 282,131" fill="#ffd166" />
          <polygon points="236,156 247,153 247,172 236,175" fill="#4a7c9b" />
          <polygon points="249,151 259,148 259,169 249,172" fill="#ffd166" />
          <polygon points="261,150 272,147 272,165 261,168" fill="#c84b31" />
          <polygon points="276,144 289,140 289,160 276,164" fill="#6eb378" />
          <polygon points="240,186 278,174 278,186 240,198" fill="#faf3e6" />
          <polygon points="282,172 302,166 302,182 282,188" fill="#d97724" />
        </g>

        {/* Cozy Multi-Band Woven Isometric Rug with Fringe Tassels */}
        <g>
          <polygon points="294,234 418,273 290,316 166,277" fill="rgba(26, 14, 9, 0.24)" />
          <polygon
            points="294,230 416,269 290,312 168,273"
            fill="#b8432b"
            stroke="#3b261c"
            strokeWidth="3"
          />
          <polygon points="294,238 398,271 290,304 186,271" fill="#faf3e6" />
          <polygon points="294,246 378,272 290,296 206,270" fill="#4e8b57" />
          <polygon points="294,254 354,273 290,288 230,269" fill="#e8c38e" />
          <polygon points="294,262 320,271 294,280 268,271" fill="#c84b31" />
          <rect x="161" y="272" width="5" height="2" fill="#faf3e6" />
          <rect x="174" y="278" width="5" height="2" fill="#faf3e6" />
          <rect x="416" y="268" width="5" height="2" fill="#faf3e6" />
          <rect x="403" y="275" width="5" height="2" fill="#faf3e6" />
        </g>

        {/* ================================================================ */}
        {/* 3. RIGHT WALL: RAINY NIGHT WINDOW, PLAID CURTAIN, PLANTS, DESK   */}
        {/* ================================================================ */}
        <g>
          <polygon points="392,66 542,113 542,222 392,175" fill="rgba(26, 14, 9, 0.3)" />
          <polygon points="386,60 538,108 538,218 386,170" fill="#4a2e20" stroke="#23140e" strokeWidth="3" />
          <polygon points="394,70 530,113 530,208 394,165" fill="#1e293b" />
          <polygon points="394,70 530,113 530,154 394,111" fill="#0f172a" />
          <polygon points="394,148 414,132 430,158 452,142 474,170 498,156 530,188 530,208 394,165" fill="#162231" />
          <rect x="492" y="115" width="12" height="12" fill="#fde68a" />
          <rect x="496" y="113" width="9" height="9" fill="#0f172a" />
          <rect x="416" y="90" width="2" height="2" fill="#e2e8f0" />
          <rect x="454" y="106" width="2" height="2" fill="#fde68a" />
          <rect x="476" y="127" width="2" height="2" fill="#cbd5e1" />
          <rect x="432" y="120" width="2" height="2" fill="#cbd5e1" />

          {/* Multi-Pane Mullions */}
          <line x1="439" y1="84" x2="439" y2="180" stroke="#4a2e20" strokeWidth="4" />
          <line x1="485" y1="99" x2="485" y2="194" stroke="#4a2e20" strokeWidth="4" />
          <line x1="394" y1="118" x2="530" y2="161" stroke="#4a2e20" strokeWidth="4" />

          {/* Warm Plaid Curtain */}
          <polygon points="516,101 550,112 554,223 522,211" fill="#9e341e" stroke="#3b261c" strokeWidth="2" />
          <line x1="528" y1="105" x2="532" y2="215" stroke="#ffd166" strokeWidth="2" opacity="0.72" />
          <line x1="540" y1="109" x2="544" y2="219" stroke="#5c1e12" strokeWidth="3" opacity="0.82" />
          <line x1="518" y1="134" x2="550" y2="144" stroke="#ffd166" strokeWidth="2" opacity="0.65" />
          <line x1="520" y1="168" x2="552" y2="178" stroke="#ffd166" strokeWidth="2" opacity="0.65" />
          <line x1="380" y1="56" x2="554" y2="111" stroke="#3b261c" strokeWidth="5" />
          <rect x="376" y="53" width="6" height="6" fill="#ffd166" />
          <rect x="551" y="108" width="6" height="6" fill="#ffd166" />

          {/* Wooden Windowsill + Potted Plants & Cacti */}
          <polygon points="380,169 546,222 538,230 372,177" fill="#966141" stroke="#3b261c" strokeWidth="2" />
          <rect x="404" y="165" width="12" height="11" fill="#c84b31" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="407" y="150" width="6" height="15" fill="#4e8b57" />
          <rect x="403" y="156" width="4" height="4" fill="#6eb378" />
          <rect x="413" y="154" width="4" height="5" fill="#6eb378" />
          <rect x="452" y="180" width="13" height="11" fill="#b85d14" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="450" y="170" width="17" height="10" fill="#4e8b57" />
          <rect x="454" y="166" width="9" height="6" fill="#6eb378" />
          <rect x="464" y="178" width="5" height="10" fill="#4e8b57" />
          <rect x="494" y="194" width="11" height="9" fill="#c84b31" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="495" y="187" width="9" height="7" fill="#6eb378" />
          <rect x="498" y="184" width="3" height="3" fill="#ffd166" />
        </g>

        {/* Wooden Study Desk — All 4 Legs Firmly Seated on Honey-Oak Floor */}
        <g>
          {/* Grounded floor cast shadow directly beneath all 4 feet */}
          <polygon points="382,292 500,328 552,306 436,272" fill="rgba(26, 14, 9, 0.34)" />
          {/* Back-left leg */}
          <rect x="434" y="250" width="6" height="28" fill="#4a2e20" />
          {/* Front-left leg */}
          <rect x="384" y="268" width="7" height="30" fill="#3b261c" />
          {/* Back-right leg */}
          <rect x="538" y="282" width="7" height="28" fill="#4a2e20" />
          {/* Front-right leg */}
          <rect x="494" y="298" width="7" height="30" fill="#3b261c" />

          {/* Desk Surface (Isometric) */}
          <polygon
            points="434,236 556,272 500,296 378,260"
            fill="#966141"
            stroke="#3b261c"
            strokeWidth="3"
          />
          <polygon points="378,260 500,296 500,309 378,273" fill="#6b4226" stroke="#3b261c" strokeWidth="2" />
          <polygon points="500,296 556,272 556,285 500,309" fill="#52311c" stroke="#3b261c" strokeWidth="2" />
          <rect x="430" y="281" width="12" height="4" fill="#ffd166" />

          {/* Open Study Journal + Ink Lines */}
          <polygon points="432,250 472,262 454,274 414,262" fill="#faf3e6" stroke="#3b261c" strokeWidth="1.5" />
          <line x1="452" y1="256" x2="434" y2="268" stroke="#8c583a" strokeWidth="1.5" />
          <line x1="432" y1="257" x2="444" y2="261" stroke="#b89f74" strokeWidth="1.5" />
          <line x1="448" y1="262" x2="460" y2="266" stroke="#b89f74" strokeWidth="1.5" />
          {/* Quill Pen */}
          <line x1="461" y1="272" x2="476" y2="260" stroke="#ffd166" strokeWidth="2.5" />
          <rect x="474" y="257" width="5" height="4" fill="#fffdf9" />

          {/* Warm Brass Desk Lamp */}
          <rect x="510" y="262" width="15" height="5" fill="#5c3a21" />
          <rect x="516" y="242" width="4" height="20" fill="#8c583a" />
          <polygon points="503,242 531,242 525,230 509,230" fill="#ffd166" stroke="#3b261c" strokeWidth="2" />

          {/* Steaming Mug of Tea */}
          <rect x="479" y="264" width="11" height="10" fill="#fffdf9" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="490" y="266" width="3" height="5" fill="none" stroke="#3b261c" strokeWidth="1.5" />
          <rect x="481" y="265" width="7" height="2" fill="#b85d14" />
          <rect x="482" y="256" width="2" height="4" fill="#faf3e6" opacity="0.65" />
          <rect x="486" y="252" width="2" height="5" fill="#faf3e6" opacity="0.5" />
        </g>

        {/* ================================================================ */}
        {/* 4. WARM LAYERED LIGHTING & VIGNETTE (Static Vector — Zero Lag)   */}
        {/* ================================================================ */}
        <rect x="0" y="0" width="640" height="360" fill="url(#hearthGlowOuter)" />
        <rect x="0" y="0" width="640" height="360" fill="url(#hearthGlowCore)" />
        <rect x="0" y="0" width="640" height="360" fill="url(#lampGlowPool)" />
        <rect x="0" y="0" width="640" height="360" fill="url(#cabinVignette)" />
      </svg>

      {/* Lightweight GPU-only CSS Rain Overlay (6 streaks clipped to window area) */}
      <div
        aria-hidden="true"
        className="absolute overflow-hidden"
        style={{
          left: "62%",
          top: "21%",
          width: "20%",
          height: "32%",
          clipPath: "polygon(0 0, 100% 24%, 100% 100%, 0 76%)",
        }}
      >
        {RAIN_STREAKS.map((drop, i) => (
          <span
            key={i}
            className="css-rain-streak"
            style={{
              left: drop.left,
              top: drop.top,
              animationDelay: drop.delay,
              animationDuration: drop.duration,
            }}
          />
        ))}
      </div>

      {/* Subtle GPU-only Fireplace Flicker Glow (1 node) */}
      <div
        aria-hidden="true"
        className="css-hearth-pulse absolute"
        style={{
          left: "21%",
          top: "52%",
          width: "8%",
          height: "12%",
          background:
            "radial-gradient(circle, rgba(255,209,102,0.34) 0%, rgba(255,140,66,0) 72%)",
        }}
      />
    </div>
  );
});
