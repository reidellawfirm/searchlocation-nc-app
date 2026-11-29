import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = fileURLToPath(new URL('../../', import.meta.url))
const bundle = readFileSync(`${root}js/searchlocation_nc_app-global-search.js`)
const style = readFileSync(`${root}css/searchlocation_nc_app-global-search.css`)
const fixture = (webroot = '') => `<!doctype html><html><head data-webroot="${webroot}"><link rel="stylesheet" href="/apps/searchlocation_nc_app/css/searchlocation_nc_app-global-search.css"></head><body><div id="unified-search" class="unified-search-menu"></div><div class="unified-search-modal-root"><div class="result"><h4 id="unified-search-result-files" class="result-title">Files</h4><ul class="result-items" aria-labelledby="unified-search-result-files"><li class="result-item"><div class="list-item"><a class="list-item__anchor" href="${webroot}/index.php/f/123"><div class="list-item-content__name">Contract.pdf</div></a></div></li><li class="result-item"><div class="list-item"><a class="list-item__anchor" href="${webroot}/f/456"><div class="list-item-content__name">Projects</div></a></div></li></ul></div><div class="result"><h4 id="unified-search-result-contacts" class="result-title">Contacts</h4><ul class="result-items" aria-labelledby="unified-search-result-contacts"><li class="result-item"><div class="list-item"><a class="list-item__anchor" href="/f/999"></a></div></li></ul></div></div><script>window._oc_webroot=${JSON.stringify(webroot)}</script><script src="/apps/searchlocation_nc_app/js/searchlocation_nc_app-global-search.js"></script></body></html>`

const server = createServer((request, response) => {
    if (request.url.startsWith('/apps/searchlocation_nc_app/js/')) {
        response.writeHead(200, { 'Content-Type': 'application/javascript' })
        response.end(bundle)
    } else if (request.url.endsWith('.css')) {
        response.writeHead(200, { 'Content-Type': 'text/css' })
        response.end(style)
    } else {
        response.writeHead(200, { 'Content-Type': 'text/html' })
        response.end(fixture(request.url.startsWith('/nextcloud') ? '/nextcloud' : ''))
    }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const address = server.address()
const base = `http://127.0.0.1:${address.port}`
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 700 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto(`${base}/`, { waitUntil: 'networkidle' })
    await page.waitForSelector('.searchlocation-nc-app__actions button')
    assert.equal(await page.locator('.searchlocation-nc-app__actions').count(), 2, 'only Files results receive actions')
    const trigger = page.locator('.searchlocation-nc-app__actions button').first()
    await trigger.click()
    const link = page.locator('a.action-link').filter({ hasText: 'Open item location' })
    await link.waitFor({ state: 'visible' })
    assert.equal(new URL(await link.getAttribute('href')).pathname, '/index.php/apps/searchlocation_nc_app/location/123')
    assert.equal(new URL(await link.getAttribute('href')).origin, new URL(page.url()).origin)
    assert.equal(await link.getAttribute('target'), '_self')
    assert.equal(await page.locator('.searchlocation-nc-app__actions').count(), 2, 'menu rendering does not duplicate actions')

    // Simulate core's index-keyed DOM reuse after another search.
    await page.locator('.list-item__anchor').first().evaluate((element) => { element.href = '/f/789'; element.textContent = 'Replacement.txt' })
    await page.waitForFunction(() => document.querySelector('.searchlocation-nc-app__actions')?.dataset.searchlocationFileId === '789')
    await page.locator('.searchlocation-nc-app__actions button').first().click()
    const replacementLink = page.locator('a.action-link').filter({ hasText: 'Open item location' })
    await replacementLink.waitFor({ state: 'visible' })
    assert.equal(new URL(await replacementLink.getAttribute('href')).pathname, '/index.php/apps/searchlocation_nc_app/location/789')
    assert.deepEqual(errors, [], 'no frontend runtime errors')
    await page.screenshot({ path: `${root}dist/global-search-test.png` })

    await page.goto(`${base}/nextcloud/`, { waitUntil: 'networkidle' })
    await page.waitForSelector('.searchlocation-nc-app__actions button')
    await page.locator('.searchlocation-nc-app__actions button').first().click()
    const subdirectoryLink = page.locator('a.action-link').filter({ hasText: 'Open item location' })
    await subdirectoryLink.waitFor({ state: 'visible' })
    assert.equal(new URL(await subdirectoryLink.getAttribute('href')).pathname, '/nextcloud/index.php/apps/searchlocation_nc_app/location/123')
    console.log('PASS: compiled global-search UI, filtering, same-tab URL, DOM reuse, and subdirectory webroot')
} finally {
    await browser.close()
    await new Promise((resolve) => server.close(resolve))
}
