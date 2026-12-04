# Horror Aesthetic AI

The website's recommendation form and the Android app use the existing `horror-guide` Cloudflare Worker. Both clients build a catalogue shortlist locally. Runtime, pace and viewing-history filters are applied before sending the shortlist to Workers AI. The Worker can return ranked film codes. The client also accepts replies from the earlier deployment.

The Wrangler configuration targets the existing `horror-guide` Worker and selects Llama 3.3 70B through Workers AI. To activate automatic deployments, add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as repository Actions secrets for the Cloudflare account that owns that Worker. The account-scoped token needs access to deploy Workers and use Workers AI. Run **Deploy Horror Aesthetic AI** once from the Actions tab. Later changes to the Worker deploy on pushes to `main`.
