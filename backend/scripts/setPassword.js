/*
 * Sets a user's password directly in a database, for when email reset is not available.
 * Run it yourself: `npm run set-password`. Nothing typed here is printed or saved to disk.
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import readline from "node:readline";

const terminal = Boolean(process.stdin.isTTY);
let hidden = false;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal });
const writeOutput = rl._writeToOutput?.bind(rl);
// While a secret is typed, show only the question.
rl._writeToOutput = (text) => {
  if (!hidden) writeOutput?.(text);
};
const lines = rl[Symbol.asyncIterator]();

async function ask(question, { secret = false } = {}) {
  process.stdout.write(question);
  hidden = secret;
  const { value = "" } = await lines.next();
  hidden = false;
  if (secret || !terminal) process.stdout.write("\n");
  return value.trim();
}

function passwordProblem(password) {
  if (password.length < 8) return "at least 8 characters";
  if (!/[A-Z]/.test(password)) return "one uppercase letter";
  if (!/[a-z]/.test(password)) return "one lowercase letter";
  if (!/[0-9]/.test(password)) return "one number";
  return "";
}

try {
  const uri = process.env.TARGET_MONGO_URI || (await ask("MongoDB connection string (hidden): ", { secret: true }));
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) throw new Error("That is not a MongoDB connection string.");
  const email = (await ask("Account email: ")).toLowerCase();
  if (!email.includes("@")) throw new Error("Enter a valid email.");

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 20000 });
  const users = mongoose.connection.collection("users");
  const user = await users.findOne({ email }, { projection: { _id: 1 } });
  if (!user) {
    throw new Error(`No account with that email in database "${mongoose.connection.name}". Create it on the signup page instead.`);
  }

  const password = await ask("New password (hidden): ", { secret: true });
  const problem = passwordProblem(password);
  if (problem) throw new Error(`The password needs ${problem}.`);
  if ((await ask("Repeat new password (hidden): ", { secret: true })) !== password) throw new Error("The passwords do not match.");

  await users.updateOne(
    { _id: user._id },
    {
      $set: { password: await bcrypt.hash(password, 12), passwordChangedAt: new Date(), updatedAt: new Date() },
      $unset: { passwordResetHash: 1, passwordResetExpires: 1 }
    }
  );
  console.log(`Password changed for ${email} in database "${mongoose.connection.name}". You can sign in now.`);
} catch (error) {
  // Connection errors can quote the connection string, so keep credentials out of the message.
  console.error(`Not changed: ${String(error.message).replace(/\/\/[^@\s]+@/g, "//***@")}`);
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
