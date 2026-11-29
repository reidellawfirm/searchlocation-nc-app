import { generateUrl, getRootUrl } from '@nextcloud/router'

export const APP_ID = 'searchlocation_nc_app'
export const ACTION_LABEL = 'Open item location'

export function isUserFilesRoot(root) {
    return root === '/files' || root?.startsWith('/files/') === true
}

/** The standard Files search provider is the only global-search section we enhance. */
export function isFilesSection(element) {
    const labelledBy = element.getAttribute('aria-labelledby') || ''
    if (labelledBy === 'unified-search-result-files'
        || labelledBy === 'unified-search-result-unfiltered-files') {
        return true
    }

    const heading = element.closest('.result')?.querySelector('.result-title')
    return heading?.id === 'unified-search-result-files'
        || heading?.id === 'unified-search-result-unfiltered-files'
}

/** Extract only the provider's real file ID; never guess from a title or URL. */
export function getGlobalFileId(resultElement) {
    const section = resultElement.closest('ul.result-items')
    if (!section || !isFilesSection(section)) {
        return null
    }

    const resultLink = resultElement.querySelector('a.list-item__anchor')
    const resourceUrl = resultLink?.getAttribute('href')
    if (!resourceUrl) {
        return null
    }

    let url
    let base
    try {
        base = new URL(resultElement.ownerDocument.baseURI)
        url = new URL(resourceUrl, base)
    } catch {
        return null
    }

    if (url.origin !== base.origin) {
        return null
    }

    // Core FilesSearchProvider links to {webroot}/f/{fileid}, optionally
    // through index.php. Do not accept an arbitrary app URL ending in /f/id.
    const webroot = resultElement.ownerDocument.querySelector('head')?.dataset
        ?.webroot || globalThis.window?._oc_webroot || ''
    if (webroot && !url.pathname.startsWith(`${webroot}/`)) {
        return null
    }
    const pathWithinNextcloud = url.pathname.slice(webroot.length)
    const match = pathWithinNextcloud.match(/^(?:\/index\.php)?\/f\/(\d+)\/?$/)
    if (!match || !/^[1-9]\d*$/.test(match[1])) {
        return null
    }

    return match[1]

}

export function getLocationUrl(fileId) {
    if (!/^[1-9]\d*$/.test(String(fileId))) {
        throw new TypeError('A positive numeric file ID is required')
    }
    const baseUrl = `${window.location.protocol}//${window.location.host}${getRootUrl()}`
    return generateUrl(`/apps/${APP_ID}/location/${fileId}`, {}, { baseURL: baseUrl })
}

/** Use the public Files router, with no viewer or sidebar query parameters. */
export function openNodeLocation(nodes, router) {
    if (!Array.isArray(nodes) || nodes.length !== 1 || !nodes[0]) {
        return false
    }
    const node = nodes[0]
    if (!node.isDavResource || !/^[1-9]\d*$/.test(String(node.fileid ?? ''))
        || typeof node.dirname !== 'string' || !isUserFilesRoot(node.root)) {
        return false
    }
    if (!router || typeof router.goToRoute !== 'function') {
        return false
    }

    router.goToRoute(
        null,
        { view: 'files', fileid: String(node.fileid) },
        { dir: node.dirname || '/' },
    )
    return null
}
