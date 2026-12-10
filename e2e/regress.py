# Browser regression checks for review findings. Run after `npm run build`.
import asyncio, sys
from playwright.async_api import async_playwright
URL = 'file:///home/claude/karaoke-app/dist/index.html'
INIT = """
window.__gum = 0; window.__stopped = 0;
navigator.mediaDevices.getUserMedia = async () => {
  window.__gum++;
  await new Promise(r => setTimeout(r, 200));
  const c = new AudioContext(); const o = c.createOscillator(); o.frequency.value = window.__hz || 196;
  const d = c.createMediaStreamDestination(); o.connect(d); o.start(); window.__osc = o;
  for (const t of d.stream.getTracks()) { const s = t.stop.bind(t); t.stop = () => { window.__stopped++; s(); }; }
  return d.stream;
};"""
fails = []
def check(name, ok):
    print(('PASS ' if ok else 'FAIL ') + name)
    if not ok: fails.append(name)
async def page(b, extra=''):
    pg = await (await b.new_context(viewport={'width':390,'height':844})).new_page()
    await pg.add_init_script(INIT + extra)
    await pg.goto(URL); await pg.click('nav button[data-view=v-measure]')
    return pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        # Finding 1: a stray note can be cleared with a per-step redo
        pg = await page(b)
        await pg.click('#m-mic'); await pg.wait_for_timeout(1000)
        await pg.evaluate('window.__osc.frequency.value = 98'); await pg.wait_for_timeout(800)
        stray = await pg.text_content('#r-low')
        redo = await pg.query_selector('#m-redo')
        if redo:
            await redo.click(); await pg.evaluate('window.__osc.frequency.value = 196'); await pg.wait_for_timeout(800)
        check('redo clears a stray low note (was %s)' % stray, redo is not None and await pg.text_content('#r-low') == 'mid1G')
        # Finding 3a: double tap starts only one stream
        pg = await page(b)
        await pg.click('#m-mic'); await pg.click('#m-mic'); await pg.wait_for_timeout(600)
        check('double tap requests the mic once', await pg.evaluate('window.__gum') == 1)
        # Finding 3b: a failure after getUserMedia stops the stream
        pg = await page(b, "window.MediaStream.prototype; const R = AudioContext.prototype.createMediaStreamSource; AudioContext.prototype.createMediaStreamSource = function(s){ if (window.__gum) { throw new Error('boom'); } return R.call(this, s); };")
        await pg.click('#m-mic'); await pg.wait_for_timeout(600)
        check('failure after getUserMedia stops the mic tracks', await pg.evaluate('window.__stopped') >= 1)
        check('failure shows the manual-entry message', 'マイクが使えませんでした' in (await pg.text_content('#m-err')))
        await b.close()
    sys.exit(1 if fails else 0)
asyncio.run(main())
