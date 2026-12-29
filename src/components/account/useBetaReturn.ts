/** Legacy beta links now share the account page; no return target is needed. */
export function useBetaReturn(): { next?: "tester" } {
  return {};
}
