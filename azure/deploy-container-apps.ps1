param(
    [string]$EnvFile = ".\azure\env.example",
    [string]$ImageTag = "latest",
    [switch]$DeployRabbitMq
)

$ErrorActionPreference = "Stop"

function Load-EnvFile {
    param([string]$Path)

    Get-Content $Path | ForEach-Object {
        $line = $_.Trim()
        if (-not $line -or $line.StartsWith("#")) {
            return
        }

        $parts = $line.Split("=", 2)
        if ($parts.Length -eq 2) {
            [System.Environment]::SetEnvironmentVariable($parts[0], $parts[1], "Process")
        }
    }
}

function Require-Env {
    param([string[]]$Names)

    foreach ($name in $Names) {
        if (-not [System.Environment]::GetEnvironmentVariable($name, "Process")) {
            throw "Missing required variable: $name"
        }
    }
}

function Expand-Template {
    param(
        [string]$TemplatePath,
        [string]$OutputPath
    )

    $content = Get-Content $TemplatePath -Raw
    $expanded = [System.Text.RegularExpressions.Regex]::Replace(
        $content,
        '\$\{([A-Z0-9_]+)\}',
        {
            param($match)
            $name = $match.Groups[1].Value
            [System.Environment]::GetEnvironmentVariable($name, "Process")
        }
    )
    Set-Content -Path $OutputPath -Value $expanded
}

Load-EnvFile -Path $EnvFile
[System.Environment]::SetEnvironmentVariable("IMAGE_TAG", $ImageTag, "Process")

Require-Env -Names @(
    "AZURE_LOCATION",
    "RESOURCE_GROUP",
    "CONTAINERAPPS_ENV",
    "ACR_NAME",
    "JWT_SECRET",
    "JWT_EXPIRES_IN",
    "MONGO_URI_USERS",
    "MONGO_URI_RENDEZVOUS",
    "MONGO_URI_PATIENTS",
    "MONGO_URI_NOTIFICATIONS",
    "RABBITMQ_URI",
    "NEXT_PUBLIC_API_URL"
)

if ($DeployRabbitMq) {
    Require-Env -Names @(
        "RABBITMQ_USERNAME",
        "RABBITMQ_PASSWORD"
    )
}

az group create --name $env:RESOURCE_GROUP --location $env:AZURE_LOCATION | Out-Null

$workspaceName = "$($env:CONTAINERAPPS_ENV)-logs"
az monitor log-analytics workspace create `
    --resource-group $env:RESOURCE_GROUP `
    --workspace-name $workspaceName `
    --location $env:AZURE_LOCATION | Out-Null

$workspaceId = az monitor log-analytics workspace show `
    --resource-group $env:RESOURCE_GROUP `
    --workspace-name $workspaceName `
    --query customerId -o tsv

$workspaceKey = az monitor log-analytics workspace get-shared-keys `
    --resource-group $env:RESOURCE_GROUP `
    --workspace-name $workspaceName `
    --query primarySharedKey -o tsv

az containerapp env create `
    --name $env:CONTAINERAPPS_ENV `
    --resource-group $env:RESOURCE_GROUP `
    --location $env:AZURE_LOCATION `
    --logs-workspace-id $workspaceId `
    --logs-workspace-key $workspaceKey | Out-Null

az acr create `
    --name $env:ACR_NAME `
    --resource-group $env:RESOURCE_GROUP `
    --sku Basic `
    --admin-enabled true | Out-Null

$acrLoginServer = az acr show --name $env:ACR_NAME --query loginServer -o tsv
$managedEnvId = az containerapp env show `
    --name $env:CONTAINERAPPS_ENV `
    --resource-group $env:RESOURCE_GROUP `
    --query id -o tsv

[System.Environment]::SetEnvironmentVariable("ACR_LOGIN_SERVER", $acrLoginServer, "Process")
[System.Environment]::SetEnvironmentVariable("MANAGED_ENVIRONMENT_ID", $managedEnvId, "Process")

az acr build --registry $env:ACR_NAME --image "$acrLoginServer/medical-nginx:$ImageTag" --file .\nginx\Dockerfile .\nginx
az acr build --registry $env:ACR_NAME --image "$acrLoginServer/medical-frontend:$ImageTag" --file .\frontend\Dockerfile .\frontend
az acr build --registry $env:ACR_NAME --image "$acrLoginServer/medical-service-auth:$ImageTag" --file .\service-auth\Dockerfile .\service-auth
az acr build --registry $env:ACR_NAME --image "$acrLoginServer/medical-service-rendezvous:$ImageTag" --file .\service-rendezvous\Dockerfile .\service-rendezvous
az acr build --registry $env:ACR_NAME --image "$acrLoginServer/medical-service-patients:$ImageTag" --file .\service-patients\Dockerfile .\service-patients
az acr build --registry $env:ACR_NAME --image "$acrLoginServer/medical-service-notifications:$ImageTag" --file .\service-notifications\Dockerfile .\service-notifications

$renderDir = Join-Path $env:TEMP "medical-app-aca"
New-Item -ItemType Directory -Force -Path $renderDir | Out-Null

$templates = @(
    @{ Name = "service-auth"; Path = ".\azure\containerapps\service-auth.yaml" },
    @{ Name = "service-rendezvous"; Path = ".\azure\containerapps\service-rendezvous.yaml" },
    @{ Name = "service-patients"; Path = ".\azure\containerapps\service-patients.yaml" },
    @{ Name = "service-notifications"; Path = ".\azure\containerapps\service-notifications.yaml" },
    @{ Name = "frontend"; Path = ".\azure\containerapps\frontend.yaml" },
    @{ Name = "nginx"; Path = ".\azure\containerapps\nginx.yaml" }
)

if ($DeployRabbitMq) {
    $templates = @(
        @{ Name = "rabbitmq"; Path = ".\azure\containerapps\rabbitmq.yaml" }
    ) + $templates
}

foreach ($template in $templates) {
    $renderedPath = Join-Path $renderDir "$($template.Name).yaml"
    Expand-Template -TemplatePath $template.Path -OutputPath $renderedPath

    az containerapp up `
        --name $template.Name `
        --resource-group $env:RESOURCE_GROUP `
        --environment $env:CONTAINERAPPS_ENV `
        --yaml $renderedPath | Out-Null
}

Write-Host "Azure Container Apps deployment completed."
Write-Host "Public gateway URL:"
az containerapp show --name nginx --resource-group $env:RESOURCE_GROUP --query properties.configuration.ingress.fqdn -o tsv
