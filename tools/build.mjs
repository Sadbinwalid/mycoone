/* Static preview build for the MycoOne Shopify theme.
   Renders theme/layout/theme.liquid + theme/templates/index.json with liquidjs, emulating the
   handful of Shopify objects/filters the sections use, and writes dist/ (index.html + assets).
   Usage: npm run build (from repo root) → dist/
   The Liquid in theme/ is the source of truth; this script only exists for previewing outside Shopify. */
import { Liquid, Tag, Hash } from 'liquidjs';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve('theme'), OUT = path.resolve('dist');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

const engine = new Liquid({ root: [path.join(ROOT, 'snippets'), path.join(ROOT, 'sections')], extname: '.liquid', strictFilters: true });

/* ---------- Shopify-only tags ---------- */
// {% schema %} … {% endschema %} : JSON for the theme editor, renders nothing
engine.registerTag('schema', class extends Tag {
  constructor(token, remain, liquid) { super(token, remain, liquid); this.tokens = []; let t;
    while ((t = remain.shift())) { if (t.name === 'endschema') return; } throw new Error('unclosed schema'); }
  *render() { return ''; }
});
// {% section 'name' %} : static section rendered with its schema defaults
engine.registerTag('section', class extends Tag {
  constructor(token, remain, liquid) { super(token, remain, liquid); this.name = token.args.trim().replace(/^['"]|['"]$/g, ''); }
  *render(ctx) { return renderSection(this.name, this.name, {}, ctx.getAll()); }
});

// {% form 'type', id: …, class: … %} … {% endform %} : Shopify's form tag, emulated as a plain <form>
engine.registerTag('form', class extends Tag {
  constructor(token, remain, liquid) { super(token, remain, liquid);
    const a = token.args; this.type = (a.match(/^\s*['"]([\w-]+)['"]/) || [])[1];
    this.id = (a.match(/id:\s*['"]([^'"]+)['"]/) || [])[1]; this.cls = (a.match(/class:\s*['"]([^'"]+)['"]/) || [])[1];
    this.tpls = []; const stream = liquid.parser.parseStream(remain).on('tag:endform', () => stream.stop())
      .on('template', t => this.tpls.push(t)).on('end', () => { throw new Error('unclosed form'); }); stream.start(); }
  *render(ctx, emitter) { emitter.write(`<form method="post" action="/${this.type === 'customer' ? 'contact' : this.type}"${this.id ? ` id="${this.id}"` : ''}${this.cls ? ` class="${this.cls}"` : ''} accept-charset="UTF-8">`);
    ctx.push({ form: {} }); yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter); ctx.pop(); emitter.write('</form>'); }
});

/* ---------- Shopify filters ---------- */
engine.registerFilter('asset_url', v => `assets/${v}`);
engine.registerFilter('stylesheet_tag', v => `<link rel="stylesheet" href="${v}">`);
engine.registerFilter('script_tag', v => `<script src="${v}" defer></script>`);
for (const f of ['money', 'payment_type_svg_tag']) engine.registerFilter(f, v => v ?? '');   // Shopify-only, unused in the preview
engine.registerFilter('image_url', v => v);          // image pickers are blank in the preview, snippets fall back to assets
engine.registerFilter('image_tag', v => v);
engine.registerFilter('video_tag', () => '');
engine.registerFilter('t', v => v);
engine.registerFilter('json', v => JSON.stringify(v));
engine.registerFilter('handleize', v => String(v).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));

/* ---------- sections ---------- */
function schemaOf(name) {
  const src = read(`sections/${name}.liquid`), m = src.match(/{%-?\s*schema\s*-?%}([\s\S]*?){%-?\s*endschema\s*-?%}/);
  return m ? JSON.parse(m[1]) : { settings: [] };
}
const defaults = list => Object.fromEntries((list || []).filter(s => s.id).map(s => [s.id, s.default ?? null]));
const previewUrl = v => typeof v === 'string' && v.startsWith('/') ? '#' : v;
const fixUrls = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, previewUrl(v)]));

async function renderSection(id, type, data, globals) {
  const schema = schemaOf(type);
  const settings = fixUrls({ ...defaults(schema.settings), ...(data.settings || {}) });
  const order = data.block_order || Object.keys(data.blocks || {});
  let blocks = order.map(bid => {
    const b = data.blocks[bid], bs = (schema.blocks || []).find(x => x.type === b.type) || {};
    return { id: bid, type: b.type, settings: fixUrls({ ...defaults(bs.settings), ...(b.settings || {}) }), shopify_attributes: '' };
  });
  const pre = schema.presets?.[0]?.blocks || schema.default?.blocks;
  if (!data.blocks && pre) blocks = pre.map((b, i) => {
    const bs = (schema.blocks || []).find(x => x.type === b.type) || {};
    return { id: `${type}-${i}`, type: b.type, settings: fixUrls({ ...defaults(bs.settings), ...(b.settings || {}) }), shopify_attributes: '' };
  });
  const section = { id, type, settings, blocks };
  const html = await engine.parseAndRender(read(`sections/${type}.liquid`), { ...globals, section });
  return `<div id="shopify-section-${id}" class="shopify-section section-${type}">${html}</div>`;
}

const globals = {
  shop: { name: 'MycoOne' }, request: { design_mode: false, locale: { iso_code: 'en' } },
  template: { name: 'index' }, routes: { root_url: '#', cart_url: '#', search_url: '#', account_url: '#' },
  settings: defaults(JSON.parse(read('config/settings_schema.json')).flatMap(g => g.settings || [])),
  content_for_header: '', page_title: 'MycoOne — Living mycelium wellness',
};

const tpl = JSON.parse(read('templates/index.json'));
let body = '';
for (const id of tpl.order) body += await renderSection(id, tpl.sections[id].type, tpl.sections[id], globals);
let html = await engine.parseAndRender(read('layout/theme.liquid'), { ...globals, content_for_layout: body });
// preview-only: page description for the hosted preview, and forms that stay on the page
html = html.replace('</title>', `</title>
    <meta name="claude:search" content="Interactive preview of the MycoOne homepage: a scroll-driven mycelium glow and growth hero, glass product cards over swaying shadow backgrounds, accordions, carousels and footer. Warm rust-to-cream palette with Inter Tight type. A Shopify theme prototype for a mushroom wellness brand.">`)
  .replace('</body>', `<script>document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (f.classList.contains('ft__news')) f.querySelector('input[type=email]').value = 'Thanks! (preview)'; });</script>\n</body>`);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'index.html'), html);
for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) fs.copyFileSync(path.join(ROOT, 'assets', f), path.join(OUT, 'assets', f));
console.log('dist/index.html', (html.length / 1024).toFixed(1) + ' KB,', fs.readdirSync(path.join(OUT, 'assets')).length, 'assets');
