import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mocked sign-in only: nothing here reaches an auth server or sends an email.
const m = vi.hoisted(() => ({
  auth: {
    signOut: vi.fn(),
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    resend: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    setSession: vi.fn(),
    onAuthStateChange: vi.fn(),
  },
  checkName: vi.fn(),
  getBeta: vi.fn(),
  getDiscord: vi.fn(),
  startDiscord: vi.fn(),
  session: null as null | { user: { id: string; email: string }; access_token: string },
  emit: (() => {}) as (event: string, session: unknown) => void,
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: m.auth, from: () => ({ select: () => ({ eq: () => ({ eq: async () => ({ data: [], error: null }) }) }) }) } }));
vi.mock("@/lib/profile.functions", () => ({
  checkSignupName: m.checkName,
  saveProfileName: vi.fn(),
  setProfileAvatar: vi.fn(),
  removeProfileAvatar: vi.fn(),
}));
vi.mock("@/components/account/useProfile", () => ({ profileKey: (id: string) => ["profile", id], useProfile: () => ({ data: null }), useAvatarUrl: () => null }));
vi.mock("@/lib/discord.functions", () => ({
  getDiscordState: m.getDiscord,
  startDiscord: m.startDiscord,
  checkDiscord: vi.fn(),
  disconnectDiscord: vi.fn(),
}));
vi.mock("@tanstack/react-start", async (original) => ({ ...(await original<object>()), useServerFn: (call: unknown) => call }));
vi.mock("@/lib/tester.functions", () => ({
  getTesterDownload: vi.fn(),
  getTesterState: m.getBeta,
}));

const beta = {
  access: "none",
  fileReady: false,
  release: null,
  tickets: { code: "ABCD2345", tickets: 1, qualified: 0, awaitingDiscord: 0, awaitingEmail: 0, complete: true, needsName: false, needsDiscord: false, entered: true, selected: false },
};

const EMAIL = "player@example.com";
const origin = window.location.origin;
const EXPIRED = "#error=access_denied&error_code=otp_expired";
const user = { id: "u1", email: EMAIL };
const NEUTRAL = /Only unconfirmed accounts get a new link/;
const CHECK_EMAIL = `Check the inbox and spam folder for ${EMAIL}. Open the newest SIXM link to continue.`;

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
  const { Route: reset } = await import("@/routes/reset-password");
  const client = new query.QueryClient({ defaultOptions: { queries: { retry: false } } });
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
    routeTree: root.addChildren([home, attach(account, "/account"), attach(tester, "/tester"), attach(reset, "/reset-password")]),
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
  m.auth.onAuthStateChange.mockImplementation((listener: typeof m.emit) => {
    m.emit = listener;
    setTimeout(() => listener("INITIAL_SESSION", m.session), 0);
    return { data: { subscription: { unsubscribe: () => {} } } };
  });
  m.checkName.mockResolvedValue({ ok: true });
  m.getBeta.mockResolvedValue(beta);
  m.auth.signOut.mockResolvedValue({ error: null });
  m.getDiscord.mockResolvedValue({ configured: true, linked: true, member: true });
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

describe("one account page for beta access and settings", () => {
  it("redirects old tester links to sign-in with registration and mobile navigation", async () => {
    const tab = await openTab("/tester");
    const main = tab.main();
    expect(tab.app.state.location.pathname).toBe("/account");
    expect(main.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(main.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/account?mode=signup");
    expect(tab.header().getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/account");
    tab.press("Open menu");
    const menu = tab.within(await tab.screen.findByRole("dialog"));
    expect(menu.getByRole("link", { name: "Sign up for beta" }).getAttribute("href")).toContain("next=tester");
    expect(menu.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/account");
  });

  it("leaves the header link plain elsewhere and ignores any other target", async () => {
    const tab = await openTab("/account?next=https://evil.example");
    expect(tab.header().getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/account");
    expect(tab.main().getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/account?mode=signup");
    tab.cleanup();
    await signUp("/account?mode=signup&next=https://evil.example");
    expect(m.auth.signUp.mock.calls[0]?.[0].options).toEqual({ emailRedirectTo: `${origin}/account?next=tester`, data: { display_name: "Player_1" } });
  });

  it("shows tickets and settings together after any sign-in", async () => {
    for (const address of ["/account?next=tester", "/account", "/tester"]) {
      const tab = await openTab(address);
      tab.type("Email", EMAIL);
      tab.type("Password", "secret-pass");
      tab.press("Sign in");
      await tab.waitFor(() => expect(m.auth.signInWithPassword).toHaveBeenCalledWith({ email: EMAIL, password: "secret-pass" }));
      tab.act(() => m.emit("SIGNED_IN", { user }));
      expect(await tab.main().findByText("You're in the draw")).toBeInTheDocument();
      expect(tab.app.state.location.pathname).toBe("/account");
      expect(tab.main().getByTestId("ticket-total")).toHaveTextContent("1");
      const settings = tab.main().getByText("Account settings");
      expect(settings.closest("details")).not.toHaveAttribute("open");
      tab.fireEvent.click(settings);
      expect(tab.main().getByLabelText("Display name")).toBeVisible();
      expect(await tab.main().findByText("Connected and in the SIXM server")).toBeVisible();
      expect(tab.main().getByRole("button", { name: "Sign out" })).toBeVisible();
      expect(document.querySelector('a[href^="/tester"]')).toBeNull();
      expect(m.auth.resend).not.toHaveBeenCalled();
      tab.cleanup();
    }
  });

  it("shows the beta status on the account from a confirmation link in a fresh tab", async () => {
    m.auth.setSession.mockImplementation(async () => {
      m.emit("SIGNED_IN", { user });
      return { error: null };
    });
    const tab = await openTab("/account?next=tester#access_token=a&refresh_token=b&type=signup");
    expect(await tab.screen.findByText("You're in the draw")).toBeInTheDocument();
    expect(tab.app.state.location.pathname).toBe("/account");
  });
});

describe("sign-in errors", () => {
  it.each([
    ["user_not_found", "No account found with this email address."],
    ["invalid_credentials", "This email may not be registered, or the password may be wrong."],
  ])("offers signup for %s without losing the email or beta invite", async (code, message) => {
    m.auth.signInWithPassword.mockResolvedValue({ error: { code } });
    const tab = await openTab("/account?next=tester&invite=ABCD2345");
    tab.type("Email", EMAIL);
    tab.type("Password", "example-password");
    tab.press("Sign in");
    const alert = await tab.main().findByRole("alert");
    expect(alert).toHaveTextContent(message);
    if (code === "invalid_credentials") expect(alert).not.toHaveTextContent("No account found");
    tab.fireEvent.click(tab.within(alert).getByRole("link", { name: "Create an account" }));
    await tab.main().findByLabelText("Display name");
    expect(tab.main().getByLabelText("Email")).toHaveValue(EMAIL);
    expect(tab.main().getByLabelText("Password")).toHaveValue("");
    expect(tab.app.state.location.search).toEqual({ mode: "signup", next: "tester", invite: "ABCD2345" });
    expect(m.auth.signInWithPassword).toHaveBeenCalledOnce();
    expect(m.auth.signUp).not.toHaveBeenCalled();
    expect(m.auth.resend).not.toHaveBeenCalled();
  });

  it("clears an outdated message when editing and keeps network errors separate", async () => {
    m.auth.signInWithPassword
      .mockResolvedValueOnce({ error: { code: "user_not_found" } })
      .mockRejectedValueOnce({ name: "AuthRetryableFetchError", status: 0 });
    const tab = await openTab("/account");
    tab.type("Email", EMAIL);
    tab.type("Password", "example-password");
    tab.press("Sign in");
    await tab.main().findByText(/No account found/);
    tab.type("Email", "other@example.com");
    expect(tab.main().queryByRole("alert")).toBeNull();
    tab.press("Sign in");
    const alert = await tab.main().findByRole("alert");
    expect(alert).toHaveTextContent("Could not reach SIXM");
    expect(tab.within(alert).queryByRole("link")).toBeNull();
  });
});

describe("confirmation emails", () => {
  it.each([
    ["/account?mode=signup&next=tester", "/account?next=tester"],
    ["/account?mode=signup", "/account?next=tester"],
  ])("signup from %s returns to %s, and so does the resend", async (address, target) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const tab = await signUp(address);
    expect(m.auth.signUp).toHaveBeenCalledWith({ email: EMAIL, password: "long-enough-1", options: { emailRedirectTo: origin + target, data: { display_name: "Player_1" } } });
    // The signup email just went out: nothing is sent by itself and the button waits a minute.
    const button = tab.within(tab.form()).getByRole("button", { name: /Resend in/ });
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
    expect(m.auth.signUp.mock.calls[0]?.[0].options).toEqual({ emailRedirectTo: `${origin}/account?next=tester`, data: { display_name: "Player_1", invite: "ABCD2345" } });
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

  it("shows a single confirmation step for an expired link and prevents duplicate requests", async () => {
    const tab = await openTab(`/account?next=tester${EXPIRED}`);
    expect(await tab.screen.findByRole("alert")).toHaveTextContent("expired or was already used");
    expect(tab.main().queryByLabelText("Password")).toBeNull();
    expect(m.auth.resend).not.toHaveBeenCalled();
    tab.press("Resend email", tab.form());
    tab.type("Email to confirm", "not-an-email");
    tab.press("Resend email", tab.form());
    expect(m.auth.resend).not.toHaveBeenCalled();

    let finish: (value: unknown) => void = () => {};
    m.auth.resend.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    tab.type("Email to confirm", EMAIL);
    tab.press("Resend email", tab.form());
    tab.fireEvent.submit(tab.form());
    expect(tab.within(tab.form()).getByRole("button")).toBeDisabled();
    expect(tab.screen.getByLabelText("Email to confirm")).toBeDisabled();
    expect(tab.form()).toHaveAttribute("aria-busy", "true");
    await tab.act(async () => finish({ error: null }));
    expect(tab.screen.getByRole("status")).toHaveTextContent(NEUTRAL);
    expect(tab.screen.queryByRole("alert")).toBeNull();
    expect(m.auth.resend).toHaveBeenCalledExactlyOnceWith({ type: "signup", email: EMAIL, options: { emailRedirectTo: `${origin}/account?next=tester` } });
    expect(m.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("keeps an expired confirmation separate from signup, even after a neutral response", async () => {
    const tab = await openTab(`/account?mode=signup&next=tester&invite=ABCD2345${EXPIRED}`);
    await tab.main().findByRole("heading", { name: "Confirm your email" });
    expect(tab.main().getAllByRole("textbox")).toHaveLength(1);
    expect(tab.main().queryByLabelText("Password")).toBeNull();
    expect(tab.main().queryByLabelText("Display name")).toBeNull();
    expect(tab.main().queryByRole("button", { name: "Create account" })).toBeNull();
    m.auth.resend.mockResolvedValue({ error: { code: "email_exists" } });
    tab.type("Email to confirm", EMAIL);
    tab.press("Resend email");
    expect(await tab.main().findByRole("status")).toHaveTextContent(NEUTRAL);
    expect(tab.main().queryByText(/on its way|already exists/i)).toBeNull();
    expect(tab.main().getAllByRole("textbox")).toHaveLength(1);
    expect(tab.main().queryByLabelText("Display name")).toBeNull();
    tab.fireEvent.click(tab.main().getByRole("link", { name: "Sign in" }));
    await tab.main().findByLabelText("Password");
    expect(tab.main().getByLabelText("Email")).toHaveValue(EMAIL);
    expect(tab.app.state.location.search).toMatchObject({ next: "tester", invite: "ABCD2345" });
    expect(tab.app.state.location.href).not.toContain(EMAIL);
    expect(tab.main().queryByRole("form")).toBeNull();
    tab.fireEvent.click(tab.main().getByRole("link", { name: "Create account" }));
    await tab.main().findByLabelText("Display name");
    expect(tab.main().queryByLabelText("Email to confirm")).toBeNull();
    expect(m.auth.signUp).not.toHaveBeenCalled();
  });

  it("allows a manual request without an old link and drops stale feedback when the email changes", async () => {
    const tab = await openTab("/account?next=tester");
    tab.type("Email", EMAIL);
    tab.fireEvent.click(tab.main().getByRole("link", { name: "Need a confirmation email?" }));
    expect(await tab.main().findByLabelText("Email to confirm")).toHaveValue(EMAIL);
    expect(tab.main().queryByRole("alert")).toBeNull();
    expect(m.auth.resend).not.toHaveBeenCalled();
    tab.press("Resend email");
    await tab.main().findByText(NEUTRAL);
    tab.type("Email to confirm", "other@example.com");
    expect(tab.main().queryByText(NEUTRAL)).toBeNull();
    expect(tab.within(tab.form()).getByRole("button")).toBeDisabled();
    tab.fireEvent.click(tab.main().getByRole("link", { name: "Create an account" }));
    await tab.main().findByLabelText("Display name");
    expect(tab.main().getByLabelText("Email")).toHaveValue("other@example.com");
    expect(tab.main().queryByLabelText("Email to confirm")).toBeNull();
    expect(m.auth.resend).toHaveBeenCalledOnce();
  });

  it("shows the beta ticket when a signed-in visitor reopens a used link", async () => {
    m.session = { user, access_token: "mock-session" };
    const tab = await openTab(`/account?next=tester${EXPIRED}`);
    expect(await tab.screen.findByText("You're in the draw")).toBeInTheDocument();
    expect(tab.main().getByTestId("ticket-total")).toHaveTextContent("1");
    expect(m.auth.resend).not.toHaveBeenCalled();
  });

  it("offers the resend when an expired link lands on the home page", async () => {
    const tab = await openTab(`/${EXPIRED}`);
    expect(await tab.screen.findByRole("form", { name: "Resend confirmation email" })).toBeInTheDocument();
    expect(tab.app.state.location.pathname).toBe("/account");
  });

  it.each([
    [{ code: "over_email_send_rate_limit", status: 429 }, /Too many requests/, true],
    [{ code: "unexpected_failure", status: 500 }, /could not be sent/, false],
    [{ name: "AuthRetryableFetchError", status: 0 }, /Could not reach SIXM/, false],
  ])("explains a failed resend %#", async (error, message, waits) => {
    m.auth.resend.mockResolvedValue({ data: null, error });
    const tab = await openTab(`/account${EXPIRED}`);
    await tab.screen.findByLabelText("Email to confirm");
    tab.type("Email to confirm", EMAIL);
    tab.press("Resend email", tab.form());
    expect(await tab.within(tab.form()).findByRole("alert")).toHaveTextContent(message);
    expect(tab.within(tab.form()).getByRole("button")).toHaveProperty("disabled", waits);
    expect(tab.screen.queryByText(NEUTRAL)).toBeNull();
  });

  it("does not reveal account state from a resend error", async () => {
    const { resendResult } = await import("@/lib/account");
    expect(resendResult(null)).toEqual({ neutral: true });
    for (const code of ["user_not_found", "email_exists", "user_already_exists", "user_banned"]) {
      expect(resendResult({ code })).toEqual(resendResult(null));
    }
  });

  it("still resends after an unconfirmed sign-in, to the address that was tried", async () => {
    m.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: "email_not_confirmed", status: 400 } });
    const tab = await openTab("/account?next=tester");
    tab.type("Email", EMAIL);
    tab.type("Password", "secret-pass");
    tab.press("Sign in");
    await tab.screen.findByText(/Confirm your email first/);
    expect(tab.main().queryByLabelText("Password")).toBeNull();
    expect(tab.main().getByText(EMAIL)).toBeInTheDocument();
    tab.press("Resend email");
    expect(await tab.screen.findByText(NEUTRAL)).toBeInTheDocument();
    expect(m.auth.resend).toHaveBeenCalledWith({ type: "signup", email: EMAIL, options: { emailRedirectTo: `${origin}/account?next=tester` } });
    expect(m.auth.signInWithPassword).toHaveBeenCalledOnce();
    tab.press("Back to sign in");
    expect(tab.main().getByLabelText("Email")).toHaveValue(EMAIL);
    expect(tab.main().getByLabelText("Password")).toHaveValue("");
    expect(tab.main().queryByRole("form", { name: "Resend confirmation email" })).toBeNull();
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

describe("account shortcuts", () => {
  it("copies the personal invite and returns to sign-in when the account signs out", async () => {
    m.session = { user, access_token: "mock-session" };
    const tab = await openTab("/tester");
    const writeText = vi.fn().mockResolvedValue(undefined);
    const original = Object.getOwnPropertyDescriptor(navigator, "clipboard");
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    try {
      tab.fireEvent.click(await tab.main().findByRole("button", { name: "Copy link" }));
      await tab.main().findByText("Copied");
      expect(writeText).toHaveBeenCalledExactlyOnceWith("https://joinsixm.com/account?mode=signup&invite=ABCD2345");
    } finally {
      if (original) Object.defineProperty(navigator, "clipboard", original);
      else Reflect.deleteProperty(navigator, "clipboard");
    }
    tab.fireEvent.click(tab.main().getByText("Account settings"));
    tab.fireEvent.click(tab.main().getByRole("button", { name: "Sign out" }));
    await tab.waitFor(() => expect(m.auth.signOut).toHaveBeenCalledWith({ scope: "local" }));
    tab.act(() => m.emit("SIGNED_OUT", null));
    expect(await tab.main().findByRole("button", { name: "Sign in" })).toBeVisible();
    expect(tab.main().queryByTestId("ticket-total")).toBeNull();
    expect(tab.app.state.location.pathname).toBe("/account");
  });

  it("preserves old invites on /tester and ignores unrelated parameters", async () => {
    const tab = await openTab("/tester?invite=abcd2345&next=https://example.com");
    await tab.main().findByLabelText("Display name");
    expect(tab.app.state.location.pathname).toBe("/account");
    expect(tab.app.state.location.search).toEqual({ mode: "signup", invite: "ABCD2345" });
    expect(tab.main().getByText(/does not guarantee access/)).toBeInTheDocument();
  });

  it("keeps a legacy Discord callback visible and offers a single account link on mobile", async () => {
    m.session = { user, access_token: "mock-session" };
    const tab = await openTab("/tester?discord=failed");
    await tab.main().findByText("You're in the draw");
    expect(tab.app.state.location.pathname).toBe("/account");
    expect(tab.app.state.location.search).toEqual({ discord: "failed" });
    expect(await tab.main().findByText("Discord was not connected. You can try again.")).toBeVisible();
    expect(tab.main().getByText("Approved testers receive an alpha build.", { exact: false })).toBeInTheDocument();
    tab.press("Open menu");
    const menu = tab.within(await tab.screen.findByRole("dialog"));
    expect(menu.getByRole("link", { name: "My account" })).toHaveAttribute("href", "/account");
    expect(menu.queryByRole("link", { name: /beta access|sign up for beta/i })).toBeNull();
  });

  it("keeps a single Discord step when settings are open and returns to /account", async () => {
    m.session = { user, access_token: "mock-session" };
    m.getBeta.mockResolvedValue({
      ...beta,
      tickets: { ...beta.tickets, complete: false, needsDiscord: true, entered: false, tickets: 0 },
    });
    m.getDiscord.mockResolvedValue({ configured: true, linked: false, member: false });
    m.startDiscord.mockResolvedValue({ ok: false, error: "Connection cancelled" });
    const tab = await openTab("/account");
    await tab.main().findByRole("button", { name: "Connect Discord" });
    tab.fireEvent.click(tab.main().getByText("Account settings"));
    await tab.main().findByRole("button", { name: "Sign out" });
    expect(tab.main().getAllByRole("group", { name: "Discord" })).toHaveLength(1);
    expect(tab.main().queryByTestId("ticket-total")).toBeNull();
    tab.press("Connect Discord");
    await tab.main().findByText("Connection cancelled");
    expect(m.startDiscord).toHaveBeenCalledExactlyOnceWith({ data: "/account" });
  });

  it("leaves settings usable when the beta service fails and recovers on retry", async () => {
    m.session = { user, access_token: "mock-session" };
    m.getBeta.mockRejectedValueOnce(new Error("offline"));
    const tab = await openTab("/account");
    await tab.main().findByText(/Beta access could not be checked/);
    tab.fireEvent.click(tab.main().getByText("Account settings"));
    expect(await tab.main().findByRole("button", { name: "Sign out" })).toBeVisible();
    tab.press("Try again");
    expect(await tab.main().findByText("You're in the draw")).toBeVisible();
    expect(tab.main().getByRole("button", { name: "Sign out" })).toBeVisible();
  });

  it("requests a password reset for the signed-in email only on demand", async () => {
    m.session = { user, access_token: "mock-session" };
    const tab = await openTab("/account");
    tab.fireEvent.click(await tab.main().findByText("Account settings"));
    expect(m.auth.resetPasswordForEmail).not.toHaveBeenCalled();
    tab.press("Email me a password reset link");
    await tab.main().findByText(/for your password reset link/);
    expect(m.auth.resetPasswordForEmail).toHaveBeenCalledExactlyOnceWith(EMAIL, { redirectTo: `${origin}/reset-password` });
    expect(m.auth.resend).not.toHaveBeenCalled();
  });
});
