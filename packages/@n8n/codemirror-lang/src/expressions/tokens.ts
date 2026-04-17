import { ExternalTokenizer } from '@lezer/lr';

import { Resolvable } from './grammar.terms';

const BACKSLASH = 92;
const BRACE_LEFT = 123;
const BRACE_RIGHT = 125;

export const tokens = new ExternalTokenizer((input) => {
	if (input.next !== BRACE_LEFT || input.peek(1) !== BRACE_LEFT) {
		return;
	}

	input.advance(2);

	let braceDepth = 0;
	let fallbackResolvable = false;

	for (;;) {
		const char: number = input.next;

		if (char < 0) {
			if (fallbackResolvable) {
				input.acceptToken(Resolvable);
			}
			return;
		}

		const nextChar: number = input.peek(1);

		if (char === BACKSLASH && nextChar === BRACE_RIGHT && input.peek(2) === BRACE_RIGHT) {
			input.advance(3);
			continue;
		}

		if (char === BACKSLASH && (nextChar === BRACE_LEFT || nextChar === BRACE_RIGHT)) {
			input.advance(2);
			continue;
		}

		if (char === BRACE_LEFT) {
			input.advance();
			braceDepth++;
			continue;
		}

		if (char === BRACE_RIGHT) {
			if (nextChar === BRACE_RIGHT && braceDepth > 0) {
				fallbackResolvable = true;
				input.advance(2);
				braceDepth = Math.max(0, braceDepth - 2);
				continue;
			}

			if (braceDepth > 0) {
				input.advance();
				braceDepth--;
				continue;
			}

			if (nextChar === BRACE_RIGHT) {
				input.advance(2);
				input.acceptToken(Resolvable);
				return;
			}
		}

		input.advance();
	}
});
