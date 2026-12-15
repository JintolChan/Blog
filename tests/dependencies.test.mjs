import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import stylus from "stylus";

test("Stylus still resolves wildcard imports with patched glob", () => {
	const directory = mkdtempSync(path.join(os.tmpdir(), "fuwari-stylus-"));
	try {
		writeFileSync(
			path.join(directory, "partial.styl"),
			".fixture\n  color: red\n",
		);
		const css = stylus.render('@import "./part*.styl"', {
			filename: path.join(directory, "main.styl"),
		});
		assert.match(css, /\.fixture\s*\{/);
		assert.match(css, /color: #f00/);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});

test("Astro's SVG optimizer preserves styled paths with patched css-what", () => {
	// Test the transitive version actually used by Astro, not another copy.
	const requireFromAstro = createRequire(import.meta.resolve("astro"));
	const { optimize } = requireFromAstro("svgo");
	const result = optimize(
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><style>.a{fill:red}</style><path class="a" d="M0 0h10v10H0z"/></svg>',
	);
	assert.match(result.data, /<svg/);
	assert.match(result.data, /<(path|rect)/);
	assert.match(result.data, /(?:red|#f00)/);
});
