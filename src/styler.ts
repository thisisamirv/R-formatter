import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs/promises';
import { execFile } from 'child_process';

/**
 * Formats R source code using the styler package via Rscript.
 * Writes code to a temp file, calls `styler::style_file()`, and reads it back.
 */
export function formatWithStyler(
    code: string,
    rscriptPath: string = 'Rscript'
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
                            `styler::style_file(${JSON.stringify(tmpFile)})`,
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
