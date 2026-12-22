# Draft: zooberiahsystems.com

<!-- zoolanding-hub-routing:start -->
## Zoolanding Knowledge Router

Shared procedures are routed through the Zoolandingpage hub. Start with [AGENTS.md](AGENTS.md) and open only the document needed for the current task.

| Task | Read |
| --- | --- |
| Edit draft content or routes | Local `site-config.json`, page JSON, and task-specific local docs |
| Create or bootstrap a draft | [ai-notes/how-to/create-secure-draft-repo.md](https://github.com/LynxPardelle/zoolandingpage/blob/main/ai-notes/how-to/create-secure-draft-repo.md) |
| Promote, deploy, or configure branches | [Hub lifecycle guide and local `.github/workflows/`](https://github.com/LynxPardelle/zoolandingpage/blob/main/docs/11-draft-lifecycle.md) |
| Upload public assets | [docs/12-public-assets-and-file-uploads.md](https://github.com/LynxPardelle/zoolandingpage/blob/main/docs/12-public-assets-and-file-uploads.md) |
| Configure domains or aliases | [docs/13-managed-alias-front-door.md](https://github.com/LynxPardelle/zoolandingpage/blob/main/docs/13-managed-alias-front-door.md) |
| Work across repositories | [docs/repository-map.md](https://github.com/LynxPardelle/zoolandingpage/blob/main/docs/repository-map.md) |

Critical repository-specific safety, deployment, and rollback rules remain local.
<!-- zoolanding-hub-routing:end -->

Sanitized, Spanish source for the ZooBeriah Systems consulting website.

## Start Here

- AI and contributor routing: [AGENTS.md](AGENTS.md)
- Verified domain, branches, environments, and required variables: [draft-repo.config.json](draft-repo.config.json)
- Draft routes and payload: `site-config.json` and the corresponding page directories
- Deployment implementation: [.github/workflows/](.github/workflows/) and [tools/deploy-draft.mjs](tools/deploy-draft.mjs)
- Shared authoring, safety, release, asset, and alias guidance: [Zoolandingpage documentation hub](https://github.com/LynxPardelle/zoolandingpage/blob/main/docs/README.md)

Read only the task-specific route in `AGENTS.md`; do not duplicate shared hub procedures here.

## Scope And Preview

- Routes: `/`, `/servicios`, `/sitios-web`, `/tiendas-en-linea`, `/soluciones-para-negocios`, `/proyectos`, `/productos`, `/contacto`, `/blog`, `/blog/web`, `/blog/:categorySlug/:articleSlug`, and `/404`; `/landingpages` permanently redirects to `/sitios-web`.
- Primary navigation: Servicios, Sitios web, Tiendas en línea, Software a medida, Productos, Proyectos, Blog, and Contacto. The website menu links to ZooLandingPage, ZooSitioWeb, ZooBlog, and the published-site catalogue; the software menu links to its overview, restaurants, inventory, and request tracking. Mobile navigation and the footer expose the same 14 destinations.
- Dedicated web services: `/servicios/zoolandingpage`, `/servicios/zoositioweb`, and `/servicios/zooblog`, with scope, process, questions, contextual guides, and WhatsApp contact.
- Audiovisual production at `/servicios/produccion-audiovisual` includes a static comparison, user-initiated playback and a WhatsApp quote selector for services, products and campaigns.
- Custom operations consultations: `/soluciones-para-negocios/restaurantes`, `/soluciones-para-negocios/inventario`, and `/soluciones-para-negocios/seguimiento-de-solicitudes`
- B2B consulting starts at `/servicios/consultoria-b2b`. Its decision guides live under `/servicios/` at `integracion-pedidos-erp`, `automatizacion-de-procesos`, `aplicaciones-empresariales`, `ia-documental`, `analitica-operativa` and `arquitectura-aws`. The existing store, inventory and quotation pages cover related steps.
- `/demostraciones` uses local interaction scopes. The quote and fulfillment walkthrough simulates two independent products. No external orders, account access or ERP operations occur. Keep external examples separate from simulations and private pilots.
- Full simulations at `/demostraciones/cotitrama` and `/demostraciones/surtironda` open in separate tabs. Use document media for these links because the normal internal link component navigates in the current tab. Keep resource paths relative to the site root. Each page uses its own in-memory scope and fictional points with no monetary value.
- Edit `tools/build-product-demos.mjs` and run `node tools/build-product-demos.mjs` from the draft root to regenerate the simulators. The other eight exercises use the scenarios in `tools/lib/exercise-demos.mjs` and their visual evidence in `tools/lib/exercise-panels.mjs`. The generator groups identical field variants and panels. Keep conditions in sync with the scenario and verify each branch at mobile and desktop widths, including the two narrow-screen jump controls. Match every picker option to one dedicated route under `/demostraciones/` and keep its document link inside the persistent exercise introduction. Each route models a bounded sequence of decisions and exceptions with synthetic records. Keep private applications, uploads and exports outside the public walkthroughs. CSV and JSON examples are synthetic, selectable text. A contact draft may identify the product but must omit the exercise answers and any case data. The generator reuses the diagram styles, buttons, evaluation link and page structure from `demostraciones`. Run `node tools/build-product-demos.mjs --check` and `node --test tests/*.test.mjs` before release. Only JSON content is deployed.
- Language: Spanish (`es`)
- Environments: protected `test` and `production` promotion
- Shared preview: `https://test.zoolandingpage.com.mx/?draftDomain=zooberiahsystems.com`
- Production canonical: `https://zooberiahsystems.com`

The production site uses the apex as canonical and redirects `www`. Analytics use first-party collection with consent. The catalogs reuse existing public images from the Zoolanding asset CDN and the linked product sites.

Catalog releases use the protected `dev -> test -> main` promotion workflow. Confirm the deployed version in GitHub Actions and on the live site.

`/productos` lists RoadMap2U, Despensa Lista, and GTR Lab. The `/sitios-web` selection contains 35 pages: guitar classes, Zoolandingpage, ZooSitioWeb, four music courses including Music Business, and 28 masterclasses. It also retains the web service's scope, process, and frequently asked questions. GTR Lab appears in the product catalogue. Other discovered pages remain outside the runtime payload until selected for the catalog.
