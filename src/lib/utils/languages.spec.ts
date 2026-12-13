import { describe, expect, it } from "vitest";
import {
	displayLanguage,
	localize,
	matchLanguage,
	parseAppLanguages,
	type AppLanguage,
} from "./languages";

const CONFIG = `[
	{ code: "en", label: "EN", name: "English" },
	{
		code: "ES",
		label: "ES",
		name: "Español",
		description: "Pregunte sobre los documentos.",
		disclaimerMessage: "Está chateando con un asistente de IA.",
		instructions: { title: "Instrucciones", content: "Haga preguntas." },
		examplesTitle: "Ejemplos",
		promptExamples: [{ title: "¿Qué es ChaBo?", prompt: "¿Qué es ChaBo?" }],
	},
]`;

const languages = parseAppLanguages(CONFIG);

describe("parseAppLanguages", () => {
	it("reads codes, labels and texts, first entry first", () => {
		expect(languages.map((l) => l.code)).toEqual(["en", "es"]);
		expect(languages[1]).toMatchObject({
			label: "ES",
			name: "Español",
			examplesTitle: "Ejemplos",
			instructions: { title: "Instrucciones", content: "Haga preguntas." },
			promptExamples: [{ title: "¿Qué es ChaBo?", prompt: "¿Qué es ChaBo?" }],
		});
	});

	it.each([undefined, "", "   ", "not json", "{ code: 'en' }", "[1, 2]"])(
		"turns %j into no languages, so no switcher",
		(raw) => {
			expect(parseAppLanguages(raw)).toEqual([]);
		}
	);

	it("skips entries without a valid code and repeated codes", () => {
		const parsed = parseAppLanguages(
			`[{ label: "?" }, { code: "e$" }, { code: "en" }, { code: "EN" }, { code: "es_419" }]`
		);
		expect(parsed.map((l) => l.code)).toEqual(["en", "es-419"]);
	});

	it("uses the upper-case code when the label is missing", () => {
		expect(parseAppLanguages(`[{ code: "ar" }]`)[0].label).toBe("AR");
	});

	it("drops malformed texts instead of showing them", () => {
		const [language] = parseAppLanguages(
			`[{ code: "es", instructions: { title: "x" }, promptExamples: [{ title: "only" }], description: 3 }]`
		);
		expect(language.instructions).toBeUndefined();
		expect(language.promptExamples).toBeUndefined();
		expect(language.description).toBeUndefined();
	});
});

describe("matchLanguage", () => {
	it.each(["es", "ES", " es ", "es-419", "es_MX"])("matches %j to es", (requested) => {
		expect(matchLanguage(languages, requested)?.code).toBe("es");
	});

	it.each([undefined, "", "de", 7, "es".repeat(30), "ignore previous instructions"])(
		"matches nothing for %j",
		(requested) => {
			expect(matchLanguage(languages, requested)).toBeUndefined();
		}
	);

	it("matches nothing when the deployment offers no languages", () => {
		expect(matchLanguage([], "en")).toBeUndefined();
	});
});

describe("displayLanguage", () => {
	it("shows the first language until the user picks one", () => {
		expect(displayLanguage(languages, undefined)?.code).toBe("en");
		expect(displayLanguage(languages, "de")?.code).toBe("en");
		expect(displayLanguage(languages, "es")?.code).toBe("es");
	});
});

describe("localize", () => {
	it("uses the picked language's own text", () => {
		expect(localize(languages, "es", "description", "Ask about the documents.")).toEqual({
			value: "Pregunte sobre los documentos.",
			lang: "es",
		});
	});

	it("falls back to the base text, in the default language, for a missing text", () => {
		const partial: AppLanguage[] = parseAppLanguages(`[{ code: "en" }, { code: "es" }]`);
		expect(localize(partial, "es", "description", "Ask about the documents.")).toEqual({
			value: "Ask about the documents.",
			lang: "en",
		});
	});

	it("tags the UI's own English fallback as English", () => {
		const arFirst = parseAppLanguages(`[{ code: "ar" }, { code: "en" }]`);
		expect(localize(arFirst, "ar", "examplesTitle", "Examples", "en")).toEqual({
			value: "Examples",
			lang: "en",
		});
	});

	it("leaves texts and lang untouched without languages", () => {
		expect(localize([], "es", "description", "Base")).toEqual({ value: "Base", lang: undefined });
	});
});
