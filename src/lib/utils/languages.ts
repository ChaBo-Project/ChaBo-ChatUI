/**
 * Languages a deployment offers in the language switcher (PUBLIC_APP_LANGUAGES).
 *
 * Each entry has a code (ISO 639-1, region allowed: "es-419"), a short label for the switcher
 * and, optionally, the instance texts in that language: the app description, the disclaimer,
 * the instructions card and the example prompts. A text an entry leaves out falls back to the
 * base text (PUBLIC_APP_DESCRIPTION, PUBLIC_APP_DISCLAIMER_MESSAGE, the model's `instructions`
 * and `promptExamples`), which is written in the first, default language.
 *
 * The user's explicit choice is also sent to the Orchestrator as `language`, which answers in
 * that language. Without a choice nothing is sent and the answer follows the question.
 */
import JSON5 from "json5";
import { env as envPublic } from "$env/dynamic/public";

export interface PromptExample {
	title: string;
	prompt: string;
}

export interface AppLanguage {
	/** Lower-case language tag, e.g. "en", "es-419". */
	code: string;
	/** Short text on the switcher, e.g. "EN". */
	label: string;
	/** Full name for tooltips and screen readers, e.g. "Español". */
	name?: string;
	description?: string;
	disclaimerMessage?: string;
	instructions?: { title?: string; content: string };
	examplesTitle?: string;
	promptExamples?: PromptExample[];
}

/** A text and the language it is written in, for the element's `lang` attribute. */
export interface LocalizedText<T> {
	value: T;
	lang?: string;
}

const CODE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/;
const MAX_CODE_LENGTH = 35;

/** Lower-case a language tag and use "-" as separator ("ES_es" -> "es-es"). */
export function normalizeLanguageCode(code: string): string {
	return code.trim().toLowerCase().replace(/_/g, "-");
}

function optionalString(value: unknown): string | undefined {
	return typeof value === "string" && value.trim() ? value : undefined;
}

function parseExamples(value: unknown): PromptExample[] | undefined {
	if (!Array.isArray(value)) return undefined;
	const examples = value.filter(
		(e): e is PromptExample =>
			!!e && typeof e === "object" && typeof e.title === "string" && typeof e.prompt === "string"
	);
	return examples.length ? examples.map(({ title, prompt }) => ({ title, prompt })) : undefined;
}

function parseInstructions(value: unknown): AppLanguage["instructions"] {
	if (!value || typeof value !== "object") return undefined;
	const { title, content } = value as Record<string, unknown>;
	if (typeof content !== "string" || !content.trim()) return undefined;
	return { title: optionalString(title), content };
}

/**
 * Parse PUBLIC_APP_LANGUAGES (a JSON5 array). Invalid input yields no languages, so a broken
 * value hides the switcher instead of breaking the page. Entries without a valid code and
 * repeated codes are skipped.
 */
export function parseAppLanguages(raw: string | undefined): AppLanguage[] {
	if (!raw || !raw.trim()) return [];
	let parsed: unknown;
	try {
		parsed = JSON5.parse(raw);
	} catch {
		console.error("PUBLIC_APP_LANGUAGES is not valid JSON5; the language switcher is off.");
		return [];
	}
	if (!Array.isArray(parsed)) return [];

	const languages: AppLanguage[] = [];
	for (const entry of parsed) {
		if (!entry || typeof entry !== "object" || typeof entry.code !== "string") continue;
		const code = normalizeLanguageCode(entry.code);
		if (!CODE.test(code) || languages.some((l) => l.code === code)) continue;
		languages.push({
			code,
			label: optionalString(entry.label) ?? code.toUpperCase(),
			name: optionalString(entry.name),
			description: optionalString(entry.description),
			disclaimerMessage: optionalString(entry.disclaimerMessage),
			instructions: parseInstructions(entry.instructions),
			examplesTitle: optionalString(entry.examplesTitle),
			promptExamples: parseExamples(entry.promptExamples),
		});
	}
	return languages;
}

/**
 * The offered language matching `requested`: exact code first, then its base language
 * ("es-419" -> "es"). Anything else, including no request, gives undefined.
 */
export function matchLanguage(
	languages: AppLanguage[],
	requested: unknown
): AppLanguage | undefined {
	if (typeof requested !== "string" || !requested.trim()) return undefined;
	if (requested.length > MAX_CODE_LENGTH) return undefined;
	const code = normalizeLanguageCode(requested);
	return (
		languages.find((l) => l.code === code) ?? languages.find((l) => l.code === code.split("-")[0])
	);
}

/** The language the UI shows: the user's choice if it is offered, else the first (default). */
export function displayLanguage(
	languages: AppLanguage[],
	chosen: unknown
): AppLanguage | undefined {
	return matchLanguage(languages, chosen) ?? languages[0];
}

/**
 * A text in the displayed language: the entry's own text if it has one, else the base text.
 * `baseLang` is the language of the base text; by default the first (default) language, since
 * instance texts are written in it. Pass "en" for the UI's own English fallbacks.
 */
export function localize<K extends keyof AppLanguage, T>(
	languages: AppLanguage[],
	chosen: unknown,
	key: K,
	base: T,
	baseLang: string | undefined = languages[0]?.code
): LocalizedText<NonNullable<AppLanguage[K]> | T> {
	const language = displayLanguage(languages, chosen);
	const own = language?.[key];
	if (own !== undefined && own !== null) {
		return { value: own as NonNullable<AppLanguage[K]>, lang: language?.code };
	}
	return { value: base, lang: languages.length ? baseLang : undefined };
}

let cached: { raw: string | undefined; languages: AppLanguage[] } | undefined;

/** The deployment's languages from PUBLIC_APP_LANGUAGES (parsed once per value). */
export function appLanguages(): AppLanguage[] {
	const raw = envPublic.PUBLIC_APP_LANGUAGES;
	if (!cached || cached.raw !== raw) cached = { raw, languages: parseAppLanguages(raw) };
	return cached.languages;
}
