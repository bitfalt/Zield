/**
 * Deploy script for Ztarknet contracts
 *
 * Usage:
 *   npx ts-node scripts/deploy.ts
 *
 * Requires environment variables:
 *   - ZTARKNET_RPC_URL: RPC endpoint
 *   - ZTARKNET_PRIVATE_KEY: Deployer private key
 *   - ZTARKNET_ACCOUNT_ADDRESS: Deployer account address
 */

import { RpcProvider, Account, Contract, json, CallData, stark } from 'starknet';
import fs from 'fs';
import path from 'path';

async function main() {
  console.log('=== Ztarknet Contract Deployment ===\n');

  // Load environment
  const rpcUrl = process.env.ZTARKNET_RPC_URL || 'https://ztarknet-madara.d.karnot.xyz';
  const privateKey = process.env.ZTARKNET_PRIVATE_KEY;
  const accountAddress = process.env.ZTARKNET_ACCOUNT_ADDRESS;

  if (!privateKey || !accountAddress) {
    throw new Error('Missing ZTARKNET_PRIVATE_KEY or ZTARKNET_ACCOUNT_ADDRESS');
  }

  // Initialize provider and account
  const provider = new RpcProvider({ nodeUrl: rpcUrl });
  const account = new Account(provider, accountAddress, privateKey);

  console.log('RPC URL:', rpcUrl);
  console.log('Deployer:', accountAddress);
  console.log('');

  // Check if compiled artifacts exist
  const wzecSierraPath = path.join(__dirname, '../target/dev/wzec.contract_class.json');
  const wzecCasmPath = path.join(__dirname, '../target/dev/wzec.compiled_contract_class.json');
  const vaultSierraPath = path.join(__dirname, '../target/dev/vault.contract_class.json');
  const vaultCasmPath = path.join(__dirname, '../target/dev/vault.compiled_contract_class.json');

  const artifactsMissing =
    !fs.existsSync(wzecSierraPath) ||
    !fs.existsSync(wzecCasmPath) ||
    !fs.existsSync(vaultSierraPath) ||
    !fs.existsSync(vaultCasmPath);

  if (artifactsMissing) {
    console.log('Artifacts not found. Please compile contracts first:');
    console.log('  cd packages/ztarknet-contracts && scarb build');
    console.log('');
    console.log('Using placeholder deployment for demo...\n');

    // Output placeholder addresses for demo
    const demoAddresses = {
      wzec: '0x0' + stark.randomAddress().slice(2),
      vault: '0x0' + stark.randomAddress().slice(2),
    };

    console.log('Demo contract addresses (NOT DEPLOYED):');
    console.log('  wZEC:', demoAddresses.wzec);
    console.log('  Vault:', demoAddresses.vault);

    // Save to file
    const outputPath = path.join(__dirname, '../deployments.json');
    fs.writeFileSync(outputPath, JSON.stringify(demoAddresses, null, 2));
    console.log('\nSaved to:', outputPath);
    return;
  }

  // Load compiled contracts
  console.log('Loading compiled contracts...');
  const wzecSierra = json.parse(fs.readFileSync(wzecSierraPath, 'utf-8'));
  const wzecCasm = json.parse(fs.readFileSync(wzecCasmPath, 'utf-8'));
  const vaultSierra = json.parse(fs.readFileSync(vaultSierraPath, 'utf-8'));
  const vaultCasm = json.parse(fs.readFileSync(vaultCasmPath, 'utf-8'));

  // Deploy wZEC
  console.log('\nDeploying wZEC token...');
  const wzecConstructorCalldata = CallData.compile({
    name: 'Wrapped ZEC',
    symbol: 'wZEC',
    decimals: 8,
    admin: accountAddress,
  });

  const wzecDeclareResponse = await account.declare({
    contract: wzecSierra,
    casm: wzecCasm,
  });

  console.log('  Class hash:', wzecDeclareResponse.class_hash);
  await provider.waitForTransaction(wzecDeclareResponse.transaction_hash);

  const wzecDeployResponse = await account.deployContract({
    classHash: wzecDeclareResponse.class_hash,
    constructorCalldata: wzecConstructorCalldata,
  });

  await provider.waitForTransaction(wzecDeployResponse.transaction_hash);
  const wzecAddress = wzecDeployResponse.contract_address;
  console.log('  Address:', wzecAddress);

  // Deploy Vault
  console.log('\nDeploying Vault...');
  const vaultConstructorCalldata = CallData.compile({
    asset: wzecAddress,
    name: 'Zield Vault Share',
    symbol: 'zZEC',
  });

  const vaultDeclareResponse = await account.declare({
    contract: vaultSierra,
    casm: vaultCasm,
  });

  console.log('  Class hash:', vaultDeclareResponse.class_hash);
  await provider.waitForTransaction(vaultDeclareResponse.transaction_hash);

  const vaultDeployResponse = await account.deployContract({
    classHash: vaultDeclareResponse.class_hash,
    constructorCalldata: vaultConstructorCalldata,
  });

  await provider.waitForTransaction(vaultDeployResponse.transaction_hash);
  const vaultAddress = vaultDeployResponse.contract_address;
  console.log('  Address:', vaultAddress);

  // Output
  console.log('\n=== Deployment Complete ===');
  console.log('wZEC:', wzecAddress);
  console.log('Vault:', vaultAddress);

  // Save deployment addresses
  const deployments = {
    network: 'ztarknet',
    rpcUrl,
    timestamp: new Date().toISOString(),
    contracts: {
      wzec: {
        address: wzecAddress,
        classHash: wzecDeclareResponse.class_hash,
      },
      vault: {
        address: vaultAddress,
        classHash: vaultDeclareResponse.class_hash,
      },
    },
  };

  const outputPath = path.join(__dirname, '../deployments.json');
  fs.writeFileSync(outputPath, JSON.stringify(deployments, null, 2));
  console.log('\nSaved to:', outputPath);

  // Output environment variables
  console.log('\n=== Environment Variables ===');
  console.log(`WZEC_ZTARKNET_ADDRESS=${wzecAddress}`);
  console.log(`VAULT_ADDRESS=${vaultAddress}`);
}

main().catch(console.error);

