# FiveM import check

- Rules live in `src/lib/fivem-import.ts` (analysis, verdicts, mapping version) and `src/lib/zip-reader.ts`; this folder holds the UI for `/fivem-import`.
- It runs only in the browser: it reads file names, server.cfg (and files it runs with exec) and resource manifests. It never uploads, runs, converts or opens protected (escrow) files, and never keeps secret values. Why: owners' server files and secrets must not leave their device.
- Verdicts follow what the SIXM runtime supports; bump `MAPPING_VERSION` when a verdict changes, and never suggest more seats than `RUNTIME_MAX_SEATS`.
