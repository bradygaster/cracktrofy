// Run with a Playwright page already open at the demo URL; no packages required by the viewer.
async (page) => {
  const check = (condition, message) => { if (!condition) throw new Error(message); };
  const report = [];
  const origin = new URL(page.url()).origin;
  const requests = [];
  const onRequest = request => requests.push(request.url());
  page.on('request', onRequest);
  try {
    await page.bringToFront();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}/#opening`);
    await page.reload();
    await page.waitForSelector('#slide-title');
    const slides = await page.evaluate(() => window.CracktrofyData.slides);
    const move = async (key, id) => {
      await page.locator('#stage').focus();
      await page.keyboard.press(key);
      try {
        await page.waitForFunction(expected => location.hash === `#${expected}`, id, { timeout: 3000 });
      } catch {
        throw new Error(`Navigation ${key} expected #${id}, got ${page.url()}`);
      }
    };
    await page.locator('#stage').focus();
    check(slides.length === 6, 'Expected six demo slides');
    await move('ArrowRight', slides[1].id);
    await move('ArrowLeft', 'opening');
    await move('End', 'next');
    await move('Home', 'opening');
    await move('Space', slides[1].id);
    await move('Shift+Space', 'opening');
    report.push('Arrow, Home/End and Space navigation');

    await page.keyboard.press('/');
    check(await page.locator('#search-dialog').evaluate(el => el.open), 'Search shortcut');
    await page.locator('#query').fill('design.md');
    check(await page.locator('#results button').count() === 1, 'Search source paths');
    const before = new URL(page.url()).hash;
    await page.keyboard.press('ArrowRight');
    check(new URL(page.url()).hash === before, 'Typing must not navigate slides');
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      check(await page.evaluate(() => document.querySelector('#search-dialog').contains(document.activeElement)),
        'Dialog must trap keyboard focus');
    }
    await page.locator('#results button').click();
    await page.waitForFunction(id => location.hash === `#${id}`, slides[2].id);
    await page.waitForFunction(() => !document.querySelector('#search-dialog').open);
    await page.keyboard.press('n');
    check(await page.locator('#notes-dialog').evaluate(el => el.open), 'Notes shortcut');
    check((await page.locator('#notes').innerText()).includes('Extracted deterministically'), 'Source speaker notes');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.id === 'notes-open');
    await page.keyboard.press('?');
    check(await page.locator('#help-dialog').evaluate(el => el.open), 'Help shortcut');
    await page.keyboard.press('Escape');
    report.push('Search, source-path matching, notes, help, Escape and modal focus');

    await page.goto(`${origin}/#${slides[2].id}`);
    await page.reload();
    check((await page.locator('#slide-title').innerText()) === slides[2].title, 'Deep link on reload');
    await page.keyboard.press('ArrowRight');
    await page.goBack();
    await page.waitForFunction(id => location.hash === `#${id}`, slides[2].id);
    check((await page.locator('#slide-title').innerText()) === slides[2].title, 'Back restores slide');
    await page.locator('.skip').focus();
    await page.keyboard.press('Enter');
    check(await page.evaluate(() => document.activeElement.id === 'stage'), 'Skip link focus');
    check(new URL(page.url()).hash === `#${slides[2].id}`, 'Skip link preserves stable URL');
    report.push('Deep link reload, browser Back and skip link');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.keyboard.press('ArrowRight');
    check(await page.locator('#slide').evaluate(el => getComputedStyle(el).animationName) === 'none',
      'Reduced motion must disable entrance animation');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.keyboard.press('ArrowLeft');
    check(await page.locator('#slide').evaluate(el => getComputedStyle(el).animationName) === 'arrive',
      'Normal motion entrance animation');
    report.push('Reduced-motion and normal-motion computed styles');

    await page.setViewportSize({ width: 390, height: 844 });
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No mobile horizontal overflow');
    check(await page.locator('#next').isVisible(), 'Mobile next control');
    const targetSizes = await page.locator('footer button').evaluateAll(elements => elements.map(el => el.getBoundingClientRect().height));
    check(targetSizes.every(height => height >= 44), 'Touch targets >=44px');
    await page.keyboard.press('Home');
    await page.keyboard.press('n');
    check(await page.locator('#notes-dialog').isVisible(), 'Mobile notes');
    await page.keyboard.press('Escape');
    report.push('390px mobile layout, controls and touch target sizes');

    await page.evaluate(() => {
      window.CracktrofyData.slides[1].title = '<img src=x onerror=alert(1)>';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    await page.keyboard.press('ArrowRight');
    check(await page.locator('#slide-title').innerText() === '<img src=x onerror=alert(1)>', 'Source content is text');
    check(await page.locator('#slide-title img').count() === 0, 'No executable source HTML');
    check(requests.every(url => new URL(url).origin === origin), 'No external viewer requests');
    report.push('Text-only hostile source and no external network requests');

    const fonts = { tape: ['Archivo Black', 'JetBrains Mono', 'Atkinson Hyperlegible'], copper: ['Silkscreen', 'VT323', 'Atkinson Hyperlegible'] };
    for (const theme of ['tape', 'copper']) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto(`${origin}/?theme=${theme}#opening`);
      await page.reload();
      await page.waitForSelector('#slide-title');
      await page.evaluate(() => document.fonts.ready);
      check(await page.evaluate(() => document.documentElement.dataset.theme) === theme, `${theme}: ?theme= override`);
      for (const family of fonts[theme]) {
        check(await page.evaluate(name => document.fonts.check(`16px "${name}"`), family), `${theme}: ${family} loaded`);
      }
      check(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth),
        `${theme}: opening fits 1920x1080`);
      const bands = page.locator('#rail button.band');
      check(await bands.count() === 5, `${theme}: five band buttons`);
      check(await bands.first().getAttribute('aria-current') === 'step', `${theme}: active band marked`);
      await bands.last().click();
      await page.waitForFunction(() => location.hash === '#next');
      check(await bands.last().getAttribute('aria-current') === 'step', `${theme}: band click navigates`);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.keyboard.press('Home');
      await page.waitForFunction(() => location.hash === '#opening');
      check(await page.locator('#slide').evaluate(el => getComputedStyle(el).animationName) === 'none', `${theme}: reduced motion`);
      await page.setViewportSize({ width: 390, height: 844 });
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${theme}: no mobile overflow`);
      const sizes = await page.locator('footer button').evaluateAll(elements => elements.filter(el => el.offsetParent).map(el => el.getBoundingClientRect().height));
      check(sizes.length > 0 && sizes.every(height => height >= 44), `${theme}: mobile touch targets`);
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    check(requests.every(url => new URL(url).origin === origin), 'No external theme requests');
    report.push('Both themes: ?theme= override, self-hosted fonts, 1920x1080 fit, band rail, reduced motion, 390px mobile');
    await page.reload();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${origin}/#opening`);
    return { passed: report, requests: [...new Set(requests)] };
  } finally {
    page.off('request', onRequest);
  }
}
