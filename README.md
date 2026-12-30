# C# Greeting UI

A small React and TypeScript frontend for the C# Greeting API. This project is
kept in its own repository so the UI and API can be changed and deployed
separately.

## Run a local OIDC provider

The local learning setup uses Keycloak in development mode. It is bound to
`localhost` over HTTP and is not suitable for production.

Create a local-only admin password file and start Keycloak:

```sh
cp .env.keycloak.example .env.keycloak
# Edit .env.keycloak and replace the example password with a local-only password.
docker compose --env-file .env.keycloak up -d
```

Keycloak imports the `testapp1` realm from `keycloak/realm` on first startup.
The OIDC discovery document is available at
<http://localhost:8080/realms/testapp1/.well-known/openid-configuration>, and
the admin console is at <http://localhost:8080/admin>. The realm is intentionally
minimal; configure its client, roles, and test users in the follow-up OIDC setup
issues.

Use either the Compose or KIND setup at a time; both use host port `8080`.

To stop Keycloak while preserving its local data:

```sh
docker compose --env-file .env.keycloak down
```

To discard the local Keycloak database and start over, remove the named
`keycloak_data` volume with `docker compose --env-file .env.keycloak down -v`.
Never use this setup or its HTTP endpoint for production.

### Run Keycloak in kind-dev

The Keycloak Deployment and Service can also run in the existing `kind-dev`
cluster. This setup uses the same local issuer URL as Compose. Keep the
port-forward running while using the browser-based sign-in flow:

```sh
kubectl --context kind-dev create namespace testapp1 --dry-run=client -o yaml |
  kubectl --context kind-dev apply -f -

kubectl --context kind-dev -n testapp1 create secret generic keycloak-admin \
  --from-env-file=.env.keycloak --dry-run=client -o yaml |
  kubectl --context kind-dev apply -f -

kubectl --context kind-dev -n testapp1 create configmap keycloak-realm \
  --from-file=keycloak/realm/testapp1-realm.json \
  --dry-run=client -o yaml |
  kubectl --context kind-dev apply -f -

kubectl --context kind-dev apply -f k8s/keycloak.yaml
kubectl --context kind-dev -n testapp1 rollout status deployment/keycloak
kubectl --context kind-dev -n testapp1 port-forward service/keycloak 8080:8080
```

Open <http://localhost:8080/realms/testapp1/.well-known/openid-configuration>
to verify discovery. The Keycloak issuer remains `http://localhost:8080` for
browser redirects. A backend running inside the cluster should fetch discovery
and signing keys through
`http://keycloak.testapp1.svc.cluster.local:8080/realms/testapp1/.well-known/openid-configuration`
and validate tokens against the public issuer. The deployment enables Keycloak's
dynamic backchannel URLs for this split path. The API OIDC configuration is
handled by Issue #1.

## Run the UI locally

Start the C# API in its repository with:

```sh
dotnet run --urls http://localhost:18081
```

Then, in this repository:

```sh
npm install
npm run dev
```

Open the local Vite address shown in the terminal, usually
<http://localhost:5173>. The UI sends requests to the API at
`http://localhost:18081`. You can change the API address by copying `.env.example`
to `.env.local` and editing `VITE_API_BASE_URL`.

## Run the UI in KIND

These instructions use KIND cluster `dev` through Kubernetes context `kind-dev`.
The C# API and UI are deployed in the shared `testapp1` namespace. Deploy the
API first.

1. Build and load the UI image:

   ```sh
   docker build -t csharp-app-ui:dev --build-arg VITE_API_BASE_URL=http://localhost:18081 .
   kind load docker-image csharp-app-ui:dev --name dev
   ```

2. Deploy the UI:

   ```sh
   kubectl --context kind-dev apply -f k8s/ui.yaml
   kubectl --context kind-dev -n testapp1 rollout status deployment/testapp1-ui
   ```

3. In separate terminals, forward the API and UI ports:

   ```sh
   kubectl --context kind-dev -n testapp1 port-forward service/testapp1-api 18081:80
   ```

   ```sh
   kubectl --context kind-dev -n testapp1 port-forward service/testapp1-ui 18080:80
   ```

4. Open <http://localhost:18080>.

When you change the UI, rebuild and reload the image, then restart its
deployment:

```sh
docker build -t csharp-app-ui:dev --build-arg VITE_API_BASE_URL=http://localhost:18081 .
kind load docker-image csharp-app-ui:dev --name dev
kubectl --context kind-dev -n testapp1 rollout restart deployment/testapp1-ui
kubectl --context kind-dev -n testapp1 rollout status deployment/testapp1-ui
```

The UI deployment and service are defined in [k8s/ui.yaml](k8s/ui.yaml), which
also declares the shared `testapp1` namespace.

### Test the API

`printf '%s\0' ghjeffe bad_user |
xargs -0 -n1 sh -c \
'curl --get --data-urlencode "name=$1" http://localhost:18081/api/greeting`
