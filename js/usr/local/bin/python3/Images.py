"""Generate Siqaiah product images (1200x1200) and page banner art (1920x520).

All art is original: generic bottles, packs and scenes in the Siqaiah palette.
Brand names appear only as written text on a name plate, never as a copy of any brand's logo or packaging.
"""
import os
import sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = '/home/claude/siqaiah-v2'
FONTS = ROOT + '/assets/fonts'
WORK = '/home/claude/v2art'
NAVY, DEEP, TEAL, AQUA, GOLD, MIST = '#0A2540', '#0B7C88', '#0FA3B1', '#7ADDE6', '#D4A64A', '#EEF8FA'

FONT_CSS = f"""
@font-face {{ font-family: 'Tajawal'; src: url('file://{FONTS}/Tajawal-Medium.ttf'); font-weight: 500; }}
@font-face {{ font-family: 'Tajawal'; src: url('file://{FONTS}/Tajawal-Bold.ttf'); font-weight: 700; }}
@font-face {{ font-family: 'Tajawal'; src: url('file://{FONTS}/Tajawal-ExtraBold.ttf'); font-weight: 800; }}
@font-face {{ font-family: 'El Messiri'; src: url('file://{FONTS}/ElMessiri.ttf'); font-weight: 400 700; }}
"""

DEFS = f"""
<defs>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#E9FBFD"/><stop offset="0.35" stop-color="#BFEFF4"/><stop offset="1" stop-color="#7FD3DE"/>
  </linearGradient>
  <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.85"/><stop offset="0.25" stop-color="#FFFFFF" stop-opacity="0.1"/>
    <stop offset="0.7" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#0A2540" stop-opacity="0.12"/>
  </linearGradient>
  <linearGradient id="film" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.35"/><stop offset="0.5" stop-color="#FFFFFF" stop-opacity="0.08"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.25"/>
  </linearGradient>
  <linearGradient id="carton" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#E7C99A"/><stop offset="1" stop-color="#C9A46B"/>
  </linearGradient>
  <filter id="blur18" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="blur6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#0A2540" flood-opacity="0.18"/></filter>
</defs>
"""

DROP_PATH = 'M256 34 C232 104 98 196 98 318 A158 158 0 0 0 414 318 C414 196 280 104 256 34 Z'


def drop(cx, cy, size, fill, op):
    s = size / 512
    return f'<path d="{DROP_PATH}" transform="translate({cx - 256 * s} {cy - 300 * s}) scale({s})" fill="{fill}" fill-opacity="{op}"/>'


def bottle(x, y, s, cap, small=False, dim=1.0):
    """A clear plastic water bottle. Local size 60 x 170 (330 ml) or 60 x 120 (200 ml)."""
    if small:
        body = 'M22 19 L38 19 C38 27 58 32 58 48 L58 110 Q58 120 47 120 L13 120 Q2 120 2 110 L2 48 C2 32 22 27 22 19 Z'
        label = (2, 62, 56, 30)
        ridges = [52, 58, 100, 106]
        hl = 'M10 52 L10 104'
    else:
        body = 'M22 19 L38 19 C38 30 60 40 60 62 L60 158 Q60 170 48 170 L12 170 Q0 170 0 158 L0 62 C0 40 22 30 22 19 Z'
        label = (0, 92, 60, 38)
        ridges = [68, 76, 142, 150]
        hl = 'M9 66 L9 150'
    lx, ly, lw, lh = label
    r = ''.join(f'<line x1="{2 if small else 1}" x2="{58 if small else 59}" y1="{yy}" y2="{yy}" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="1.6"/>' for yy in ridges)
    shade = '' if dim >= 1 else f'<path d="{body}" fill="#0A2540" fill-opacity="{1 - dim:.2f}"/>'
    return (
        f'<g transform="translate({x} {y}) scale({s})">'
        f'<path d="{body}" fill="url(#water)" stroke="#0A2540" stroke-opacity="0.28" stroke-width="1.2"/>'
        f'{r}'
        f'<rect x="{lx}" y="{ly}" width="{lw}" height="{lh}" fill="#FFFFFF" fill-opacity="0.95"/>'
        f'<rect x="{lx}" y="{ly + lh - 6}" width="{lw}" height="6" fill="{cap}" fill-opacity="0.85"/>'
        f'<path d="{DROP_PATH}" transform="translate({lx + lw / 2 - 7} {ly + 6}) scale(0.03)" fill="{TEAL}"/>'
        f'<path d="{body}" fill="url(#sheen)"/>'
        f'<path d="{hl}" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="4" stroke-linecap="round"/>'
        f'<rect x="17" y="13" width="26" height="6" rx="2" fill="#FFFFFF" stroke="#0A2540" stroke-opacity="0.2"/>'
        f'<rect x="19" y="0" width="22" height="14" rx="3" fill="{cap}"/>'
        f'<path d="M23 2 V12 M27 2 V12 M31 2 V12 M35 2 V12" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.2"/>'
        f'{shade}</g>'
    )


def pack(x, y, s, cap, small=False):
    """A shrink-wrapped multipack: a back row and a front row of bottles under clear film."""
    n = 5 if small else 4
    step = 56
    bh = 120 if small else 170
    out = [f'<g transform="translate({x} {y}) scale({s})">']
    # back row
    for i in range(n):
        out.append(bottle(22 + i * step, -16, 1, cap, small, dim=0.82))
    # front row
    for i in range(n):
        out.append(bottle(i * step, 0, 1, cap, small))
    w = (n - 1) * step + 60 + 22
    out.append(f'<rect x="-8" y="-24" width="{w + 16}" height="{bh + 34}" rx="20" fill="url(#film)" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2"/>')
    out.append(f'<path d="M10 {bh * 0.25} L{w * 0.45} {-20}" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="7" stroke-linecap="round"/>')
    out.append(f'<path d="M{w * 0.55} {bh + 4} L{w - 4} {bh * 0.45}" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="5" stroke-linecap="round"/>')
    out.append(f'<ellipse cx="{w / 2}" cy="-22" rx="{w * 0.16}" ry="7" fill="#0A2540" fill-opacity="0.12"/>')
    out.append('</g>')
    return ''.join(out), (w + 16) * s, (bh + 34) * s


def mosque(x, y, s, fill, op):
    return (
        f'<g transform="translate({x} {y}) scale({s})" fill="{fill}" fill-opacity="{op}">'
        '<path d="M60 200 V120 Q60 60 130 40 Q200 60 200 120 V200 Z"/>'
        '<rect x="40" y="196" width="180" height="70" rx="4"/>'
        '<rect x="232" y="30" width="26" height="236" rx="4"/><rect x="226" y="70" width="38" height="10" rx="3"/>'
        '<path d="M232 30 L245 0 L258 30 Z"/><circle cx="130" cy="28" r="6"/>'
        '<rect x="0" y="150" width="22" height="116" rx="4"/><path d="M0 150 L11 128 L22 150 Z"/>'
        '</g>'
    )


def page(w, h, body, extra_css=''):
    return (
        f'<!doctype html><html><head><meta charset="utf-8"><style>{FONT_CSS}'
        f'html,body{{margin:0;width:{w}px;height:{h}px;overflow:hidden}}'
        f'.stage{{position:relative;width:{w}px;height:{h}px;overflow:hidden}}'
        f'{extra_css}</style></head><body><div class="stage">{body}</div></body></html>'
    )


CAPS = {'nova': '#1F6FB2', 'berain': '#2A4F8F', 'ival': '#1E8C6E', 'nestle': '#3B6FC2', 'oska': '#6B5BB8', 'safa': '#0FA3B1',
        'aquafina': '#2B66C9', 'hana': '#C98A1E', 'naqi': '#13849A', 'sahtain': '#4E9A3A', 'mana': '#C2513E'}


def product_image(p, brand):
    tint = brand['tint']
    cap = CAPS.get(p['brand'], TEAL)
    small = p['id'].endswith('200-48') or p['id'].startswith('SQY')
    kind = 'bundle' if p['id'].startswith('OFR') else 'mosque' if p['id'].startswith('SQY') else 'sub' if p['id'].startswith('SUB') else 'single'
    art = [f'<svg width="1200" height="1200" viewBox="0 0 1200 1200" xmlns="http://www.w3.org/2000/svg">{DEFS}',
           f'<radialGradient id="bg" cx="0.5" cy="0.42" r="0.75"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.55" stop-color="{tint}"/><stop offset="1" stop-color="{tint}"/></radialGradient>',
           '<rect width="1200" height="1200" fill="url(#bg)"/>',
           drop(600, 470, 900, '#FFFFFF', 0.45),
           drop(1030, 210, 120, TEAL, 0.10), drop(170, 300, 80, TEAL, 0.10), drop(1080, 640, 60, NAVY, 0.06)]
    if kind == 'mosque':
        art.append(mosque(330, 250, 2.1, DEEP, 0.16))
    art.append('<ellipse cx="600" cy="840" rx="380" ry="46" fill="#0A2540" fill-opacity="0.22" filter="url(#blur18)"/>')
    if kind in ('single', 'mosque', 'sub'):
        g, pw, ph = pack(0, 0, 1, cap, small)
        s = 2.5 if not small else 2.35
        tx = 600 - pw * s / 2
        ty = 820 - ph * s + 22 * s
        art.append(f'<g filter="url(#soft)" transform="translate({tx} {ty}) scale({s})">{g}</g>')
    else:
        g, pw, ph = pack(0, 0, 1, cap, False)
        s = 1.6
        for (cx, cy) in [(600 - pw * s - 6, 820 - ph * s), (606, 820 - ph * s), (600 - pw * s / 2, 820 - 2 * ph * s + 18)]:
            art.append(f'<g filter="url(#soft)" transform="translate({cx} {cy}) scale({s})">{g}</g>')
    art.append('</svg>')
    badge = ''
    if kind == 'bundle':
        txt = '20 + 5' if 'MAN' in p['id'] else '10 + 2'
        badge = f'<div class="badge">{txt}<small>مجانًا · free</small></div>'
    elif kind == 'mosque':
        badge = '<div class="badge teal">سقيا<small>Siqaya</small></div>'
    elif kind == 'sub':
        badge = ('<div class="badge navy"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#7ADDE6" stroke-width="2.2" '
                 'stroke-linecap="round"><path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/></svg><small>كل شهر · monthly</small></div>')
    plate = (f'<div class="plate"><div class="names"><span class="ar">{brand["ar"]}</span><span class="en">{brand["en"]}</span></div>'
             f'<span class="pack">{p["pack"]["en"]}</span></div>')
    css = (
        '.plate{position:absolute;left:150px;right:150px;bottom:110px;height:150px;border-radius:36px;background:#FFFFFF;'
        'box-shadow:0 18px 40px rgba(10,37,64,.14);display:flex;align-items:center;justify-content:space-between;padding:0 48px;direction:rtl}'
        '.names{display:flex;flex-direction:column;line-height:1.05}'
        f'.ar{{font-family:"El Messiri";font-weight:700;font-size:72px;color:{NAVY}}}'
        f'.en{{font-family:Tajawal;font-weight:800;font-size:34px;letter-spacing:3px;color:{DEEP};text-transform:uppercase;direction:ltr;text-align:right}}'
        f'.pack{{font-family:Tajawal;font-weight:700;font-size:34px;color:{NAVY};background:{MIST};padding:14px 26px;border-radius:999px;direction:ltr}}'
        f'.badge{{position:absolute;top:90px;right:110px;width:210px;height:210px;border-radius:50%;background:{GOLD};color:{NAVY};'
        'display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Tajawal;font-weight:800;font-size:58px;'
        'box-shadow:0 14px 30px rgba(10,37,64,.2);transform:rotate(-8deg)}'
        '.badge small{font-size:24px;font-weight:700;margin-top:4px}'
        f'.badge.teal{{background:{DEEP};color:#FFFFFF;font-family:"El Messiri";font-size:66px}}'
        f'.badge.navy{{background:{NAVY};color:#FFFFFF}}'
    )
    return page(1200, 1200, ''.join(art) + badge + plate, css)


def waves(w, h, base_y, colors):
    out = []
    for i, (c, op) in enumerate(colors):
        y = base_y + i * 34
        amp = 26 - i * 4
        d = f'M0 {y} C {w * 0.2} {y - amp} {w * 0.35} {y + amp} {w * 0.5} {y} S {w * 0.8} {y - amp} {w} {y} L{w} {h} L0 {h} Z'
        out.append(f'<path d="{d}" fill="{c}" fill-opacity="{op}"/>')
    return ''.join(out)


def banner_base(w=1920, h=520):
    # dark side on the right for RTL text; art lives on the left (flipped by CSS for English)
    return (f'<linearGradient id="bgb" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="{NAVY}"/>'
            f'<stop offset="0.5" stop-color="#0C3352"/><stop offset="1" stop-color="#0B5E6E"/></linearGradient>'
            f'<rect width="{w}" height="{h}" fill="url(#bgb)"/>'
            f'<circle cx="420" cy="120" r="360" fill="{TEAL}" fill-opacity="0.12" filter="url(#blur18)"/>'
            + ''.join(drop(x, y, sz, AQUA, op) for x, y, sz, op in [(120, 120, 70, .25), (860, 90, 40, .25), (1000, 300, 26, .2), (60, 380, 30, .18), (1500, 110, 34, .10), (1760, 260, 22, .10)]))


def banner(kind):
    w, h = 1920, 520
    a = [f'<svg width="{w}" height="{h}" viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg">{DEFS}', banner_base(w, h)]
    if kind in ('shop', 'launch'):
        g, pw, ph = pack(0, 0, 1, '#1F6FB2')
        s = 1.25
        for i, (px, py) in enumerate([(230, 470 - ph * s), (230 + pw * s + 10, 470 - ph * s), (230 + pw * s / 2 + 5, 470 - 2 * ph * s + 12)]):
            a.append(f'<g filter="url(#soft)" transform="translate({px} {py}) scale({s})">{g}</g>')
        if kind == 'launch':
            a.append(''.join(f'<rect x="{x}" y="{y}" width="14" height="6" rx="3" fill="{c}" transform="rotate({r} {x} {y})"/>' for x, y, c, r in
                             [(180, 90, GOLD, 30), (300, 60, AQUA, -20), (520, 80, GOLD, 60), (760, 140, AQUA, 15), (840, 260, GOLD, -40), (150, 250, AQUA, 70), (650, 40, '#FFFFFF', 10)]))
    elif kind == 'about':
        # coastline city at dusk: generic towers, a fountain jet, and a clock tower in the distance
        a.append(f'<circle cx="560" cy="200" r="90" fill="{GOLD}" fill-opacity="0.85"/>')
        towers = [(120, 300, 46, 150), (175, 260, 40, 190), (225, 320, 50, 130), (290, 230, 34, 220), (335, 290, 44, 160), (395, 330, 60, 120),
                  (700, 300, 50, 150), (760, 250, 36, 200), (805, 310, 54, 140), (870, 280, 40, 170), (920, 330, 70, 120)]
        for x, y, tw, th in towers:
            a.append(f'<rect x="{x}" y="{y}" width="{tw}" height="{th}" rx="4" fill="#0E4A63"/>')
            for wy in range(y + 16, y + th - 10, 22):
                a.append(f'<rect x="{x + 8}" y="{wy}" width="{tw - 16}" height="5" rx="2" fill="{AQUA}" fill-opacity="0.18"/>')
        # clock tower silhouette
        a.append('<g fill="#0E4A63"><rect x="560" y="210" width="70" height="240"/><rect x="572" y="150" width="46" height="70"/>'
                 '<path d="M578 150 L595 70 L612 150 Z"/><rect x="593" y="40" width="4" height="34"/></g>'
                 f'<circle cx="595" cy="185" r="16" fill="{GOLD}" fill-opacity="0.9"/>')
        # fountain jet
        a.append(f'<path d="M470 450 C468 330 462 210 470 90 C478 210 476 330 474 450 Z" fill="#FFFFFF" fill-opacity="0.75"/>'
                 f'<path d="M470 92 C430 110 420 150 440 190 M470 92 C510 110 520 150 500 190" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="5" fill="none" stroke-linecap="round"/>')
    elif kind == 'support':
        a.append(f'<rect x="200" y="110" width="360" height="170" rx="40" fill="#FFFFFF" fill-opacity="0.95" filter="url(#soft)"/>'
                 f'<path d="M280 270 L250 330 L330 280 Z" fill="#FFFFFF" fill-opacity="0.95"/>'
                 + ''.join(f'<circle cx="{cx}" cy="195" r="16" fill="{DEEP}"/>' for cx in (310, 380, 450)) +
                 f'<rect x="470" y="250" width="320" height="140" rx="36" fill="{AQUA}" filter="url(#soft)"/>'
                 f'<path d="M720 380 L770 430 L700 390 Z" fill="{AQUA}"/>'
                 f'<path d="M540 320 h180 M540 352 h120" stroke="{NAVY}" stroke-width="14" stroke-linecap="round"/>'
                 f'<g transform="translate(830 120)" fill="none" stroke="#FFFFFF" stroke-width="16" stroke-linecap="round"><path d="M0 120 V90 a80 80 0 0 1 160 0 V120"/></g>'
                 f'<rect x="812" y="200" width="44" height="86" rx="18" fill="{GOLD}"/><rect x="972" y="200" width="44" height="86" rx="18" fill="{GOLD}"/>')
    elif kind == 'account':
        a.append(f'<circle cx="470" cy="250" r="170" fill="#FFFFFF" fill-opacity="0.08"/>'
                 f'<circle cx="470" cy="210" r="64" fill="#FFFFFF" fill-opacity="0.95"/>'
                 f'<path d="M340 380 C350 300 410 270 470 270 C530 270 590 300 600 380 Z" fill="#FFFFFF" fill-opacity="0.95"/>'
                 f'<g transform="translate(600 250)" filter="url(#soft)"><path d="M70 0 L140 26 V86 C140 130 108 160 70 176 C32 160 0 130 0 86 V26 Z" fill="{GOLD}"/>'
                 f'<path d="M40 88 L62 110 L102 64" stroke="{NAVY}" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>')
    elif kind == 'delivery':
        a.append(f'<path d="M0 470 H1100" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="6" stroke-dasharray="40 30"/>'
                 f'<g transform="translate(200 210)" filter="url(#soft)">'
                 f'<rect x="0" y="0" width="420" height="200" rx="22" fill="#FFFFFF"/>'
                 f'<path d="M420 60 H520 L600 140 V200 H420 Z" fill="#FFFFFF"/><path d="M440 80 H510 L570 140 H440 Z" fill="{AQUA}" fill-opacity="0.8"/>'
                 f'<rect x="0" y="150" width="600" height="20" fill="{DEEP}"/>'
                 f'<circle cx="120" cy="210" r="44" fill="{NAVY}"/><circle cx="120" cy="210" r="18" fill="#C9D6DC"/>'
                 f'<circle cx="490" cy="210" r="44" fill="{NAVY}"/><circle cx="490" cy="210" r="18" fill="#C9D6DC"/>'
                 + drop(210, 80, 120, TEAL, 1) +
                 '</g>'
                 f'<g transform="translate(820 120)"><path d="M40 0 C62 0 80 18 80 40 C80 70 40 110 40 110 C40 110 0 70 0 40 C0 18 18 0 40 0 Z" fill="{GOLD}"/><circle cx="40" cy="40" r="16" fill="{NAVY}"/></g>')
    elif kind == 'admin':
        a.append(f'<g transform="translate(170 90)" filter="url(#soft)"><rect width="760" height="340" rx="26" fill="#FFFFFF"/>'
                 f'<rect width="760" height="52" rx="26" fill="{MIST}"/><rect y="26" width="760" height="26" fill="{MIST}"/>'
                 + ''.join(f'<circle cx="{30 + i * 26}" cy="26" r="8" fill="{c}"/>' for i, c in enumerate((GOLD, AQUA, TEAL))) +
                 ''.join(f'<rect x="{40 + i * 64}" y="{300 - hh}" width="40" height="{hh}" rx="8" fill="{DEEP if i % 3 else TEAL}"/>' for i, hh in enumerate((90, 130, 110, 170, 150, 200)))
                 + f'<path d="M450 250 L520 200 L580 220 L650 140 L710 160" stroke="{GOLD}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
                 f'<rect x="450" y="80" width="250" height="40" rx="12" fill="{MIST}"/><rect x="450" y="80" width="150" height="40" rx="12" fill="{AQUA}"/></g>')
    elif kind == 'mosque':
        a.append(mosque(180, 150, 1.45, '#FFFFFF', 0.92))
        a.append(f'<path d="M760 120 a50 50 0 1 0 40 80 a40 40 0 1 1 -40 -80 Z" fill="{GOLD}"/>')
        g, pw, ph = pack(0, 0, 1, TEAL, True)
        a.append(f'<g filter="url(#soft)" transform="translate(560 {470 - ph * 1.1}) scale(1.1)">{g}</g>')
    elif kind == 'subscribe':
        a.append(f'<g transform="translate(200 90)" filter="url(#soft)"><rect width="340" height="320" rx="30" fill="#FFFFFF"/>'
                 f'<rect width="340" height="80" rx="30" fill="{GOLD}"/><rect y="50" width="340" height="30" fill="{GOLD}"/>'
                 + ''.join(f'<rect x="{30 + c * 72}" y="{110 + r * 64}" width="48" height="44" rx="10" fill="{MIST}"/>' for r in range(3) for c in range(4)) +
                 f'<path d="M112 238 L126 252 L150 226" stroke="{DEEP}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
                 f'<path d="M256 174 L270 188 L294 162" stroke="{DEEP}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>'
                 f'<g transform="translate(600 120) scale(9)" fill="none" stroke="{AQUA}" stroke-width="2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/></g>')
        a.append(bottle(640, 210, 1.3, '#1F6FB2'))
        a.append(bottle(730, 210, 1.3, '#1F6FB2'))
    a.append(waves(w, h, 430, [(TEAL, 0.35), (AQUA, 0.22), (DEEP, 0.55)]))
    a.append('</svg>')
    return page(w, h, ''.join(a))


def main():
    sys.path.insert(0, ROOT)
    import json
    import subprocess
    data = json.loads(subprocess.check_output(['node', '-e', (
        "const fs=require('fs');const w={};new Function('window',fs.readFileSync('" + ROOT + "/js/data.js','utf8'))(w);"
        "process.stdout.write(JSON.stringify(w.SIQ_DATA))")]))
    jobs = []
    for p in data['products']:
        jobs.append((f'products/{p["id"]}', 1200, 1200, product_image(p, data['brands'][p['brand']])))
    for k in ('shop', 'about', 'support', 'account', 'delivery', 'admin', 'launch', 'mosque', 'subscribe'):
        jobs.append((f'banners/{k}', 1920, 520, banner(k)))
    only = sys.argv[1:] or None
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        for name, w, h, html in jobs:
            if only and not any(o in name for o in only):
                continue
            src = f'{WORK}/{name.replace("/", "_")}.html'
            with open(src, 'w') as fh:
                fh.write(html)
            pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1)
            pg.goto('file://' + src)
            pg.evaluate('document.fonts.ready')
            pg.wait_for_timeout(150)
            png = f'{WORK}/{name.replace("/", "_")}.png'
            pg.screenshot(path=png)
            pg.close()
            out = f'{ROOT}/assets/{name}.webp'
            Image.open(png).convert('RGB').save(out, 'WEBP', quality=86, method=6)
            print(name, os.path.getsize(out) // 1024, 'KB')
        b.close()


if __name__ == '__main__':
    main()s