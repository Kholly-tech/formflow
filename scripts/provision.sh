#!/bin/bash
set -euo pipefail

# ===== CONFIGURATION =====
RESOURCE_GROUP="formflow-kola-rg"
LOCATION="southafricanorth"
VM_NAME="formflow-kola-vm"
VM_IMAGE="Canonical:0001-com-ubuntu-minimal-jammy:minimal-22_04-lts-gen2:latest"
ADMIN_USER="azureuser"
# =========================

echo "Creating resource group..."
az group create --name "$RESOURCE_GROUP" --location "$LOCATION"

echo "Creating VM with cloud-init to install Docker..."
az vm create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$VM_NAME" \
  --image Ubuntu2204 \
  --size Standard_B2ats_v2 \
  --admin-username "$ADMIN_USER" \
  --generate-ssh-keys \
  --public-ip-sku Standard \
  --custom-data cloud-init.yaml

echo "Opening port 80 for HTTP traffic..."
az vm open-port \
  --resource-group "$RESOURCE_GROUP" \
  --name "$VM_NAME" \
  --port 80 \
  --priority 100

echo "Provisioning complete."
echo "Public IP:"
az vm show --show-details --resource-group "$RESOURCE_GROUP" --name "$VM_NAME" --query publicIps --output tsv