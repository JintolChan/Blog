import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";

// Exercise the real Markdown -> Astro -> HTML path, not just the serializer.
const root = fileURLToPath(new URL("../", import.meta.url));
const fixtureDir = mkdtempSync(
	path.join(root, "src/content/posts/security-regression-"),
);
const slug = path.basename(fixtureDir).toLowerCase();
const title =
	'</title></script><script data-security-probe>throw new Error("injected")</script>';
try {
	writeFileSync(
		path.join(fixtureDir, "index.md"),
		`---
title: ${JSON.stringify(title)}
published: 2026-01-01
description: ${JSON.stringify(title)}
tags: ["security-regression"]
---

Security regression fixture.

$$
\\frac{1}{2} + x^2
$$

::github{repo="saicaca/fuwari"}

::github{repo="owner/repo?test=1"}
`,
	);
	const build = spawnSync(
		process.execPath,
		["node_modules/astro/bin/astro.mjs", "build"],
		{
			cwd: root,
			env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
			stdio: "inherit",
		},
	);
	assert.equal(build.status, 0, "Fixture build failed");
	const html = readFileSync(
		path.join(root, "dist/posts", slug, "index.html"),
		"utf8",
	);
	const elements = [];
	function visit(node) {
		if (node.tagName) elements.push(node);
		for (const child of node.childNodes ?? []) visit(child);
	}
	visit(parse(html));
	assert.ok(
		!elements.some((node) =>
			node.attrs.some((attr) => attr.name === "data-security-probe"),
		),
		"Metadata escaped into executable HTML",
	);
	const jsonLd = elements.find(
		(node) =>
			node.tagName === "script" &&
			node.attrs.some(
				(attr) => attr.name === "type" && attr.value === "application/ld+json",
			),
	);
	assert.ok(jsonLd, "JSON-LD script is missing");
	const metadata = JSON.parse(
		jsonLd.childNodes.map((node) => node.value ?? "").join(""),
	);
	assert.equal(metadata.headline, title);
	assert.equal(metadata.description, title);
	assert.match(html, /class="katex/);
	assert.doesNotMatch(html, /katex-error/);
	assert.match(html, /https:\/\/github\.com\/saicaca\/fuwari/);
	assert.doesNotMatch(html, /https:\/\/github\.com\/owner\/repo/);
	assert.match(html, /Invalid repository/);
	console.log("Built HTML security and Markdown compatibility checks passed.");
} finally {
	rmSync(fixtureDir, { recursive: true, force: true });
	// Never leave the temporary security article in a publishable output folder.
	rmSync(path.join(root, "dist"), { recursive: true, force: true });
}
