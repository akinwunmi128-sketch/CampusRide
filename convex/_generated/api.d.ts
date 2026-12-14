/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as assignments from "../assignments.js";
import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as driver from "../driver.js";
import type * as internal_ from "../internal.js";
import type * as lib_constants from "../lib/constants.js";
import type * as lib_demand from "../lib/demand.js";
import type * as lib_idempotency from "../lib/idempotency.js";
import type * as lib_validators from "../lib/validators.js";
import type * as read from "../read.js";
import type * as recommendations from "../recommendations.js";
import type * as student from "../student.js";
import type * as write from "../write.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  assignments: typeof assignments;
  auth: typeof auth;
  crons: typeof crons;
  driver: typeof driver;
  internal: typeof internal_;
  "lib/constants": typeof lib_constants;
  "lib/demand": typeof lib_demand;
  "lib/idempotency": typeof lib_idempotency;
  "lib/validators": typeof lib_validators;
  read: typeof read;
  recommendations: typeof recommendations;
  student: typeof student;
  write: typeof write;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
