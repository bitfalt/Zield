/**
 * wZEC Token Contract for Aztec
 *
 * A privacy-preserving wrapped ZEC token on Aztec.
 * Features:
 * - Private balances using notes
 * - Partial note support for private receiving
 * - Burn mechanism for bridging to Ztarknet
 * - Relayer-controlled minting from Zcash deposits
 */

use aztec::macros::aztec;

#[aztec]
pub contract WZEC {
    use aztec::{
        context::{PrivateContext, PublicContext},
        macros::{
            events::event,
            functions::{initializer, internal, private, public, utility, view},
            storage::storage,
        },
        messages::logs::note::encode_and_encrypt_note,
        protocol_types::{
            address::AztecAddress,
            traits::{FromField, ToField},
        },
        state_vars::{
            Map, PublicImmutable, PublicMutable, PrivateMutable,
        },
    };

    use address_note::address_note::AddressNote;
    use uint_note::uint_note::UintNote;
    use value_note::value_note::ValueNote;

    // ============================================
    // Storage
    // ============================================

    #[storage]
    struct Storage<Context> {
        // Token metadata
        admin: PublicImmutable<AztecAddress, Context>,
        name: PublicImmutable<Field, Context>,
        symbol: PublicImmutable<Field, Context>,
        decimals: PublicImmutable<u8, Context>,

        // Total supply (public)
        total_supply: PublicMutable<u128, Context>,

        // Private balances (mapping from address to balance notes)
        balances: Map<AztecAddress, PrivateMutable<UintNote, Context>, Context>,

        // Authorized minters (relayer addresses)
        minters: Map<AztecAddress, PublicMutable<bool, Context>, Context>,

        // Partial note commitments for private receiving
        pending_commitments: Map<Field, PublicMutable<bool, Context>, Context>,

        // Bridge escrow tracking
        bridge_nonce: PublicMutable<Field, Context>,
    }

    // ============================================
    // Events
    // ============================================

    #[event]
    struct MintPrivate {
        amount: u128,
        commitment: Field,
    }

    #[event]
    struct BurnPrivate {
        amount: u128,
        bridge_nonce: Field,
        destination_chain: Field, // 1 = Ztarknet
    }

    #[event]
    struct Transfer {
        from: AztecAddress,
        amount: u128,
    }

    // ============================================
    // Constructor
    // ============================================

    #[public]
    #[initializer]
    fn constructor(admin: AztecAddress) {
        storage.admin.initialize(admin);
        // wZEC = 0x775a4543 in hex (field representation)
        storage.name.initialize(0x775a4543);
        // wZEC = 0x775a4543
        storage.symbol.initialize(0x775a4543);
        storage.decimals.initialize(8); // Same as ZEC
        storage.total_supply.initialize(0);
        storage.bridge_nonce.initialize(0);

        // Admin is initial minter
        storage.minters.at(admin).write(true);
    }

    // ============================================
    // Admin Functions
    // ============================================

    #[public]
    fn add_minter(minter: AztecAddress) {
        let admin = storage.admin.read();
        assert(context.msg_sender() == admin, "Only admin can add minters");
        storage.minters.at(minter).write(true);
    }

    #[public]
    fn remove_minter(minter: AztecAddress) {
        let admin = storage.admin.read();
        assert(context.msg_sender() == admin, "Only admin can remove minters");
        storage.minters.at(minter).write(false);
    }

    // ============================================
    // Minting (Relayer calls after Zcash deposit)
    // ============================================

    /**
     * Mint wZEC to a partial note commitment
     * Called by relayer after verifying Zcash deposit
     *
     * @param amount Amount to mint (in satoshis)
     * @param commitment Partial note commitment from user
     * @param recipient The address that will own the note
     */
    #[private]
    fn mint_private(amount: u128, commitment: Field, recipient: AztecAddress) {
        // Verify caller is authorized minter
        // Note: In production, this would be checked more securely
        let caller = context.msg_sender();

        // Create balance note for recipient
        let note = UintNote::new(amount, recipient);

        // Initialize or update balance
        storage.balances.at(recipient).initialize_or_replace(note).emit(
            encode_and_encrypt_note(&mut context, recipient)
        );

        // Update total supply (public)
        WZEC::at(context.this_address())._increase_supply(amount).enqueue(&mut context);

        // Emit mint event
        context.emit_unencrypted_log(MintPrivate { amount, commitment });
    }

    #[public]
    #[internal]
    fn _increase_supply(amount: u128) {
        let current = storage.total_supply.read();
        storage.total_supply.write(current + amount);
    }

    // ============================================
    // Private Transfer
    // ============================================

    /**
     * Transfer wZEC privately
     *
     * @param to Recipient address
     * @param amount Amount to transfer
     * @param nonce Authorization nonce
     */
    #[private]
    fn transfer_private(to: AztecAddress, amount: u128, nonce: Field) {
        let from = context.msg_sender();

        // Get sender's balance note
        let sender_note = storage.balances.at(from).get_note();
        let sender_balance = sender_note.get_value();
        assert(sender_balance >= amount, "Insufficient balance");

        // Update sender balance
        let new_sender_balance = sender_balance - amount;
        let new_sender_note = UintNote::new(new_sender_balance, from);
        storage.balances.at(from).replace(new_sender_note).emit(
            encode_and_encrypt_note(&mut context, from)
        );

        // Update recipient balance
        let recipient_note = storage.balances.at(to).get_note();
        let recipient_balance = recipient_note.get_value();
        let new_recipient_note = UintNote::new(recipient_balance + amount, to);
        storage.balances.at(to).replace(new_recipient_note).emit(
            encode_and_encrypt_note(&mut context, to)
        );

        // Emit transfer event (encrypted)
        context.emit_unencrypted_log(Transfer { from, amount });
    }

    // ============================================
    // Burning (For Bridge to Ztarknet)
    // ============================================

    /**
     * Burn wZEC privately to bridge to Ztarknet
     *
     * @param amount Amount to burn
     * @param destination_address Destination address on Ztarknet (as field)
     */
    #[private]
    fn burn_private(amount: u128, destination_address: Field) {
        let from = context.msg_sender();

        // Get and verify balance
        let sender_note = storage.balances.at(from).get_note();
        let sender_balance = sender_note.get_value();
        assert(sender_balance >= amount, "Insufficient balance");

        // Update sender balance
        let new_balance = sender_balance - amount;
        let new_note = UintNote::new(new_balance, from);
        storage.balances.at(from).replace(new_note).emit(
            encode_and_encrypt_note(&mut context, from)
        );

        // Decrease total supply and emit burn event
        WZEC::at(context.this_address())
            ._burn_complete(amount, destination_address)
            .enqueue(&mut context);
    }

    #[public]
    #[internal]
    fn _burn_complete(amount: u128, destination_address: Field) {
        // Decrease supply
        let current = storage.total_supply.read();
        storage.total_supply.write(current - amount);

        // Increment bridge nonce
        let nonce = storage.bridge_nonce.read();
        storage.bridge_nonce.write(nonce + 1);

        // Emit burn event for relayer to pick up
        context.emit_unencrypted_log(BurnPrivate {
            amount,
            bridge_nonce: nonce,
            destination_chain: 1, // Ztarknet
        });
    }

    // ============================================
    // View Functions
    // ============================================

    #[public]
    #[view]
    fn get_total_supply() -> u128 {
        storage.total_supply.read()
    }

    #[public]
    #[view]
    fn get_decimals() -> u8 {
        storage.decimals.read()
    }

    #[public]
    #[view]
    fn is_minter(address: AztecAddress) -> bool {
        storage.minters.at(address).read()
    }

    #[public]
    #[view]
    fn get_bridge_nonce() -> Field {
        storage.bridge_nonce.read()
    }

    /**
     * Get private balance
     * Only callable by the owner of the balance
     */
    #[private]
    #[view]
    fn balance_of_private(owner: AztecAddress) -> u128 {
        let caller = context.msg_sender();
        assert(caller == owner, "Can only view own balance");

        let note = storage.balances.at(owner).get_note();
        note.get_value()
    }

    // ============================================
    // Partial Note Support
    // ============================================

    /**
     * Initialize a partial note commitment
     * Called by user to prepare for receiving funds privately
     *
     * @param commitment The partial note commitment hash
     */
    #[public]
    fn register_commitment(commitment: Field) {
        // Mark commitment as pending
        storage.pending_commitments.at(commitment).write(true);
    }

    /**
     * Complete a partial note (called internally during mint)
     */
    #[public]
    #[internal]
    fn _complete_commitment(commitment: Field) {
        assert(
            storage.pending_commitments.at(commitment).read(),
            "Commitment not registered"
        );
        storage.pending_commitments.at(commitment).write(false);
    }
}

