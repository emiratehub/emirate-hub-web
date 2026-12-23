# Releasing, going back and redeploying

Every release waits for the owner's approval: **Actions > Release > the run > Review deployments > production > Approve and deploy**.

## Automatic
Every merge to `main` that passes CI builds a release (`v2026.12.23-1`, …) and waits for approval. A newer one waiting replaces an older one waiting.

## By hand (#295)
**Actions > Release > Run workflow**, branch `main`, then choose:

| Choice | What happens | When |
|---|---|---|
| **deploy latest main** | Builds `main` as it is now and deploys it | Redeploy after a server problem, or a release that was rejected |
| **go back to the previous release** | Switches to the newest release on the server before the live one (no build, about 20 seconds) | The new release has a problem |
| **deploy a version** + the version | Deploys that release's package from the Releases page | Go back further, or forward again after going back |

Each one switches only to a healthy release: if the new one fails its health check, the old one keeps serving and the run fails.

## Without GitHub
On the server: `~/emirate-hub-web/bin/rollback.sh` (previous release) or `~/emirate-hub-web/bin/rollback.sh v2026.12.22-12`. The server keeps the newest 3 releases.
