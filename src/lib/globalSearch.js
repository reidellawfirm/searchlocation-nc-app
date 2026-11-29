import { createApp, h } from 'vue'
import NcActions from '@nextcloud/vue/components/NcActions'
import NcActionLink from '@nextcloud/vue/components/NcActionLink'
import { ACTION_LABEL, getGlobalFileId, getLocationUrl } from './location.js'

const ACTION_CLASS = 'searchlocation-nc-app__actions'

function removeAction(container) {
    container?.__searchLocationApp?.unmount()
    container?.remove()
}

export function enhanceGlobalSearchResults(documentObject = document) {
    documentObject.querySelectorAll('#unified-search li.result-item, .unified-search-modal-root li.result-item').forEach((result) => {
        const fileId = getGlobalFileId(result)
        const existing = result.querySelector(`:scope > .list-item > .${ACTION_CLASS}`)
        if (existing?.dataset.searchlocationFileId === fileId) {
            return
        }

        // Vue keys results by array index and may reuse the same DOM for a new
        // result. Never leave an action pointing at the previous file ID.
        removeAction(existing)
        if (!fileId) {
            return
        }

        const listItem = result.querySelector(':scope > .list-item')
        if (!listItem) {
            return
        }
        const container = documentObject.createElement('div')
        container.className = ACTION_CLASS
        container.dataset.searchlocationFileId = fileId
        const title = result.querySelector('.list-item-content__name')?.textContent || 'search result'
        const app = createApp({
            render: () => h(NcActions, {
                forceMenu: true,
                ariaLabel: `Actions for ${title}`,
                variant: 'tertiary',
            }, () => h(NcActionLink, {
                href: getLocationUrl(fileId),
                target: '_self',
                icon: 'icon-folder',
                closeAfterClick: true,
            }, () => ACTION_LABEL)),
        })
        container.__searchLocationApp = app
        app.mount(container)
        listItem.append(container)
    })
}

export function startGlobalSearchIntegration(documentObject = document) {
    const root = documentObject.querySelector('.unified-search-menu, #unified-search, .unified-search-modal-root')
    if (!root || root.dataset.searchlocationObserved === 'true') {
        return false
    }

    root.dataset.searchlocationObserved = 'true'
    let scheduled = false
    const update = () => {
        if (scheduled) {
            return
        }
        scheduled = true
        requestAnimationFrame(() => {
            scheduled = false
            enhanceGlobalSearchResults(documentObject)
        })
    }

    const observer = new MutationObserver(update)
    // NcDialog teleports results to body, outside the header's search element.
    observer.observe(documentObject.body, {
        attributes: true,
        attributeFilter: ['href', 'aria-labelledby'],
        childList: true,
        subtree: true,
    })
    update()
    return true
}
