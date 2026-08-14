import type { NextFunction, Request, Response } from "express";
import type { AnyZodObject } from "zod";

/** Validates & coerces req.body/query/params against a Zod schema shaped as { body?, query?, params? }. */
export function validate(schema: AnyZodObject) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.parse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (parsed.body) req.body = parsed.body;
    if (parsed.params) req.params = parsed.params;
    if (parsed.query) req.query = parsed.query;

    next();
  };
}
