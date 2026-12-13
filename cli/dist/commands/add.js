"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.addCommand = addCommand;
const picocolors_1 = __importDefault(require("picocolors"));
const ora_1 = __importDefault(require("ora"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const registry_js_1 = require("../registry.js");
const BASE_URL = 'https://raw.githubusercontent.com/OTaga2k25/otaga-ui/main';
async function fetchText(url) {
    const response = await fetch(url);
    if (response.status === 404)
        return null;
    if (!response.ok)
        throw new Error(`Fetch failed (${response.status}): ${url}`);
    return response.text();
}
/** Fetch `<kit>/<moduleName>.tsx`, falling back to `.ts`. */
async function fetchModule(kit, moduleName) {
    for (const ext of ['.tsx', '.ts']) {
        const fileName = `${moduleName}${ext}`;
        const content = await fetchText(`${BASE_URL}/${kit}/${fileName}`);
        if (content !== null)
            return { fileName, content };
    }
    throw new Error(`Not found: ${kit}/${moduleName}.tsx`);
}
/** Relative imports such as `./ThemedText` → `ThemedText`. */
function localImports(source) {
    const found = new Set();
    for (const m of source.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g))
        found.add(m[1]);
    return [...found];
}
/** Bare package imports such as `expo-linear-gradient` or `@expo/vector-icons`. */
function packageImports(source) {
    const found = new Set();
    for (const m of source.matchAll(/from\s+['"]([^'".][^'"]*)['"]/g)) {
        const spec = m[1];
        const parts = spec.split('/');
        const pkg = spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
        if (!registry_js_1.BUILTIN_PACKAGES.has(pkg))
            found.add(pkg);
    }
    return [...found];
}
/**
 * Fetch a component and every local file it imports (ThemedText, Icon, theme, …),
 * so the copied component compiles on its own.
 */
async function resolveComponent(kit, name) {
    const files = [];
    const packages = new Set();
    const seen = new Set();
    const queue = [name];
    while (queue.length) {
        const moduleName = queue.shift();
        if (seen.has(moduleName))
            continue;
        seen.add(moduleName);
        const file = await fetchModule(kit, moduleName);
        files.push(file);
        for (const variant of registry_js_1.PLATFORM_VARIANTS[moduleName] ?? []) {
            const content = await fetchText(`${BASE_URL}/${kit}/${variant}`);
            if (content !== null)
                files.push({ fileName: variant, content });
        }
        localImports(file.content).forEach((dep) => queue.push(dep));
        packageImports(file.content).forEach((pkg) => packages.add(pkg));
    }
    return { files, packages };
}
async function addCommand(components, options) {
    if (!components || components.length === 0) {
        console.log(picocolors_1.default.red('Error: Please specify a component to add.'));
        console.log(`Example: ${picocolors_1.default.cyan('npx otaga-ui add flip-card')}`);
        console.log(`         ${picocolors_1.default.cyan('npx otaga-ui add flip-card --web')}`);
        process.exitCode = 1;
        return;
    }
    const registry = options.web ? registry_js_1.WEB_COMPONENTS : registry_js_1.RN_COMPONENTS;
    const kit = options.web ? 'web-ui-kit' : 'rn-ui-kit';
    const kitLabel = options.web ? '@otaga/web-ui-kit' : '@otaga/rn-ui-kit';
    const configPath = path_1.default.join(process.cwd(), 'otaga-ui.json');
    let componentsDir = 'components/ui';
    if (fs_1.default.existsSync(configPath)) {
        try {
            const config = JSON.parse(fs_1.default.readFileSync(configPath, 'utf-8'));
            if (typeof config.componentsDir === 'string' && config.componentsDir.trim()) {
                componentsDir = config.componentsDir;
            }
        }
        catch {
            console.log(picocolors_1.default.red('Error: otaga-ui.json is not valid JSON.'));
            process.exitCode = 1;
            return;
        }
    }
    else {
        console.log(picocolors_1.default.yellow('Warning: otaga-ui.json not found. Using default directory: components/ui'));
        console.log(picocolors_1.default.gray(`Run ${picocolors_1.default.cyan('npx otaga-ui init')} to configure your project.\n`));
    }
    const targetDir = path_1.default.resolve(process.cwd(), componentsDir);
    fs_1.default.mkdirSync(targetDir, { recursive: true });
    const neededPackages = new Set();
    for (const input of components) {
        const slug = input.toLowerCase();
        const match = registry.find((c) => c.slug === slug);
        if (!match) {
            const closest = (0, registry_js_1.findClosest)(slug, registry);
            console.log(picocolors_1.default.red(`✖ Unknown component: ${picocolors_1.default.bold(input)} ${picocolors_1.default.gray(`(${kitLabel})`)}`));
            if (closest) {
                console.log(picocolors_1.default.yellow(`  Did you mean: ${picocolors_1.default.bold(closest.slug)}?`));
            }
            else {
                console.log(picocolors_1.default.gray(`  Run ${picocolors_1.default.cyan('npx otaga-ui list')} to see all available components.`));
            }
            process.exitCode = 1;
            continue;
        }
        const spinner = (0, ora_1.default)(`Adding ${picocolors_1.default.bold(match.name)} from ${picocolors_1.default.gray(kitLabel)}...`).start();
        try {
            const { files, packages } = await resolveComponent(kit, match.name);
            packages.forEach((p) => neededPackages.add(p));
            const written = [];
            const kept = [];
            for (const file of files) {
                const dest = path_1.default.join(targetDir, file.fileName);
                const isMainFile = file.fileName.startsWith(`${match.name}.`);
                // Never clobber a helper the user may have edited (ThemedText, theme, …)
                if (fs_1.default.existsSync(dest) && !isMainFile && !options.overwrite) {
                    kept.push(file.fileName);
                    continue;
                }
                fs_1.default.writeFileSync(dest, file.content);
                written.push(file.fileName);
            }
            spinner.succeed(`Added ${picocolors_1.default.bold(match.name)} → ${picocolors_1.default.gray(`${componentsDir}/`)}${written.join(', ')}`);
            if (kept.length) {
                console.log(picocolors_1.default.gray(`  Kept your existing ${kept.join(', ')} (use --overwrite to replace).`));
            }
        }
        catch (error) {
            spinner.fail(`Failed to add ${match.name}`);
            console.error(picocolors_1.default.red(`  └─ ${error.message}`));
            process.exitCode = 1;
        }
    }
    if (neededPackages.size) {
        console.log('');
        console.log(picocolors_1.default.bold('These components import packages your project needs:'));
        console.log(`  ${picocolors_1.default.cyan(`npm install ${[...neededPackages].join(' ')}`)}`);
        console.log('');
    }
}
