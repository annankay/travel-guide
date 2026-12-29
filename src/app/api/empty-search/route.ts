import { readEmptySearch } from "../../../lib/empty-search";
import { saveEmptySearch } from "../../../lib/save-empty-search";

export async function POST(request: Request) {
  // Other websites may not use this, and nothing real is this long.
  const from = request.headers.get("sec-fetch-site");
  if ((from && from !== "same-origin") || Number(request.headers.get("content-length")) > 4000) {
    return new Response(null, { status: 400 });
  }
  const text = await request.text();
  let search = null;
  try {
    if (text.length < 1000) search = readEmptySearch(JSON.parse(text));
  } catch {
    // Not valid JSON, so there is nothing to save.
  }
  if (!search) return new Response(null, { status: 400 });

  await saveEmptySearch(search);
  return new Response(null, { status: 204 });
}
