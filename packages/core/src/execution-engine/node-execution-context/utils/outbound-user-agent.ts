import { readFileSync } from 'fs';
import { jsonParse } from 'n8n-workflow';
import { createRequire } from 'node:module';
import { join } from 'path';

const N8N_PRODUCT_URL = 'https://n8n.io/';

const nodeRequire = createRequire(__filename);

let cachedVersion: string | undefined;

function readN8nCliVersion(): string | null {
	try {
		const n8nPackageJsonPath = nodeRequire.resolve('n8n/package.json');
		return jsonParse<{ version: string }>(readFileSync(n8nPackageJsonPath, 'utf8')).version;
	} catch {
		return null;
	}
}

function readN8nCorePackageVersion(): string | null {
	try {
		const corePackageJsonPath = join(__dirname, '../../../../package.json');
		return jsonParse<{ version: string }>(readFileSync(corePackageJsonPath, 'utf8')).version;
	} catch {
		return null;
	}
}

/**
 * Resolves the running n8n version for outbound HTTP User-Agent strings.
 */
export function resolveN8nVersionForUserAgent(): string {
	if (process.env.N8N_VERSION) {
		return process.env.N8N_VERSION;
	}
	if (cachedVersion !== undefined) {
		return cachedVersion;
	}
	cachedVersion = readN8nCliVersion() ?? readN8nCorePackageVersion() ?? '0.0.0';
	return cachedVersion;
}

/** @internal */
export function resetN8nUserAgentVersionCacheForTests(): void {
	cachedVersion = undefined;
}

/**
 * Builds the default User-Agent for n8n-initiated HTTP requests when none is set.
 * Uses a conventional browser-style token so strict WAFs accept the value.
 *
 * @see https://github.com/n8n-io/n8n/issues/28280
 */
export function buildDefaultN8nOutboundUserAgent(version: string): string {
	return `Mozilla/5.0 (compatible; n8n/${version}; +${N8N_PRODUCT_URL})`;
}

/**
 * Default User-Agent for n8n outbound HTTP requests (e.g. native integration nodes).
 */
export function getDefaultN8nOutboundUserAgent(): string {
	return buildDefaultN8nOutboundUserAgent(resolveN8nVersionForUserAgent());
}
