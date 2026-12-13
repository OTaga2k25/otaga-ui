"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initCommand = initCommand;
const prompts_1 = __importDefault(require("prompts"));
const picocolors_1 = __importDefault(require("picocolors"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
async function initCommand() {
    console.log(picocolors_1.default.bold(picocolors_1.default.cyan('\nWelcome to Otaga UI!\n')));
    let cancelled = false;
    const response = await (0, prompts_1.default)([
        {
            type: 'confirm',
            name: 'proceed',
            message: 'Would you like to initialize Otaga UI in the current directory?',
            initial: true,
        },
        {
            // Only ask for the folder if the user said yes
            type: (prev) => (prev ? 'text' : null),
            name: 'componentsDir',
            message: 'Where would you like to store your components?',
            initial: 'components/ui',
            validate: (value) => {
                if (!value.trim())
                    return 'Please enter a folder.';
                const resolved = path_1.default.resolve(process.cwd(), value);
                const rel = path_1.default.relative(process.cwd(), resolved);
                if (rel.startsWith('..') || path_1.default.isAbsolute(rel))
                    return 'The folder must be inside this project.';
                return true;
            },
        },
    ], { onCancel: () => { cancelled = true; return false; } });
    if (cancelled || !response.proceed || !response.componentsDir) {
        console.log(picocolors_1.default.yellow('Operation cancelled.'));
        return;
    }
    const componentsDir = response.componentsDir.trim();
    const configPath = path_1.default.join(process.cwd(), 'otaga-ui.json');
    fs_1.default.writeFileSync(configPath, JSON.stringify({ componentsDir }, null, 2) + '\n');
    fs_1.default.mkdirSync(path_1.default.join(process.cwd(), componentsDir), { recursive: true });
    console.log(picocolors_1.default.green(`\nSuccess! otaga-ui.json has been created.`));
    console.log(`You can now run ${picocolors_1.default.cyan('npx otaga-ui add <component>')} to add components.\n`);
}
