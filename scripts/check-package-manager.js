// Keep the package-manager guard local; installation must not fetch and run npx code.
if (!process.env.npm_config_user_agent?.startsWith("pnpm/")) {
	console.error("Please install dependencies with pnpm.");
	process.exit(1);
}
