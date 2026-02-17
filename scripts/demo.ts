import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Crud } from "../target/types/crud";
import { Keypair, PublicKey, SystemProgram } from '@solana/web3.js';
import fs from 'fs';

async function runDemo() {
	console.log("starting simple CRUD demo....");

	const clusterUrl = "http://127.0.0.1:8899";
	const connection = new anchor.web3.Connection(clusterUrl, "confirmed");

	const walletPath = "/home/kev/.config/solana/id.json";

	let walletKeypair: Keypair;
		try {
		walletKeypair = Keypair.fromSecretKey(Buffer.from(JSON.parse(fs.readFileSync(walletPath, {encoding: 'utf-8'}))));
	} catch (error) {
		console.error('ERROR reading wallet file');
		process.exit(1);
	}

	const wallet = new anchor.Wallet(walletKeypair);
	const provider = new anchor.AnchorProvider(connection, wallet, {commitment: "confirmed"});
	anchor.setProvider(provider);
	const userPublicKey = provider.wallet.publicKey;
	console.log(`LOADED WALLED: ${userPublicKey.toBase58()}`);
	
	const program = anchor.workspace.crud as any;
	if (!program?.programId) {
		console.error("FAILED TO LOAD WORKSPACE");
		process.exit(1);
	}
	console.log(`Loaded Program CORRECTLY: ${program.programId.toBase58()}`);


	const [profilePda, bump] = await PublicKey.findProgramAddress(
		[Buffer.from("profile"), userPublicKey.toBuffer()],
		program.programId
	);
	console.log(`PDA: ${profilePda.toBase58()}`);

  // 1. Create
  const initialUsername = "DemoUser";
  const initialAge = 30;
  try {
    console.log(`\n[1] Creating profile (User: ${initialUsername}, Age: ${initialAge})...`);
    const accounts = {
      profile: profilePda,
      user: userPublicKey,
      systemProgram: SystemProgram.programId,
    };
    const tx = await program.methods
      .createProfile(initialUsername, initialAge)
      .accounts(accounts as any) // Use 'as any'
      .rpc();
    console.log(`✅ Create Tx: ${tx}`);
    await provider.connection.confirmTransaction(tx, "confirmed");
  } catch (error) {
    if (error.toString().includes("already in use") || (error.logs && error.logs.some(log => log.includes("already in use")))) {
      console.log("⚠️ Profile already exists.");
    } else { console.error("❌ Error creating profile:", error); return; }
  }

  // 2. Read
  try {
    console.log("\n[2] Reading profile...");
    const profileData = await program.account.userProfile.fetch(profilePda);
    console.log(`   👤 Username: ${(profileData as any).username}, Age: ${(profileData as any).age}`);
  } catch (error) { console.error("❌ Error reading profile:", error); return; }

  // 3. Update
  const updatedUsername = "UpdatedUser";
  const updatedAge = 31;
  try {
    console.log(`\n[3] Updating profile (User: ${updatedUsername}, Age: ${updatedAge})...`);
    const accounts = { profile: profilePda, owner: userPublicKey };
    const tx = await program.methods
      .updateProfile(updatedUsername, updatedAge)
      .accounts(accounts as any) // Use 'as any'
      .rpc();
    console.log(`✅ Update Tx: ${tx}`);
    await provider.connection.confirmTransaction(tx, "confirmed");
  } catch (error) { console.error("❌ Error updating profile:", error); return; }

  // 4. Read Again
  try {
    console.log("\n[4] Reading updated profile...");
    const updatedData = await program.account.userProfile.fetch(profilePda);
    console.log(`   👤 Username: ${(updatedData as any).username}, Age: ${(updatedData as any).age}`);
  } catch (error) { console.error("❌ Error reading updated profile:", error); return; }

  // 5. Delete
  try {
    console.log("\n[5] Deleting profile...");
    const accounts = { profile: profilePda, owner: userPublicKey };
    const tx = await program.methods
      .deleteProfile()
      .accounts(accounts as any) // Use 'as any'
      .rpc();
    console.log(`✅ Delete Tx: ${tx}`);
    await provider.connection.confirmTransaction(tx, "confirmed");
  } catch (error) { console.error("❌ Error deleting profile:", error); return; }

  // 6. Verify Delete
  try {
    console.log("\n[6] Verifying deletion...");
    await program.account.userProfile.fetch(profilePda);
    console.error("❌ Verification FAILED: Account still exists!");
  } catch (error) {
    if (error.message.includes("Account does not exist") || error.message.includes("could not find account")) {
      console.log("✅ Verification SUCCESS: Account deleted.");
    } else { console.error("❌ Unexpected error during verification:", error); }
  }

  console.log("\n🏁 Demo finished.");
}

runDemo().catch(err => {
  console.error("🔥 Script failed:", err);
  process.exit(1);
});
