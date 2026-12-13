2.1 Tier Boundaries

| Container | What Belongs In It                                                                      | Why Separate                                                                                           |
| --------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Frontend  | Nginx serving the static React build; reverse-proxies /api and /health/ready to backend | Independent scaling; frontend changes don't require backend redeploy; presentation layer isolated      |
| Backend   | Node API; business logic; database client                                              | Language/runtime differs from frontend; can scale independently; health endpoint lives here            |
| Database  | PostgreSQL 15                                                                           | Stateful persistence must survive container restarts; separate backup strategy; never exposed publicly |
|           |                                                                                         |                                                                                                        |

Justification: Combining any two tiers makes versioning ambiguous. The client requires knowing "what exact version is running"—separate containers mean each has its own SHA tag, and a frontend-only change doesn't touch the backend image.

2.2 Versioning and Tagging Strategy
Tagging rule: Every image pushed is tagged sha-<first-7-characters-of-GitHub-SHA></first>. No latest tag is ever pushed.

How you know what's live: After deployment, scripts/deploy.sh writes the deployed tag to /opt/formflow/current_version on the VM and passes it to the backend as APP_VERSION. The backend's /health/ready endpoint returns the version in its JSON response body alongside its readiness and database status and is displayed in the frontend's /health route.

Rollback procedure (step by step):

Read previous version from /opt/formflow/previous_version

Export IMAGE_TAG = that previous SHA

Run docker compose -f docker-compose.prod.yml pull

Run docker compose -f docker-compose.prod.yml up -d --remove-orphans

Verify curl http://localhost/health/ready returns the old version

Write old version to current_version

2.3 Secrets Handling Plan

| Secret                         | Where It Lives                                   | Explicitly NOT In                               |
| ------------------------------ | ------------------------------------------------ | ----------------------------------------------- |
| DB_PASSWORD                    | GitHub Actions Secret; injected as env var on VM | Dockerfile, committed compose file, source code |
| DOCKERHUB_USERNAME             | GitHub Actions Secret                            | Repo                                            |
| DOCKERHUB_TOKEN                | GitHub Actions Secret                            | Repo                                            |
| VM_HOST / VM_USER / VM_SSH_KEY | GitHub Actions Secrets                           | Repo                                            |


Written statement: "No secret is hardcoded in any Dockerfile or committed to the repository. The VM's .env equivalent is populated at deploy time from GitHub Secrets by deploy.sh."
