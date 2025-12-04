/**
 * Zield Vault Contract
 *
 * An ERC4626-style yield vault for wZEC on Ztarknet.
 * Features:
 * - Deposit wZEC, receive vault shares
 * - Withdraw shares for wZEC + yield
 * - Exchange rate increases as yield accrues
 * - Simple yield generation (admin-controlled for demo)
 */

use starknet::ContractAddress;

#[starknet::interface]
pub trait IZieldVault<TContractState> {
    // ERC4626 Core
    fn asset(self: @TContractState) -> ContractAddress;
    fn total_assets(self: @TContractState) -> u256;
    fn convert_to_shares(self: @TContractState, assets: u256) -> u256;
    fn convert_to_assets(self: @TContractState, shares: u256) -> u256;
    fn max_deposit(self: @TContractState, receiver: ContractAddress) -> u256;
    fn max_withdraw(self: @TContractState, owner: ContractAddress) -> u256;
    fn preview_deposit(self: @TContractState, assets: u256) -> u256;
    fn preview_withdraw(self: @TContractState, assets: u256) -> u256;
    fn deposit(ref self: TContractState, assets: u256, receiver: ContractAddress) -> u256;
    fn withdraw(
        ref self: TContractState, assets: u256, receiver: ContractAddress, owner: ContractAddress
    ) -> u256;

    // ERC20 for shares
    fn name(self: @TContractState) -> ByteArray;
    fn symbol(self: @TContractState) -> ByteArray;
    fn decimals(self: @TContractState) -> u8;
    fn total_supply(self: @TContractState) -> u256;
    fn balance_of(self: @TContractState, account: ContractAddress) -> u256;
    fn transfer(ref self: TContractState, recipient: ContractAddress, amount: u256) -> bool;
    fn approve(ref self: TContractState, spender: ContractAddress, amount: u256) -> bool;

    // Admin functions (for demo yield generation)
    fn add_yield(ref self: TContractState, amount: u256);
    fn get_exchange_rate(self: @TContractState) -> u256;
}

#[starknet::interface]
pub trait IERC20<TContractState> {
    fn transfer(ref self: TContractState, recipient: ContractAddress, amount: u256) -> bool;
    fn transfer_from(
        ref self: TContractState,
        sender: ContractAddress,
        recipient: ContractAddress,
        amount: u256
    ) -> bool;
    fn balance_of(self: @TContractState, account: ContractAddress) -> u256;
}

#[starknet::contract]
pub mod ZieldVault {
    use starknet::{ContractAddress, get_caller_address, get_contract_address};
    use starknet::storage::{
        Map, StorageMapReadAccess, StorageMapWriteAccess, StoragePointerReadAccess,
        StoragePointerWriteAccess,
    };
    use super::{IERC20Dispatcher, IERC20DispatcherTrait};

    // Precision for exchange rate calculations
    const PRECISION: u256 = 1_000_000_000_000_000_000; // 1e18

    // ============================================
    // Storage
    // ============================================

    #[storage]
    struct Storage {
        // Underlying asset (wZEC)
        asset: ContractAddress,

        // Share token details
        name: ByteArray,
        symbol: ByteArray,
        decimals: u8,

        // Share balances
        total_supply: u256,
        balances: Map<ContractAddress, u256>,
        allowances: Map<(ContractAddress, ContractAddress), u256>,

        // Vault accounting
        total_assets_stored: u256, // Total wZEC in vault

        // Admin
        admin: ContractAddress,
    }

    // ============================================
    // Events
    // ============================================

    #[event]
    #[derive(Drop, starknet::Event)]
    pub enum Event {
        Deposit: Deposit,
        Withdraw: Withdraw,
        Transfer: Transfer,
        Approval: Approval,
        YieldAdded: YieldAdded,
    }

    #[derive(Drop, starknet::Event)]
    pub struct Deposit {
        #[key]
        sender: ContractAddress,
        #[key]
        owner: ContractAddress,
        assets: u256,
        shares: u256,
    }

    #[derive(Drop, starknet::Event)]
    pub struct Withdraw {
        #[key]
        sender: ContractAddress,
        #[key]
        receiver: ContractAddress,
        #[key]
        owner: ContractAddress,
        assets: u256,
        shares: u256,
    }

    #[derive(Drop, starknet::Event)]
    pub struct Transfer {
        #[key]
        from: ContractAddress,
        #[key]
        to: ContractAddress,
        value: u256,
    }

    #[derive(Drop, starknet::Event)]
    pub struct Approval {
        #[key]
        owner: ContractAddress,
        #[key]
        spender: ContractAddress,
        value: u256,
    }

    #[derive(Drop, starknet::Event)]
    pub struct YieldAdded {
        amount: u256,
        new_total_assets: u256,
    }

    // ============================================
    // Constructor
    // ============================================

    #[constructor]
    fn constructor(ref self: ContractState, asset: ContractAddress, admin: ContractAddress) {
        self.asset.write(asset);
        self.name.write("Zield Vault wZEC");
        self.symbol.write("zvZEC");
        self.decimals.write(8); // Same as wZEC
        self.total_supply.write(0);
        self.total_assets_stored.write(0);
        self.admin.write(admin);
    }

    // ============================================
    // Implementation
    // ============================================

    #[abi(embed_v0)]
    impl ZieldVaultImpl of super::IZieldVault<ContractState> {
        // ERC4626 View Functions

        fn asset(self: @ContractState) -> ContractAddress {
            self.asset.read()
        }

        fn total_assets(self: @ContractState) -> u256 {
            self.total_assets_stored.read()
        }

        fn convert_to_shares(self: @ContractState, assets: u256) -> u256 {
            let supply = self.total_supply.read();
            if supply == 0 {
                assets // 1:1 when empty
            } else {
                (assets * supply) / self.total_assets_stored.read()
            }
        }

        fn convert_to_assets(self: @ContractState, shares: u256) -> u256 {
            let supply = self.total_supply.read();
            if supply == 0 {
                shares // 1:1 when empty
            } else {
                (shares * self.total_assets_stored.read()) / supply
            }
        }

        fn max_deposit(self: @ContractState, receiver: ContractAddress) -> u256 {
            // No limit for demo
            0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff
        }

        fn max_withdraw(self: @ContractState, owner: ContractAddress) -> u256 {
            self.convert_to_assets(self.balances.read(owner))
        }

        fn preview_deposit(self: @ContractState, assets: u256) -> u256 {
            self.convert_to_shares(assets)
        }

        fn preview_withdraw(self: @ContractState, assets: u256) -> u256 {
            let supply = self.total_supply.read();
            let total = self.total_assets_stored.read();
            if total == 0 {
                assets
            } else {
                // Round up for withdrawals
                (assets * supply + total - 1) / total
            }
        }

        // ERC4626 Write Functions

        fn deposit(ref self: ContractState, assets: u256, receiver: ContractAddress) -> u256 {
            let caller = get_caller_address();
            let shares = self.convert_to_shares(assets);

            // Transfer wZEC from caller to vault
            let asset_token = IERC20Dispatcher { contract_address: self.asset.read() };
            asset_token.transfer_from(caller, get_contract_address(), assets);

            // Update accounting
            let current_assets = self.total_assets_stored.read();
            self.total_assets_stored.write(current_assets + assets);

            // Mint shares
            self._mint(receiver, shares);

            self.emit(Deposit { sender: caller, owner: receiver, assets, shares });

            shares
        }

        fn withdraw(
            ref self: ContractState,
            assets: u256,
            receiver: ContractAddress,
            owner: ContractAddress
        ) -> u256 {
            let caller = get_caller_address();
            let shares = self.preview_withdraw(assets);

            // Check allowance if not owner
            if caller != owner {
                let current_allowance = self.allowances.read((owner, caller));
                assert(current_allowance >= shares, 'Insufficient allowance');
                self.allowances.write((owner, caller), current_allowance - shares);
            }

            // Check balance
            let owner_balance = self.balances.read(owner);
            assert(owner_balance >= shares, 'Insufficient shares');

            // Burn shares
            self._burn(owner, shares);

            // Update accounting
            let current_assets = self.total_assets_stored.read();
            self.total_assets_stored.write(current_assets - assets);

            // Transfer wZEC to receiver
            let asset_token = IERC20Dispatcher { contract_address: self.asset.read() };
            asset_token.transfer(receiver, assets);

            self.emit(Withdraw { sender: caller, receiver, owner, assets, shares });

            shares
        }

        // ERC20 for shares

        fn name(self: @ContractState) -> ByteArray {
            self.name.read()
        }

        fn symbol(self: @ContractState) -> ByteArray {
            self.symbol.read()
        }

        fn decimals(self: @ContractState) -> u8 {
            self.decimals.read()
        }

        fn total_supply(self: @ContractState) -> u256 {
            self.total_supply.read()
        }

        fn balance_of(self: @ContractState, account: ContractAddress) -> u256 {
            self.balances.read(account)
        }

        fn transfer(ref self: ContractState, recipient: ContractAddress, amount: u256) -> bool {
            let sender = get_caller_address();
            self._transfer(sender, recipient, amount);
            true
        }

        fn approve(ref self: ContractState, spender: ContractAddress, amount: u256) -> bool {
            let owner = get_caller_address();
            self.allowances.write((owner, spender), amount);
            self.emit(Approval { owner, spender, value: amount });
            true
        }

        // Admin Functions

        fn add_yield(ref self: ContractState, amount: u256) {
            let caller = get_caller_address();
            assert(caller == self.admin.read(), 'Only admin');

            // For demo: admin can add yield to simulate returns
            // In production, this would come from actual DeFi strategies
            let current = self.total_assets_stored.read();
            self.total_assets_stored.write(current + amount);

            self.emit(YieldAdded { amount, new_total_assets: current + amount });
        }

        fn get_exchange_rate(self: @ContractState) -> u256 {
            let supply = self.total_supply.read();
            if supply == 0 {
                PRECISION
            } else {
                (self.total_assets_stored.read() * PRECISION) / supply
            }
        }
    }

    // ============================================
    // Internal Functions
    // ============================================

    #[generate_trait]
    impl InternalImpl of InternalTrait {
        fn _mint(ref self: ContractState, to: ContractAddress, amount: u256) {
            let current_supply = self.total_supply.read();
            self.total_supply.write(current_supply + amount);

            let current_balance = self.balances.read(to);
            self.balances.write(to, current_balance + amount);

            self
                .emit(
                    Transfer { from: starknet::contract_address_const::<0>(), to, value: amount }
                );
        }

        fn _burn(ref self: ContractState, from: ContractAddress, amount: u256) {
            let current_balance = self.balances.read(from);
            assert(current_balance >= amount, 'Insufficient balance');
            self.balances.write(from, current_balance - amount);

            let current_supply = self.total_supply.read();
            self.total_supply.write(current_supply - amount);

            self
                .emit(
                    Transfer {
                        from, to: starknet::contract_address_const::<0>(), value: amount
                    }
                );
        }

        fn _transfer(
            ref self: ContractState,
            sender: ContractAddress,
            recipient: ContractAddress,
            amount: u256
        ) {
            let sender_balance = self.balances.read(sender);
            assert(sender_balance >= amount, 'Insufficient balance');

            self.balances.write(sender, sender_balance - amount);

            let recipient_balance = self.balances.read(recipient);
            self.balances.write(recipient, recipient_balance + amount);

            self.emit(Transfer { from: sender, to: recipient, value: amount });
        }
    }
}

