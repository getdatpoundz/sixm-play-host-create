import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mocked sign-in only: nothing here reaches an auth server or sends an email.
const m = vi.hoisted(() => ({
  auth: {
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    resend: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    setSession: vi.fn(),
    onAuthStateChange: vi.fn(),
  },
  checkName: vi.fn(),
  saveSteps: vi.fn(),
  onboarding: null as null | { step: 1 | 2 | 3; skipped: boolean },
  session: null as null | { user: { id: string; email: string }; access_token: string },
  emit: (() => {}) as (event: string, session: unknown) => void,
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: m.auth, from: () => ({ select: () => ({ eq: () => ({ eq: async () => ({ data: [], error: null }) }) }) }) } }));
vi.mock("@/lib/profile.functions", () => ({ checkSignupName: m.checkName, saveProfileName: vi.fn() }));
vi.mock("@/components/account/useProfile", () => ({ profileKey: (id: string) => ["profile", id], useProfile: () => ({ data: null }), useAvatarUrl: () => null }));
vi.mock("@/components/account/AccountPanel", () => ({ AccountPanel: () => <p>Profile page</p> }));
vi.mock("@/components/account/DiscordJoin", () => ({ DiscordJoin: () => null }));
vi.mock("@/components/account/useDiscordState", () => ({ useDiscordState: () => ({ isPending: false, data: { configured: true, joins: true, linked: false, member: false, role: "none", checkedAt: null } }) }));
vi.mock("@tanstack/react-start", async (original) => ({ ...(await original<object>()), useServerFn: (call: unknown) => call }));
vi.mock("@/lib/tester.functions", () => ({
  getTesterDownload: vi.fn(),
  saveOnboarding: m.saveSteps,
  getTesterState: async () => ({
    onboarding: m.onboarding,
    access: "none",
    fileReady: false,
    release: null,
    tickets: { code: "ABCD2345", tickets: 1, qualified: 0, awaitingDiscord: 0, awaitingEmail: 0, bonus: 0, bonusEnabled: true, needsName: false, linked: false, member: false, entered: true, selected: false },
  }),
}));

const EMAIL = "player@example.com";
const origin = window.location.origin;
const EXPIRED = "#error=access_denied&error_code=otp_expired";
const user = { id: "u1", email: EMAIL };
const NEUTRAL = /If this email has an account waiting to be confirmed/;
const CHECK_EMAIL = `If ${EMAIL} needs confirmation, look for a link in your inbox or spam folder. Open the newest link to continue. Already confirmed? Sign in or reset your password.`;

let close = () => {};

/** Opens an address as a fresh browser tab: every module, React included, loads again. */
async function openTab(address: string) {
  window.history.replaceState(null, "", address);
  vi.resetModules();
  const rtl = await import("@testing-library/react");
  const router = await import("@tanstack/react-router");
  const query = await import("@tanstack/react-query");
  const { AuthProvider } = await import("@/components/account/AuthProvider");
  const { Route: account } = await import("@/routes/account");
  const { Route: tester } = await import("@/routes/tester");
  const { Route: welcome } = await import("@/routes/welcome");
  const { Route: reset } = await import("@/routes/reset-password");
  const client = new query.QueryClient();
  const root = router.createRootRoute({
    staticData: { sitemap: false },
    component: () => (
      <query.QueryClientProvider client={client}>
        <AuthProvider><router.Outlet /></AuthProvider>
      </query.QueryClientProvider>
    ),
  });
  const attach = (route: unknown, path: string) =>
    (route as { update: (o: object) => typeof home }).update({ id: path, path, getParentRoute: () => root });
  const home = router.createRoute({ getParentRoute: () => root, path: "/", staticData: { sitemap: false }, component: () => <p>Home</p> });
  const app = router.createRouter({
    routeTree: root.addChildren([home, attach(account, "/account"), attach(tester, "/tester"), attach(welcome, "/welcome"), attach(reset, "/reset-password")]),
  });
  rtl.render(<router.RouterProvider router={app as never} />);
  await rtl.waitFor(() => expect(m.auth.onAuthStateChange).toHaveBeenCalled());
  close = rtl.cleanup;
  await rtl.waitFor(() => {
    expect(document.body.textContent).not.toBe("");
    expect(rtl.screen.queryByText(/^Checking your/)).toBeNull();
  });
  const { screen, fireEvent } = rtl;
  return {
    ...rtl,
    app,
    type: (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } }),
    press: (name: string, within: HTMLElement = document.body) =>
      fireEvent.click(rtl.within(within).getByRole("button", { name })),
    form: () => screen.getByRole("form", { name: "Resend confirmation email" }),
    main: () => rtl.within(screen.getByRole("main")),
    header: () => rtl.within(screen.getByRole("banner")),
  };
}

afterEach(() => {
  close();
  close = () => {};
});

beforeEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  sessionStorage.clear();
  m.session = null;
  m.onboarding = null;
  m.saveSteps.mockResolvedValue({ ok: true });
  m.auth.onAuthStateChange.mockImplementation((listener: typeof m.emit) => {
    m.emit = listener;
    setTimeout(() => listener("INITIAL_SESSION", m.session), 0);
    return { data: { subscription: { unsubscribe: () => {} } } };
  });
  m.checkName.mockResolvedValue({ ok: true });
  m.auth.signUp.mockResolvedValue({ data: { user, session: null }, error: null });
  m.auth.signInWithPassword.mockResolvedValue({ data: {}, error: null });
  m.auth.resend.mockResolvedValue({ data: {}, error: null });
  m.auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
});

async function signUp(address: string) {
  const tab = await openTab(address);
  tab.type("Email", EMAIL);
  tab.type("Display name", "Player_1");
  tab.type("Password", "long-enough-1");
  tab.press("Create account");
  await tab.screen.findByRole("heading", { name: "Check your email" });
  expect(tab.screen.getByRole("status")).toHaveTextContent(CHECK_EMAIL);
  return tab;
}

describe("returning to the beta page", () => {
  it("redirects the legacy tester page to the unified account, preserving Discord outcomes", async () => {
    const tab = await openTab("/tester?discord=failed");
    await tab.waitFor(() => expect(tab.app.state.location.pathname).toBe("/account"));
    expect(tab.app.state.location.search).toMatchObject({ discord: "failed" });
    expect(tab.main().getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/account?mode=signup");
    expect(tab.header().getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/account");
  });

  it("leaves the header link plain elsewhere and ignores any other target", async () => {
    const tab = await openTab("/account?next=https://evil.example");
    expect(tab.header().getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/account");
    expect(tab.main().getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/account?mode=signup");
    tab.cleanup();
    await signUp("/account?mode=signup&next=https://evil.example");
    expect(m.auth.signUp.mock.calls[0]?.[0].options).toEqual({ emailRedirectTo: `${origin}/welcome`, data: { display_name: "Player_1" } });
  });

  it("shows beta and profile together after every sign-in", async () => {
    for (const [address, text] of [["/account?next=tester", "You're in the draw"], ["/account", "Profile page"]] as const) {
      const tab = await openTab(address);
      tab.type("Email", EMAIL);
      tab.type("Password", "secret-pass");
      tab.press("Sign in");
      await tab.waitFor(() => expect(m.auth.signInWithPassword).toHaveBeenCalledWith({ email: EMAIL, password: "secret-pass" }));
      tab.act(() => m.emit("SIGNED_IN", { user }));
      expect(await tab.screen.findByText(text)).toBeInTheDocument();
      expect(await tab.screen.findByText("You're in the draw")).toBeInTheDocument();
      expect(await tab.screen.findByText("Profile page")).toBeInTheDocument();
      expect(m.auth.resend).not.toHaveBeenCalled();
      tab.cleanup();
    }
  });

  it("passes an earlier account from its confirmation link straight on to the account page", async () => {
    m.auth.setSession.mockImplementation(async () => {
      m.emit("SIGNED_IN", { user });
      return { error: null };
    });
    const tab = await openTab("/welcome#access_token=a&refresh_token=b&type=signup");
    expect(await tab.screen.findByText("You're in the draw")).toBeInTheDocument();
    expect(tab.app.state.location.pathname).toBe("/account");
  });
});

describe("welcome steps for a new account", () => {
  beforeEach(() => {
    m.session = { user, access_token: "fake" };
    m.onboarding = { step: 1, skipped: false };
  });

  it("walks through all three steps once when Discord is skipped", async () => {
    const tab = await openTab("/account");
    expect(await tab.screen.findByRole("heading", { name: "Email confirmed." })).toBeInTheDocument();
    expect(tab.app.state.location.pathname).toBe("/welcome");
    expect(tab.screen.getByText("You have 1 ticket in the early beta draw.")).toBeInTheDocument();
    tab.press("Continue");
    expect(await tab.screen.findByRole("heading", { name: "Join the SIXM community." })).toHaveFocus();
    expect(tab.screen.getByTestId("bonus-card")).toHaveTextContent("+1 BONUS TICKET");
    tab.press("Back");
    await tab.screen.findByRole("heading", { name: "Email confirmed." });
    tab.press("Continue");
    await tab.screen.findByRole("button", { name: "Maybe later" });
    tab.press("Maybe later");
    expect(await tab.screen.findByRole("heading", { name: "You’re in the draw." })).toBeInTheDocument();
    expect(tab.screen.getByTestId("ticket-total")).toHaveTextContent(/^1$/);
    expect(tab.screen.queryByRole("list", { name: "Completed" })).toBeNull();
    tab.press("Go to my account");
    expect(await tab.screen.findByText("Profile page")).toBeInTheDocument();
    expect(m.saveSteps.mock.calls.map(([input]) => input.data)).toEqual([
      { step: 2, skipped: false, done: false }, { step: 1, skipped: false, done: false }, { step: 2, skipped: false, done: false },
      { step: 3, skipped: true, done: false }, { step: 3, skipped: true, done: true },
    ]);
  });

  it("continues at the saved step, and the last one never interrupts the account page", async () => {
    m.onboarding = { step: 2, skipped: false };
    const tab = await openTab("/account?discord=cancelled");
    expect(await tab.screen.findByRole("heading", { name: "Join the SIXM community." })).toBeInTheDocument();
    expect(tab.app.state.location.search).toEqual({ discord: "cancelled" });
    tab.cleanup();
    m.onboarding = { step: 3, skipped: true };
    const later = await openTab("/account");
    expect(await later.screen.findByText("Profile page")).toBeInTheDocument();
    expect(later.app.state.location.pathname).toBe("/account");
  });

  it("stays on the step and says so when it cannot be saved", async () => {
    m.saveSteps.mockResolvedValue({ ok: false, error: "Your progress could not be saved. Try again." });
    const tab = await openTab("/welcome");
    await tab.screen.findByRole("button", { name: "Continue" });
    tab.press("Continue");
    expect(await tab.screen.findByRole("alert")).toHaveTextContent("could not be saved");
    expect(tab.screen.getByRole("heading", { name: "Email confirmed." })).toBeInTheDocument();
  });

  it("sends a signed-out visitor to sign in", async () => {
    m.session = null;
    const tab = await openTab("/welcome");
    await tab.waitFor(() => expect(tab.app.state.location.pathname).toBe("/account"));
  });
});

describe("confirmation emails", () => {
  it.each([
    ["/account?mode=signup&next=tester", "/welcome"],
    ["/account?mode=signup", "/welcome"],
  ])("signup from %s returns to %s, and so does the resend", async (address, target) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const tab = await signUp(address);
    expect(m.auth.signUp).toHaveBeenCalledWith({ email: EMAIL, password: "long-enough-1", options: { emailRedirectTo: origin + target, data: { display_name: "Player_1" } } });
    // The signup email just went out: nothing is sent by itself and the button waits a minute.
    const button = tab.screen.getByRole("button", { name: "Resend confirmation email" });
    expect(button).toBeDisabled();
    await tab.act(() => vi.advanceTimersByTimeAsync(61_000));
    expect(button).toBeEnabled();
    expect(m.auth.resend).not.toHaveBeenCalled();
    tab.fireEvent.click(button);
    expect(await tab.screen.findByText(NEUTRAL)).toBeInTheDocument();
    expect(m.auth.resend).toHaveBeenCalledExactlyOnceWith({ type: "signup", email: EMAIL, options: { emailRedirectTo: origin + target } });
    expect(button).toBeDisabled();
    expect(m.auth.signUp).toHaveBeenCalledOnce();
  });

  it("keeps the invite with the signup", async () => {
    await signUp("/account?mode=signup&next=tester&invite=ABCD2345");
    expect(m.auth.signUp.mock.calls[0]?.[0].options).toEqual({ emailRedirectTo: `${origin}/welcome`, data: { display_name: "Player_1", invite: "ABCD2345" } });
  });

  it("stops at a missing, disallowed or taken display name before creating an account", async () => {
    const tab = await openTab("/account?mode=signup");
    tab.type("Email", EMAIL);
    tab.type("Password", "long-enough-1");
    tab.press("Create account");
    expect(m.auth.signUp).not.toHaveBeenCalled();
    tab.type("Display name", "admin");
    tab.press("Create account");
    expect(await tab.screen.findByRole("alert")).toHaveTextContent("That name is reserved.");
    m.checkName.mockResolvedValue({ ok: false, error: "That name is already taken. Choose another one." });
    tab.type("Display name", "Taken_1");
    tab.fireEvent.blur(tab.screen.getByLabelText("Display name"));
    expect(await tab.screen.findByRole("alert")).toHaveTextContent("already taken");
    tab.press("Create account");
    await tab.waitFor(() => expect(m.checkName).toHaveBeenCalledTimes(2));
    expect(m.auth.signUp).not.toHaveBeenCalled();
  });

  it("tells a known email to sign in instead of offering another confirmation", async () => {
    m.auth.signUp.mockResolvedValue({ data: { user: null, session: null }, error: { code: "user_already_exists", status: 422 } });
    const tab = await openTab("/account?mode=signup");
    tab.type("Email", EMAIL);
    tab.type("Display name", "Player_1");
  tab.type("Password", "long-enough-1");
    tab.press("Create account");
    expect(await tab.screen.findByRole("alert")).toHaveTextContent("An account with this email already exists. Sign in instead.");
    expect(tab.screen.queryByRole("heading", { name: "Check your email" })).toBeNull();
    expect(tab.screen.queryByRole("form", { name: "Resend confirmation email" })).toBeNull();
    expect(m.auth.resend).not.toHaveBeenCalled();
  });

  it("recognises the obfuscated response for an already-confirmed account", async () => {
    m.auth.signUp.mockResolvedValue({ data: { user: { ...user, identities: [] }, session: null }, error: null });
    const tab = await openTab("/account?mode=signup&next=tester");
    tab.type("Email", EMAIL);
    tab.type("Display name", "Player_1");
  tab.type("Password", "long-enough-1");
    tab.press("Create account");
    expect(await tab.screen.findByRole("alert")).toHaveTextContent("An account with this email already exists. Sign in instead.");
    expect(tab.screen.queryByRole("heading", { name: "Check your email" })).toBeNull();
    expect(tab.screen.queryByRole("form", { name: "Resend confirmation email" })).toBeNull();
    expect(m.auth.resend).not.toHaveBeenCalled();
  });

  it("offers a resend by email beside an expired link, without a password", async () => {
    const tab = await openTab(`/account?next=tester${EXPIRED}`);
    expect(tab.screen.getByRole("alert")).toHaveTextContent("no longer valid");
    expect(m.auth.resend).not.toHaveBeenCalled();
    tab.press("Resend confirmation email", tab.form());
    tab.type("Email to confirm", "not-an-email");
    tab.press("Resend confirmation email", tab.form());
    expect(m.auth.resend).not.toHaveBeenCalled();

    let finish: (value: unknown) => void = () => {};
    m.auth.resend.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    tab.type("Email to confirm", EMAIL);
    tab.press("Resend confirmation email", tab.form());
    tab.fireEvent.submit(tab.form());
    expect(tab.within(tab.form()).getByRole("button")).toBeDisabled();
    expect(tab.form()).toHaveAttribute("aria-busy", "true");
    await tab.act(async () => finish({ error: null }));
    expect(tab.screen.getByRole("status")).toHaveTextContent(NEUTRAL);
    expect(tab.screen.queryByRole("alert")).toBeNull();
    expect(m.auth.resend).toHaveBeenCalledExactlyOnceWith({ type: "signup", email: EMAIL, options: { emailRedirectTo: `${origin}/welcome` } });
    expect(m.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("offers the resend when an expired link lands on the home page", async () => {
    const tab = await openTab(`/${EXPIRED}`);
    expect(await tab.screen.findByRole("form", { name: "Resend confirmation email" })).toBeInTheDocument();
    expect(tab.app.state.location.pathname).toBe("/account");
  });

  it.each([
    [{ code: "over_email_send_rate_limit", status: 429 }, /Please wait before requesting/, true],
    [{ code: "unexpected_failure", status: 500 }, /could not be sent/, false],
    [{ name: "AuthRetryableFetchError", status: 0 }, /Could not reach SIXM/, false],
  ])("explains a failed resend %#", async (error, message, waits) => {
    m.auth.resend.mockResolvedValue({ data: null, error });
    const tab = await openTab(`/account${EXPIRED}`);
    tab.type("Email to confirm", EMAIL);
    tab.press("Resend confirmation email", tab.form());
    expect(await tab.within(tab.form()).findByRole("alert")).toHaveTextContent(message);
    expect(tab.within(tab.form()).getByRole("button")).toHaveProperty("disabled", waits);
    expect(tab.screen.queryByText(NEUTRAL)).toBeNull();
  });

  it("does not reveal account state from a resend error", async () => {
    const { resendResult } = await import("@/lib/account");
    for (const code of ["user_not_found", "email_exists", "user_already_exists", "user_banned"]) expect(resendResult({ code })).toEqual({ sent: true });
  });

  it("still resends after an unconfirmed sign-in, to the address that was tried", async () => {
    m.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "email_not_confirmed", status: 400 } });
    const tab = await openTab("/account?next=tester");
    tab.type("Email", EMAIL);
    tab.type("Password", "secret-pass");
    tab.press("Sign in");
    await tab.screen.findByText(/Confirm your email first/);
    tab.type("Email", "other@example.com");
    tab.press("Resend confirmation email");
    expect(await tab.screen.findByText(NEUTRAL)).toBeInTheDocument();
    expect(m.auth.resend).toHaveBeenCalledWith({ type: "signup", email: EMAIL, options: { emailRedirectTo: `${origin}/welcome` } });
    expect(m.auth.signInWithPassword).toHaveBeenCalledOnce();
  });
});

describe("password resets stay separate", () => {
  it("sends the reset link to /reset-password, also from the beta journey", async () => {
    const tab = await openTab("/account?mode=forgot&next=tester");
    tab.type("Email", EMAIL);
    tab.press("Send reset link");
    await tab.screen.findByText(/reset link is on its way|If an account exists/);
    expect(m.auth.resetPasswordForEmail).toHaveBeenCalledWith(EMAIL, { redirectTo: `${origin}/reset-password` });
    expect(m.auth.resend).not.toHaveBeenCalled();
  });

  it("never offers a signup resend for an expired reset link", async () => {
    const tab = await openTab(`/reset-password${EXPIRED}`);
    tab.fireEvent.click(await tab.screen.findByRole("link", { name: "Request a new reset link" }));
    tab.fireEvent.click(await tab.screen.findByRole("link", { name: "Back to sign in" }));
    await tab.screen.findByLabelText("Password");
    expect(tab.screen.queryByRole("form", { name: "Resend confirmation email" })).toBeNull();
  });

  it("continues a recovery link on the reset page", async () => {
    m.auth.setSession.mockImplementation(async () => {
      m.emit("SIGNED_IN", { user });
      return { error: null };
    });
    const tab = await openTab("/#access_token=a&refresh_token=b&type=recovery");
    expect(await tab.screen.findByLabelText("New password")).toBeInTheDocument();
    expect(tab.app.state.location.pathname).toBe("/reset-password");
  });
});

describe("beta wording", () => {
  it("separates the early beta draw from the alpha build and promises no access", async () => {
    m.session = { user, access_token: "fake" };
    const tab = await openTab("/account");
    await tab.screen.findByText("You're in the draw");
    const text = tab.screen.getByRole("main").textContent ?? "";
        expect(text).toMatch(/never a guaranteed early spot/);

    expect(text).not.toContain("Selected testers");
    expect(text).not.toContain("access programme;");
    const { Route } = await import("@/routes/tester");
    const head = JSON.stringify(await (Route.options.head as unknown as () => unknown)());
    expect(head).toContain("Early Beta Draw");
    expect(head + text).not.toMatch(/private alpha/i);
  });
});
