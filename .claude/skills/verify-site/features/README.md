# hermenaut site feature map

Routes are relative to `BASE_URL` (`http://127.0.0.1:<port>/hermenaut`; the basePath comes from `site/apps/web/next.config.js`). Source: `site/apps/web/src/app/`.

| Feature | Route(s) | File | Last proved |
|---|---|---|---|
| Company directory (today's movers, search, filters, sort) | `/` | [directory.md](directory.md) | 2026-12-04 |
| Company page (living brief / no-brief record) | `/c/<slug>/` | [company-page.md](company-page.md) | 2026-12-04 |
| Metrics sheet (rank by any column, filters, CSV) | `/metrics/` | [metrics.md](metrics.md) | 2026-12-04 |
| Today: all editions index | `/digests/` | [digests-index.md](digests-index.md) | 2026-12-04 |
| Edition detail (what moved, signal filter, pager) | `/digests/<YYYY-MM-DD>/` | [digest-detail.md](digest-detail.md) | 2026-12-04 |
| About & method, header, footer, not-found | `/about/`, every route | [about.md](about.md) | 2026-12-04 |

Cross-cutting: the edition strip (`EDITION <date> · <n> companies moved · <n> signals`) heads `/`, `/digests/` and every edition page; "moved in the latest edition" is highlighted on the directory, company page and metrics sheet. The build-data step (`site/apps/web/scripts/build-data.mjs`) feeds all of them.
