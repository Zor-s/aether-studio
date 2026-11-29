const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-ts.cjs');
const { getResponsiveDevice, clampDeviceWidth, MOBILE_MAX_WIDTH, TABLET_MAX_WIDTH } = load('src/lib/responsive.ts');
const { getResolvedStyles, getStyleClasses } = load('src/lib/compiler/style-utils.ts');
const { generateResponsiveCSS } = load('src/lib/compiler/css-generator.ts');
const { compileLayout } = load('src/lib/compiler/compiler.ts');
const settings = {seoTitle:'Portfolio',seoDescription:'Work',customJs:'',faviconUrl:'',themePalette:{iceBlue:'#d4f0fc',skyBlue:'#89d6fb',cyanActive:'#02a9f7',deepTeal:'#02577a',darkSlate:'#01303f'},backgroundColor:'#fff',textColor:'#111',fontFamily:'Inter',widthMode:'boxed-md',padding:'space-lg',gap:'space-lg'};
const block = (id,type,styles={},parentId) => ({id,type,styles,parentId,content:'Hello',category:type==='grid-2'||type==='container'?'layout':'basic'});

test('authored widths use identical inclusive media boundaries, independent of selected device preset', () => {
  assert.equal(getResponsiveDevice(375),'mobile');
  assert.equal(getResponsiveDevice(MOBILE_MAX_WIDTH),'mobile');
  assert.equal(getResponsiveDevice(MOBILE_MAX_WIDTH+.1),'tablet');
  assert.equal(getResponsiveDevice(768),'tablet');
  assert.equal(getResponsiveDevice(TABLET_MAX_WIDTH),'tablet');
  assert.equal(getResponsiveDevice(TABLET_MAX_WIDTH+.1),'desktop');
  assert.equal(getResponsiveDevice(NaN),'desktop');
  assert.equal(getResponsiveDevice(0),'desktop');
  assert.equal(getResponsiveDevice(clampDeviceWidth(500,'tablet')),'mobile');
  assert.equal(getResponsiveDevice(clampDeviceWidth(1200,'tablet')),'desktop');
  assert.equal(clampDeviceWidth(-100,'mobile'),320);
  assert.equal(clampDeviceWidth(Infinity,'tablet'),768);
});

test('phone inherits tablet overrides then its own, matching exported max-width cascade', () => {
  const element = block('title','headline',{fontSize:'text-3xl',padding:'space-xl',tablet:{fontSize:'text-xl',color:'#555'},mobile:{padding:'space-sm'}});
  const desktop=getResolvedStyles(element,'desktop'),tablet=getResolvedStyles(element,'tablet'),phone=getResolvedStyles(element,'mobile');
  assert.equal(desktop.fontSize,'text-3xl');assert.equal(tablet.fontSize,'text-xl');
  assert.equal(phone.fontSize,'text-xl');assert.equal(phone.color,'#555');assert.equal(phone.padding,'space-sm');
  const css=generateResponsiveCSS([element],settings.themePalette);
  assert.match(css,/@media \(max-width: 1024px\)/);assert.match(css,/@media \(max-width: 640px\)/);
  assert.ok(css.indexOf('max-width: 1024px')<css.indexOf('max-width: 640px'));
  assert.match(css,/#title \{ font-size: 1.25rem !important; color: #555 !important; \}/);
  assert.match(css,/#title \{ padding: 0.5rem !important; \}/);
});

test('export columns derive their actual remaining children at desktop/tablet/phone widths', () => {
  const grid=block('columns','grid-2',{gap:'space-md'});
  for(const count of [0,1,2,3,4]) {
    const elements=[grid,...Array.from({length:count},(_,i)=>block(`column${i}`,'container',{},grid.id))];
    const css=generateResponsiveCSS(elements,settings.themePalette);
    const matches=[...css.matchAll(/#columns \{ grid-template-columns: repeat\((\d), minmax\(0, 1fr\)\) !important; \}/g)].map(match=>Number(match[1]));
    assert.deepEqual(matches,[Math.max(1,count),Math.max(1,Math.min(2,count)),1]);
    const html=compileLayout(elements,settings);
    assert.doesNotMatch(html,/md:grid-cols/);
    assert.match(html,/\.gap-md \{ gap: 1rem; \}/);
  }
  assert.doesNotMatch(getStyleClasses(grid,'tablet'),/md:|grid-cols-/);
});

test('image responsive dimensions target their inner media nodes and exports share editor tokens', () => {
  const image={...block('photo','image',{imageWidth:'1/2',tablet:{imageWidth:'3/4',aspectRatio:'1/1',objectFit:'contain'},mobile:{imageWidth:'full',align:'right',imageShadow:'none',borderRadius:'rounded-none'}}),src:'https://example.com/photo.jpg'};
  const html=compileLayout([image],settings);
  assert.match(html,/id="photo-image" class="flex flex-col w-1\/2/);
  assert.match(html,/id="photo-media"/);assert.match(html,/id="photo-img"/);
  assert.doesNotMatch(html,/md:w-/);
  assert.match(html,/#photo-image \{ width: 75% !important; \}/);
  assert.match(html,/#photo-media \{ aspect-ratio: 1 \/ 1 !important; \}/);
  assert.match(html,/#photo-img \{ object-fit: contain !important; \}/);
  assert.match(html,/#photo \{ justify-content: flex-end !important; \}/);
  assert.match(html,/#photo-media \{ box-shadow: none !important; border-radius: 0px !important; \}/);
  assert.match(html,/\.text-xs \{ font-size: 0.78125rem; \}/);
  assert.match(html,/\.text-sm \{ font-size: 0.90625rem; \}/);
  assert.match(html,/padding: 2rem 1.5rem;/);assert.match(html,/max-width: 768px;/);
});

test('responsive buttons retain outline/ghost appearance and full-width alignment', () => {
  const button=block('action','button',{buttonVariant:'outline',color:'#00f',tablet:{color:'#f00',buttonWidth:'full',align:'right',buttonSize:'lg'},mobile:{buttonVariant:'ghost'}});
  const html=compileLayout([button],settings);
  const tabletCSS=html.slice(html.indexOf('@media (max-width: 1024px)'),html.indexOf('@media (max-width: 640px)'));
  assert.match(tabletCSS,/background-color: transparent !important; color: #f00 !important; border-style: solid !important;/);
  assert.match(tabletCSS,/#action-wrapper \{ justify-content: center !important; \}/);
  assert.match(tabletCSS,/font-size: 0.90625rem !important;/);
  const mobileCSS=html.slice(html.indexOf('@media (max-width: 640px)'));
  assert.match(mobileCSS,/background-color: transparent !important; color: #f00 !important; border-style: none !important;/);
  assert.match(mobileCSS,/backdrop-filter: none !important;/);
});

test('responsive quote padding and line color move decorations with the content', () => {
  const quote=block('quote','blockquote',{quoteVariant:'classic',padding:'space-lg',quoteLineColor:'#f00',mobile:{padding:'space-sm',quoteLineColor:'#00f'}});
  quote.content='<literal quote>';
  const html=compileLayout([quote],settings);
  assert.match(html,/--quote-padding-left: 1.5rem; --quote-color: #f00/);
  assert.match(html,/left: var\(--quote-padding-left\); top: var\(--quote-padding-top\); bottom: var\(--quote-padding-bottom\)/);
  assert.match(html,/--quote-padding-top: 0.5rem !important;[^}]*--quote-padding-left: 0.5rem !important;/);
  assert.match(html,/--quote-color: #00f !important;/);
  assert.match(html,/&lt;literal quote&gt;/);
  assert.doesNotMatch(html,/<literal quote>/);
});

test('screen-height sections use the authored viewport, while long content can wrap inside columns', () => {
  const {getStyleProps}=load('src/lib/compiler/style-utils.ts');
  const section=block('hero','section',{minHeight:'screen'});
  const style=getStyleProps(section,'mobile',settings.themePalette);
  assert.equal(style.minHeight,'var(--canvas-viewport-height, 100vh)');
  assert.equal(style.minWidth,0);assert.equal(style.overflowWrap,'anywhere');
  const html=compileLayout([section],settings);
  assert.match(html,/min-h-screen/);assert.match(html,/overflow-wrap: anywhere;/);assert.match(html,/min-w-0/);
});

test('structural choices use the same base markup for every device, including legacy overrides', () => {
  const {BASE_ONLY_STYLE_KEYS}=load('src/lib/style-scope.ts');
  const base={quoteVariant:'classic',listStyleType:'disc',startNumber:2,buttonIcon:'arrow-right',iconPosition:'left',hoverEffect:'none',imageHover:'none',loading:'lazy'};
  const element=block('legacy','blockquote',{...base,tablet:{quoteVariant:'banner',buttonIcon:'mail',listStyleType:'decimal',startNumber:7,padding:'space-lg'},mobile:{quoteVariant:'elegant',iconPosition:'right',imageHover:'zoom',loading:'eager',padding:'space-sm'}});
  for(const device of ['desktop','tablet','mobile']) {
    const resolved=getResolvedStyles(element,device);
    for(const key of BASE_ONLY_STYLE_KEYS) assert.equal(resolved[key],base[key],`${device} used responsive ${key}`);
  }
  assert.equal(getResolvedStyles(element,'mobile').padding,'space-sm');
  const html=compileLayout([element],settings);
  assert.match(html,/padding-left: calc\(var\(--quote-padding-left\) \+ 1rem\)/);
  assert.doesNotMatch(html,/padding-top: calc\(var\(--quote-padding-top\) \+ 0.25rem\)/);
  const list={...element,id:'list',type:'list',content:'First\nSecond'};
  const listHtml=compileLayout([list],settings);
  assert.match(listHtml,/<ul id="list"/);assert.doesNotMatch(listHtml,/<ol id="list"/);
  assert.match(html,/html \{ scrollbar-gutter: stable; \}/);
});

test('editing a structural choice from Phone updates all sizes and removes only its obsolete overrides', () => {
  const {updateStyleForDevice}=load('src/lib/style-scope.ts');
  const original={quoteVariant:'classic',tablet:{quoteVariant:'banner',padding:'space-xl'},mobile:{quoteVariant:'elegant',fontSize:'text-sm'}};
  const updated=updateStyleForDevice(original,'mobile','quoteVariant','callout');
  assert.equal(updated.quoteVariant,'callout');assert.equal(updated.tablet.quoteVariant,undefined);assert.equal(updated.mobile.quoteVariant,undefined);
  assert.equal(updated.tablet.padding,'space-xl');assert.equal(updated.mobile.fontSize,'text-sm');
  assert.equal(original.mobile.quoteVariant,'elegant','input mutated');
  for(const device of ['desktop','tablet','mobile']) assert.equal(getResolvedStyles(block('q','blockquote',updated),device).quoteVariant,'callout');
  const cleared=updateStyleForDevice({buttonIcon:'none',tablet:{buttonIcon:'mail'},mobile:{buttonIcon:'star'}},'tablet','buttonIcon','arrow-right');
  assert.equal(cleared.tablet,undefined);assert.equal(cleared.mobile,undefined);
  const geometric=updateStyleForDevice(updated,'mobile','padding','space-md');
  assert.equal(geometric.mobile.padding,'space-md');assert.equal(geometric.tablet.padding,'space-xl');assert.equal(geometric.padding,undefined);
  assert.equal(updateStyleForDevice({mobile:{startNumber:9}},'mobile','startNumber','4').startNumber,4);
});

test('starter and new text blocks follow page colors while saved block colors still override them', () => {
  const { INITIAL_ELEMENTS, createTextElement } = load('src/app/builder/_builder/state/element-factory.ts');
  const { getInheritedTypography, getStyleProps } = load('src/lib/compiler/style-utils.ts');
  const page = { ...settings, textColor: '#6a1957', fontFamily: 'Lora' };
  const textBlocks = [...INITIAL_ELEMENTS, createTextElement()];

  for (const element of textBlocks) {
    assert.equal(getStyleProps(element, 'desktop', page.themePalette).color, undefined);
    assert.equal(getInheritedTypography(element, textBlocks, 'desktop', page).color, '#6a1957');
  }
  assert.match(compileLayout(textBlocks, page), /color: #6a1957;\s*font-family: 'Lora', sans-serif;/);
  const custom = block('custom', 'paragraph', { color: '#123456' });
  assert.equal(getStyleProps(custom, 'desktop', page.themePalette).color, '#123456');
  assert.match(compileLayout([custom], page), /<p id="custom"[^>]*style="color: #123456"/);
});

test('starter and new text blocks use page spacing by default', () => {
  const { INITIAL_ELEMENTS, createTextElement } = load('src/app/builder/_builder/state/element-factory.ts');
  const { getSpacingValues } = load('src/lib/spacing.ts');
  const textBlocks = [...INITIAL_ELEMENTS, createTextElement()];
  const zeroSides = Array(4).fill('space-none');

  for (const element of textBlocks) {
    for (const device of ['desktop', 'tablet', 'mobile']) {
      const styles = getResolvedStyles(element, device);
      assert.deepEqual(getSpacingValues(styles.margin).sides, zeroSides);
      assert.deepEqual(getSpacingValues(styles.padding).sides, zeroSides);
    }
  }

  const saved = block('saved', 'paragraph', { margin: 'all space-sm', padding: 'all space-md' });
  const html = compileLayout([...textBlocks, saved], settings);
  assert.equal([...html.matchAll(/<p [^>]*style="margin: 0 0 0 0; padding: 0[;"]/g)].length, textBlocks.length);
  assert.match(html, /<p id="saved"[^>]*style="margin: 0.5rem 0.5rem 0.5rem 0.5rem; padding: 1rem"/);
  assert.match(html, /body \{[^}]*padding: 2rem 1.5rem;/);
  assert.match(html, /\.portfolio-wrapper \{[^}]*gap: 1.5rem;/);
});

test('layout backgrounds and inherited text use the same colors in the canvas and media CSS', () => {
  const { getInheritedTypography, getStyleProps } = load('src/lib/compiler/style-utils.ts');
  const page = { ...settings, textColor: '#6a1957', fontFamily: 'Lora' };
  const group = block('group', 'container', {
    backgroundColor: '#fef0ba',
    tablet: { color: '#102945' },
    mobile: { backgroundColor: 'transparent' },
  });
  const nested = block('nested', 'container', {}, group.id);
  const text = block('text', 'paragraph', {}, nested.id);
  const elements = [group, nested, text];

  for (const [device, color, source] of [
    ['desktop', '#000000', 'Layout'],
    ['tablet', '#ffffff', 'Layout'],
    ['mobile', '#6a1957', 'Page'],
  ]) {
    const inherited = getInheritedTypography(text, elements, device, page);
    assert.equal(inherited.color, color);
    assert.equal(inherited.colorSource, source);
    assert.equal(getStyleProps(text, device, page.themePalette).color, undefined);
  }

  const html = compileLayout(elements, page);
  assert.match(html, /id="group"[^>]*style="background-color: #fef0ba; color: #000000"/);
  assert.match(html, /#group \{ background-color: #102945 !important; color: #ffffff !important; \}/);
  assert.match(html, /#group \{ background-color: transparent !important; color: inherit !important; \}/);
});

test('phone can opt back into inherited typography without clearing wider block styles', () => {
  const { updateStyleForDevice, collectPageFonts } = load('src/lib/style-scope.ts');
  const { getStyleProps, getInheritedTypography } = load('src/lib/compiler/style-utils.ts');
  const base = { fontFamily: 'Roboto', color: '#123456', tablet: { fontFamily: 'Outfit', color: '#654321', margin: 'space-lg' } };
  const styles = updateStyleForDevice(updateStyleForDevice(base, 'mobile', 'color', 'inherit'), 'mobile', 'fontFamily', 'inherit');
  const text = block('text', 'paragraph', styles);
  const legacy = block('legacy', 'paragraph', { fontFamily: 'Roboto', color: '#123456', mobile: { fontFamily: '', color: '' } });
  const page = { ...settings, fontFamily: 'Lora' };

  assert.equal(getStyleProps(text, 'desktop', page.themePalette).fontFamily, "'Roboto', sans-serif");
  assert.equal(getStyleProps(text, 'tablet', page.themePalette).color, '#654321');
  assert.equal(getStyleProps(text, 'mobile', page.themePalette).fontFamily, 'inherit');
  assert.equal(getStyleProps(text, 'mobile', page.themePalette).color, 'inherit');
  assert.equal(getInheritedTypography(text, [text], 'mobile', page).font, 'Lora');
  assert.equal(styles.tablet.margin, 'space-lg');
  assert.deepEqual(collectPageFonts([text, legacy], page), ['Lora', 'Roboto', 'Outfit']);

  const css = generateResponsiveCSS([text, legacy], page.themePalette);
  assert.match(css, /#text \{ color: inherit !important; font-family: inherit !important; \}/);
  assert.match(css, /#legacy \{ font-family: inherit !important; color: inherit !important; \}/);
  assert.doesNotMatch(compileLayout([text, legacy], page), /family=inherit/);
});

test('picker swatches retain exact color when converted for display', () => {
  const { formatColor, parseColor, rgbaToHsva } = load('src/lib/color-utils.ts');
  for (const swatch of ['#ef4444', '#3b82f6', '#01303f']) {
    assert.equal(formatColor(rgbaToHsva(parseColor(swatch)), 'hex'), swatch);
  }
});

test('picker validates typed colors and preserves RGB channels at zero opacity', () => {
  const { formatColor, parseColor, readColorInput, rgbaToHsva } = load('src/lib/color-utils.ts');
  assert.equal(readColorInput(' 3B82F6 '), '#3b82f6');
  assert.equal(readColorInput('rgb(59 130 246 / 50%)'), 'rgb(59 130 246 / 50%)');
  assert.equal(readColorInput('hsl(-120.5deg 70% 50% / .5)'), 'hsl(-120.5deg 70% 50% / .5)');
  for (const input of ['#12345', 'rgb(999, 0, 0)', 'rgba(1, 2, 3, .)', 'rgb(100%, 0, 0)', 'hsl(18, 120%, 50%)']) {
    assert.equal(readColorInput(input), null);
  }
  const transparent = rgbaToHsva(parseColor('#3b82f600'));
  assert.equal(formatColor(transparent, 'hex'), '#3b82f600');
  assert.equal(formatColor({ ...transparent, a: 1 }, 'hex'), '#3b82f6');
  const hsl = formatColor(transparent, 'hsl');
  assert.equal(formatColor(rgbaToHsva(parseColor(hsl)), 'hex'), '#3b82f600');
});

test('full-width pages with zero edge space reserve no empty scrollbar track', () => {
  const flush = { ...settings, widthMode: 'full', padding: 'space-none' };
  const content = [block('full', 'section', { widthMode: 'full', padding: 'space-none', margin: 'space-none' })];
  const exported = compileLayout(content, flush);
  assert.match(exported, /html \{ scrollbar-gutter: auto; \}/);
  assert.match(exported, /body \{[^}]*padding: 0;/);
  assert.match(exported, /\.portfolio-wrapper \{[^}]*max-width: 100%;/);
  assert.doesNotMatch(exported, /scrollbar-width: thin/);
  assert.match(compileLayout(content, flush, { editorPreview: true }), /scrollbar-width: thin/);
  const padded = compileLayout(content, { ...flush, padding: 'space-lg' });
  assert.match(padded, /html \{ scrollbar-gutter: stable; \}/);
  assert.match(padded, /body \{[^}]*padding: 2rem 1.5rem;/);
});

test('linked and individual spacing persist, including legacy asymmetric page padding', () => {
  const { allSides, getPagePaddingCSS, getSpacingValues, hasPageSidePadding, readExplicitSpacing } = load('src/lib/spacing.ts');
  const { readSettings } = load('src/app/builder/_builder/persistence/draft-validation.ts');
  const legacy = getSpacingValues('space-2xl', 'page');
  assert.deepEqual(legacy, { mode: 'sides', sides: ['space-3xl', 'space-2xl', 'space-3xl', 'space-2xl'] });
  assert.equal(getPagePaddingCSS('space-2xl'), '4rem 3rem');
  assert.equal(getPagePaddingCSS(allSides(legacy.sides[0])), '4rem');
  assert.equal(getPagePaddingCSS('constructor'), '2rem 1.5rem');
  assert.equal(readExplicitSpacing('sides space-sm space-none'), null);

  const padding = 'sides space-sm space-none space-xl space-none';
  const draft = readSettings({ ...settings, widthMode: 'full', padding }, settings);
  assert.equal(draft.padding, padding);
  assert.equal(hasPageSidePadding(draft.padding), false);
  const html = compileLayout([], draft);
  assert.match(html, /scrollbar-gutter: auto;/);
  assert.match(html, /padding: 0\.5rem 0 2rem 0;/);
  assert.match(compileLayout([], { ...draft, padding: 'sides space-sm space-none space-xl space-xs' }), /scrollbar-gutter: stable;/);
});

test('a responsive block can change one side, preserve the others, and inherit on reset', () => {
  const { updateStyleForDevice } = load('src/lib/style-scope.ts');
  const { getBlockMarginStyles } = load('src/lib/spacing.ts');
  const tablet = 'sides space-sm space-none space-lg space-md';
  const section = block('intro', 'section', { widthMode: 'boxed-md', margin: 'all space-sm', tablet: { padding: tablet } });
  section.styles = updateStyleForDevice(section.styles, 'mobile', 'padding', 'sides space-sm space-none space-lg space-xl');
  section.styles = updateStyleForDevice(section.styles, 'mobile', 'margin', 'sides space-xs space-none space-sm space-xl');
  assert.equal(getResolvedStyles(section, 'mobile').padding, 'sides space-sm space-none space-lg space-xl');
  const phoneMargin = getBlockMarginStyles(section.type, getResolvedStyles(section, 'mobile'), true);
  assert.equal(phoneMargin.width, 'max(0px, calc(100% - 0px - 2rem))');
  assert.match(phoneMargin.margin, /0\.25rem calc\(0px \+ max\([^;]+ 0\.5rem calc\(2rem/);

  const html = compileLayout([section], settings);
  assert.match(html, /padding: 0\.5rem 0 1\.5rem 1rem !important;/);
  assert.match(html, /padding: 0\.5rem 0 1\.5rem 2rem !important;/);
  assert.match(html, /width: max\(0px, calc\(100% - 0px - 2rem\)\) !important;/);
  delete section.styles.mobile.padding;
  assert.equal(getResolvedStyles(section, 'mobile').padding, tablet);
  assert.doesNotMatch(compileLayout([section], settings), /padding: 0\.5rem 0 1\.5rem 2rem !important;/);
});

test('button padding stays inside the button across size changes, and margin stays outside', () => {
  const button = block('action', 'button', {
    padding: 'sides space-sm space-md space-xs space-xl',
    margin: 'all space-sm',
    tablet: { buttonSize: 'lg' },
    mobile: { margin: 'sides space-none space-lg space-xs space-none', padding: 'space-none' },
  });
  const html = compileLayout([button], settings);
  assert.match(html, /id="action-wrapper"[^>]*style="width: max\(0px, calc\(100% - 0\.5rem - 0\.5rem\)\); margin: 0\.5rem 0\.5rem 0\.5rem 0\.5rem;/);
  assert.match(html, /<a id="action"[^>]*padding: 0\.5rem 1rem 0\.25rem 2rem; height: auto/);
  const tablet = html.slice(html.indexOf('@media (max-width: 1024px)'), html.indexOf('@media (max-width: 640px)'));
  assert.match(tablet, /padding-left: 2rem !important;[^}]*padding: 0\.5rem 1rem 0\.25rem 2rem !important; height: auto !important;/);
  const phone = html.slice(html.indexOf('@media (max-width: 640px)'));
  assert.match(phone, /#action-wrapper \{ width: max\(0px, calc\(100% - 1\.5rem - 0px\)\) !important; margin: 0 1\.5rem 0\.25rem 0 !important;/);
  assert.match(phone, /#action \{[^}]*height: 3rem !important;[^}]*padding: 0 !important;/);
});

test('individual quote padding keeps the decoration tied to the matching sides', () => {
  const quote = block('quote', 'blockquote', {
    quoteVariant: 'classic',
    padding: 'sides space-xs space-sm space-md space-none',
    mobile: { padding: 'all space-sm' },
  });
  const html = compileLayout([quote], settings);
  assert.match(html, /--quote-padding-top: 0\.25rem; --quote-padding-right: 0\.5rem; --quote-padding-bottom: 1rem; --quote-padding-left: 0px;/);
  assert.match(html, /left: var\(--quote-padding-left\); top: var\(--quote-padding-top\); bottom: var\(--quote-padding-bottom\);/);
  assert.match(html, /--quote-padding-bottom: 0\.5rem !important; --quote-padding-left: 0\.5rem !important;/);
});
