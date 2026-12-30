# Private hosting

**Nothing has been deployed or published.** These are instructions for a later, explicitly authorized private deployment. No account creation, repository publication, spending or external data access is part of the current build.

## Build output

```bash
npm ci
npm run check
npm run build
```

Upload the contents of `dist/` to a static host or serve it behind an access-controlled reverse proxy. `base: './'` supports both a domain root and a subpath. The game has no backend, service worker, PWA manifest, telemetry or runtime API dependency.

Preview locally before handing over the folder:

```bash
npm run preview
```

Serve over HTTP(S), not `file://`.

## Privacy

An unlisted URL is not access control. A client-side password in the JavaScript bundle is also not real privacy. If access must be restricted, configure authentication at the hosting/proxy layer, for example an identity-aware proxy or the host's access-control feature. Keep credentials and secret configuration out of the repository and out of the static bundle.

HTTPS is recommended and may be required by browser features. There are no required cross-origin resources.

## Saves and origin changes

`localStorage` is scoped to scheme, host and port. Moving from a local preview to a private domain starts with fresh settings/saves. Changing the domain or path host does not migrate an existing save. Back up/export is not currently implemented. Clearing site data removes progress.

## Release checklist before an authorized deployment

1. Run `npm run check` and the full Chromium E2E suite, including the long playthrough.
2. Review the latest screenshots and documentation for honest limitations.
3. Test Firefox/WebKit and real mobile devices if those acceptance gates are required.
4. Complete an audio audition and address any progression blockers.
5. Confirm asset provenance and resolve any title/trademark concerns before broader distribution.
6. Decide whether debug hooks must be absent: a normal `npm run build` is the non-debug build. Do not use the Playwright `VITE_DEBUG=1` build as a private release by accident.
7. Upload only `dist/`, not source maps, secrets, test reports or local evidence unless intentionally shared.
8. Verify routing/subpath asset loading, HTTPS, access control and save behaviour on the actual private origin.

## Rollback

Keep the previous `dist/` artefact and its commit/reference. Because saves are versioned but not cloud-migrated, test upgrades against existing local data or clearly communicate that site data may need to be cleared. No automatic rollback or deployment infrastructure is provided.