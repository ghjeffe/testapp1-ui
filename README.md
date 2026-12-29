# C# Greeting UI

A small React and TypeScript frontend for the C# Greeting API. This project is
kept in its own repository so the UI and API can be changed and deployed
separately.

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
