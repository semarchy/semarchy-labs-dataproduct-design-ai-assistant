# Recipe: list the data product in the Data Product Catalog

**Evidence:** runtime-validated on a SaaS sandbox, October 2026, with `sem-design` 2.0.0
(three deploys of one data product, one data location).

**When:** the data product must appear in the Data Product Catalog, and `sem-design` 2.0
deployed it without listing it there.

**Shape:**
1. Read the deployment endpoint the tenant advertises (no sign-in needed):
   `https://<tenant-root>/.well-known/sem-api`, field `v1.apis.deploy.v1.baseUrl`.
2. Deploy with that full URL (an upgrade of the same data location keeps its data):
   ```bash
   sem-design data-product deploy --data-product-folder src/<DataProduct> \
     --instance-url <tenant-root> --overwrite-deployment-url <that URL> \
     --data-source <ds> --data-location <DL>
   ```
3. Wait for `DL_READY` with a new deployment date (deploy-diagnosis › gateway timeout).

**Traps:**
- Without the flag, `sem-design` 2.0 derives the endpoint from `--instance-url`: the
  deployment succeeds and the catalog does not list the product.
- On the catalog endpoint the CLI reported `Gateway Timeout` on every deploy while the
  deployment succeeded behind it. Never retry before reading the status.
- The data product's MCP server does not need the catalog (sdp-demo-data › mcp-server).
- Ask before every deploy: an upgrade rewrites the data location's model.

**Docs:** reference/cli/design-cli/data-product, guides/use/data-products
