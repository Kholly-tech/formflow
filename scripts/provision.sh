#!/bin/bash
set -euo pipefail

# Resolve the directory where this script lives
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ===== CONFIGURATION =====
RESOURCE_GROUP="formflow-kola-rg"
LOCATION="southafricanorth"
VM_NAME="formflow-kola-vm"
VM_IMAGE="Canonical:0001-com-ubuntu-minimal-jammy:minimal-22_04-lts-gen2:latest"
ADMIN_USER="azureuser"
CLOUD_INIT_FILE="$SCRIPT_DIR/cloud-init.yaml"
SSH_KEY_PATH="$HOME/.ssh/${VM_NAME}_id_ed25519"
# =========================

if [[ ! -f "$CLOUD_INIT_FILE" ]]; then
  echo "Error: cloud-init.yaml not found at $CLOUD_INIT_FILE" >&2
  exit 1
fi

echo "Generating new passphrase-less SSH key at $SSH_KEY_PATH..."
mkdir -p "$HOME/.ssh"
chmod 700 "$HOME/.ssh"
rm -f "$SSH_KEY_PATH" "${SSH_KEY_PATH}.pub"
ssh-keygen -t ed25519 -f "$SSH_KEY_PATH" -N "" -C "$ADMIN_USER@$VM_NAME"
chmod 600 "$SSH_KEY_PATH"

echo "Creating resource group..."
az group create --name "$RESOURCE_GROUP" --location "$LOCATION"

echo "Creating VM with cloud-init to install Docker..."
az vm create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$VM_NAME" \
  --image "$VM_IMAGE" \
  --size Standard_B2ats_v2 \
  --admin-username "$ADMIN_USER" \
  --ssh-key-values "${SSH_KEY_PATH}.pub" \
  --public-ip-sku Standard \
  --custom-data "$CLOUD_INIT_FILE"

echo "Opening port 80 for HTTP traffic..."
az vm open-port \
  --resource-group "$RESOURCE_GROUP" \
  --name "$VM_NAME" \
  --port 80 \
  --priority 100

PUBLIC_IP=$(az vm show --show-details --resource-group "$RESOURCE_GROUP" --name "$VM_NAME" --query publicIps --output tsv)

echo "Provisioning complete."
echo "Public IP: $PUBLIC_IP"
echo "Connect with: ssh -i $SSH_KEY_PATH $ADMIN_USER@$PUBLIC_IP"
