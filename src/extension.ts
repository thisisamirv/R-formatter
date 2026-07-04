import * as vscode from 'vscode';
import { RFormatter } from './formatter';
import { checkRInstalled, checkStylerInstalled, installStyler } from './styler';

export function activate(context: vscode.ExtensionContext): void {
    const formatter = new RFormatter();

    context.subscriptions.push(
        vscode.languages.registerDocumentFormattingEditProvider(
            { language: 'r' },
            formatter
        )
    );

    context.subscriptions.push(
        vscode.commands.registerCommand('r-formatter.formatDocument', () => {
            const editor = vscode.window.activeTextEditor;
            if (editor?.document.languageId === 'r') {
                vscode.commands.executeCommand('editor.action.formatDocument');
            }
        })
    );

    runStartupCheck();
}

async function runStartupCheck(): Promise<void> {
    const rscriptPath = vscode.workspace
        .getConfiguration('r-formatter')
        .get<string>('rscriptPath', 'Rscript');

    const rInstalled = await checkRInstalled(rscriptPath);
    if (!rInstalled) {
        return;
    }

    const stylerInstalled = await checkStylerInstalled(rscriptPath);
    if (stylerInstalled) {
        return;
    }

    const choice = await vscode.window.showWarningMessage(
        'R Formatter: The styler package is not installed.',
        'Install styler',
        'Dismiss'
    );

    if (choice !== 'Install styler') {
        return;
    }

    await vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: 'R Formatter: Installing styler…',
            cancellable: false,
        },
        async () => {
            try {
                await installStyler(rscriptPath);
                vscode.window.showInformationMessage(
                    'R Formatter: styler installed successfully.'
                );
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err);
                vscode.window.showErrorMessage(
                    `R Formatter: Failed to install styler. ${message}`
                );
            }
        }
    );
}

export function deactivate(): void { }
