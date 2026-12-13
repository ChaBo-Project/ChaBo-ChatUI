import { afterEach, describe, expect, it, vi } from "vitest";
import { endpointLangserveStreaming } from "./endpointLangserveStreaming";
import type { EndpointMessage } from "../endpoints";

// Just enough of a model for buildPrompt.
const model = {
	chatPromptRender: () => "When is wheat sown?",
	parameters: {},
};

const endpoint = endpointLangserveStreaming({
	type: "langserve-streaming",
	model,
	url: "http://orchestrator.test/chatfed-ui-stream",
	streamingFileUploadUrl: "http://orchestrator.test/chatfed-with-file-stream",
	accessToken: "",
});

const textTurn: EndpointMessage[] = [{ from: "user", content: "When is wheat sown?" }];
const fileTurn: EndpointMessage[] = [
	{
		from: "user",
		content: "Summarise this.",
		files: [{ type: "base64", name: "a.txt", value: "aGk=", mime: "text/plain" }],
	},
];

/** Calls the endpoint against a stubbed orchestrator and returns the JSON body it sent. */
async function sentBody(messages: EndpointMessage[], language?: string) {
	const fetchMock = vi.fn(
		async () =>
			new Response("event: end\ndata: null\n\n", {
				headers: { "content-type": "text/event-stream" },
			})
	);
	vi.stubGlobal("fetch", fetchMock);
	const stream = await endpoint({ messages: structuredClone(messages), language });
	for await (const output of stream) {
		void output;
	}
	expect(fetchMock).toHaveBeenCalledOnce();
	const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
	return JSON.parse(init.body as string);
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("langserve-streaming payload", () => {
	it("sends the picked language with a text turn", async () => {
		const body = await sentBody(textTurn, "es");
		expect(body.input.language).toBe("es");
	});

	it("sends the picked language with a file turn", async () => {
		const body = await sentBody(fileTurn, "es");
		expect(body.input.language).toBe("es");
	});

	it("leaves the payload unchanged when no language was picked", async () => {
		const body = await sentBody(textTurn);
		expect(body.input).not.toHaveProperty("language");
		// preprompt is undefined here, so JSON.stringify leaves it out, as before this change.
		expect(Object.keys(body.input).sort()).toEqual(["messages", "text"]);
	});
});
