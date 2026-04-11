import {
	buildDefaultN8nOutboundUserAgent,
	resetN8nUserAgentVersionCacheForTests,
	resolveN8nVersionForUserAgent,
} from '../outbound-user-agent';

describe('outbound-user-agent', () => {
	const originalN8nVersion = process.env.N8N_VERSION;

	afterEach(() => {
		if (originalN8nVersion === undefined) {
			delete process.env.N8N_VERSION;
		} else {
			process.env.N8N_VERSION = originalN8nVersion;
		}
		resetN8nUserAgentVersionCacheForTests();
	});

	it('buildDefaultN8nOutboundUserAgent uses a conventional product token', () => {
		expect(buildDefaultN8nOutboundUserAgent('1.2.3')).toBe(
			'Mozilla/5.0 (compatible; n8n/1.2.3; +https://n8n.io/)',
		);
	});

	it('resolveN8nVersionForUserAgent prefers N8N_VERSION when set', () => {
		process.env.N8N_VERSION = '9.8.7-test';
		resetN8nUserAgentVersionCacheForTests();
		expect(resolveN8nVersionForUserAgent()).toBe('9.8.7-test');
	});

	it('resolveN8nVersionForUserAgent caches the resolved version when env is unset', () => {
		delete process.env.N8N_VERSION;
		resetN8nUserAgentVersionCacheForTests();
		const first = resolveN8nVersionForUserAgent();
		const second = resolveN8nVersionForUserAgent();
		expect(second).toBe(first);
	});
});
