import prompts from 'prompts';
import pc from 'picocolors';
import fs from 'fs';
import path from 'path';

export async function initCommand() {
  console.log(pc.bold(pc.cyan('\nWelcome to Otaga UI!\n')));

  let cancelled = false;
  const response = await prompts(
    [
      {
        type: 'confirm',
        name: 'proceed',
        message: 'Would you like to initialize Otaga UI in the current directory?',
        initial: true,
      },
      {
        // Only ask for the folder if the user said yes
        type: (prev: boolean) => (prev ? 'text' : null),
        name: 'componentsDir',
        message: 'Where would you like to store your components?',
        initial: 'components/ui',
        validate: (value: string) => {
          if (!value.trim()) return 'Please enter a folder.';
          const resolved = path.resolve(process.cwd(), value);
          const rel = path.relative(process.cwd(), resolved);
          if (rel.startsWith('..') || path.isAbsolute(rel)) return 'The folder must be inside this project.';
          return true;
        },
      },
    ],
    { onCancel: () => { cancelled = true; return false; } }
  );

  if (cancelled || !response.proceed || !response.componentsDir) {
    console.log(pc.yellow('Operation cancelled.'));
    return;
  }

  const componentsDir: string = response.componentsDir.trim();
  const configPath = path.join(process.cwd(), 'otaga-ui.json');
  fs.writeFileSync(configPath, JSON.stringify({ componentsDir }, null, 2) + '\n');

  fs.mkdirSync(path.join(process.cwd(), componentsDir), { recursive: true });

  console.log(pc.green(`\nSuccess! otaga-ui.json has been created.`));
  console.log(`You can now run ${pc.cyan('npx otaga-ui add <component>')} to add components.\n`);
}
