import * as vscode from 'vscode';
import { formatWithStyler, StylerOptions } from './styler';

export class RFormatter implements vscode.DocumentFormattingEditProvider {
    async provideDocumentFormattingEdits(
        document: vscode.TextDocument
    ): Promise<vscode.TextEdit[]> {
        const text = document.getText();
        const cfg = vscode.workspace.getConfiguration('r-formatter');
        const rscriptPath = cfg.get<string>('rscriptPath', 'Rscript');
        const options: StylerOptions = {
            scope: cfg.get<string>('scope', 'tokens'),
            strict: cfg.get<boolean>('strict', true),
            indentBy: cfg.get<number>('indentBy', 2),
            fixContinuationIndent: cfg.get<boolean>('fixContinuationIndent', true),
            includeRoxygenExamples: cfg.get<boolean>('includeRoxygenExamples', true),
            startCommentsWithOneSpace: cfg.get<boolean>('startCommentsWithOneSpace', false),
            lineLength: cfg.get<number>('lineLength', 80),
        };

        try {
            const formatted = await formatWithStyler(text, rscriptPath, options);
            if (formatted === text) {
                return [];
            }
            const fullRange = new vscode.Range(
                document.positionAt(0),
                document.positionAt(text.length)
            );
            return [vscode.TextEdit.replace(fullRange, formatted)];
        } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            vscode.window.showErrorMessage(`R Formatter: ${message}`);
            return [];
        }
    }
}
