import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs/promises';
import { execFile } from 'child_process';

export interface StylerOptions {
    scope?: string;
    strict?: boolean;
    indentBy?: number;
    fixContinuationIndent?: boolean;
    includeRoxygenExamples?: boolean;
    startCommentsWithOneSpace?: boolean;
    lineLength?: number;
}

function buildStyleFileCall(filePath: string, opts: StylerOptions): string {
    const args: string[] = [JSON.stringify(filePath)];
    if (opts.scope !== undefined) {
        args.push(`scope = ${JSON.stringify(opts.scope)}`);
    }
    if (opts.strict !== undefined) {
        args.push(`strict = ${opts.strict ? 'TRUE' : 'FALSE'}`);
    }
    if (opts.indentBy !== undefined) {
        args.push(`indent_by = ${opts.indentBy}L`);
    }
    if (opts.includeRoxygenExamples !== undefined) {
        args.push(`include_roxygen_examples = ${opts.includeRoxygenExamples ? 'TRUE' : 'FALSE'}`);
    }
    if (opts.startCommentsWithOneSpace !== undefined) {
        args.push(`start_comments_with_one_space = ${opts.startCommentsWithOneSpace ? 'TRUE' : 'FALSE'}`);
    }
    const styleCall = `styler::style_file(${args.join(', ')})`;
    if (opts.lineLength !== undefined) {
        return `options(width = ${opts.lineLength}L); ${styleCall}`;
    }
    return styleCall;
}

/**
 * styler's tidyverse_style hard-codes a +2 continuation indent for function
 * definition and call arguments regardless of indent_by. After formatting, any
 * line whose leading-space count satisfies `spaces % indentBy === 2` (and
 * indentBy > 2) is a continuation line that was left at k*indentBy+2; shift it
 * to (k+1)*indentBy so all indentation is consistent.
 */
function fixContinuationIndent(code: string, indentBy: number | undefined): string {
    if (!indentBy || indentBy <= 2) return code;
    return code.replace(/^( +)/gm, (_, spaces: string) => {
        const n = spaces.length;
        if (n % indentBy === 2) {
            const k = Math.floor((n - 2) / indentBy);
            return ' '.repeat((k + 1) * indentBy);
        }
        return spaces;
    });
}

/**
 * Formats R source code using the styler package via Rscript.
 * Writes code to a temp file, calls `styler::style_file()`, and reads it back.
 */
export function formatWithStyler(
    code: string,
    rscriptPath: string = 'Rscript',
    options: StylerOptions = {}
): Promise<string> {
    const tmpFile = path.join(
        os.tmpdir(),
        `r-formatter-${Date.now()}-${process.pid}.R`
    );

    return fs
        .writeFile(tmpFile, code, 'utf8')
        .then(
            () =>
                new Promise<void>((resolve, reject) => {
                    execFile(
                        rscriptPath,
                        [
                            '--vanilla',
                            '-e',
                            buildStyleFileCall(tmpFile, options),
                        ],
                        (error, _stdout, stderr) => {
                            if (error) {
                                reject(buildError(error, stderr, rscriptPath));
                            } else {
                                resolve();
                            }
                        }
                    );
                })
        )
        .then(() => fs.readFile(tmpFile, 'utf8'))
        .then(result =>
            options.fixContinuationIndent !== false
                ? fixContinuationIndent(result, options.indentBy)
                : result
        )
        .finally(() => fs.unlink(tmpFile).catch(() => { }));
}

/** Returns true if Rscript is reachable at the given path. */
export function checkRInstalled(rscriptPath: string = 'Rscript'): Promise<boolean> {
    return new Promise((resolve) => {
        execFile(rscriptPath, ['--version'], (error) => {
            resolve(!error || (error as NodeJS.ErrnoException).code !== 'ENOENT');
        });
    });
}

/** Returns true if the styler package is available in R. */
export function checkStylerInstalled(rscriptPath: string = 'Rscript'): Promise<boolean> {
    return new Promise((resolve) => {
        execFile(
            rscriptPath,
            [
                '--vanilla',
                '-e',
                'if (!requireNamespace("styler", quietly = TRUE)) quit(status = 1)',
            ],
            (error) => resolve(!error)
        );
    });
}

/** Installs the styler package from CRAN. */
export function installStyler(rscriptPath: string = 'Rscript'): Promise<void> {
    return new Promise((resolve, reject) => {
        execFile(
            rscriptPath,
            [
                '--vanilla',
                '-e',
                'install.packages("styler", repos = "https://cran.r-project.org")',
            ],
            (error, _stdout, stderr) => {
                if (error) {
                    reject(new Error(stderr.trim() || error.message));
                } else {
                    resolve();
                }
            }
        );
    });
}

function buildError(
    error: NodeJS.ErrnoException | Error,
    stderr: string,
    rscriptPath: string
): Error {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
        return new Error(
            `Rscript not found at "${rscriptPath}". ` +
            `Install R or set r-formatter.rscriptPath.`
        );
    }
    if (stderr.includes('there is no package called')) {
        return new Error(
            `styler is not installed. Run in R: install.packages("styler")`
        );
    }
    return new Error(stderr.trim() || error.message);
}
