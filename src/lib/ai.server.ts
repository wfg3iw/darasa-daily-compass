import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
  type ResponsesInputItem,
} from "@lovable.dev/ai-gateway";

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };

function failure(e: unknown): { ok: false; error: string } {
  if (e instanceof PaymentRequiredError)
    return { ok: false, error: "رصيد الذكاء الاصطناعي خلص. كلّم صاحب التطبيق يشحن الرصيد." };
  if (e instanceof RateLimitError)
    return { ok: false, error: "في ضغط دلوقتي، استنى دقيقة وجرب تاني." };
  if (e instanceof GatewayError) {
    console.error("AI gateway error", e.code, e.httpStatus, e.message);
    return { ok: false, error: "المدرس الذكي مش متاح دلوقتي. جرب تاني بعد شوية." };
  }
  console.error("AI call failed", e);
  return { ok: false, error: "حصلت مشكلة. جرب تاني." };
}

type Input = string | ResponsesInputItem[];

async function read(
  instructions: string,
  input: Input,
  format?: { name: string; schema: Record<string, unknown> },
): Promise<string> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input,
    reasoning: { effort: "low" },
    ...(format
      ? { text: { format: { type: "json_schema" as const, strict: true, ...format } } }
      : {}),
  });
  let out = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") out += event.delta;
  }
  return out;
}

export async function runText(instructions: string, input: Input): Promise<AiResult<string>> {
  try {
    const text = (await read(instructions, input)).trim();
    if (!text) return { ok: false, error: "مفيش رد. جرب تاني." };
    return { ok: true, data: text };
  } catch (e) {
    return failure(e);
  }
}

export async function runJson<T>(
  instructions: string,
  input: Input,
  name: string,
  schema: Record<string, unknown>,
  parse: (raw: unknown) => T,
): Promise<AiResult<T>> {
  try {
    const text = await read(instructions, input, { name, schema });
    return { ok: true, data: parse(JSON.parse(text)) };
  } catch (e) {
    return failure(e);
  }
}
