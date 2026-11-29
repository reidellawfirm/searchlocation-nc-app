import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

const testDom = new JSDOM('<html><head><base href="https://cloud.test/"></head></html>', { url: 'https://cloud.test/' })
globalThis.window = testDom.window
globalThis.document = testDom.window.document
globalThis.location = testDom.window.location
window._oc_webroot = ''
const { getGlobalFileId, getLocationUrl, openNodeLocation } = await import('../../src/lib/location.js')

function result({ id = 'files', href = 'https://cloud.test/index.php/f/123' } = {}) {
    const dom = new JSDOM(`<div id="unified-search"><div class="result"><h4 class="result-title" id="unified-search-result-${id}"></h4><ul class="result-items" aria-labelledby="unified-search-result-${id}"><li class="result-item"><div class="list-item"><a class="list-item__anchor" href="${href}"></a></div></li></ul></div></div>`, { url: 'https://cloud.test/' })
    return dom.window.document.querySelector('li.result-item')
}

test('accepts a core Files global-search result by file ID', () => {
    assert.equal(getGlobalFileId(result()), '123')
})

test('accepts Files partial matches and heading fallback', () => {
    const dom = new JSDOM(`<div id="unified-search"><div class="result"><h4 class="result-title" id="unified-search-result-unfiltered-files"></h4><ul class="result-items"><li class="result-item"><a class="list-item__anchor" href="/f/987"></a></li></ul></div></div>`, { url: 'https://cloud.test/nextcloud/' })
    assert.equal(getGlobalFileId(dom.window.document.querySelector('li')), '987')
})

test('rejects non-file, external, malformed, and non-file-link results', () => {
    for (const element of [
        result({ id: 'contacts' }),
        result({ href: 'https://evil.example/f/123' }),
        result({ href: 'https://cloud.test/apps/files/f/123' }),
        result({ href: 'https://cloud.test/f/not-a-number' }),
        result({ href: 'not a valid url %' }),
    ]) {
        assert.equal(getGlobalFileId(element), null)
    }
})

test('builds a backend location URL without opening a viewer', () => {
    const url = getLocationUrl('42')
    assert.equal(new URL(url).pathname, '/index.php/apps/searchlocation_nc_app/location/42')
    assert.equal(new URL(url).origin, 'https://cloud.test')
    assert.doesNotMatch(url, /openfile|opendetails/)
    for (const invalid of ['0', '../42', true, null, '1x']) {
        assert.throws(() => getLocationUrl(invalid), TypeError)
    }
})

test('opens a file parent with its file ID selected in the same Files router', () => {
    let call
    const returned = openNodeLocation([{ fileid: 123, dirname: '/Projects/A & B', root: '/files/alice', isDavResource: true }], { goToRoute: (...args) => { call = args } })
    assert.equal(returned, null)
    assert.deepEqual(call, [null, { view: 'files', fileid: '123' }, { dir: '/Projects/A & B' }])
    assert.equal(call[2].openfile, undefined)
})

test('opens a folder parent instead of entering the folder', () => {
    let call
    openNodeLocation([{ fileid: '42', dirname: '/Projects', basename: 'Subfolder', root: '/files/alice', isDavResource: true }], { goToRoute: (...args) => { call = args } })
    assert.deepEqual(call[2], { dir: '/Projects' })
})

test('rejects missing, multiple, external-root, or malformed nodes', () => {
    const router = { goToRoute: () => assert.fail('must not navigate') }
    assert.equal(openNodeLocation([], router), false)
    assert.equal(openNodeLocation([{}, {}], router), false)
    assert.equal(openNodeLocation([{ fileid: 1, dirname: '/', root: '/files', isDavResource: true }], null), false)
    for (const node of [
        { fileid: 1, dirname: '/', root: '/files/alice' },
        { fileid: 1, dirname: '/', root: '/files_trashbin/alice', isDavResource: true },
        { fileid: 0, dirname: '/', root: '/files/alice', isDavResource: true },
        { fileid: '1x', dirname: '/', root: '/files/alice', isDavResource: true },
        { fileid: true, dirname: '/', root: '/files/alice', isDavResource: true },
        { fileid: null, dirname: '/', root: '/files/alice', isDavResource: true },
    ]) {
        assert.equal(openNodeLocation([node], router), false)
    }
})
