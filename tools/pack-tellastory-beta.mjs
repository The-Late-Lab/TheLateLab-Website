import { randomBytes, pbkdf2Sync, createCipheriv } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { brotliDecompressSync, gzipSync, gunzipSync } from 'node:zlib';

const [build, output, accessFile] = process.argv.slice(2);
if (!build || !output || !accessFile || existsSync(output)) {
    throw new Error('Usage: node pack-tellastory-beta.mjs <Unity build> <fresh output> <private access code file>');
}
if (!existsSync(accessFile)) {
    mkdirSync(dirname(accessFile), { recursive: true });
    writeFileSync(accessFile, randomBytes(24).toString('base64url') + '\n', { flag: 'wx', mode: 0o600 });
}
const password = readFileSync(accessFile, 'utf8').trim();
if (!/^[\w-]{32}$/.test(password)) throw new Error('Use a randomly generated 24-byte access code.');
const buildFiles = readdirSync(join(build, 'Build'));
const patterns = {
    loader: /\.loader\.js$/,
    framework: /\.framework\.js(?:\.gz|\.br|\.unityweb)?$/,
    wasm: /\.wasm(?:\.gz|\.br|\.unityweb)?$/,
    data: /\.data(?:\.gz|\.br|\.unityweb)?$/,
};
const salt = randomBytes(24);
const key = pbkdf2Sync(password, salt, 600000, 32, 'sha256');
mkdirSync(output, { recursive: true });
writeFileSync(join(output, 'salt.bin'), salt);
for (const [role, pattern] of Object.entries(patterns)) {
    const named = buildFiles.filter(file => pattern.test(file));
    if (named.length !== 1) throw new Error('Expected one Unity runtime file for ' + role);
    const file = named[0];
    let bytes = readFileSync(join(build, 'Build', file));
    if (bytes[0] === 31 && bytes[1] === 139) bytes = gunzipSync(bytes);
    else if (/\.(?:br|unityweb)$/.test(file)) bytes = brotliDecompressSync(bytes);
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from('tellastory-beta/' + role));
    const packed = gzipSync(bytes, { level: 6 });
    const encrypted = Buffer.concat([iv, cipher.update(packed), cipher.final(), cipher.getAuthTag()]);
    writeFileSync(join(output, role + '.bin'), encrypted);
    console.log(role, encrypted.length, 'encrypted bytes');
}
key.fill(0);
