# Azure Deployment Guide

This branch includes an Azure-ready deployment package for the current microservices repo.

## What was prepared

- `nginx/Dockerfile` so the gateway can be deployed as its own image in Azure.
- `.dockerignore` files to keep local dependencies and build output out of cloud image builds.
- `azure/containerapps/*.yaml` templates for Azure Container Apps.
- `azure/deploy-container-apps.ps1` to build images in Azure Container Registry and deploy the apps.
- `azure/env.example` with the variables you need to fill in before deploying.

## Recommended Azure architecture

- `Azure Container Apps` for:
  - `nginx`
  - `frontend`
  - `service-auth`
  - `service-rendezvous`
  - `service-patients`
  - `service-notifications`
- `Azure Cosmos DB for MongoDB` for the four Mongo databases
- `RabbitMQ` temporarily as a separate service if you want minimum code changes

The current cloud routing model is:

- `nginx` is public
- `frontend` is private
- `nginx` proxies browser traffic to `frontend`
- `nginx` also proxies API calls to the internal backend services

## Before you deploy

1. Create or gather the four Mongo connection strings:
   - users
   - rendezvous
   - patients
   - notifications
2. Decide the public API URL you want the frontend to call.
   - If you expose `nginx`, set `NEXT_PUBLIC_API_URL=https://<your-nginx-domain>`
3. Set a real production `JWT_SECRET`
4. If you keep RabbitMQ, set `RABBITMQ_URI`

## How to deploy

1. Copy `azure/env.example` to your own env file, for example `azure/env.prod`
2. Fill all required values
3. Sign in to Azure CLI
4. Run:

```powershell
.\azure\deploy-container-apps.ps1 -EnvFile .\azure\env.prod -ImageTag v1
```

If you also want RabbitMQ deployed inside Azure Container Apps:

```powershell
.\azure\deploy-container-apps.ps1 -EnvFile .\azure\env.prod -ImageTag v1 -DeployRabbitMq
```

## Notes

- The backend services are configured for internal ingress only.
- `nginx` is the intended public entrypoint.
- `frontend` is deployed as a private service in the current templates and is reached through `nginx`.
- The deployment script assumes Azure CLI with the Container Apps extension available.
