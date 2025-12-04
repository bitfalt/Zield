/**
 * wZEC Token Contract for Ztarknet
 *
 * An ERC20 wrapped ZEC token on Ztarknet.
 * Features:
 * - Standard ERC20 functionality
 * - Relayer-controlled minting from Aztec bridge
 * - Burn mechanism for bridging back to Aztec
 */

use starknet::ContractAddress;

#[starknet::interface]
pub trait IWZEC<TContractState> {
    // ERC20 Standard
    fn name(self: @TContractState) -> ByteArray;
    fn symbol(self: @TContractState) -> ByteArray;
    fn decimals(self: @TContractState) -> u8;
    fn total_supply(self: @TContractState) -> u256;
    fn balance_of(self: @TContractState, account: ContractAddress) -> u256;
    fn allowance(self: @TContractState, owner: ContractAddress, spender: ContractAddress) -> u256;
    fn transfer(ref self: TContractState, recipient: ContractAddress, amount: u256) -> bool;
    fn transfer_from(
        ref self: TContractState,
        sender: ContractAddress,
        recipient: ContractAddress,
        amount: u256
    ) -> bool;
    fn approve(ref self: TContractState, spender: ContractAddress, amount: u256) -> bool;

    // Bridge functions
    fn mint(ref self: TContractState, to: ContractAddress, amount: u256, bridge_nonce: felt252);
    fn burn(ref self: TContractState, amount: u256, aztec_destination: felt252);

    // Admin functions
    fn add_minter(ref self: TContractState, minter: ContractAddress);
    fn remove_minter(ref self: TContractState, minter: ContractAddress);
    fn is_minter(self: @TContractState, address: ContractAddress) -> bool;
}

#[starknet::contract]
pub mod WZEC {
    use starknet::{ContractAddress, get_caller_address};
    use starknet::storage::{
        Map, StorageMapReadAccess, StorageMapWriteAccess, StoragePointerReadAccess,
        StoragePointerWriteAccess,
    };

    // ============================================
    // Storage
    // ============================================

    #[storage]
    struct Storage {
        // ERC20 Storage
        name: ByteArray,
        symbol: ByteArray,
        decimals: u8,
        total_supply: u256,
        balances: Map<ContractAddress, u256>,
        allowances: Map<(ContractAddress, ContractAddress), u256>,

        // Admin
        admin: ContractAddress,
        minters: Map<ContractAddress, bool>,

        // Bridge tracking
        bridge_nonce: felt252,
        used_nonces: Map<felt252, bool>,
    }

    // ============================================
    // Events
    // ============================================

    #[event]
    #[derive(Drop, starknet::Event)]
    pub enum Event {
        Transfer: Transfer,
        Approval: Approval,
        Mint: Mint,
        Burn: Burn,
        MinterAdded: MinterAdded,
        MinterRemoved: MinterRemoved,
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
    pub struct Mint {
        #[key]
        to: ContractAddress,
        amount: u256,
        bridge_nonce: felt252,
    }

    #[derive(Drop, starknet::Event)]
    pub struct Burn {
        #[key]
        from: ContractAddress,
        amount: u256,
        aztec_destination: felt252,
    }

    #[derive(Drop, starknet::Event)]
    pub struct MinterAdded {
        #[key]
        minter: ContractAddress,
    }

    #[derive(Drop, starknet::Event)]
    pub struct MinterRemoved {
        #[key]
        minter: ContractAddress,
    }

    // ============================================
    // Constructor
    // ============================================

    #[constructor]
    fn constructor(ref self: ContractState, admin: ContractAddress) {
        self.name.write("Wrapped ZEC");
        self.symbol.write("wZEC");
        self.decimals.write(8); // Same as ZEC
        self.total_supply.write(0);
        self.admin.write(admin);
        self.minters.write(admin, true);
        self.bridge_nonce.write(0);
    }

    // ============================================
    // Implementation
    // ============================================

    #[abi(embed_v0)]
    impl WZECImpl of super::IWZEC<ContractState> {
        // ERC20 View Functions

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

        fn allowance(
            self: @ContractState, owner: ContractAddress, spender: ContractAddress
        ) -> u256 {
            self.allowances.read((owner, spender))
        }

        // ERC20 Write Functions

        fn transfer(ref self: ContractState, recipient: ContractAddress, amount: u256) -> bool {
            let sender = get_caller_address();
            self._transfer(sender, recipient, amount);
            true
        }

        fn transfer_from(
            ref self: ContractState,
            sender: ContractAddress,
            recipient: ContractAddress,
            amount: u256
        ) -> bool {
            let caller = get_caller_address();
            let current_allowance = self.allowances.read((sender, caller));
            assert(current_allowance >= amount, 'Insufficient allowance');

            self.allowances.write((sender, caller), current_allowance - amount);
            self._transfer(sender, recipient, amount);
            true
        }

        fn approve(ref self: ContractState, spender: ContractAddress, amount: u256) -> bool {
            let owner = get_caller_address();
            self.allowances.write((owner, spender), amount);
            self.emit(Approval { owner, spender, value: amount });
            true
        }

        // Bridge Functions

        fn mint(
            ref self: ContractState, to: ContractAddress, amount: u256, bridge_nonce: felt252
        ) {
            // Verify caller is minter
            let caller = get_caller_address();
            assert(self.minters.read(caller), 'Not authorized minter');

            // Verify nonce not used
            assert(!self.used_nonces.read(bridge_nonce), 'Nonce already used');
            self.used_nonces.write(bridge_nonce, true);

            // Mint tokens
            let current_supply = self.total_supply.read();
            self.total_supply.write(current_supply + amount);

            let current_balance = self.balances.read(to);
            self.balances.write(to, current_balance + amount);

            // Emit events
            self.emit(Transfer { from: starknet::contract_address_const::<0>(), to, value: amount });
            self.emit(Mint { to, amount, bridge_nonce });
        }

        fn burn(ref self: ContractState, amount: u256, aztec_destination: felt252) {
            let caller = get_caller_address();
            let current_balance = self.balances.read(caller);
            assert(current_balance >= amount, 'Insufficient balance');

            // Burn tokens
            self.balances.write(caller, current_balance - amount);

            let current_supply = self.total_supply.read();
            self.total_supply.write(current_supply - amount);

            // Emit events
            self
                .emit(
                    Transfer {
                        from: caller, to: starknet::contract_address_const::<0>(), value: amount
                    }
                );
            self.emit(Burn { from: caller, amount, aztec_destination });
        }

        // Admin Functions

        fn add_minter(ref self: ContractState, minter: ContractAddress) {
            let caller = get_caller_address();
            assert(caller == self.admin.read(), 'Only admin');
            self.minters.write(minter, true);
            self.emit(MinterAdded { minter });
        }

        fn remove_minter(ref self: ContractState, minter: ContractAddress) {
            let caller = get_caller_address();
            assert(caller == self.admin.read(), 'Only admin');
            self.minters.write(minter, false);
            self.emit(MinterRemoved { minter });
        }

        fn is_minter(self: @ContractState, address: ContractAddress) -> bool {
            self.minters.read(address)
        }
    }

    // ============================================
    // Internal Functions
    // ============================================

    #[generate_trait]
    impl InternalImpl of InternalTrait {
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

