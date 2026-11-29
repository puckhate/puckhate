# Frontend tests

Tests run on [Vitest](https://vitest.dev) in a jsdom environment, with [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) for hooks and components. Vitest reads `frontend/vite.config.ts`, so the path aliases (`@utils/*`, `@components/*`, …) work in tests exactly as they do in the app. The React Router plugin is left out under Vitest; it builds the app and does not run in tests.

## Running

```sh
make test-fe                       # whole suite
make test-fe ARGS="LogDonation"    # files whose path matches
make test-fe ARGS="-t 'pasted'"    # tests whose name matches
```

Inside the frontend container, `npm test` runs once and `npm run test:watch` re-runs as files change.

Test files are type-checked by `make lint-fe`: `tsconfig.app.json` includes all of `src/`.

## Where tests live

Each test sits in a `__tests__` directory beside the code it covers, named after the source file:

```
src/utils/currency.ts
src/utils/__tests__/currency.test.ts
```

Only `src/**/__tests__/**/*.test.{ts,tsx}` is collected. Shared helpers go in `src/test/`:

- `setup.ts` — runs before every test file (see below).
- `server.ts` — the mock network (`server`) and the API base URL tests use (`API`).
- `factories.ts` — builders for API responses. Each returns a complete object; pass only the fields the test is about, e.g. `buildDonation({ amount: "40.00" })`. `buildCharity`, `buildDonation`, `buildStats`, and `buildPage` (wraps results in a limit/offset page; pass `next` to signal another page).

## What the setup file does

- **Matchers.** Registers the `@testing-library/jest-dom` matchers (`toBeInTheDocument`, `toBeInvalid`, …).
- **Network.** Starts the [Mock Service Worker](https://mswjs.io) server before each file, removes the handlers a test added after each test, and switches the shared Axios client to its `fetch` adapter (see [Network requests](#network-requests)).
- **jsdom gaps.** Stubs `ResizeObserver`, which Headless UI uses to place the combobox panel.
- **Cleanup.** Unmounts rendered components after each test.

Mock call history is cleared and `vi.spyOn` spies are restored between tests (`clearMocks` / `restoreMocks` in `vite.config.ts`).

## Writing tests

Test behaviour: forms, interactive elements, requests, and the logic that decides what is shown. Don't test static copy or markup, such as a link's label or a heading's text.

Import the test functions explicitly — globals are off:

```ts
import { describe, expect, it, vi } from "vitest";
```

**Utils** are plain functions; call them and compare the result.

**Hooks** use `renderHook`. `useExchangeRate` takes `ExchangeRateProvider` as its wrapper (`ExchangeRateProvider.test.tsx`).

**Components** are queried the way a user finds them, by role and name, and driven with `@testing-library/user-event`. Components with a `<Link>` render inside a `MemoryRouter` (`Nav.test.tsx`); form fields render inside `Formik` (`TextField.test.tsx`).

**Views** that show amounts read the currency from `ExchangeRateProvider`. Render the real provider and answer `GET /exchange-rate/` in a `beforeEach` (`DonationsView.test.tsx`).

## Network requests

Requests are answered by Mock Service Worker, so the real Axios client runs: the URL, query string, body, and status handling are all the app's own. The server starts with no handlers. Each test adds the responses it needs, and they are removed when the test ends:

```ts
import { HttpResponse, http } from "msw";

import { buildCharity } from "../../test/factories";
import { API, server } from "../../test/server";

server.use(
  http.get(`${API}/charities/`, () => HttpResponse.json([buildCharity()])),
);
```

`API` is `http://api.test`, the value `VITE_API_BASE_URL` is given in the `test.env` block of `vite.config.ts`, which overrides the compose environment.

To check what was sent, read it inside the handler (`LogDonation.test.tsx`):

```ts
http.post(`${API}/donations/`, async ({ request }) => {
  sent.push(await request.json());
  return HttpResponse.json({}, { status: 201 });
});
```

Return an error with a status: `HttpResponse.json({}, { status: 500 })`. Keep a request pending forever to test a loading state: `http.get(url, () => new Promise(() => {}))`.

### Whether a request was made

Requests are asynchronous, so a handler's call count read straight after an action is always zero. To check that a request was or was not made, spy on the shared client instead. Its methods are called synchronously:

```ts
import client from "@client";

const get = vi.spyOn(client, "get");
act(() => result.current.ensureRate());
expect(get).not.toHaveBeenCalled();
```

The spy calls through, so MSW still answers. To assert on what happens after a response (an error that should leave the page unchanged, say), `await settle(get)` from `src/test/server.ts`. It waits until every request the spy saw is answered and the component has handled it (`StatsView.test.tsx`, `ExchangeRateProvider.test.tsx`).

The spy also gives you the arguments exactly as the component passed them. Use it to read uploads: `(body as FormData).get("file")` (`LogDonation.test.tsx`).

Keep in mind:

- **A request with no handler does not fail the test.** MSW prints an error and the code under test gets a network error, which most views swallow. Assert on the outcome, or on the client spy.
- **Axios uses its `fetch` adapter in tests, not XHR as in the browser.** jsdom applies CORS to `XMLHttpRequest` and rejects mocked responses from another origin. `withCredentials`, the CSRF header, and real CORS behaviour are not tested.
- **The mocks are ours.** These tests show the app handles the responses we wrote, not that the backend still sends them. Update the factories when a serializer changes (see `docs/API.md`).

### Things to know

- **Currency.** jsdom reports `en-US`, so amounts show in USD. To test a Canadian visitor, `vi.spyOn(navigator, "language", "get").mockReturnValue("en-CA")` before rendering.
- **Site URL.** `VITE_SITE_URL` is `https://puckhate.test` in tests. `constants.SITE_URL` is read when the module loads, so to test it unset use `vi.stubEnv`, `vi.resetModules()`, and a dynamic import (`meta.test.ts`).
- **Multipart bodies.** Reading a jsdom `FormData` upload back in an MSW handler (`request.formData()`) aborts the stream. Read the `FormData` from a `client.post` spy instead (`LogDonation.test.tsx`).
- **File uploads.** `userEvent.upload` drops files that don't match the input's `accept` by default, so the dropzone never sees them. Use `userEvent.setup({ applyAccept: false })` to test rejections (`LogDonation.test.tsx`).
- **Pasting.** jsdom has no `ClipboardEvent` data; dispatch a plain `paste` event with a `clipboardData` property defined on it (`LogDonation.test.tsx`).
- **Modals.** `motion` animates the dialog out before it unmounts; wait for it with `waitFor` (`Modal.test.tsx`).
- **Randomness.** `CharitiesView` shuffles its list; assert on what is shown, not its order. Where the random pick is the behaviour under test, spy on `Math.random` (`CharityPickerModal.test.tsx`).
- **Reduced motion.** Mock `useReducedMotion` from `motion/react` and set its return value per test in `beforeEach`. With it on, the charity reel settles straight away (`CharityPickerModal.test.tsx`).
- **Timed animations.** Testing Library's `findBy` and `waitFor` stall under fake timers. To step through something timed, fake only what it uses (`vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] })`), use `fireEvent` rather than `userEvent`, and wrap `vi.advanceTimersByTime` in `act`. Code-split modules load with `await act(() => vi.dynamicImportSettled())` (`CharityPickerModal.test.tsx`).
- **Links in jsdom.** Following a link makes jsdom log "Not implemented: navigation". Tests that click links cancel the click with a `window` click listener; React's `onClick` handlers still run (`CharityPickerModal.test.tsx`).

## What is covered

| Area       | Files                                                                                  |
| ---------- | -------------------------------------------------------------------------------------- |
| Utils      | `currency`, `text`, `meta` (`routeMeta`, with and without a site URL)                  |
| Providers  | `ExchangeRateProvider` (locale, single fetch, retry after error)                       |
| Components | `Nav` (mobile menu), `TextField`, `ComboboxField`, `Modal`                             |
| Views      | `CharitiesView`, `DonationsView` (paging, CAD), `StatsView` (totals, leaders, CAD)     |
| Intake     | `LogDonation` (receipt upload, paste, rejected files, validation, submit and failure)  |
| Picker     | `CharityPickerModal` / `CharityPickerDialog` / `CharitySlotMachine` (spin, spin again, follow, no-site charity, reduced motion) |

Not covered yet: `HomeView` (including handing its rate to `ExchangeRateProvider`), `Hero`, `Playbook`'s step cards, `AboutView` / `FAQ`, display-only components (`Footer`, `Table`, `Headings`) and static views (`DisclaimerView`, `PrivacyView`, `NotFoundView`, `ErrorView`), `root.tsx` and the route table, the prerendered build output, and anything end-to-end in a real browser. There is no coverage reporting.
