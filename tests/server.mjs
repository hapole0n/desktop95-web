import { serve } from "../tools/serve.mjs";

/** One server for all tests, on a free port. */
export default async function setup() {
  const { url, close } = await serve();
  process.env.D95_URL = url;
  return close;
}
