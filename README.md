# Search Location for Nextcloud

**Search Location** adds **Open item location** to file and folder results in Nextcloud global search and Files search. It opens the item's **containing folder** in the same tab and highlights the item without opening its viewer. Folder results open their parent folder too.

- Nextcloud **34 and 35** (developed against **34.0.5**)
- No setup, indexing, cron job, or extra file permissions
- File IDs are resolved on the server within the current user's files
- Compiled frontend assets are included; no build tools are needed to install it

## Install

1. Download `searchlocation_nc_app-1.0.0.tar.gz` from the [v1.0.0 release](https://github.com/reidellawfirm/searchlocation-nc-app/releases/tag/v1.0.0).
2. Extract it into your Nextcloud app directory, normally `apps/` or `custom_apps/`. The resulting folder must be named `searchlocation_nc_app`.
3. As the Nextcloud system user, enable it:

   ```bash
   php occ app:enable searchlocation_nc_app
   ```

4. Clear your browser cache if an older frontend asset was cached, then run a file search.

In **global search**, open the three-dot menu on a Files result and choose **Open item location**. In **Files → Search**, the same action appears in the result's file-actions menu.

## Uninstall

```bash
php occ app:disable searchlocation_nc_app
php occ app:remove searchlocation_nc_app
```

## Implementation and compatibility

Nextcloud 34's Files search exposes native file actions, which this app uses. Its global-search result component has no action extension slot; the app adds a scoped Vue action menu only to results from the core `files` provider. It uses the provider's real `/f/{fileId}` link, never filenames or private Vue state, and reacts safely when search results are reused for a new query.

The backend redirects to the native Files route with `fileid` and the resolved parent `dir`, and deliberately omits `openfile` and `opendetails`. Unavailable or malformed IDs produce a 404. The app does not add search providers, handle non-file results, or expose a public endpoint.

Global-search integration relies on the Nextcloud 34 result structure, so it should be smoke-tested after major Nextcloud upgrades. Live-instance UI testing is still recommended before broad rollout.

## Develop and verify

```bash
npm ci
npm run build
npm test
npx playwright install chromium  # once, for the optional compiled-UI test
npm run test:browser
npm run package
```

The package script creates `dist/searchlocation_nc_app-1.0.0.tar.gz` with exactly one app root directory and excludes development dependencies, tests, and source maps.

## License

AGPL-3.0-or-later. See [LICENSE](LICENSE).
