import { defineMiddleware } from "void";
import heads from "../generated/heads.json";

/** Share tags and structured data, which Markdown pages cannot set themselves. */
export default defineMiddleware(async (c, next) => {
  const path = c.req.path.replace(/(.)\/$/, "$1");
  const head = (heads as Record<string, object>)[path];
  if (head) c.set("headDefaults", head);
  await next();
});
