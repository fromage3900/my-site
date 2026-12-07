import json
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'generated' / 'assets' / 'december-convergence' / 'manifest.json'
OUT = ROOT / 'wix' / 'december-convergence.html'

items = json.loads(MANIFEST.read_text(encoding='utf-8'))
sea = sorted([x for x in items if x['collection'] == 'sea'], key=lambda x: x['feature'])
house_all = sorted([x for x in items if x['collection'] == 'house'], key=lambda x: x['feature'])
house = [x for x in house_all if x['feature'] <= 16]
process = [x for x in house_all if x['feature'] > 16]
blooms = sorted([x for x in items if x['collection'] == 'blooms'], key=lambda x: x['feature'])

def img(x, cls=''):
    srcset = x.get('srcset') or x['src']
    alt = escape(x['title'] + ' — ' + x['status'])
    return (f'<picture><source type="image/webp" srcset="{escape(srcset)}" sizes="(max-width: 760px) 94vw, (max-width: 1180px) 88vw, 1180px" />'
            f'<img class="{cls}" src="{x["src"]}" alt="{alt}" width="{x["width"]}" height="{x["height"]}" loading="lazy" decoding="async" /></picture>')

def card(x, wide=False):
    return (f'<figure class="convergence-card{" wide" if wide else ""}"><a href="{x["src"]}" target="_blank" rel="noopener">{img(x)}</a>'
            f'<figcaption><span class="card-role">{escape(x["role"])}</span><strong>{escape(x["title"])}</strong>'
            f'<span>{escape(x["status"])}</span></figcaption></figure>')

def grid(entries, first_wide=0):
    out=[]
    for i,x in enumerate(entries):
        out.append(card(x, i < first_wide))
    return '\n'.join(out)

hero = sea[0]

css = r'''
:root{color-scheme:dark;--dc-bg:#0c0b18;--dc-panel:#141225;--dc-panel2:#1a1830;--dc-ink:#fff8ee;--dc-muted:#c9bfd1;--dc-soft:#978ca2;--dc-gold:#e6c992;--dc-rose:#d9a8c7;--dc-line:rgba(230,201,146,.22)}
.december-shell{background:var(--dc-bg);color:var(--dc-ink);font-family:var(--font-body,"Times New Roman",serif)}
.december-hero{position:relative;isolation:isolate;min-height:88svh;display:grid;align-items:end;overflow:hidden;border-bottom:1px solid var(--dc-line)}
.december-hero picture,.december-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.december-hero:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(12,11,24,.16),rgba(12,11,24,.42) 48%,rgba(12,11,24,.94)),linear-gradient(90deg,rgba(12,11,24,.78),transparent 58%)}
.december-hero-inner{width:min(1180px,calc(100% - 40px));margin:0 auto;padding:9rem 0 4.2rem}
.december-kicker{font-family:var(--font-mono,monospace);font-size:.68rem;letter-spacing:.18em;text-transform:uppercase;color:var(--dc-gold)}
.december-hero h1{font-family:var(--font-display,"Times New Roman",serif);font-size:clamp(3.1rem,8vw,7.8rem);line-height:.89;letter-spacing:-.045em;max-width:9ch;margin:.35em 0 .22em;font-weight:400}
.december-hero h1 em{font-style:italic;color:#f1d5e5}
.december-hero .lede{max-width:720px;font-size:clamp(1.05rem,1.7vw,1.35rem);line-height:1.48;color:var(--dc-muted)}
.hero-actions{display:flex;gap:.8rem;flex-wrap:wrap;margin-top:1.6rem}.hero-actions a{border:1px solid var(--dc-line);padding:.78rem 1rem;text-decoration:none;color:var(--dc-ink);font-family:var(--font-mono,monospace);font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;background:rgba(12,11,24,.36)}.hero-actions a.primary{background:var(--dc-gold);color:#171120;border-color:var(--dc-gold)}
.provenance-strip{border-block:1px solid var(--dc-line);background:rgba(255,248,238,.035)}.provenance-strip .inner,.december-section .inner,.archive-note .inner{width:min(1180px,calc(100% - 40px));margin:auto}.provenance-strip .inner{display:grid;grid-template-columns:repeat(4,1fr);gap:1px}.provenance-item{padding:1.05rem 1rem;border-left:1px solid var(--dc-line)}.provenance-item:first-child{border-left:0}.provenance-item strong{display:block;font-size:1.05rem}.provenance-item span{font-family:var(--font-mono,monospace);font-size:.62rem;letter-spacing:.11em;text-transform:uppercase;color:var(--dc-soft)}
.december-section{padding:5.2rem 0;border-bottom:1px solid rgba(255,248,238,.08)}.section-head{display:grid;grid-template-columns:1fr minmax(280px,460px);gap:2rem;align-items:end;margin-bottom:2rem}.section-head h2{font-size:clamp(2.4rem,5.3vw,5rem);line-height:.94;letter-spacing:-.035em;font-weight:400;margin:.25rem 0 0}.section-head p{color:var(--dc-muted);line-height:1.55}.section-index{font-family:var(--font-mono,monospace);font-size:.66rem;letter-spacing:.16em;text-transform:uppercase;color:var(--dc-gold)}
.evidence-note{margin:-.6rem 0 1.4rem;color:var(--dc-soft);font-size:.95rem}.evidence-note strong{color:var(--dc-gold);font-weight:400}
.convergence-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:1rem}.convergence-card{grid-column:span 4;margin:0;background:var(--dc-panel);border:1px solid rgba(255,248,238,.1);min-width:0}.convergence-card.wide{grid-column:span 12!important}.convergence-card:nth-child(4n+2){grid-column:span 5}.convergence-card:nth-child(4n+3){grid-column:span 3}.convergence-card a{display:block;color:inherit;text-decoration:none}.convergence-card picture{display:block;overflow:hidden;background:#080711}.convergence-card img{position:static;width:100%;height:auto;display:block;transition:transform .7s ease;object-fit:cover}.convergence-card:not(.wide) img{aspect-ratio:4/3}.convergence-card.wide img{aspect-ratio:21/9}.convergence-card:hover img{transform:scale(1.025)}.convergence-card figcaption{padding:.95rem 1rem 1.05rem;display:grid;gap:.32rem}.convergence-card strong{font-size:1.18rem;font-weight:400}.convergence-card figcaption span:last-child{color:var(--dc-muted);font-size:.88rem}.card-role{font-family:var(--font-mono,monospace);font-size:.6rem;letter-spacing:.13em;text-transform:uppercase;color:var(--dc-rose)}
.process-grid .convergence-card{grid-column:span 4}.process-copy{background:var(--dc-panel2);border:1px solid var(--dc-line);padding:1.3rem;margin-bottom:1rem;color:var(--dc-muted);line-height:1.55}.process-copy strong{color:var(--dc-ink);font-weight:400}
.archive-note{padding:4.8rem 0;background:linear-gradient(180deg,rgba(230,201,146,.05),transparent)}.archive-box{border:1px solid var(--dc-line);padding:clamp(1.4rem,3vw,2.4rem);display:grid;grid-template-columns:1.2fr .8fr;gap:2rem;background:rgba(20,18,37,.72)}.archive-box h2{font-size:clamp(2rem,4vw,3.6rem);line-height:1;font-weight:400;margin:.2rem 0 .8rem}.archive-box p{color:var(--dc-muted);line-height:1.55}.archive-list{list-style:none;margin:0;padding:0;display:grid;gap:.7rem}.archive-list li{border-left:1px solid var(--dc-gold);padding-left:.9rem;color:var(--dc-muted)}
@media(max-width:900px){.provenance-strip .inner{grid-template-columns:repeat(2,1fr)}.section-head,.archive-box{grid-template-columns:1fr}.convergence-card,.convergence-card:nth-child(4n+2),.convergence-card:nth-child(4n+3),.process-grid .convergence-card{grid-column:span 6}}
@media(max-width:620px){.december-hero{min-height:76svh}.december-hero-inner{width:calc(100% - 32px);padding:7rem 0 3rem}.december-kicker{font-size:.56rem;letter-spacing:.11em;line-height:1.7;max-width:30ch}.december-hero h1{font-size:clamp(3rem,18vw,4.7rem)}.december-hero .lede{font-size:1rem;max-width:100%}.provenance-strip .inner{grid-template-columns:1fr}.convergence-card,.convergence-card:nth-child(4n+2),.convergence-card:nth-child(4n+3),.process-grid .convergence-card{grid-column:span 12}.convergence-card.wide img{aspect-ratio:16/9}.december-section{padding:3.6rem 0}}
'''

head = f'''<!DOCTYPE html>
<html lang="en" data-page="december-convergence">
<head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>December Convergence — Sea Above &amp; Melusina's House | Brennan Shepherd</title>
<meta name="description" content="Recovered December 2026 Melodia Melusina environment look-development: Sea Above Harmonic Meadows and Melusina's House, with provenance-conscious archival curation."/>
<link rel="canonical" href="https://fromage3900.github.io/my-site/wix/december-convergence.html"/>
<meta property="og:title" content="December Convergence — Melodia Melusina"/>
<meta property="og:type" content="website"/>
<meta property="og:description" content="A curated recovery of the current Sea Above Harmonic Meadows and Melusina's House environment evidence."/>
<meta property="og:image" content="https://fromage3900.github.io/my-site/generated/assets/december-convergence/december-convergence-social.webp"/>
<meta name="twitter:card" content="summary_large_image"/>
<link rel="stylesheet" href="melodia-tokens.css?v=20260921p1"/><link rel="stylesheet" href="melodia-luxury-type.css?v=20260921p1"/><link rel="stylesheet" href="melodia-editorial.css?v=20260921p1"/><link rel="stylesheet" href="melodia-premium-system.css?v=20260921p1"/><link rel="stylesheet" href="melodia-mobile.css?v=20260921p1"/>
<style>{css}</style>
</head>
<body>
<a class="skip-link" href="#main">Skip to main content</a>
<div class="melodia-shell december-shell" data-mg="off" data-hero="editorial" data-visual="portfolio" data-theme="dark" data-effects="none" data-nav-cta="curated-art.html" data-nav-cta-label="Selected Art">
<header class="shell-nav constellation-nav" aria-label="Portfolio navigation"><a class="brand" href="index.html"><span class="brand-mark" aria-hidden="true"></span>Brennan Shepherd</a><nav class="nav-links" aria-label="Sections"></nav><a class="nav-cta button-premium" href="curated-art.html">Selected Art</a></header>
<main id="main">
<section class="december-hero" aria-labelledby="page-title">
<picture><img src="{hero['src']}" alt="" width="{hero['width']}" height="{hero['height']}" fetchpriority="high" decoding="async"/></picture>
<div class="december-hero-inner"><p class="december-kicker">Melodia Melusina · recovery portfolio · November 15 — December 7, 2026</p><h1 id="page-title">The meadow <em>answers.</em></h1><p class="lede">A provenance-conscious convergence of the current Sea Above Harmonic Meadows and Melusina's House evidence: implemented environment captures, architectural look-development, material proofs and the archive trail needed for capstone documentation.</p><div class="hero-actions"><a class="primary" href="#sea-above">Sea Above case study</a><a href="#melusinas-house">Melusina's House</a><a href="#archive">Capstone archive</a></div></div>
</section>
<section class="provenance-strip" aria-label="Archive facts"><div class="inner"><div class="provenance-item"><strong>57</strong><span>catalogued recovery records</span></div><div class="provenance-item"><strong>36</strong><span>public curated plates</span></div><div class="provenance-item"><strong>SHA-256</strong><span>hashed original archive</span></div><div class="provenance-item"><strong>reference ≠ runtime</strong><span>provenance kept explicit</span></div></div></section>
'''

sea_section = f'''
<section class="december-section" id="sea-above" aria-labelledby="sea-title"><div class="inner"><div class="section-head"><div><p class="section-index">01 · Flagship technical environment</p><h2 id="sea-title">Sea Above — Harmonic Meadows.</h2></div><p>Recovered as a standalone environment-art case study: aquamarine terrain and pigment variation, continuous lavender/periwinkle meadow coverage, pearlescent foliage reads, cymatic landforms, harmonic urbanism and the Atlantis architectural handoff.</p></div><p class="evidence-note"><strong>Evidence label:</strong> current Unreal editor / Karma XPU look-development captures. These are production evidence, not final gameplay footage.</p><div class="convergence-grid">{grid(sea,2)}</div></div></section>
'''

house_section = f'''
<section class="december-section" id="melusinas-house" aria-labelledby="house-title"><div class="inner"><div class="section-head"><div><p class="section-index">02 · Ornamental sanctuary</p><h2 id="house-title">Melusina's House.</h2></div><p>Interior and exterior development across the autumn-lavender sanctuary: porcelain architecture, stained glass, hydrangea and hedge composition, forest approach, meadow coverage and the first legible salon arrangements.</p></div><p class="evidence-note"><strong>Evidence label:</strong> implemented in-progress environment captures are separated from Karma look-development and owner-approved reference plates in the archive manifest.</p><div class="convergence-grid">{grid(house,2)}</div></div></section>
'''

blooms_section = f'''
<section class="december-section" id="resonant-blooms" aria-labelledby="blooms-title"><div class="inner"><div class="section-head"><div><p class="section-index">03 · Recovered in parallel</p><h2 id="blooms-title">Resonant Blooms, held as a secondary chapter.</h2></div><p>The riverbed series surfaced late in the sweep. It is less resolved than the flagship pair, so it is presented compactly as look-development evidence: couture bridges, porcelain shelters, water planting and the first horizon integration pass.</p></div><p class="evidence-note"><strong>Evidence label:</strong> Blender EEVEE look-development. These plates are included for recovery completeness and capstone continuity, not as final environment presentation.</p><div class="convergence-grid">{grid(blooms,1)}</div></div></section>
'''

process_section = f'''
<section class="december-section" id="process" aria-labelledby="process-title"><div class="inner"><div class="section-head"><div><p class="section-index">04 · Material implementation proof</p><h2 id="process-title">The foliage is engineered, not pasted in.</h2></div><p>The couture grass and dew studies document modification of the existing House grass-card and material systems: pigment/backlight, satin/pearl response, deterministic dew, retained UV wind data and the original landscape/material path.</p></div><div class="process-copy"><strong>Technical provenance.</strong> These comparisons are included because they show implementation evidence rather than aspirational target imagery. The owner documentation records approximately 2,234–2,272 pixel instructions, 422 vertex instructions, 27 texture samples and 20 samplers for the material pass, with no measured GPU timing claimed.</div><div class="convergence-grid process-grid">{grid(process,0)}</div></div></section>
'''

archive_section = '''
<section class="archive-note" id="archive" aria-labelledby="archive-title"><div class="inner"><div class="archive-box"><div><p class="section-index">05 · Centralized visual archive</p><h2 id="archive-title">Built for the portfolio and the Humber Capstone.</h2><p>The public page uses optimized derivatives. The master recovery archive preserves originals separately at <code>X:/PortfolioConvergence/visual-archive/december-2026</code>, with source paths, dimensions, timestamps, hashes, collection assignments and explicit implemented-versus-reference status in JSON and CSV manifests.</p></div><ul class="archive-list"><li>Original files copied unchanged; no artwork regenerated.</li><li>Contact sheets and reference plates retained as capstone evidence, not misrepresented as final runtime captures.</li><li>Rejected stale renders remain excluded from publication.</li><li>Active Melusina V2 recovery checkouts were not modified.</li></ul></div></div></section>
<section class="band curated-exit"><div class="inner"><div class="curated-exit-copy"><p class="eyebrow magazine-kicker">Continue</p><h2>Return to the larger portfolio.</h2><p class="human-lede">The convergence page is the December recovery chapter; the broader environment, shader and archive pages remain the canonical portfolio route.</p><div class="hero-actions"><a class="button primary button-premium-primary" href="world-bible.html">ENVIRONMENTS · World bible</a><a class="button button-premium" href="curated-art.html">ART · Selected work</a><a class="button button-premium" href="hero-renders.html">ARCHIVE · Render archive</a></div></div></div></section>
</main>
<footer class="footer"><div class="inner"><span>Brennan Shepherd / Environment &amp; Technical Artist</span><span>December convergence · curated recovery, not final gameplay</span></div></footer>
</div>
<script src="melodia-site-nav.js?v=20260921p1"></script><script src="melodia-editorial.js?v=20260921p1"></script><script>if (window.MelodiaEditorial) MelodiaEditorial.init({ page: 'december-convergence' });</script>
</body></html>
'''

OUT.write_text(head + sea_section + house_section + blooms_section + process_section + archive_section, encoding='utf-8')
print(f'wrote {OUT} with {len(items)} public records')
