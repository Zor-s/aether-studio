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

test('starter and new text blocks use body typography and page spacing by default', () => {
  const { INITIAL_ELEMENTS, createTextElement } = load('src/app/builder/_builder/state/element-factory.ts');
  const { INITIAL_PAGE_SETTINGS } = load('src/app/builder/_builder/state/initial-page-settings.ts');
  const { readSettings } = load('src/app/builder/_builder/persistence/draft-validation.ts');
  const { getStyleProps } = load('src/lib/compiler/style-utils.ts');
  const { getSpacingValues } = load('src/lib/spacing.ts');
  const textBlocks = [...INITIAL_ELEMENTS, createTextElement()];
  const zeroSides = Array(4).fill('space-none');

  for (const element of textBlocks) {
    for (const device of ['desktop', 'tablet', 'mobile']) {
      const styles = getResolvedStyles(element, device);
      const css = getStyleProps(element, device);
      assert.equal(css.fontSize, '1rem');
      assert.equal(css.fontWeight, '400');
      assert.equal(styles.align, 'left');
      assert.equal(styles.borderStyle, undefined);
      assert.deepEqual(getSpacingValues(styles.margin).sides, zeroSides);
      assert.deepEqual(getSpacingValues(styles.padding).sides, zeroSides);
    }
  }

  const fresh = compileLayout(textBlocks, INITIAL_PAGE_SETTINGS);
  assert.equal([...fresh.matchAll(/<p [^>]*text-left[^>]*style="[^"]*font-size: 1rem; font-weight: 400; line-height: 1.625; text-align: left"/g)].length, textBlocks.length);
  assert.match(fresh, /body \{[^}]*padding: 1.5rem;/);
  assert.match(fresh, /\.portfolio-wrapper \{[^}]*max-width: 768px;[^}]*gap: 1rem;/);

  const { gap, ...partialSettings } = settings;
  assert.equal(readSettings(partialSettings, INITIAL_PAGE_SETTINGS).gap, gap);
  assert.equal(readSettings({ gap: 'space-none' }, INITIAL_PAGE_SETTINGS).gap, 'space-none');

  const saved = block('saved', 'paragraph', { margin: 'all space-sm', padding: 'all space-md', fontSize: 'text-sm', fontWeight: 'font-bold', align: 'right' });
  const html = compileLayout([...textBlocks, saved], settings);
  assert.equal([...html.matchAll(/<p [^>]*style="margin: 0 0 0 0; padding: 0[;"]/g)].length, textBlocks.length);
  assert.match(html, /<p id="saved"[^>]*text-right[^>]*style="margin: 0.5rem 0.5rem 0.5rem 0.5rem; padding: 1rem; font-size: 0.90625rem; font-weight: 700; text-align: right"/);
  assert.match(html, /body \{[^}]*padding: 2rem 1.5rem;/);
  assert.match(html, /\.portfolio-wrapper \{[^}]*gap: 1.5rem;/);
});

test('changing an older starter paragraph applies the heading preset while preserving unrelated settings', () => {
  const { getStyleProps } = load('src/lib/compiler/style-utils.ts');
  const { changeTextRole, clearTextTypeOverrides, hasTextTypeOverrides } = load('src/lib/text-presentation.ts');
  const { createEditorHistory, editorHistoryReducer } = load('src/app/builder/_builder/state/editor-history.ts');
  const old = { ...block('old', 'paragraph', {
    fontSize: 'text-md', fontWeight: 'font-normal', align: 'center', padding: 'space-3xl', color: '#123456',
    tablet: { fontSize: 'text-lg', align: 'right' },
    mobile: { lineHeight: 'relaxed', margin: 'all space-sm' },
  }), textMarks: [{ kind: 'bold', start: 0, end: 5 }] };
  const state = createEditorHistory({ elements: [old], settings });
  const updates = changeTextRole(old, 'h1');
  const changed = editorHistoryReducer(state, { type: 'update', id: old.id, updates, time: 0 });
  const heading = changed.entries[changed.index].elements[0];
  assert.equal(heading.textRole, 'h1');
  assert.equal(getStyleProps(heading, 'desktop').fontSize, '1.875rem');
  assert.equal(getStyleProps(heading, 'desktop').fontWeight, '600');
  assert.equal(getStyleProps(heading, 'tablet').fontSize, '1.125rem');
  assert.equal(getStyleProps(heading, 'mobile').lineHeight, '1.625');
  assert.deepEqual(heading.textMarks, old.textMarks);
  assert.match(compileLayout([heading], settings), /<h1 id="old"[^>]*padding: 4rem; color: #123456;[^>]*text-align: center">/);
  assert.equal(editorHistoryReducer(changed, { type: 'undo' }).entries[0].elements[0], old);

  const earlier = block('earlier', 'paragraph', { fontSize: 'text-sm', fontWeight: 'font-bold' });
  const earlierHeading = { ...earlier, ...changeTextRole(earlier, 'h2') };
  assert.equal(getStyleProps(earlierHeading, 'desktop').fontSize, '1.5rem');
  assert.equal(getStyleProps(earlierHeading, 'desktop').fontWeight, '700');
  const custom = { ...earlier, textRole: 'p' };
  assert.deepEqual(changeTextRole(custom, 'h2'), { textRole: 'h2' });
  assert.equal(changeTextRole(custom, 'p'), undefined);
  assert.equal(changeTextRole(custom, '<invalid>'), undefined);
  assert.equal(hasTextTypeOverrides(heading.styles), true);
  const cleared = { ...heading, styles: clearTextTypeOverrides(heading.styles) };
  assert.equal(hasTextTypeOverrides(cleared.styles), false);
  assert.deepEqual(cleared.styles, {
    align: 'center', padding: 'space-3xl', color: '#123456',
    tablet: { align: 'right' }, mobile: { margin: 'all space-sm' },
  });
  assert.equal(getStyleProps(cleared, 'mobile').fontSize, '1.875rem');
  assert.equal(getStyleProps(cleared, 'mobile').lineHeight, '1.25');
});

test('Text role, line height and all inline-mark combinations compose with device typography and geometry', () => {
  const { getStyleProps } = load('src/lib/compiler/style-utils.ts');
  const { getBlockMarginStyles, getBlockPaddingCSS } = load('src/lib/spacing.ts');
  const heights = [['tight', '1.25'], ['normal', '1.5'], ['relaxed', '1.625']];
  const textMarks = [
    { start: 0, end: 5, kind: 'bold' },
    { start: 0, end: 5, kind: 'italic' },
    { start: 0, end: 5, kind: 'link', href: '/work' },
  ];

  for (const textRole of ['p', 'h1', 'h2', 'h3']) {
    for (const [index, [lineHeight, height]] of heights.entries()) {
      const [tabletHeight, tabletCss] = heights[(index + 1) % heights.length];
      const [mobileHeight, mobileCss] = heights[(index + 2) % heights.length];
      for (let mask = 0; mask < 8; mask++) {
        const text = {
          ...block('matrix', 'paragraph', {
            fontFamily: 'Lora', fontSize: 'text-lg', fontWeight: 'font-bold', color: '#12345680',
            align: 'center', lineHeight, margin: 'space-3xl', padding: 'all space-sm', borderStyle: 'solid',
            tablet: { fontFamily: 'inherit', borderStyle: 'none', color: 'inherit', align: 'left', lineHeight: tabletHeight },
            mobile: {
              fontSize: 'text-sm', fontWeight: 'font-light', align: 'right', borderStyle: 'dashed',
              lineHeight: mobileHeight, padding: 'sides space-xs space-md space-sm space-none', margin: 'all space-none',
            },
          }),
          textRole, textMarks: textMarks.filter((_, bit) => mask & (1 << bit)),
        };
        let expectedContent = 'Hello';
        if (mask & 1) expectedContent = `<strong>${expectedContent}</strong>`;
        if (mask & 2) expectedContent = `<em>${expectedContent}</em>`;
        if (mask & 4) expectedContent = `<a href="/work">${expectedContent}</a>`;

        for (const [device, expected] of [
          ['desktop', ['1.125rem', '700', height, 'center', '#12345680', 'solid']],
          ['tablet', ['1.125rem', '700', tabletCss, 'left', 'inherit', undefined]],
          ['mobile', ['0.90625rem', '300', mobileCss, 'right', 'inherit', 'dashed']],
        ]) {
          const { fontSize, fontWeight, lineHeight, textAlign, color, borderStyle } = getStyleProps(text, device, settings.themePalette);
          assert.deepEqual([fontSize, fontWeight, lineHeight, textAlign, color, borderStyle], expected);
        }
        const phoneStyles = getResolvedStyles(text, 'mobile');
        assert.equal(getBlockPaddingCSS(phoneStyles.padding), '0.25rem 1rem 0.5rem 0');
        assert.equal(getBlockMarginStyles('paragraph', phoneStyles, false).margin, '0 0 0 0');

        const html = compileLayout([text], settings);
        assert.ok(html.includes(`>${expectedContent}</${textRole}>`));
        assert.match(html, new RegExp(`<${textRole} id="matrix"[^>]*text-align: center`));
        assert.ok(html.includes(`line-height: ${tabletCss} !important;`));
        assert.ok(html.includes(`line-height: ${mobileCss} !important;`));
        assert.ok(html.includes('border-width: 1px !important; border-color: #dedee3 !important;'));
        assert.ok(html.includes('padding: 0.25rem 1rem 0.5rem 0 !important;'));
      }
    }
  }
});

test('Text headings, responsive line height, and formatted links match Preview and export', () => {
  const { getStyleProps } = load('src/lib/compiler/style-utils.ts');
  const { readElements } = load('src/app/builder/_builder/persistence/draft-validation.ts');
  const heading = {
    ...block('formatted', 'paragraph', { tablet: { lineHeight: 'normal' }, mobile: { lineHeight: 'invalid' } }),
    content: 'My <work> today',
    textRole: 'h2',
    textMarks: [
      { kind: 'bold', start: 3, end: 9 },
      { kind: 'italic', start: 4, end: 8 },
      { kind: 'link', start: 3, end: 15, href: 'example.com/?a=1&b=2' },
      { kind: 'link', start: 0, end: 2, href: 'javascript:ignored' },
    ],
  };
  assert.equal(getStyleProps(heading, 'desktop').lineHeight, '1.25');
  assert.equal(getStyleProps(heading, 'tablet').lineHeight, '1.5');
  assert.equal(getStyleProps(heading, 'mobile').lineHeight, '1.5');
  assert.equal(getStyleProps(heading, 'desktop').fontSize, '1.5rem');
  assert.equal(getStyleProps(heading, 'desktop').fontWeight, '600');
  const [recovered] = readElements([heading]);
  assert.equal(recovered.textRole, 'h2');
  assert.equal(recovered.textMarks.length, 3);
  const invalidRole = { ...heading, id: 'fallback', textRole: '<invalid>', content: 'Older text', textMarks: undefined };
  assert.equal(readElements([invalidRole])[0].textRole, undefined);
  for (const editorPreview of [true, false]) {
    const html = compileLayout([heading, invalidRole], settings, { editorPreview });
    assert.match(html, /<h2 id="formatted"[^>]*line-height: 1\.25[^>]*>My <a href="https:\/\/example\.com\/\?a=1&amp;b=2"><strong>&lt;<\/strong><em><strong>work<\/strong><\/em><strong>&gt;<\/strong> today<\/a><\/h2>/);
    assert.match(html, /#formatted \{ line-height: 1\.5 !important; \}/);
    assert.match(html, /<p id="fallback"[^>]*>Older text<\/p>/);
    assert.doesNotMatch(html, /javascript:ignored|opacity-80/);
  }
});

test('inline marks keep their position through text edits and partially removing a link', () => {
  const { moveTextMarks, setSelectionMark, getTextRuns, normalizeTextLink } = load('src/lib/text-marks.ts');
  const link = { kind: 'link', start: 1, end: 5, href: '/work' };
  const bold = { kind: 'bold', start: 1, end: 3 };
  const expanded = moveTextMarks('aaaaaa', 'aaaaaaa', [bold, link], 3);
  assert.deepEqual(expanded, [{ ...bold, end: 4 }, { ...link, end: 6 }]);
  assert.deepEqual(moveTextMarks('😃!', '😄!', [{ kind: 'italic', start: 0, end: 2 }], 2),
    [{ kind: 'italic', start: 0, end: 2 }]);
  const removed = setSelectionMark('aaaaaaa', expanded, { start: 2, end: 5 }, 'link');
  assert.deepEqual(removed, [{ ...bold, end: 4 }, { ...link, end: 2 }, { ...link, start: 5, end: 6 }]);
  assert.equal(getTextRuns('aaaaaaa', removed).map(run => run.text).join(''), 'aaaaaaa');
  assert.equal(normalizeTextLink('java\tscript:ignored'), undefined);
  assert.equal(normalizeTextLink('//example.com'), undefined);
  assert.equal(normalizeTextLink('mailto:hello@example.com'), 'mailto:hello@example.com');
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
