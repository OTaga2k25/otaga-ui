import pc from 'picocolors';
import ora from 'ora';
import fs from 'fs';
import path from 'path';
import {
  RN_COMPONENTS,
  WEB_COMPONENTS,
  PLATFORM_VARIANTS,
  BUILTIN_PACKAGES,
  findClosest,
} from '../registry.js';

const BASE_URL = 'https://raw.githubusercontent.com/OTaga2k25/otaga-ui/main';

type FetchedFile = { fileName: string; content: string };

async function fetchText(url: string): Promise<string | null> {
  const response = await fetch(url);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Fetch failed (${response.status}): ${url}`);
  return response.text();
}

/** Fetch `<kit>/<moduleName>.tsx`, falling back to `.ts`. */
async function fetchModule(kit: string, moduleName: string): Promise<FetchedFile> {
  for (const ext of ['.tsx', '.ts']) {
    const fileName = `${moduleName}${ext}`;
    const content = await fetchText(`${BASE_URL}/${kit}/${fileName}`);
    if (content !== null) return { fileName, content };
  }
  throw new Error(`Not found: ${kit}/${moduleName}.tsx`);
}

/** Relative imports such as `./ThemedText` → `ThemedText`. */
function localImports(source: string): string[] {
  const found = new Set<string>();
  for (const m of source.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)) found.add(m[1]);
  return [...found];
}

/** Bare package imports such as `expo-linear-gradient` or `@expo/vector-icons`. */
function packageImports(source: string): string[] {
  const found = new Set<string>();
  for (const m of source.matchAll(/from\s+['"]([^'".][^'"]*)['"]/g)) {
    const spec = m[1];
    const parts = spec.split('/');
    const pkg = spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    if (!BUILTIN_PACKAGES.has(pkg)) found.add(pkg);
  }
  return [...found];
}

/**
 * Fetch a component and every local file it imports (ThemedText, Icon, theme, …),
 * so the copied component compiles on its own.
 */
async function resolveComponent(kit: string, name: string): Promise<{ files: FetchedFile[]; packages: Set<string> }> {
  const files: FetchedFile[] = [];
  const packages = new Set<string>();
  const seen = new Set<string>();
  const queue = [name];

  while (queue.length) {
    const moduleName = queue.shift()!;
    if (seen.has(moduleName)) continue;
    seen.add(moduleName);

    const file = await fetchModule(kit, moduleName);
    files.push(file);
    for (const variant of PLATFORM_VARIANTS[moduleName] ?? []) {
      const content = await fetchText(`${BASE_URL}/${kit}/${variant}`);
      if (content !== null) files.push({ fileName: variant, content });
    }
    localImports(file.content).forEach((dep) => queue.push(dep));
    packageImports(file.content).forEach((pkg) => packages.add(pkg));
  }
  return { files, packages };
}

export async function addCommand(components: string[], options: { web?: boolean; overwrite?: boolean }) {
  if (!components || components.length === 0) {
    console.log(pc.red('Error: Please specify a component to add.'));
    console.log(`Example: ${pc.cyan('npx otaga-ui add flip-card')}`);
    console.log(`         ${pc.cyan('npx otaga-ui add flip-card --web')}`);
    process.exitCode = 1;
    return;
  }

  const registry = options.web ? WEB_COMPONENTS : RN_COMPONENTS;
  const kit = options.web ? 'web-ui-kit' : 'rn-ui-kit';
  const kitLabel = options.web ? '@otaga/web-ui-kit' : '@otaga/rn-ui-kit';

  const configPath = path.join(process.cwd(), 'otaga-ui.json');
  let componentsDir = 'components/ui';

  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      if (typeof config.componentsDir === 'string' && config.componentsDir.trim()) {
        componentsDir = config.componentsDir;
      }
    } catch {
      console.log(pc.red('Error: otaga-ui.json is not valid JSON.'));
      process.exitCode = 1;
      return;
    }
  } else {
    console.log(pc.yellow('Warning: otaga-ui.json not found. Using default directory: components/ui'));
    console.log(pc.gray(`Run ${pc.cyan('npx otaga-ui init')} to configure your project.\n`));
  }

  const targetDir = path.resolve(process.cwd(), componentsDir);
  fs.mkdirSync(targetDir, { recursive: true });

  const neededPackages = new Set<string>();

  for (const input of components) {
    const slug = input.toLowerCase();
    const match = registry.find((c) => c.slug === slug);

    if (!match) {
      const closest = findClosest(slug, registry);
      console.log(pc.red(`✖ Unknown component: ${pc.bold(input)} ${pc.gray(`(${kitLabel})`)}`));
      if (closest) {
        console.log(pc.yellow(`  Did you mean: ${pc.bold(closest.slug)}?`));
      } else {
        console.log(pc.gray(`  Run ${pc.cyan('npx otaga-ui list')} to see all available components.`));
      }
      process.exitCode = 1;
      continue;
    }

    const spinner = ora(`Adding ${pc.bold(match.name)} from ${pc.gray(kitLabel)}...`).start();

    try {
      const { files, packages } = await resolveComponent(kit, match.name);
      packages.forEach((p) => neededPackages.add(p));

      const written: string[] = [];
      const kept: string[] = [];
      for (const file of files) {
        const dest = path.join(targetDir, file.fileName);
        const isMainFile = file.fileName.startsWith(`${match.name}.`);
        // Never clobber a helper the user may have edited (ThemedText, theme, …)
        if (fs.existsSync(dest) && !isMainFile && !options.overwrite) {
          kept.push(file.fileName);
          continue;
        }
        fs.writeFileSync(dest, file.content);
        written.push(file.fileName);
      }

      spinner.succeed(`Added ${pc.bold(match.name)} → ${pc.gray(`${componentsDir}/`)}${written.join(', ')}`);
      if (kept.length) {
        console.log(pc.gray(`  Kept your existing ${kept.join(', ')} (use --overwrite to replace).`));
      }
    } catch (error: any) {
      spinner.fail(`Failed to add ${match.name}`);
      console.error(pc.red(`  └─ ${error.message}`));
      process.exitCode = 1;
    }
  }

  if (neededPackages.size) {
    console.log('');
    console.log(pc.bold('These components import packages your project needs:'));
    console.log(`  ${pc.cyan(`npm install ${[...neededPackages].join(' ')}`)}`);
    console.log('');
  }
}
