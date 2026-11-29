import { Permission, registerFileAction } from '@nextcloud/files'
import { ACTION_LABEL, isUserFilesRoot, openNodeLocation } from './lib/location.js'

export const action = {
    id: 'searchlocation-open-item-location',
    displayName: () => ACTION_LABEL,
    iconSvgInline: () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M20 6h-8l-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2m0 12H4V8h16zM13 9v3H8v2h5v3l4-4z"/></svg>',
    enabled: ({ nodes, view }) => view.id === 'search'
        && nodes.length === 1
        && !!nodes[0]?.isDavResource
        && isUserFilesRoot(nodes[0].root)
        && (nodes[0].permissions & Permission.READ) !== 0,
    exec: ({ nodes }) => Promise.resolve(
        openNodeLocation(nodes, window.OCP?.Files?.Router),
    ),
    order: 15,
}

registerFileAction(action)
