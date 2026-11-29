import test from 'node:test'
import assert from 'node:assert/strict'

import { JSDOM } from 'jsdom'

const dom = new JSDOM('<html><head></head></html>', { url: 'https://cloud.test/' })
globalThis.document = dom.window.document
globalThis.window = dom.window
window.OCP = { Files: { Router: { goToRoute: () => {} } } }
const { action } = await import('../../src/files-search.js')
const { getFileActions, Permission } = await import('@nextcloud/files')

const node = { fileid: 1, dirname: '/', root: '/files/alice', isDavResource: true, permissions: Permission.READ }
const context = (nodes = [node], view = { id: 'search' }) => ({ nodes, view })

test('registers one visible native Files-search action', () => {
    assert.equal(action.id, 'searchlocation-open-item-location')
    assert.equal(action.default, undefined)
    assert.equal(action.displayName(), 'Open item location')
    assert.equal(getFileActions().some((candidate) => candidate.id === action.id), true)
})

test('enables the action for file and folder search results with read access', () => {
    assert.equal(action.enabled(context()), true)
    assert.equal(action.enabled(context([{ ...node, type: 'folder' }])), true)
    assert.equal(action.enabled(context([node], { id: 'files' })), false)
    assert.equal(action.enabled(context([{ ...node, permissions: Permission.NONE }])), false)
    assert.equal(action.enabled(context([])), false)
    assert.equal(action.enabled(context([{ ...node, root: '/files_trashbin/alice' }])), false)
})

test('delegates navigation to the shared location implementation', async () => {
    assert.equal(await action.exec(context()), null)
})
