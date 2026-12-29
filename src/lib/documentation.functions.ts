import { createServerFn } from "@tanstack/react-start";

import * as documentation from "./documentation.server";
import { requestToken } from "./features.server";

// Both work without sign-in once open; the database decides from the caller's own session.
export const getDocumentation = createServerFn({ method: "GET" }).handler(() => documentation.getDocumentation(requestToken()));
export const getDeveloperTopics = createServerFn({ method: "GET" }).handler(() => documentation.getDeveloperTopics(requestToken()));
