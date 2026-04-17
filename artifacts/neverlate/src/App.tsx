import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from "@clerk/react";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Shell } from "@/components/layout/Shell";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Assignments from "@/pages/assignments";
import CalendarView from "@/pages/calendar";
import Chat from "@/pages/chat";

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

// Strip base from paths Clerk hands to the router so we don't double-prefix
function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

// Clerk appearance — matches the indigo/violet palette of NEVERLATE.AI
const clerkAppearance = {
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(255, 60%, 50%)",
    colorBackground: "hsl(240, 20%, 98%)",
    colorInputBackground: "hsl(0, 0%, 100%)",
    colorText: "hsl(240, 10%, 10%)",
    colorTextSecondary: "hsl(240, 5%, 45%)",
    colorInputText: "hsl(240, 10%, 10%)",
    colorNeutral: "hsl(240, 10%, 10%)",
    borderRadius: "0.75rem",
    fontFamily: "'Inter', sans-serif",
    fontFamilyButtons: "'Outfit', sans-serif",
    fontSize: "15px",
  },
  elements: {
    rootBox: "w-full",
    // CRITICAL: card/footer modal fix — prevents footer from detaching
    cardBox: "shadow-lg border border-slate-200 rounded-2xl w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-white !rounded-none",
    // Text-bearing elements use inline style objects (Tailwind doesn't apply in Clerk scope)
    headerTitle: { color: "hsl(240, 10%, 10%)", fontFamily: "'Outfit', sans-serif", fontWeight: "700" },
    headerSubtitle: { color: "hsl(240, 5%, 45%)" },
    socialButtonsBlockButtonText: { color: "hsl(240, 10%, 10%)" },
    formFieldLabel: { color: "hsl(240, 10%, 25%)" },
    footerActionLink: { color: "hsl(255, 60%, 50%)" },
    footerActionText: { color: "hsl(240, 5%, 45%)" },
    dividerText: { color: "hsl(240, 5%, 55%)" },
    identityPreviewEditButton: { color: "hsl(255, 60%, 50%)" },
    formFieldSuccessText: { color: "hsl(150, 70%, 35%)" },
    alertText: { color: "hsl(240, 10%, 10%)" },
    // Non-text elements can use Tailwind class strings
    logoBox: "flex justify-center mb-1",
    logoImage: "h-12 w-12",
    socialButtonsBlockButton: "border border-slate-200 hover:bg-slate-50",
    formButtonPrimary: "bg-violet-600 hover:bg-violet-700 text-white font-semibold",
    formFieldInput: "border-slate-200 focus:ring-violet-500 focus:border-violet-500",
    footerAction: "bg-slate-50",
    dividerLine: "bg-slate-200",
    alert: "border border-red-200 bg-red-50",
    otpCodeFieldInput: "border-slate-200",
    formFieldRow: "gap-3",
    main: "px-1",
  },
};

// Invalidates React Query cache when the signed-in user changes
function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

// Landing page for signed-out users, or redirect to dashboard if signed in
function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

// Simple landing page for unauthenticated visitors
function LandingPage() {
  const [, setLocation] = useLocation();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-violet-50 via-indigo-50 to-slate-100 px-4">
      <div className="text-center max-w-lg">
        <div className="flex items-center justify-center gap-2 mb-6">
          <img src={`${basePath}/logo.svg`} alt="NEVERLATE.AI" className="h-14 w-14 rounded-2xl shadow" />
          <span className="text-3xl font-bold tracking-tight text-violet-700" style={{ fontFamily: "'Outfit', sans-serif" }}>
            NEVERLATE.AI
          </span>
        </div>
        <h1 className="text-4xl font-bold text-slate-900 mb-4 leading-tight" style={{ fontFamily: "'Outfit', sans-serif" }}>
          Stop leaving assignments<br />to the last minute.
        </h1>
        <p className="text-slate-500 text-lg mb-8">
          Smart prioritization, start-time predictions, and a daily study plan — powered by AI. Built for students who procrastinate (which is all of us).
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <button
            onClick={() => setLocation("/sign-up")}
            className="px-6 py-3 rounded-xl bg-violet-600 text-white font-semibold text-base hover:bg-violet-700 transition-colors shadow-md"
          >
            Get Started Free
          </button>
          <button
            onClick={() => setLocation("/sign-in")}
            className="px-6 py-3 rounded-xl bg-white text-violet-700 font-semibold text-base border border-violet-200 hover:bg-violet-50 transition-colors"
          >
            Sign In
          </button>
        </div>
        <div className="mt-10 flex justify-center gap-8 text-sm text-slate-400">
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-violet-600">AI</span>
            <span>Smart Prioritization</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-amber-500">0</span>
            <span>Missed Deadlines</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-2xl font-bold text-emerald-500">24/7</span>
            <span>Study Assistant</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Protected app shell — redirects to home if signed out
function ProtectedApp() {
  return (
    <>
      <Show when="signed-in">
        <Shell>
          <Switch>
            <Route path="/dashboard" component={Dashboard} />
            <Route path="/assignments" component={Assignments} />
            <Route path="/calendar" component={CalendarView} />
            <Route path="/chat" component={Chat} />
            <Route component={NotFound} />
          </Switch>
        </Shell>
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5,
    },
  },
});

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      localization={{
        signIn: {
          start: {
            title: "Welcome back",
            subtitle: "Sign in to continue to NEVERLATE.AI",
          },
        },
        signUp: {
          start: {
            title: "Create your account",
            subtitle: "Start managing your assignments smarter",
          },
        },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ClerkQueryClientCacheInvalidator />
          <Switch>
            <Route path="/" component={HomeRedirect} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            {/* All protected routes */}
            <Route component={ProtectedApp} />
          </Switch>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

function SignInPage() {
  // To update login providers, app branding, or OAuth settings use the Auth
  // pane in the workspace toolbar. More information can be found in the Replit docs.
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-indigo-50 to-slate-100 px-4">
      <div className="w-full max-w-md">
        <SignIn
          routing="path"
          path={`${basePath}/sign-in`}
          signUpUrl={`${basePath}/sign-up`}
        />
      </div>
    </div>
  );
}

function SignUpPage() {
  // To update login providers, app branding, or OAuth settings use the Auth
  // pane in the workspace toolbar. More information can be found in the Replit docs.
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-indigo-50 to-slate-100 px-4">
      <div className="w-full max-w-md">
        <SignUp
          routing="path"
          path={`${basePath}/sign-up`}
          signInUrl={`${basePath}/sign-in`}
        />
      </div>
    </div>
  );
}

export default App;
