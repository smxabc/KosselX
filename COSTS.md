# Cost assumptions

Provider documentation checked November 27, 2026. Local development and runtime use the existing machine. The current alpha requires no paid service, account upgrade, model calls or hosted datastore. Provider limits below apply only if the founder approves the relevant service and the account qualifies.

| Component | Expected alpha use | Provider cost boundary |
| --- | --- | --- |
| Local app, SDK, Verify and MCP | Browser and Node on the existing machine | No external inference, storage or application hosting is required. |
| GitHub Actions | Standard Linux runner, no artifact uploads or package cache | Standard hosted runner compute is free in public repositories. GitHub Free private or internal use draws from $12 USD in shared monthly compute usage. At $0.006/min for standard Linux x64, 2,000 minutes is the compute equivalent if nothing else draws from the allowance. Additional usage can be billed if enabled. [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Optional Cloudflare Pages | Static Direct Upload on an approved project | Requests for static assets incur no per-request fee. Pages Free allows up to 20,000 files and 25 MiB per file. Dashboard drag and drop allows up to 1,000 files. The documented 500 builds per month apply to provider-hosted builds for Git integration. Functions are metered as Workers usage. [Static pricing](https://developers.cloudflare.com/pages/functions/pricing/), [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Direct Upload limits](https://developers.cloudflare.com/pages/get-started/direct-upload/#limits) |
| GitHub Pages | Hosting eligibility reference | GitHub excludes online businesses, e-commerce and sites primarily intended for commercial transactions or SaaS from this free hosting use. The published site limit is 1 GB, with a soft monthly bandwidth limit of 100 GB. GitHub source hosting and Actions have separate terms and limits. [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) |
| Vercel Hobby | Hosting eligibility reference | Hobby is intended for personal, noncommercial use. Verify the plan and agreement before any commercial hosting decision. [Vercel pricing](https://vercel.com/pricing), [Vercel terms](https://vercel.com/legal/terms) |

Cloudflare's static pricing statement covers asset requests. Any live use remains subject to the service terms and the applicable account limits. Custom domains, Cloudflare Access, private CI usage above allowances, remote storage, hosted MCP and model calls need their own cost review before activation. [Cloudflare agreement](https://www.cloudflare.com/terms/)

The founder confirms visibility, billing owner, available allowance and the approved spend before enabling hosted usage. Review usage after the first authorized CI or hosting run and before adopting a paid dependency or plan.
