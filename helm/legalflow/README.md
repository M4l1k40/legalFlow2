# LegalFlow Helm chart

This chart installs the initial local slice in one namespace: gateway, user-service,
case-service, client-service, PostgreSQL, RabbitMQ, and Keycloak. PostgreSQL hosts
separate `client_db`, `case_db`, and `keycloak` databases with separate application
credentials. A post-install/post-upgrade hook creates the generated Keycloak
realm after the server becomes ready. The realm representation includes the
generated user-service service account and only its required
`realm-management` roles; no role grant is performed through an admin API call.
The hook creates the realm only when it does not exist; it does not reconcile an
already-existing realm.

## Pinned tool versions

- Minikube `v1.39.0`, Kubernetes `v1.36.1`, and containerd runtime.
- Helm `v4.3.2`, matching the Helm generation pinned in Argo CD `v3.6.4`
  ([`hack/tool-versions.sh`](https://github.com/argoproj/argo-cd/blob/v3.6.4/hack/tool-versions.sh)).
  The official Windows AMD64 archive SHA-256 verified during installation was
  `77c5c782aaef1abbfafe75b88412d2b6df8e4a36d14522273397f0d02c6ecc29`.
- Kubeconform `v0.8.0`; the official Windows AMD64 archive SHA-256 verified
  during installation was
  `e3f56102bcf4f50b034a567e2482a1c5330799983ddd655952310211aef73d93`.

The chart was validated against Kubernetes `1.36.1`. Argo CD `v3.6.4` supports
Kubernetes `v1.36` in its tested-version matrix
([release-3.6 installation docs](https://argo-cd.readthedocs.io/en/release-3.6/operator-manual/installation/#tested-versions)).
Argo CD is used only as the source for the Helm version in this phase; it is not
installed here.

## Local image test

Build the four backend images from their existing Dockerfiles. The case-service
build uses the additional `events` context:

```powershell
docker buildx build --load -f backend\gateway\Dockerfile -t legalflow/gateway:phase3-local backend\gateway
docker buildx build --load -f backend\services\user-service\Dockerfile -t legalflow/user-service:phase3-local backend\services\user-service
docker buildx build --load -f backend\services\client-service\Dockerfile -t legalflow/client-service:phase3-local backend\services\client-service
docker buildx build --load --build-context events=.\infrastructure\legalflow-events -f backend\services\case-service\Dockerfile -t legalflow/case-service:phase3-local backend\services\case-service
docker build -f infrastructure\keycloak\Dockerfile -t legalflow/keycloak:phase3-local infrastructure\keycloak
```

Load the local images into Minikube's containerd node:

```powershell
minikube image load legalflow/gateway:phase3-local
minikube image load legalflow/user-service:phase3-local
minikube image load legalflow/client-service:phase3-local
minikube image load legalflow/case-service:phase3-local
minikube image load legalflow/keycloak:phase3-local
```

The ignored `values-local.yaml` uses those tags and `imagePullPolicy: Never` for
locally built images. PostgreSQL and RabbitMQ retain `IfNotPresent`.

## Secrets and local staging install

Run `infrastructure/scripts/create-secrets.ps1 -Namespace legalflow-staging`.
Generated values are stored under the Git-ignored root `.secrets/` directory and
are not printed. The script uses cryptographically random secret values and
creates these Kubernetes Secrets: `legalflow-postgres-credentials`,
`legalflow-rabbitmq-credentials`, `legalflow-keycloak-admin`,
`legalflow-user-service-client`, and `legalflow-realm-import`. No secret is
passed as a build argument or committed. It creates a separate realm and local
secret file for each environment; the realm template contains no human user.

```powershell
helm lint helm/legalflow -f helm/legalflow/values-staging.yaml -f helm/legalflow/values-local.yaml
helm template legalflow-staging helm/legalflow --namespace legalflow-staging --kube-version 1.36.1 -f helm/legalflow/values-staging.yaml -f helm/legalflow/values-local.yaml
```

Validate the rendered manifests with kubeconform, then install and verify the
staging release. The chart rendered 18 Kubernetes resources, all accepted by
strict kubeconform validation for Kubernetes `1.36.1`.

```powershell
helm template legalflow-staging helm/legalflow --namespace legalflow-staging --kube-version 1.36.1 -f helm/legalflow/values-staging.yaml -f helm/legalflow/values-local.yaml | kubeconform -strict -kubernetes-version 1.36.1 -summary
helm upgrade --install legalflow-staging helm/legalflow --namespace legalflow-staging --wait --timeout 15m -f helm/legalflow/values-staging.yaml -f helm/legalflow/values-local.yaml
kubectl get pods,services,statefulsets,pvc -n legalflow-staging
```

Use port-forwarding for local checks; no ingress add-on is required for this phase.
The staging issuer is `http://localhost:8080/realms/legalflow-staging`; in-cluster
services fetch JWKs through `http://keycloak:8080`.

## Health probes and test evidence

| Component | Port | Probe endpoint / command |
| --- | ---: | --- |
| Gateway | 9000 | Startup `/actuator/health`; liveness `/actuator/health/liveness`; readiness `/actuator/health/readiness` |
| User-service | 8090 | Startup/readiness `/actuator/health`; liveness TCP |
| Case-service | 8082 | Startup/readiness `/actuator/health`; liveness TCP |
| Client-service | 8081 | Startup/readiness `/actuator/health`; liveness TCP |
| Keycloak | 8080, management 9000 | Management `/health/started`, `/health/live`, `/health/ready` |
| PostgreSQL | 5432 | `pg_isready` against the local server |
| RabbitMQ | 5672 | `rabbitmq-diagnostics -q ping` |

During the staging test, the OIDC discovery endpoint returned issuer
`http://localhost:8080/realms/legalflow-staging`; gateway liveness/readiness and
the gateway, user-service, case-service, and client-service Actuator health
endpoints returned `UP`. These checks verify availability, not authenticated
business flows. The pre-existing staging realm was created during an earlier
test run, so the service-account role mappings in that persisted realm have not
been verified; the chart's create-only hook will not update them.

Before handing this namespace to Argo CD, remove only the Helm-managed workload
resources with:

```powershell
helm uninstall legalflow-staging --namespace legalflow-staging
kubectl get pvc -n legalflow-staging
```

Verify that `data-postgres-0` and `data-rabbitmq-0` remain `Bound`. Do not delete
the claims: Minikube's `standard` StorageClass uses reclaim policy `Delete`.

## Resource and storage notes

The proposed per-environment requests/limits are: gateway 256/512 Mi, user-service
256/512 Mi, case-service 384/768 Mi, client-service 256/512 Mi, PostgreSQL
256/512 Mi, RabbitMQ 128/384 Mi, and Keycloak 384/768 Mi. This totals 1,920 Mi
requests and 3,968 Mi limits per full environment, excluding the brief bootstrap
Job. Keep only one full environment active at a time on the 10 GiB Minikube node.

StatefulSet PVCs use `whenDeleted: Retain` and `whenScaled: Retain`. Uninstalling
the Helm release removes its workloads but leaves PostgreSQL and RabbitMQ claims
and data intact. Reinstalling the same release in the namespace reuses those
stable claim names. The Minikube `standard` StorageClass uses reclaim policy
`Delete`; the backing volume is therefore retained only while its PVC exists.
Do not delete the PVCs as part of this test.

Production image references are intentionally blank until immutable published
references exist. `images-staging.yaml` and `images-production.yaml` keep image
references separate from environment configuration. This phase installs no
Argo CD, creates no GitHub workflows, and does not push changes.
