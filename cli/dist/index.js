#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const init_js_1 = require("./commands/init.js");
const add_js_1 = require("./commands/add.js");
const list_js_1 = require("./commands/list.js");
// Read the version from package.json so `--version` always matches the published package
const pkg = JSON.parse(fs_1.default.readFileSync(path_1.default.join(__dirname, '..', 'package.json'), 'utf-8'));
const program = new commander_1.Command();
program
    .name('otaga-ui')
    .description('Component generator CLI for Otaga UI')
    .version(pkg.version);
program
    .command('init')
    .description('Initialize your project and configure the components directory')
    .action(init_js_1.initCommand);
program
    .command('add')
    .description('Add a component to your project')
    .argument('[components...]', 'component name(s) to add (kebab-case)')
    .option('--web', 'add from @otaga/web-ui-kit instead of @otaga/rn-ui-kit')
    .option('--overwrite', 'replace helper files (ThemedText, theme, …) that already exist')
    .action(add_js_1.addCommand);
program
    .command('list')
    .description('List all available components')
    .option('--rn', 'show only React Native components')
    .option('--web', 'show only Web components')
    .action(list_js_1.listCommand);
program.parse(process.argv);
if (!process.argv.slice(2).length) {
    program.outputHelp();
}
