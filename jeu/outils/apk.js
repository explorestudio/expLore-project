// ══════════════════════════════════════════════════════════════════════
// Construit l'APK Android de test (version « debug », installable à la main).
//
//   node jeu/outils/apk.js            → jeu/apk/ExpLore-test.apk
//
// Étapes : construction du jeu (construire.js) → copie dans le projet
// Android (npx cap sync) → compilation Gradle.
// Trouve seul Java 21 (Eclipse Adoptium) et le SDK Android (ANDROID_HOME,
// sinon celui de Bubblewrap). Le premier passage télécharge les outils
// Android (≈ 1 Go) : compter plusieurs minutes.
// ══════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const JEU = path.join(__dirname, '..');
const ANDROID = path.join(JEU, 'android');
const echec = (msg) => { console.error('ÉCHEC : ' + msg); process.exit(1); };

// ── Java 21 ──
function trouverJava21() {
    const bases = ['C:/Program Files/Eclipse Adoptium', 'C:/Program Files/Java', 'C:/Java'];
    for (const b of bases) {
        if (!fs.existsSync(b)) continue;
        const d = fs.readdirSync(b).filter(x => /^jdk-?21/.test(x)).sort().pop();
        if (d) return path.join(b, d);
    }
    if (process.env.JAVA_HOME && /21/.test(process.env.JAVA_HOME)) return process.env.JAVA_HOME;
    return null;
}
const java = trouverJava21();
if (!java) echec('Java 21 introuvable (winget install EclipseAdoptium.Temurin.21.JDK)');

// ── SDK Android ──
const sdk = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT,
    path.join(os.homedir(), '.bubblewrap', 'android_sdk'),
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk')].find(p => p && fs.existsSync(p));
if (!sdk) echec('SDK Android introuvable (ANDROID_HOME)');
// local.properties : propre à ce PC, non versionné.
fs.writeFileSync(path.join(ANDROID, 'local.properties'), 'sdk.dir=' + sdk.replace(/\\/g, '/') + '\n');

const env = Object.assign({}, process.env, { JAVA_HOME: java, ANDROID_HOME: sdk });
const lancer = (cmd, cwd) => { console.log('\n▶ ' + cmd); execSync(cmd, { cwd, env, stdio: 'inherit' }); };

console.log('Java : ' + java + '\nSDK  : ' + sdk);
lancer('node outils/construire.js', JEU);
lancer('npx cap sync android', JEU);
lancer('"' + path.join(ANDROID, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew') + '" assembleDebug', ANDROID);

const apk = path.join(ANDROID, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
if (!fs.existsSync(apk)) echec('APK introuvable après la compilation');
fs.mkdirSync(path.join(JEU, 'apk'), { recursive: true });
const dest = path.join(JEU, 'apk', 'ExpLore-test.apk');
fs.copyFileSync(apk, dest);
console.log('\nAPK prête : ' + dest + ' (' + Math.round(fs.statSync(dest).size / 1048576) + ' Mo)');
