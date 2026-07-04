import * as vscode from 'vscode';
import { formatWithStyler } from './styler';

export class RFormatter implements vscode.DocumentFormattingEditProvider {
    async provideDocumentFormattingEdits(
        document: vscode.TextDocument
    ): Promise<vscode.TextEdit[]> {
        const text = document.getText();
        const rscriptPath = vscode.workspace
            .getConfiguration('r-formatter')
            .get<string>('rscriptPath', 'Rscript');

        try {
            const formatted = await formatWithStyler(text, rscriptPath);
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
