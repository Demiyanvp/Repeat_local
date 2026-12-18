#!/usr/bin/env node
// Sign the asset-repacked APK using the project's existing Java keystore.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

const [unsignedPath, keystorePath, outputPath] = process.argv.slice(2);
const signerModule = process.env.APK_SIGNER_MODULE;
const storePassword = process.env.REPET_KEYSTORE_PASSWORD;

if (!unsignedPath || !keystorePath || !outputPath || !signerModule) {
  console.error("Usage: APK_SIGNER_MODULE=/path/to/apk_sign_ts/dist/index.js node sign_web_apk.mjs unsigned.apk keystore output.apk");
  process.exit(2);
}
if (!storePassword) {
  console.error("Set REPET_KEYSTORE_PASSWORD to the local keystore password.");
  process.exit(2);
}

const { ApkSigner, SigningKey, convertToPEM } = await import(pathToFileURL(signerModule).href);
const { privateKey, certificate } = await convertToPEM(
  new Uint8Array(readFileSync(keystorePath)),
  storePassword,
  "jks",
);
const signer = new ApkSigner({
  signingKey: SigningKey.fromPEM(privateKey, certificate),
  digestAlgorithm: "SHA-512",
});
const { signedApk, signatureSize } = await signer.sign(
  new Uint8Array(readFileSync(unsignedPath)),
);
mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, Buffer.from(signedApk));
console.log(`Signed APK saved: ${outputPath} (${signedApk.length} bytes; v2/v3 block ${signatureSize} bytes)`);
