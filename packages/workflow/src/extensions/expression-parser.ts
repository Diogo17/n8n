export interface ExpressionText {
	type: 'text';
	text: string;
}

export interface ExpressionCode {
	type: 'code';
	text: string;

	// This is to match behavior in our original expression evaluator (tmpl),
	// which has different behaviours if the last expression doesn't close itself.
	hasClosingBrackets: boolean;
}

export type ExpressionChunk = ExpressionCode | ExpressionText;

const OPEN_BRACKET = /(?<escape>\\|)(?<brackets>\{\{)/;

export const escapeCode = (text: string): string => {
	return text.replace('\\}}', '}}');
};

interface ExpressionScannerState {
	braceDepth: number;
	fallbackClosingIndex: number | null;
}

const hasClosingBrackets = (char: string, nextChar: string) => char === '}' && nextChar === '}';

const updateFallbackClosingIndex = (
	state: ExpressionScannerState,
	index: number,
	char: string,
	nextChar: string,
) => {
	if (hasClosingBrackets(char, nextChar)) {
		state.fallbackClosingIndex = index;
	}
};

const isEscapedClosingBrackets = (
	expression: string,
	index: number,
	char: string,
	nextChar: string,
) => char === '\\' && nextChar === '}' && expression[index + 2] === '}';

const isEscapedBrace = (char: string, nextChar: string) =>
	char === '\\' && (nextChar === '{' || nextChar === '}');

const consumeBraces = (
	state: ExpressionScannerState,
	index: number,
	char: string,
	nextChar: string,
) => {
	if (char === '{') {
		state.braceDepth++;
		return { consumed: true, indexOffset: 0, closingIndex: null };
	}

	if (char !== '}') {
		return { consumed: false, indexOffset: 0, closingIndex: null };
	}

	if (hasClosingBrackets(char, nextChar) && state.braceDepth > 0) {
		state.fallbackClosingIndex = index;
		state.braceDepth = Math.max(0, state.braceDepth - 2);
		return { consumed: true, indexOffset: 1, closingIndex: null };
	}

	if (state.braceDepth > 0) {
		state.braceDepth--;
		return { consumed: true, indexOffset: 0, closingIndex: null };
	}

	if (hasClosingBrackets(char, nextChar)) {
		return { consumed: true, indexOffset: 0, closingIndex: index };
	}

	return { consumed: false, indexOffset: 0, closingIndex: null };
};

function findClosingExpressionIndex(expression: string, startIndex: number): number | null {
	const state: ExpressionScannerState = {
		braceDepth: 0,
		fallbackClosingIndex: null,
	};

	for (let index = startIndex; index < expression.length - 1; index++) {
		const char = expression[index];
		const nextChar = expression[index + 1];

		if (isEscapedClosingBrackets(expression, index, char, nextChar)) {
			index += 2;
			continue;
		}

		if (isEscapedBrace(char, nextChar)) {
			index++;
			continue;
		}

		const braceConsumption = consumeBraces(state, index, char, nextChar);
		if (braceConsumption.consumed) {
			if (braceConsumption.closingIndex !== null) {
				return braceConsumption.closingIndex;
			}
			index += braceConsumption.indexOffset;
		}
	}

	return state.fallbackClosingIndex;
}

export const splitExpression = (expression: string): ExpressionChunk[] => {
	const chunks: ExpressionChunk[] = [];
	let buffer = '';
	let index = 0;

	while (index < expression.length) {
		const expr = expression.slice(index);
		const res = OPEN_BRACKET.exec(expr);
		if (!res?.groups) {
			chunks.push({
				type: 'text',
				text: buffer + expr,
			});
			break;
		}

		if (res.groups.escape) {
			buffer += expr.slice(0, res.index + 3);
			index += res.index + 3;
		} else {
			buffer += expr.slice(0, res.index);
			chunks.push({
				type: 'text',
				text: buffer,
			});
			buffer = '';

			const expressionStart = index + res.index + 2;
			const closingIndex = findClosingExpressionIndex(expression, expressionStart);

			if (closingIndex === null) {
				chunks.push({
					type: 'code',
					text: escapeCode(expression.slice(expressionStart)),
					hasClosingBrackets: false,
				});
				break;
			}

			chunks.push({
				type: 'code',
				text: escapeCode(expression.slice(expressionStart, closingIndex)),
				hasClosingBrackets: true,
			});

			index = closingIndex + 2;
		}
	}

	return chunks;
};

// Expressions only have closing brackets escaped
const escapeTmplExpression = (part: string) => {
	return part.replace('}}', '\\}}');
};

export const joinExpression = (parts: ExpressionChunk[]): string => {
	return parts
		.map((chunk) => {
			if (chunk.type === 'code') {
				return `{{${escapeTmplExpression(chunk.text)}${chunk.hasClosingBrackets ? '}}' : ''}`;
			}
			return chunk.text;
		})
		.join('');
};
