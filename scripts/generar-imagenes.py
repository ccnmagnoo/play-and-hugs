"""Genera ilustraciones SVG temáticas de energía en public/img.

Uso:  python scripts/generar-imagenes.py
Cada imagen es un cuadrado 400x400 con fondo degradado, pensado para mostrarse
recortado en círculo (object-fit: cover; border-radius: 1000px).
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'public' / 'img'
INK = '#1e293b'
S = f'stroke="{INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"'
S6 = f'stroke="{INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"'


def bolt(x, y, k=1.0, fill='#facc15'):
    """Rayo centrado aproximadamente en (x, y)."""
    pts = [(8, -40), (-22, 6), (-2, 6), (-10, 40), (22, -8), (2, -8)]
    d = 'M' + ' L'.join(f'{x + px * k:.1f} {y + py * k:.1f}' for px, py in pts) + 'Z'
    return f'<path d="{d}" fill="{fill}" {S6}/>'


def svg(c1, c2, body):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
<defs><radialGradient id="bg" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></radialGradient></defs>
<rect width="400" height="400" fill="url(#bg)"/>
<g fill="#fff" opacity=".16"><circle cx="60" cy="70" r="38"/><circle cx="350" cy="330" r="58"/><circle cx="340" cy="60" r="16"/></g>
<ellipse cx="200" cy="362" rx="130" ry="14" fill="#000" opacity=".15"/>
{body}
</svg>'''


IMAGES = {}

# ---------------------------------------------------------------- gas licuado
IMAGES['gas-licuado'] = svg('#fed7aa', '#c2410c', f'''
<path d="M150 145 Q150 62 200 62 Q250 62 250 145" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round"/>
<path d="M150 145 Q150 62 200 62 Q250 62 250 145" fill="none" stroke="#94a3b8" stroke-width="7" stroke-linecap="round"/>
<rect x="182" y="78" width="36" height="34" rx="6" fill="#64748b" {S6}/>
<rect x="165" y="105" width="70" height="40" rx="10" fill="#94a3b8" {S}/>
<rect x="118" y="135" width="164" height="210" rx="70" fill="#f97316" {S}/>
<rect x="122" y="190" width="156" height="26" fill="#fff" opacity=".85"/>
<text x="200" y="210" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="22" text-anchor="middle" fill="{INK}">GAS</text>
<path d="M200 245 C176 272 182 304 200 310 C218 304 224 272 200 245Z" fill="#3b82f6" {S6}/>
<path d="M200 272 C192 284 194 298 200 300 C206 298 208 284 200 272Z" fill="#bae6fd"/>
<rect x="138" y="332" width="124" height="24" rx="8" fill="#475569" {S}/>
<rect x="140" y="150" width="18" height="150" rx="9" fill="#fff" opacity=".35"/>''')

# ---------------------------------------------------------------- reloj (tiempo)
ticks = ''.join(
    f'<line x1="200" y1="{102 if i % 3 == 0 else 108}" x2="200" y2="122" stroke="{INK}" stroke-width="{8 if i % 3 == 0 else 5}" stroke-linecap="round" transform="rotate({i * 30} 200 215)"/>'
    for i in range(12))
IMAGES['reloj'] = svg('#e0e7ff', '#4f46e5', f'''
<line x1="130" y1="320" x2="105" y2="350" {S}/><line x1="270" y1="320" x2="295" y2="350" {S}/>
<circle cx="115" cy="98" r="36" fill="#ef4444" {S}/><circle cx="285" cy="98" r="36" fill="#ef4444" {S}/>
<rect x="190" y="62" width="20" height="30" rx="6" fill="#94a3b8" {S6}/>
<circle cx="200" cy="215" r="128" fill="#ef4444" {S}/>
<circle cx="200" cy="215" r="106" fill="#fff" {S6}/>
{ticks}
<line x1="200" y1="215" x2="200" y2="140" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>
<line x1="200" y1="215" x2="255" y2="245" stroke="{INK}" stroke-width="10" stroke-linecap="round"/>
<line x1="200" y1="215" x2="150" y2="170" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/>
<circle cx="200" cy="215" r="11" fill="#facc15" {S6}/>''')

# ---------------------------------------------------------------- reloj de arena
IMAGES['reloj-arena'] = svg('#fef3c7', '#b45309', f'''
<path d="M140 80 H260 C260 150 215 175 215 205 C215 235 260 260 260 330 H140 C140 260 185 235 185 205 C185 175 140 150 140 80Z" fill="#e0f2fe" opacity=".9" {S}/>
<path d="M160 120 H240 C232 150 205 170 200 195 C195 170 168 150 160 120Z" fill="#fbbf24"/>
<path d="M200 205 L200 290" stroke="#fbbf24" stroke-width="5"/>
<path d="M150 322 C160 285 185 270 200 268 C215 270 240 285 250 322Z" fill="#fbbf24"/>
<rect x="115" y="58" width="170" height="26" rx="10" fill="#92400e" {S}/>
<rect x="115" y="326" width="170" height="26" rx="10" fill="#92400e" {S}/>''')

# ---------------------------------------------------------------- clima (tiempo atmosférico)
rays = ''.join(f'<rect x="244" y="40" width="12" height="30" rx="6" fill="#facc15" transform="rotate({i * 45} 250 140)"/>' for i in range(8))
IMAGES['clima'] = svg('#bae6fd', '#0369a1', f'''
{rays}
<circle cx="250" cy="140" r="62" fill="#facc15" {S}/>
<g fill="#fff" {S}>
<path d="M95 300 C55 300 55 240 100 240 C100 190 170 175 190 215 C215 185 270 200 265 245 C305 245 305 300 270 300Z"/>
</g>
<g stroke="#38bdf8" stroke-width="9" stroke-linecap="round"><line x1="120" y1="325" x2="110" y2="350"/><line x1="175" y1="325" x2="165" y2="350"/><line x1="230" y1="325" x2="220" y2="350"/></g>''')

# ---------------------------------------------------------------- celular
IMAGES['celular'] = svg('#c7d2fe', '#4338ca', f'''
<rect x="128" y="52" width="144" height="296" rx="28" fill="{INK}" {S}/>
<rect x="143" y="85" width="114" height="225" rx="10" fill="#38bdf8"/>
<rect x="182" y="66" width="36" height="7" rx="3.5" fill="#475569"/>
<circle cx="200" cy="328" r="9" fill="#475569"/>
<rect x="170" y="140" width="60" height="110" rx="10" fill="none" stroke="#fff" stroke-width="7"/>
<rect x="187" y="128" width="26" height="12" rx="4" fill="#fff"/>
<rect x="178" y="205" width="44" height="37" rx="5" fill="#4ade80"/>
{bolt(200, 190, 0.8, '#facc15')}''')

# ---------------------------------------------------------------- televisión
IMAGES['television'] = svg('#a5f3fc', '#0e7490', f'''
<line x1="155" y1="282" x2="130" y2="335" {S}/><line x1="245" y1="282" x2="270" y2="335" {S}/>
<rect x="105" y="325" width="190" height="16" rx="8" fill="#475569" {S6}/>
<rect x="55" y="88" width="290" height="196" rx="20" fill="{INK}" {S}/>
<rect x="73" y="104" width="254" height="160" rx="10" fill="#7dd3fc"/>
<circle cx="270" cy="150" r="26" fill="#fde047"/>
<path d="M73 240 Q140 175 210 225 Q260 195 327 230 V264 H73Z" fill="#4ade80"/>
<circle cx="322" cy="274" r="5" fill="#ef4444"/>''')

# ---------------------------------------------------------------- transformador (poste)
IMAGES['transformador'] = svg('#e2e8f0', '#475569', f'''
<path d="M0 100 Q55 130 105 82" fill="none" stroke="{INK}" stroke-width="4"/>
<path d="M400 100 Q345 130 295 82" fill="none" stroke="{INK}" stroke-width="4"/>
<path d="M0 120 Q90 150 200 82" fill="none" stroke="{INK}" stroke-width="4"/>
<rect x="186" y="40" width="28" height="325" rx="6" fill="#a16207" {S}/>
<rect x="85" y="80" width="230" height="20" rx="6" fill="#78350f" {S6}/>
<g fill="#e2e8f0" {S6}><rect x="97" y="60" width="16" height="22" rx="4"/><rect x="192" y="60" width="16" height="22" rx="4"/><rect x="287" y="60" width="16" height="22" rx="4"/></g>
<path d="M240 150 Q250 110 295 82" fill="none" stroke="{INK}" stroke-width="4"/>
<rect x="210" y="150" width="105" height="140" rx="22" fill="#94a3b8" {S}/>
<g stroke="{INK}" stroke-width="4" opacity=".5"><line x1="228" y1="175" x2="228" y2="270"/><line x1="298" y1="175" x2="298" y2="270"/></g>
<rect x="232" y="135" width="14" height="20" rx="4" fill="#e2e8f0" {S6}/><rect x="278" y="135" width="14" height="20" rx="4" fill="#e2e8f0" {S6}/>
{bolt(263, 222, 1.0)}''')

# ---------------------------------------------------------------- torre de alta tensión
IMAGES['torre-electrica'] = svg('#ddd6fe', '#5b21b6', f'''
<g fill="none" stroke="{INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M140 360 L188 60 H212 L260 360"/>
<path d="M150 300 L246 300 M160 240 L236 240 M170 180 L226 180"/>
<path d="M150 300 L236 240 L170 180 L212 110 M246 300 L160 240 L226 180 L188 110"/>
<path d="M95 110 H305 M120 170 H280"/>
<path d="M140 360 L250 300 M260 360 L150 300"/>
</g>
<g stroke="#e2e8f0" stroke-width="7" stroke-linecap="round"><line x1="105" y1="112" x2="105" y2="135"/><line x1="295" y1="112" x2="295" y2="135"/><line x1="130" y1="172" x2="130" y2="195"/><line x1="270" y1="172" x2="270" y2="195"/></g>
<g fill="none" stroke="#facc15" stroke-width="4"><path d="M0 150 Q55 160 105 135 Q200 170 295 135 Q345 160 400 150"/><path d="M0 215 Q70 222 130 195 Q200 225 270 195 Q330 222 400 215"/></g>''')

# ---------------------------------------------------------------- vampiro (consumo vampiro)
IMAGES['vampiro'] = svg('#e9d5ff', '#581c87', f'''
<path d="M55 360 L110 250 L200 300 L290 250 L345 360Z" fill="#b91c1c" {S}/>
<path d="M150 300 L200 330 L250 300 L200 285Z" fill="{INK}"/>
<circle cx="200" cy="185" r="100" fill="#d8b4fe" {S}/>
<path d="M98 175 Q100 88 200 82 Q300 88 302 175 L258 140 L200 188 L142 140Z" fill="#1e1b4b" {S6}/>
<ellipse cx="160" cy="195" rx="20" ry="16" fill="#fff" {S6}/><ellipse cx="240" cy="195" rx="20" ry="16" fill="#fff" {S6}/>
<circle cx="163" cy="197" r="7" fill="#dc2626"/><circle cx="237" cy="197" r="7" fill="#dc2626"/>
<path d="M150 238 Q200 272 250 238" fill="none" {S}/>
<path d="M168 247 L176 270 L184 254Z M216 254 L224 270 L232 247Z" fill="#fff" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>
<path d="M250 285 Q300 300 300 330" fill="none" stroke="{INK}" stroke-width="8" stroke-linecap="round"/>
<rect x="282" y="322" width="40" height="34" rx="8" fill="#facc15" {S6}/>
<g stroke="{INK}" stroke-width="7" stroke-linecap="round"><line x1="292" y1="356" x2="292" y2="372"/><line x1="312" y1="356" x2="312" y2="372"/></g>''')

# ---------------------------------------------------------------- refrigerador
IMAGES['refrigerador'] = svg('#cffafe', '#0891b2', f'''
<rect x="122" y="48" width="156" height="300" rx="18" fill="#f8fafc" {S}/>
<line x1="122" y1="150" x2="278" y2="150" {S}/>
<rect x="245" y="82" width="12" height="46" rx="6" fill="#94a3b8" {S6}/>
<rect x="245" y="172" width="12" height="72" rx="6" fill="#94a3b8" {S6}/>
<g stroke="#38bdf8" stroke-width="6" stroke-linecap="round" transform="translate(180 100)"><line x1="0" y1="-22" x2="0" y2="22"/><line x1="-19" y1="-11" x2="19" y2="11"/><line x1="-19" y1="11" x2="19" y2="-11"/></g>
<rect x="150" y="300" width="60" height="22" rx="5" fill="#4ade80" {S6}/>
<text x="180" y="317" font-family="Arial Black, Arial" font-size="16" text-anchor="middle" fill="{INK}">A+</text>
<rect x="135" y="346" width="24" height="12" rx="3" fill="{INK}"/><rect x="241" y="346" width="24" height="12" rx="3" fill="{INK}"/>''')

# ---------------------------------------------------------------- lavadora
IMAGES['lavadora'] = svg('#dbeafe', '#1d4ed8', f'''
<rect x="98" y="64" width="204" height="282" rx="22" fill="#f8fafc" {S}/>
<line x1="98" y1="122" x2="302" y2="122" {S6}/>
<circle cx="130" cy="93" r="12" fill="#94a3b8" {S6}/><circle cx="165" cy="93" r="12" fill="#94a3b8" {S6}/>
<rect x="215" y="82" width="65" height="22" rx="5" fill="#22c55e" {S6}/>
<circle cx="200" cy="236" r="80" fill="#cbd5e1" {S}/>
<circle cx="200" cy="236" r="60" fill="#38bdf8" {S6}/>
<path d="M140 240 Q170 220 200 240 Q230 260 260 240 V250 A60 60 0 0 1 140 250Z" fill="#1d4ed8" opacity=".6"/>
<g fill="#fff" opacity=".9"><circle cx="180" cy="210" r="9"/><circle cx="215" cy="200" r="6"/><circle cx="225" cy="225" r="5"/></g>''')

# ---------------------------------------------------------------- microondas
IMAGES['microondas'] = svg('#fde68a', '#b45309', f'''
<rect x="52" y="108" width="296" height="188" rx="18" fill="#e2e8f0" {S}/>
<rect x="72" y="128" width="186" height="148" rx="12" fill="{INK}"/>
<ellipse cx="165" cy="250" rx="65" ry="12" fill="#fbbf24" opacity=".35"/>
<rect x="135" y="215" width="60" height="34" rx="8" fill="#f97316"/>
<rect x="272" y="130" width="58" height="28" rx="5" fill="#052e16" {S6}/>
<text x="301" y="151" font-family="Consolas, monospace" font-size="17" font-weight="700" text-anchor="middle" fill="#4ade80">12:00</text>
<g fill="#94a3b8" {S6}><circle cx="285" cy="185" r="8"/><circle cx="317" cy="185" r="8"/><circle cx="285" cy="215" r="8"/><circle cx="317" cy="215" r="8"/></g>
<circle cx="301" cy="255" r="16" fill="#ef4444" {S6}/>
<rect x="80" y="292" width="30" height="12" rx="3" fill="{INK}"/><rect x="290" y="292" width="30" height="12" rx="3" fill="{INK}"/>''')

# ---------------------------------------------------------------- computador
IMAGES['computador'] = svg('#e0e7ff', '#6d28d9', f'''
<rect x="88" y="82" width="224" height="164" rx="14" fill="{INK}" {S}/>
<rect x="104" y="98" width="192" height="128" rx="6" fill="#a5b4fc"/>
<g fill="#fff"><rect x="128" y="180" width="26" height="34" rx="4"/><rect x="166" y="155" width="26" height="59" rx="4"/><rect x="204" y="130" width="26" height="84" rx="4"/></g>
{bolt(262, 160, 0.9)}
<path d="M58 250 H342 L366 296 Q366 304 356 304 H44 Q34 304 34 296Z" fill="#94a3b8" {S}/>
<rect x="170" y="262" width="60" height="10" rx="5" fill="#64748b"/>''')

# ---------------------------------------------------------------- medidor de luz
IMAGES['medidor'] = svg('#f1f5f9', '#334155', f'''
<rect x="108" y="58" width="184" height="282" rx="26" fill="#f8fafc" {S}/>
<circle cx="200" cy="170" r="72" fill="#e0f2fe" {S}/>
<rect x="148" y="132" width="104" height="36" rx="6" fill="{INK}"/>
<text x="200" y="159" font-family="Consolas, monospace" font-size="26" font-weight="700" text-anchor="middle" fill="#4ade80">04271</text>
<ellipse cx="200" cy="200" rx="45" ry="8" fill="#94a3b8" {S6}/>
<rect x="190" y="194" width="20" height="12" fill="#ef4444"/>
<text x="200" y="232" font-family="Arial, sans-serif" font-size="18" font-weight="700" text-anchor="middle" fill="{INK}">kWh</text>
<rect x="135" y="275" width="130" height="44" rx="8" fill="#94a3b8" {S6}/>
<g stroke="{INK}" stroke-width="5"><line x1="165" y1="275" x2="165" y2="319"/><line x1="200" y1="275" x2="200" y2="319"/><line x1="235" y1="275" x2="235" y2="319"/></g>''')

# ---------------------------------------------------------------- calefont
IMAGES['calefont'] = svg('#fee2e2', '#b91c1c', f'''
<g stroke="{INK}" stroke-width="10" stroke-linecap="round"><line x1="165" y1="315" x2="165" y2="360"/><line x1="235" y1="315" x2="235" y2="360"/></g>
<g stroke="#ef4444" stroke-width="5"><line x1="165" y1="320" x2="165" y2="356"/></g><g stroke="#3b82f6" stroke-width="5"><line x1="235" y1="320" x2="235" y2="356"/></g>
<rect x="125" y="45" width="150" height="275" rx="22" fill="#f8fafc" {S}/>
<circle cx="200" cy="112" r="36" fill="#fff" {S6}/>
<path d="M200 112 L222 95" stroke="#ef4444" stroke-width="6" stroke-linecap="round"/><circle cx="200" cy="112" r="6" fill="{INK}"/>
<rect x="160" y="190" width="80" height="80" rx="10" fill="{INK}"/>
<path d="M200 205 C180 230 185 258 200 262 C215 258 220 230 200 205Z" fill="#3b82f6"/>
<path d="M200 228 C192 240 194 254 200 256 C206 254 208 240 200 228Z" fill="#fbbf24"/>''')

# ---------------------------------------------------------------- estufa
waves = ''.join(f'<path d="M{x} 100 q-14 -16 0 -32 q14 -16 0 -32" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>' for x in (160, 200, 240))
IMAGES['estufa'] = svg('#ffedd5', '#ea580c', f'''
{waves}
<rect x="98" y="110" width="204" height="225" rx="26" fill="#e2e8f0" {S}/>
<rect x="122" y="138" width="156" height="128" rx="12" fill="#f97316" {S6}/>
<g stroke="#9a3412" stroke-width="6" stroke-linecap="round"><line x1="134" y1="170" x2="266" y2="170"/><line x1="134" y1="202" x2="266" y2="202"/><line x1="134" y1="234" x2="266" y2="234"/></g>
<circle cx="140" cy="298" r="13" fill="#94a3b8" {S6}/><rect x="200" y="290" width="76" height="16" rx="8" fill="#94a3b8" {S6}/>
<rect x="118" y="333" width="34" height="14" rx="4" fill="{INK}"/><rect x="248" y="333" width="34" height="14" rx="4" fill="{INK}"/>''')

# ---------------------------------------------------------------- cargador
IMAGES['cargador'] = svg('#dcfce7', '#15803d', f'''
<g fill="#cbd5e1" {S6}><rect x="166" y="80" width="18" height="50" rx="4"/><rect x="216" y="80" width="18" height="50" rx="4"/></g>
<rect x="135" y="125" width="130" height="120" rx="24" fill="#fff" {S}/>
{bolt(200, 185, 1.1)}
<path d="M200 245 C200 300 120 280 120 330 C120 352 150 352 160 340" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>
<path d="M200 245 C200 300 120 280 120 330 C120 352 150 352 160 340" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
<rect x="156" y="322" width="40" height="28" rx="6" fill="#94a3b8" {S6}/>''')

# ---------------------------------------------------------------- hidrógeno verde
IMAGES['hidrogeno-verde'] = svg('#d9f99d', '#15803d', f'''
<line x1="140" y1="200" x2="260" y2="200" stroke="{INK}" stroke-width="22" stroke-linecap="round"/>
<line x1="140" y1="200" x2="260" y2="200" stroke="#fff" stroke-width="10" stroke-linecap="round"/>
<circle cx="135" cy="200" r="72" fill="#22c55e" {S}/><circle cx="265" cy="200" r="72" fill="#22c55e" {S}/>
<circle cx="112" cy="175" r="16" fill="#fff" opacity=".45"/><circle cx="242" cy="175" r="16" fill="#fff" opacity=".45"/>
<g font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="64" text-anchor="middle" fill="#fff" stroke="{INK}" stroke-width="3"><text x="135" y="222">H</text><text x="265" y="222">H</text></g>
<path d="M200 330 C200 290 230 270 270 270 C270 310 240 330 200 330Z" fill="#4ade80" {S6}/>
<path d="M205 325 L255 280" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>''')

# ---------------------------------------------------------------- ventilador
blades = ''.join(f'<ellipse cx="200" cy="118" rx="26" ry="48" fill="#38bdf8" {S6} transform="rotate({a} 200 165)"/>' for a in (0, 120, 240))
IMAGES['ventilador'] = svg('#e0f2fe', '#0284c7', f'''
<line x1="200" y1="260" x2="200" y2="335" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>
<ellipse cx="200" cy="340" rx="70" ry="16" fill="#94a3b8" {S}/>
<circle cx="200" cy="165" r="112" fill="#f8fafc" opacity=".6" {S}/>
{blades}
<circle cx="200" cy="165" r="20" fill="#facc15" {S6}/>
<g fill="none" stroke="{INK}" stroke-width="3" opacity=".4"><circle cx="200" cy="165" r="80"/><circle cx="200" cy="165" r="50"/></g>''')

# ---------------------------------------------------------------- aire acondicionado
flow = ''.join(f'<path d="M{x} 245 q-15 20 0 40 q15 20 0 40" fill="none" stroke="#e0f2fe" stroke-width="8" stroke-linecap="round"/>' for x in (130, 200, 270))
IMAGES['aire-acondicionado'] = svg('#bae6fd', '#1e40af', f'''
{flow}
<rect x="48" y="110" width="304" height="118" rx="24" fill="#f8fafc" {S}/>
<line x1="78" y1="200" x2="322" y2="200" {S6}/>
<rect x="250" y="135" width="70" height="30" rx="6" fill="{INK}"/>
<text x="285" y="157" font-family="Consolas, monospace" font-size="20" font-weight="700" text-anchor="middle" fill="#38bdf8">24°</text>
<g stroke="#38bdf8" stroke-width="6" stroke-linecap="round" transform="translate(110 152)"><line x1="0" y1="-20" x2="0" y2="20"/><line x1="-17" y1="-10" x2="17" y2="10"/><line x1="-17" y1="10" x2="17" y2="-10"/></g>''')

# ---------------------------------------------------------------- hervidor
IMAGES['hervidor'] = svg('#ffe4e6', '#be123c', f'''
<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"><path d="M95 120 q-12 -15 0 -30 q12 -15 0 -30"/><path d="M125 110 q-12 -15 0 -30"/></g>
<path d="M140 190 L95 135 L80 150 L128 230" fill="#f43f5e" {S}/>
<path d="M265 160 C330 160 330 290 265 290" fill="none" stroke="{INK}" stroke-width="22" stroke-linecap="round"/>
<path d="M265 160 C330 160 330 290 265 290" fill="none" stroke="#475569" stroke-width="10" stroke-linecap="round"/>
<path d="M118 330 L140 150 Q200 118 260 150 L282 330Z" fill="#f43f5e" {S}/>
<ellipse cx="200" cy="140" rx="55" ry="16" fill="#e11d48" {S6}/>
<circle cx="200" cy="120" r="12" fill="{INK}"/>
<rect x="105" y="325" width="190" height="26" rx="10" fill="#475569" {S}/>
<rect x="180" y="205" width="40" height="90" rx="10" fill="#bae6fd" {S6}/>
<rect x="186" y="245" width="28" height="44" rx="6" fill="#38bdf8"/>''')

# ---------------------------------------------------------------- electrolinera
IMAGES['electrolinera'] = svg('#bbf7d0', '#047857', f'''
<rect x="110" y="62" width="120" height="280" rx="20" fill="#22c55e" {S}/>
<rect x="130" y="90" width="80" height="58" rx="8" fill="{INK}"/>
<rect x="142" y="104" width="44" height="30" rx="4" fill="none" stroke="#4ade80" stroke-width="5"/><rect x="146" y="108" width="26" height="22" fill="#4ade80"/><rect x="186" y="112" width="6" height="14" fill="#4ade80"/>
{bolt(170, 220, 1.3, '#fff')}
<rect x="95" y="335" width="150" height="20" rx="8" fill="#475569" {S6}/>
<path d="M230 170 C300 170 320 230 300 270" fill="none" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>
<rect x="280" y="265" width="44" height="56" rx="12" fill="#f8fafc" {S6}/>
<rect x="292" y="320" width="20" height="16" rx="4" fill="#94a3b8" {S6}/>''')

# ---------------------------------------------------------------- leña
def log(x, y, w):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="62" rx="30" fill="#a16207" {S}/>'
            f'<ellipse cx="{x + w - 28}" cy="{y + 31}" rx="26" ry="31" fill="#fcd34d" {S6}/>'
            f'<ellipse cx="{x + w - 28}" cy="{y + 31}" rx="13" ry="16" fill="none" stroke="#a16207" stroke-width="4"/>')
IMAGES['lena'] = svg('#fef3c7', '#92400e', f'''
{log(60, 270, 250)}{log(110, 270, 250)}
{log(85, 210, 250)}
<path d="M200 200 C150 160 175 110 200 70 C210 110 245 120 232 165 C250 150 252 130 248 118 C275 150 265 190 230 205Z" fill="#f97316" {S6}/>
<path d="M205 200 C185 180 195 155 207 140 C215 160 230 170 222 195Z" fill="#fde047"/>''')

# ---------------------------------------------------------------- boleta de la luz
IMAGES['boleta-luz'] = svg('#fef9c3', '#a16207', f'''
<path d="M105 52 H265 L300 87 V350 L280 335 L260 350 L240 335 L220 350 L200 335 L180 350 L160 335 L140 350 L120 335 L105 350Z" fill="#fff" {S}/>
<path d="M265 52 V87 H300" fill="#e2e8f0" {S6}/>
{bolt(150, 105, 0.8)}
<g stroke="#94a3b8" stroke-width="8" stroke-linecap="round"><line x1="185" y1="100" x2="245" y2="100"/><line x1="185" y1="122" x2="230" y2="122"/></g>
<g fill="#38bdf8" {S6}><rect x="130" y="230" width="26" height="45"/><rect x="168" y="205" width="26" height="70"/><rect x="206" y="180" width="26" height="95"/><rect x="244" y="215" width="26" height="60"/></g>
<line x1="125" y1="276" x2="275" y2="276" {S6}/>
<text x="200" y="320" font-family="Arial Black, Arial" font-size="30" text-anchor="middle" fill="{INK}">$ kWh</text>
<line x1="130" y1="155" x2="270" y2="155" stroke="#cbd5e1" stroke-width="5"/>''')

# ---------------------------------------------------------------- casa solar
panels = ''.join(f'<path d="M{150 + i * 42} {170 - i * 24} l42 -24 l18 22 l-42 24Z" fill="#1d4ed8" stroke="#bfdbfe" stroke-width="3"/>' for i in range(3))
IMAGES['casa-solar'] = svg('#fef08a', '#0284c7', f'''
<circle cx="320" cy="80" r="36" fill="#facc15" {S6}/>
<rect x="95" y="190" width="210" height="160" fill="#fef3c7" {S}/>
<path d="M70 200 L200 95 L330 200Z" fill="#dc2626" {S}/>
{panels}
<rect x="175" y="270" width="50" height="80" rx="6" fill="#92400e" {S6}/>
<rect x="115" y="220" width="45" height="45" rx="5" fill="#7dd3fc" {S6}/><rect x="240" y="220" width="45" height="45" rx="5" fill="#fde047" {S6}/>''')

# ---------------------------------------------------------------- planta solar (paneles)
IMAGES['paneles-solares'] = svg('#fef9c3', '#0369a1', f'''
<circle cx="300" cy="95" r="45" fill="#facc15" {S6}/>
<g {S6}>
<path d="M60 230 L150 160 H260 L200 230Z" fill="#1d4ed8"/>
<path d="M160 330 L250 260 H360 L300 330Z" fill="#1d4ed8"/>
</g>
<g stroke="#bfdbfe" stroke-width="3"><path d="M90 207 H225 M120 183 H245 M100 230 L182 160 M140 230 L220 160"/><path d="M190 307 H325 M220 283 H345 M200 330 L282 260 M240 330 L320 260"/></g>
<g stroke="{INK}" stroke-width="7" stroke-linecap="round"><line x1="130" y1="230" x2="130" y2="270"/><line x1="230" y1="330" x2="230" y2="360"/></g>''')

# ---------------------------------------------------------------- ampolleta LED
IMAGES['ampolleta-led'] = svg('#fef9c3', '#ca8a04', f'''
<g stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"><line x1="200" y1="20" x2="200" y2="45"/><line x1="90" y1="70" x2="108" y2="88"/><line x1="310" y1="70" x2="292" y2="88"/><line x1="55" y1="175" x2="80" y2="175"/><line x1="345" y1="175" x2="320" y2="175"/></g>
<path d="M200 60 C130 60 95 120 115 175 C128 210 160 225 160 262 H240 C240 225 272 210 285 175 C305 120 270 60 200 60Z" fill="#fde047" {S}/>
<path d="M175 262 V215 L190 200 L200 215 L210 200 L225 215 V262" fill="none" stroke="#ca8a04" stroke-width="6" stroke-linejoin="round"/>
<g fill="#94a3b8" {S6}><rect x="158" y="262" width="84" height="22" rx="6"/><rect x="163" y="284" width="74" height="22" rx="6"/><rect x="170" y="306" width="60" height="20" rx="6"/></g>
<path d="M185 326 h30 l-8 16 h-14Z" fill="{INK}"/>
<text x="200" y="160" font-family="Arial Black, Arial" font-size="36" text-anchor="middle" fill="#ca8a04">LED</text>''')

# ---------------------------------------------------------------- enchufe de pared / zapatilla
IMAGES['zapatilla'] = svg('#fce7f3', '#be185d', f'''
<path d="M340 250 C380 250 380 330 330 330" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>
<rect x="40" y="200" width="300" height="100" rx="24" fill="#f8fafc" {S}/>
{''.join(f'<circle cx="{x}" cy="250" r="24" fill="#e2e8f0" {S6}/><circle cx="{x - 8}" cy="250" r="4" fill="{INK}"/><circle cx="{x + 8}" cy="250" r="4" fill="{INK}"/>' for x in (95, 165, 235))}
<rect x="282" y="228" width="40" height="44" rx="8" fill="#ef4444" {S6}/>
<circle cx="302" cy="250" r="6" fill="#fca5a5"/>
<path d="M165 200 C165 150 120 140 120 95" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>
<rect x="100" y="60" width="40" height="40" rx="8" fill="#facc15" {S6}/>''')

# ---------------------------------------------------------------- turbina eólica
def turbine(cx, cy, k, angle, light=False):
    """Aerogenerador con buje en (cx, cy), escala k y aspas giradas `angle` grados."""
    body = '#f8fafc' if not light else '#e2e8f0'
    sw = max(3, round(8 * k))
    st = f'stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"'
    tower = (f'<path d="M{cx - 7 * k} {cy + 8 * k} L{cx + 7 * k} {cy + 8 * k} L{cx + 13 * k} {cy + 205 * k} '
             f'L{cx - 13 * k} {cy + 205 * k}Z" fill="{body}" {st}/>')
    nacelle = f'<rect x="{cx - 12 * k}" y="{cy - 12 * k}" width="{40 * k}" height="{22 * k}" rx="{8 * k}" fill="{body}" {st}/>'
    blade = (f'M{cx} {cy} C{cx - 14 * k} {cy - 40 * k} {cx - 10 * k} {cy - 100 * k} {cx} {cy - 128 * k} '
             f'C{cx + 6 * k} {cy - 100 * k} {cx + 14 * k} {cy - 50 * k} {cx} {cy}Z')
    blades = ''.join(f'<path d="{blade}" fill="{body}" {st} transform="rotate({angle + a} {cx} {cy})"/>' for a in (0, 120, 240))
    tip = ''.join(f'<path d="M{cx - 3 * k} {cy - 112 * k} L{cx} {cy - 128 * k} L{cx + 3 * k} {cy - 112 * k}Z" fill="#ef4444" '
                  f'transform="rotate({angle + a} {cx} {cy})"/>' for a in (0, 120, 240))
    hub = f'<circle cx="{cx}" cy="{cy}" r="{13 * k}" fill="#94a3b8" {st}/>'
    return tower + nacelle + blades + tip + hub


wind = ''.join(f'<path d="M{x} {y} q30 -14 60 0 t60 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>'
               for x, y in ((40, 95), (60, 135), (250, 60)))
IMAGES['turbina'] = svg('#e0f2fe', '#0d9488', f'''
{wind}
<path d="M0 330 Q90 280 190 315 T400 300 V400 H0Z" fill="#4ade80" {S6}/>
{turbine(310, 205, 0.55, 40, light=True)}
{turbine(175, 145, 1.0, 15)}
<path d="M0 362 Q120 330 250 358 T400 350 V400 H0Z" fill="#22c55e"/>''')

# ================================================================ SALUD / HOSPITALES
def green_cross(cx, cy, k=1.0, fill='#22c55e'):
    """Cruz verde (en vez de la cruz roja, que es un emblema protegido)."""
    a, b = 14 * k, 42 * k
    return (f'<path d="M{cx - a} {cy - b} H{cx + a} V{cy - a} H{cx + b} V{cy + a} H{cx + a} V{cy + b} H{cx - a} '
            f'V{cy + a} H{cx - b} V{cy - a} H{cx - a}Z" fill="{fill}" {S6}/>')


def windows(x0, y0, cols, rows, dx=34, dy=40, w=22, h=24, fill='#7dd3fc'):
    return ''.join(f'<rect x="{x0 + c * dx}" y="{y0 + r * dy}" width="{w}" height="{h}" rx="4" fill="{fill}" {S6}/>'
                   for r in range(rows) for c in range(cols))


def hospital(roof=''):
    return f'''
<rect x="60" y="150" width="280" height="205" rx="8" fill="#f8fafc" {S}/>
{roof}
<rect x="145" y="78" width="110" height="277" rx="8" fill="#f1f5f9" {S}/>
<circle cx="200" cy="130" r="38" fill="#fff" {S6}/>
{green_cross(200, 130, 0.7)}
{windows(78, 175, 2, 3)}{windows(270, 175, 2, 3)}
{windows(160, 190, 2, 2, dx=56)}
<rect x="172" y="285" width="56" height="70" rx="6" fill="#7dd3fc" {S6}/>
<line x1="200" y1="285" x2="200" y2="355" stroke="{INK}" stroke-width="5"/>'''


IMAGES['hospital'] = svg('#d1fae5', '#047857', f'''
{hospital()}
<circle cx="42" cy="330" r="30" fill="#22c55e" {S6}/><rect x="38" y="345" width="8" height="20" fill="#92400e"/>
<circle cx="360" cy="325" r="34" fill="#4ade80" {S6}/><rect x="356" y="345" width="8" height="20" fill="#92400e"/>''')

panels_roof = ''.join(f'<path d="M{x} 150 l14 -26 h46 l-14 26Z" fill="#1d4ed8" stroke="#bfdbfe" stroke-width="3"/>' for x in (66, 280))
IMAGES['hospital-solar'] = svg('#fef9c3', '#0f766e', f'''
<circle cx="92" cy="82" r="30" fill="#facc15" {S6}/>
{hospital(panels_roof)}
<rect x="282" y="282" width="78" height="54" rx="10" fill="#22c55e" {S6}/>
<rect x="360" y="299" width="8" height="20" rx="3" fill="{INK}"/>
{bolt(321, 309, 0.55, '#fff')}''')

IMAGES['pabellon'] = svg('#ccfbf1', '#0f766e', f'''
<line x1="200" y1="0" x2="200" y2="60" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>
<line x1="200" y1="0" x2="200" y2="60" stroke="#94a3b8" stroke-width="6"/>
<path d="M120 135 L280 135 L340 300 L60 300Z" fill="#fef9c3" opacity=".45"/>
<ellipse cx="200" cy="100" rx="95" ry="40" fill="#e2e8f0" {S}/>
<g fill="#fde047" {S6}><circle cx="160" cy="105" r="13"/><circle cx="200" cy="112" r="13"/><circle cx="240" cy="105" r="13"/><circle cx="200" cy="85" r="11"/></g>
<rect x="70" y="270" width="260" height="34" rx="12" fill="#14b8a6" {S}/>
<path d="M90 270 Q140 240 200 252 Q260 240 310 270Z" fill="#5eead4" {S6}/>
<g stroke="{INK}" stroke-width="10" stroke-linecap="round"><line x1="200" y1="304" x2="200" y2="345"/><line x1="150" y1="350" x2="250" y2="350"/></g>''')

IMAGES['inhalador'] = svg('#dbeafe', '#1d4ed8', f'''
<g fill="#fff" opacity=".9"><circle cx="82" cy="292" r="26"/><circle cx="55" cy="262" r="18"/><circle cx="52" cy="318" r="16"/><circle cx="28" cy="290" r="12"/></g>
<rect x="205" y="58" width="62" height="160" rx="24" fill="#cbd5e1" {S}/>
<rect x="214" y="72" width="14" height="120" rx="7" fill="#fff" opacity=".7"/>
<path d="M190 170 H282 V330 Q282 350 262 350 H200 Q190 350 190 340Z" fill="#3b82f6" {S}/>
<path d="M190 255 H105 Q95 255 95 265 V325 Q95 335 105 335 H190Z" fill="#60a5fa" {S}/>
<ellipse cx="100" cy="295" rx="8" ry="26" fill="{INK}"/>
<rect x="215" y="195" width="42" height="10" rx="5" fill="#1e40af"/>''')

def bin_(x, color, symbol):
    return (f'<path d="M{x} 175 H{x + 96} L{x + 86} 345 H{x + 10}Z" fill="{color}" {S}/>'
            f'<rect x="{x - 8}" y="155" width="112" height="24" rx="8" fill="{color}" {S}/>'
            f'<rect x="{x + 34}" y="143" width="28" height="14" rx="5" fill="{INK}"/>{symbol}')

syringe = f'''<g transform="rotate(-35 282 258)"><rect x="250" y="248" width="56" height="20" rx="4" fill="#fff" {S6}/><line x1="306" y1="258" x2="330" y2="258" stroke="{INK}" stroke-width="5" stroke-linecap="round"/><line x1="228" y1="258" x2="250" y2="258" stroke="{INK}" stroke-width="8"/><line x1="228" y1="246" x2="228" y2="270" stroke="{INK}" stroke-width="6" stroke-linecap="round"/></g>'''
bio = ''.join(f'<circle cx="{200 + 15 * dx}" cy="{255 + 15 * dy}" r="15" fill="none" stroke="#fff" stroke-width="6"/>' for dx, dy in ((0, -1), (-0.87, 0.5), (0.87, 0.5)))
leaf_small = f'<path d="M70 285 C70 245 95 228 125 228 C125 262 100 285 70 285Z" fill="#4ade80" {S6}/><path d="M74 281 L112 243" stroke="{INK}" stroke-width="4"/>'
IMAGES['residuos-clinicos'] = svg('#fef3c7', '#b45309', f'''
{bin_(45, '#64748b', leaf_small)}
{bin_(152, '#dc2626', bio)}
{bin_(259, '#facc15', syringe)}''')

IMAGES['anestesia'] = svg('#ede9fe', '#6d28d9', f'''
<g fill="#e2e8f0" {S6}><circle cx="132" cy="92" r="32"/><circle cx="178" cy="68" r="40"/><circle cx="226" cy="92" r="30"/></g><g fill="#e2e8f0"><circle cx="132" cy="92" r="29"/><circle cx="178" cy="68" r="37"/><circle cx="226" cy="92" r="27"/><rect x="132" y="80" width="94" height="40"/></g>
<text x="178" y="98" font-family="Arial Black, Arial" font-size="30" text-anchor="middle" fill="{INK}">GEI</text>
<path d="M178 128 q-8 9 0 18 q8 9 0 18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
<rect x="110" y="165" width="170" height="185" rx="22" fill="#a78bfa" {S}/>
<circle cx="195" cy="168" r="34" fill="#f8fafc" {S}/>
<g stroke="{INK}" stroke-width="5" stroke-linecap="round"><line x1="195" y1="168" x2="214" y2="152"/></g>
<rect x="140" y="225" width="44" height="100" rx="10" fill="#f8fafc" {S6}/>
<rect x="146" y="270" width="32" height="50" rx="6" fill="#facc15"/>
<g fill="#ede9fe" {S6}><circle cx="240" cy="245" r="14"/><circle cx="240" cy="295" r="14"/></g>
<path d="M280 290 C330 290 340 240 310 220" fill="none" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>
<path d="M280 290 C330 290 340 240 310 220" fill="none" stroke="#c4b5fd" stroke-width="5" stroke-linecap="round"/>''')

IMAGES['monitor'] = svg('#dcfce7', '#166534', f'''
<rect x="60" y="75" width="280" height="200" rx="22" fill="#cbd5e1" {S}/>
<rect x="80" y="95" width="200" height="160" rx="10" fill="#052e16"/>
<path d="M88 185 H130 L142 160 L156 215 L172 125 L186 200 L198 185 H272" fill="none" stroke="#4ade80" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
<text x="250" y="128" font-family="Consolas, monospace" font-size="22" font-weight="700" text-anchor="middle" fill="#4ade80">72</text>
<circle cx="310" cy="120" r="12" fill="#ef4444" {S6}/>
<g fill="#94a3b8" {S6}><circle cx="310" cy="170" r="10"/><circle cx="310" cy="210" r="10"/></g>
<path d="M300 245 a12 12 0 1 0 20 0" fill="none" stroke="{INK}" stroke-width="5" stroke-linecap="round"/><line x1="310" y1="236" x2="310" y2="250" stroke="{INK}" stroke-width="5" stroke-linecap="round"/>
<rect x="185" y="275" width="30" height="50" fill="#94a3b8" {S6}/>
<rect x="130" y="322" width="140" height="22" rx="10" fill="#64748b" {S6}/>''')

IMAGES['planeta-salud'] = svg('#e0f2fe', '#0369a1', f'''
<circle cx="190" cy="190" r="115" fill="#38bdf8" {S}/>
<path d="M120 120 C150 95 190 110 180 140 C170 165 130 160 120 185 C105 170 100 140 120 120Z" fill="#4ade80" {S6}/>
<path d="M205 200 C235 180 275 190 280 220 C285 255 245 280 225 260 C210 245 190 225 205 200Z" fill="#4ade80" {S6}/>
<path d="M95 245 C112 235 135 248 128 265 C118 280 100 275 95 245Z" fill="#4ade80" {S6}/>
<path d="M82 92 C52 160 70 310 190 315 C280 318 330 260 335 200" fill="none" stroke="{INK}" stroke-width="14" stroke-linecap="round"/>
<path d="M82 92 C52 160 70 310 190 315 C280 318 330 260 335 200" fill="none" stroke="#475569" stroke-width="7" stroke-linecap="round"/>
<circle cx="82" cy="84" r="11" fill="#94a3b8" {S6}/>
<circle cx="335" cy="190" r="26" fill="#cbd5e1" {S}/><circle cx="335" cy="190" r="12" fill="#94a3b8"/>
<path d="M300 340 C250 305 255 270 280 268 C292 267 300 278 300 285 C300 278 308 267 320 268 C345 270 350 305 300 340Z" fill="#ef4444" {S6}/>''')

# Uso: python scripts/generar-imagenes.py            → todas
#      python scripts/generar-imagenes.py turbina    → solo las nombradas
import sys
names = sys.argv[1:] or list(IMAGES)
for name in names:
    if name not in IMAGES:
        sys.exit(f'No existe la imagen "{name}". Disponibles: {", ".join(sorted(IMAGES))}')
    (OUT / f'{name}.svg').write_text(IMAGES[name], encoding='utf-8')
print(f'{len(names)} imagen(es) generada(s) en {OUT}')
