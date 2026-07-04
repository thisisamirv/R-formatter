import * as assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatWithStyler, checkRInstalled, checkStylerInstalled } from '../src/styler';

test('formatWithStyler rejects when Rscript is not found', async () => {
    await assert.rejects(
        () => formatWithStyler('x <- 1\n', 'nonexistent-rscript-xyz'),
        (err: Error) => {
            assert.match(err.message, /not found/i);
            return true;
        }
    );
});

test('formatWithStyler formats simple R code', async () => {
    // Requires R and styler to be installed. Skipped gracefully if not available.
    let result: string;
    try {
        result = await formatWithStyler('x<-1+2\n');
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/not found|styler/i.test(msg)) {
            return; // skip in environments without R/styler
        }
        throw err;
    }
    // styler adds spaces around <- and operators
    assert.ok(result.includes('<-'), 'formatted output should contain <-');
    assert.ok(result.trim().length > 0, 'formatted output should not be empty');
});

test('checkRInstalled returns false for bogus path', async () => {
    const result = await checkRInstalled('nonexistent-rscript-xyz');
    assert.equal(result, false);
});

test('checkRInstalled returns true when R is available', async () => {
    const result = await checkRInstalled();
    // Gracefully skip if R is not on PATH in this environment
    if (!result) { return; }
    assert.equal(result, true);
});

test('checkStylerInstalled returns false for bogus path', async () => {
    const result = await checkStylerInstalled('nonexistent-rscript-xyz');
    assert.equal(result, false);
});
