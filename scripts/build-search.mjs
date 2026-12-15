import { close, createIndex } from "pagefind";

// The API can write an empty index when the site has no published content.
try {
	const { index, errors } = await createIndex({
		excludeSelectors: [
			"span.katex",
			"span.katex-display",
			"[data-pagefind-ignore]",
			".search-panel",
			"#search-panel",
		],
	});
	if (!index || errors.length)
		throw new Error(errors.join("\n") || "Pagefind could not create an index.");

	const scan = await index.addDirectory({ path: "dist" });
	if (scan.errors.length) throw new Error(scan.errors.join("\n"));

	const output = await index.writeFiles({ outputPath: "dist/pagefind" });
	if (output.errors.length) throw new Error(output.errors.join("\n"));
} finally {
	await close();
}
