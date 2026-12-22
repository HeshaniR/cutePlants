import os from 'node:os';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const distDir = path.join(root, 'dist');
const androidPublicDir = path.join(androidDir, 'app', 'src', 'main', 'assets', 'public');

const env = { ...process.env };
if (!env.ANDROID_HOME && process.env.LOCALAPPDATA) {
  const defaultSdk = path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk');
  if (fs.existsSync(defaultSdk)) env.ANDROID_HOME = defaultSdk;
}
if (!env.JAVA_HOME) {
  const javaBase = 'C:\\Program Files\\Java';
  if (fs.existsSync(javaBase)) {
    const jdks = fs.readdirSync(javaBase).filter((d) => d.startsWith('jdk-')).sort().reverse();
    if (jdks.length > 0) env.JAVA_HOME = path.join(javaBase, jdks[0]);
  }
}
if (env.JAVA_HOME) {
  env.PATH = `${path.join(env.JAVA_HOME, 'bin')}${path.delimiter}${env.PATH || ''}`;
}

console.log('1. Building web bundle...');
execSync('npm.cmd run build', { cwd: root, stdio: 'inherit', env });

console.log('2. Syncing web assets and Android plugins...');
const androidAssetsSubdir = path.join(androidPublicDir, 'assets');
try {
  fs.rmSync(androidAssetsSubdir, { recursive: true, force: true });
} catch {
  // Ignore transient OneDrive lock if present
}
fs.mkdirSync(androidPublicDir, { recursive: true });
fs.cpSync(distDir, androidPublicDir, { recursive: true, force: true });
execSync('.\\node_modules\\.bin\\cap.cmd update android', { cwd: root, stdio: 'inherit', env });

console.log('3. Compiling Android APK with Gradle...');
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
execSync(`${gradlew} assembleDebug --no-daemon`, {
  cwd: androidDir,
  stdio: 'inherit',
  env,
});

const builtApk = root.includes('OneDrive')
  ? path.join(os.tmpdir(), 'cuteplants-gradle-build', 'app', 'outputs', 'apk', 'debug', 'app-debug.apk')
  : path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const friendlyApk = path.join(root, 'CutePlants-debug.apk');
if (fs.existsSync(builtApk)) {
  fs.copyFileSync(builtApk, friendlyApk);
  const sizeMb = (fs.statSync(friendlyApk).size / (1024 * 1024)).toFixed(2);
  console.log(`\nAPK ready: ${friendlyApk} (${sizeMb} MB)`);
}
