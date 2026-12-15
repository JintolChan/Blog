import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { GithubCardComponent } from "../src/plugins/rehype-component-github-card.mjs";
import { serializeJsonForHtml } from "../src/utils/serialize-json.ts";

test("JSON-LD preserves metadata without exposing HTML closing tags", () => {
	const value = {
		headline: "</ScRiPt><script>globalThis.compromised=true</script>",
		description: '中文、引号 "、反斜线 \\、<&>、\u2028\u2029',
		tags: ["</script>", "日常"],
	};
	const json = serializeJsonForHtml(value);
	assert.doesNotMatch(json, /[<>&\u2028\u2029]/u);
	assert.deepEqual(JSON.parse(json), value);
});

test("GitHub cards reject script, path, and malformed repository input", () => {
	for (const repo of [
		undefined,
		null,
		42,
		{},
		"",
		"owner",
		"owner/repo/extra",
		"owner/..",
		"owner/.",
		"owner/repo?x=1",
		"owner/repo#x",
		"owner/repo\n",
		"owner/repo'",
		'owner/repo"',
		"owner/repo</script><script>alert(1)</script>",
		"owner/'+(globalThis.compromised=true)+'",
	]) {
		const node = GithubCardComponent({ repo }, []);
		assert.equal(node.tagName, "div", `Accepted invalid repo: ${String(repo)}`);
		assert.ok(node.children.every((child) => child.type === "text"));
	}
});

test("valid cards still fetch only the intended GitHub API URL", async () => {
	for (const repo of ["saicaca/fuwari", "a/b", "my-org/repo.name_2-3"]) {
		const card = GithubCardComponent({ repo }, []);
		assert.equal(card.tagName, "a");
		assert.equal(card.properties.href, `https://github.com/${repo}`);
		const script = card.children.find((node) => node.tagName === "script");
		const requests = [];
		const elements = new Map();
		const context = {
			fetch: async (url, options) => {
				requests.push({ url, options });
				return {
					json: async () => ({
						description: '<img src=x onerror="alert(1)">',
						language: "TypeScript",
						forks: 2,
						stargazers_count: 3,
						owner: { avatar_url: "https://avatars.githubusercontent.com/u/1" },
						license: { spdx_id: "MIT" },
					}),
				};
			},
			document: {
				getElementById(id) {
					if (!elements.has(id))
						elements.set(id, {
							style: {},
							classList: { remove() {}, add() {} },
						});
					return elements.get(id);
				},
			},
			console: { log() {}, warn() {} },
		};
		await vm.runInNewContext(script.children[0].value, context, {
			timeout: 1000,
		});
		assert.equal(requests.length, 1);
		assert.equal(requests[0].url, `https://api.github.com/repos/${repo}`);
		assert.equal(requests[0].options.referrerPolicy, "no-referrer");
		const description = [...elements.entries()].find(([id]) =>
			id.endsWith("-description"),
		)[1];
		assert.equal(description.innerText, '<img src=x onerror="alert(1)">');
		assert.equal(description.innerHTML, undefined);
	}
});
