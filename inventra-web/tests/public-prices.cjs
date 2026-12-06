// Run after npm run build. Uses synthetic public API data, never local receipts.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { chromium } = require("playwright");
const path = require("node:path");

test(
  "public prices preserve SSR, search, metadata and offline behavior",
  { timeout: 60000 },
  async (t) => {
    const product = {
      slug: "arroz-teste-un",
      name: "Arroz de teste",
      unit: "UN",
      observation_count: 2,
      store_count: 2,
      last_seen: "2026-12-01",
    };
    const detail = {
      ...product,
      receipt_count: 2,
      observations: [
        {
          store:
            "Mercado de teste com nome comprido para verificar a tela pequena",
          issued_at: "2026-12-01",
          unit_price: "20.00",
        },
        { store: "Mercado B", issued_at: "2026-11-30", unit_price: "21.00" },
      ],
    };
    const queries = [];
    let unavailable = false;
    const api = http.createServer((req, res) => {
      const url = new URL(req.url, "http://127.0.0.1");
      res.setHeader("Content-Type", "application/json");
      if (unavailable) {
        res.writeHead(503);
        res.end("{}");
        return;
      }
      if (url.pathname === "/api/public/products") {
        queries.push(url.searchParams.get("q"));
        res.end(
          JSON.stringify({
            products:
              url.searchParams.get("q") === "sem resultado"
                ? []
                : [
                    product,
                    {
                      ...product,
                      slug: "outro-produto",
                      name: "Outro produto",
                    },
                  ],
          }),
        );
      } else if (url.pathname === `/api/public/products/${product.slug}`) {
        res.end(JSON.stringify({ product: detail }));
      } else if (url.pathname === "/api/public/products/uma-nota") {
        res.end(JSON.stringify({ product: { ...detail, receipt_count: 1 } }));
      } else {
        res.writeHead(404);
        res.end("{}");
      }
    });
    // Fail rather than displace an existing local API.
    await new Promise((resolve, reject) => {
      api.once("error", reject);
      api.listen(5000, "127.0.0.1", resolve);
    });
    const server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        "3195",
      ],
      {
        cwd: path.resolve(__dirname, ".."),
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let logs = "";
    server.stdout.on("data", (chunk) => {
      logs += chunk;
    });
    server.stderr.on("data", (chunk) => {
      logs += chunk;
    });
    const exited = once(server, "exit");
    let browser;
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          await fetch("http://127.0.0.1:3195/prices");
          break;
        } catch (error) {
          if (server.exitCode !== null || attempt >= 100)
            throw new Error(logs, { cause: error });
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }
      browser = await chromium.launch();
      for (const width of [1440, 390, 320]) {
        await t.test(
          `${width}px hydrated and no-JavaScript routes`,
          async () => {
            for (const mode of [
              "hydrated",
              "before-hydration",
              "no-javascript",
            ]) {
              const javaScriptEnabled = mode !== "no-javascript";
              const context = await browser.newContext({
                viewport: { width, height: 900 },
                javaScriptEnabled,
                hasTouch: width < 760,
              });
              if (mode === "before-hydration") {
                // Withhold app scripts to check the initial server-rendered controls.
                await context.route("**/_next/**/*.js", (route) =>
                  route.fulfill({ contentType: "text/javascript", body: "" }),
                );
              }
              const page = await context.newPage();
              const errors = [];
              page.on("pageerror", (error) => errors.push(error.message));
              page.on("console", (message) => {
                if (message.type() === "error") errors.push(message.text());
              });
              try {
                assert.equal(
                  (await page.goto("http://127.0.0.1:3195/prices")).status(),
                  200,
                );
                assert.equal(
                  await page.title(),
                  "Preços de supermercado em Manaus | Inventra",
                );
                assert.equal(
                  await page
                    .locator("meta[name=robots]")
                    .getAttribute("content"),
                  "index, follow",
                );
                await page
                  .getByRole("heading", {
                    level: 1,
                    name: "Preços para a próxima compra.",
                  })
                  .waitFor();
                const input = page.getByRole("textbox", {
                  name: "Buscar produto",
                });
                const button = page.getByRole("button", {
                  name: "Buscar",
                  exact: true,
                });
                assert((await input.boundingBox()).height >= 44);
                assert((await button.boundingBox()).height >= 44);
                // Real Tab navigation exercises native :focus-visible without MUI's JS class.
                const assertKeyboardFocus = async (
                  control,
                  inputControl = false,
                ) => {
                  assert(
                    await control.evaluate(
                      (element) =>
                        element === document.activeElement &&
                        element.matches(":focus-visible"),
                    ),
                  );
                  const focus = await control.evaluate(
                    (element, inputControl) => {
                      const target = inputControl
                        ? element
                            .closest(".MuiOutlinedInput-root")
                            .querySelector("fieldset")
                        : element;
                      const style = getComputedStyle(target);
                      return {
                        outline: inputControl
                          ? style.borderTopStyle
                          : style.outlineStyle,
                        width: parseFloat(
                          inputControl
                            ? style.borderTopWidth
                            : style.outlineWidth,
                        ),
                        color: inputControl
                          ? style.borderTopColor
                          : style.outlineColor,
                        background: style.backgroundColor,
                      };
                    },
                    inputControl,
                  );
                  assert.notEqual(focus.outline, "none");
                  assert(
                    focus.width >= 2,
                    "Keyboard focus must have a visible outline",
                  );
                  assert.notEqual(focus.color, focus.background);
                };
                await page.keyboard.press("Tab"); // Inventra home link
                await page.keyboard.press("Tab"); // Search input
                await assertKeyboardFocus(input, true);
                await input.pressSequentially("arroz & feijão");
                // Check the label while typing, before navigation can initialize it from q.
                assert.equal(
                  await page.locator("label").getAttribute("data-shrink"),
                  "true",
                );
                const labelBounds = await page.locator("label").boundingBox();
                const inputBounds = await input.boundingBox();
                assert(
                  labelBounds.y + labelBounds.height <
                    inputBounds.y + inputBounds.height / 2,
                  "Label must stay above entered query text",
                );
                if (!javaScriptEnabled && process.env.PUBLIC_SCREENSHOTS)
                  await page.screenshot({
                    path: path.resolve(
                      __dirname,
                      `../.next/public-search-focus-${width}.png`,
                    ),
                    fullPage: true,
                  });
                await page.keyboard.press("Tab");
                await assertKeyboardFocus(button);
                await page.keyboard.press("Tab");
                await assertKeyboardFocus(
                  page.getByRole("link", { name: /Arroz de teste/ }),
                );
                if (!javaScriptEnabled && process.env.PUBLIC_SCREENSHOTS)
                  await page.screenshot({
                    path: path.resolve(
                      __dirname,
                      `../.next/public-link-focus-${width}.png`,
                    ),
                    fullPage: true,
                  });
                await page.keyboard.press("Shift+Tab");
                await button.press("Enter");
                await page.waitForURL(
                  (url) => url.searchParams.get("q") === "arroz & feijão",
                );
                assert(queries.includes("arroz & feijão"));
                assert.equal(await input.inputValue(), "arroz & feijão");
                assert(
                  await page.evaluate(
                    () => document.documentElement.scrollWidth <= innerWidth,
                  ),
                );
                if (javaScriptEnabled && process.env.PUBLIC_SCREENSHOTS)
                  await page.screenshot({
                    path: path.resolve(
                      __dirname,
                      `../.next/public-prices-${width}.png`,
                    ),
                    fullPage: true,
                  });
                const link = page.getByRole("link", { name: /Arroz de teste/ });
                await link.focus();
                await link.press("Enter");
                await page.waitForURL("**/prices/arroz-teste-un");
                await page
                  .getByRole("heading", { level: 1, name: "Arroz de teste" })
                  .waitFor();
                assert.match(
                  await page.title(),
                  /Arroz de teste — preços em Manaus/,
                );
                assert.equal(
                  await page
                    .locator("meta[name=robots]")
                    .getAttribute("content"),
                  "index, follow",
                );
                assert(
                  await page
                    .getByText("Compare a mesma embalagem", { exact: false })
                    .isVisible(),
                );
                assert(
                  await page
                    .getByText("Não garantem o preço atual", { exact: false })
                    .isVisible(),
                );
                assert(
                  await page.evaluate(
                    () => document.documentElement.scrollWidth <= innerWidth,
                  ),
                );
                if (javaScriptEnabled && process.env.PUBLIC_SCREENSHOTS)
                  await page.screenshot({
                    path: path.resolve(
                      __dirname,
                      `../.next/public-product-${width}.png`,
                    ),
                    fullPage: true,
                  });
                // Direct detail URL must also render without a prior catalog visit.
                await page.reload();
                assert(
                  await page
                    .getByRole("list", { name: "Preços observados" })
                    .isVisible(),
                );
                await page.keyboard.press("Tab"); // Inventra home link
                await page.keyboard.press("Tab");
                const backLink = page.getByRole("link", {
                  name: "← Todos os produtos",
                });
                await assertKeyboardFocus(backLink);
                await backLink.press("Enter");
                await page.waitForURL("**/prices");
                await input.fill("sem resultado");
                await button.click();
                await page
                  .getByText(
                    "Ainda não há preços compartilhados para esta busca.",
                  )
                  .waitFor();
                assert.deepEqual(errors, []);
              } finally {
                await context.close();
              }
            }
          },
        );
      }
      // Bot HTML includes content, metadata and MUI styles before JavaScript runs.
      const html = await (
        await fetch("http://127.0.0.1:3195/prices/arroz-teste-un", {
          headers: { "User-Agent": "Twitterbot" },
        })
      ).text();
      assert.match(html, /<h1[^>]*>Arroz de teste<\/h1>/);
      assert.match(html, /<meta name="robots" content="index, follow"/);
      assert.match(html, /<style data-emotion=/);
      const sparse = await (
        await fetch("http://127.0.0.1:3195/prices/uma-nota", {
          headers: { "User-Agent": "Twitterbot" },
        })
      ).text();
      assert.match(sparse, /<meta name="robots" content="noindex, follow"/);
      const context = await browser.newContext({ javaScriptEnabled: false });
      try {
        const page = await context.newPage();
        assert.equal(
          (await page.goto("http://127.0.0.1:3195/prices/missing")).status(),
          404,
        );
        unavailable = true;
        await page.goto("http://127.0.0.1:3195/prices?q=arroz");
        await page
          .getByText("Ainda não há preços compartilhados para esta busca.")
          .waitFor();
        assert.equal(
          (
            await page.goto("http://127.0.0.1:3195/prices/arroz-teste-un")
          ).status(),
          404,
        );
        await new Promise((resolve) => api.close(resolve));
        await page.goto("http://127.0.0.1:3195/prices");
        await page
          .getByText("Ainda não há preços compartilhados para esta busca.")
          .waitFor();
        assert.equal(
          (
            await page.goto("http://127.0.0.1:3195/prices/arroz-teste-un")
          ).status(),
          404,
        );
      } finally {
        await context.close();
      }
      assert.doesNotMatch(logs, /Error:|hydration|Only plain objects/);
    } finally {
      if (browser) await browser.close();
      server.kill("SIGTERM");
      await exited;
      if (api.listening) await new Promise((resolve) => api.close(resolve));
    }
  },
);
