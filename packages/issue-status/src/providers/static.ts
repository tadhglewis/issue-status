import type { StatusData } from "../api/types";
import { defineProvider } from "./define";

/** Provider that serves fixed data, useful for testing, development and demos. */
export const staticProvider = defineProvider((data: StatusData) => ({
  load: () => data,
}));
