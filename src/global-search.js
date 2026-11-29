import { startGlobalSearchIntegration } from './lib/globalSearch.js'

// Init scripts run after core's DOM-ready initialization. A short retry also
// covers installations where the header is mounted after third-party scripts.
let attempts = 0
function initialize() {
    if (startGlobalSearchIntegration() || ++attempts >= 100) {
        return
    }
    window.setTimeout(initialize, 50)
}

initialize()
