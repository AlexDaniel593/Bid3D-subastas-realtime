import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

export function inspect(file, source) {
  const errors = [];
  const fail = (message) => errors.push(`${file}: ${message}`);
  if (/\bany\b|@ts-ignore|@ts-nocheck|as\s+unknown\s+as/.test(source))
    fail("Tipado inseguro o supresión de TypeScript");
  const imports = [
    ...source.matchAll(
      /(?:import|export)\s+(?:type\s+)?[\s\S]*?\sfrom\s*["']([^"']+)["']/g,
    ),
  ].map((m) => m[1]);
  const isService = /^features\/[^/]+\/services\//.test(file);
  if (
    /\bfetch\s*\(|\baxios\b|\bio\s*\(/.test(source) &&
    !isService &&
    file !== "lib/http.ts"
  )
    fail("El transporte solo puede estar en lib/http o services");
  if (/['"`]\/api\//.test(source) && !isService)
    fail("Las rutas del gateway pertenecen a services");
  if (file.startsWith("app/")) {
    if (!/\/(page|layout|loading|error)\.tsx$/.test("/" + file))
      fail("app solo contiene entradas de enrutamiento");
    if (
      /useState|useEffect|useRef|sessionStorage|localStorage|Service\.|\/services/.test(
        source,
      )
    )
      fail("app no admite estado ni lógica de negocio");
  }
  for (const specifier of imports) {
    if (!specifier.startsWith(".")) continue;
    const target = relative(
      "/src",
      resolve("/src", dirname(file), specifier),
    ).replaceAll("\\", "/");
    if (
      file.startsWith("components/") &&
      /^(features|widgets|app)\//.test(target)
    )
      fail("La UI global no depende de dominios");
    if (file.startsWith("lib/") && /^(features|widgets|app)\//.test(target))
      fail("lib no depende de capas superiores");
    if (file.startsWith("features/") && /^(widgets|app)\//.test(target))
      fail("Una feature no depende de widgets o app");
    if (isService && /\/(components|hooks)\//.test(target))
      fail("Un adaptador no depende de UI o hooks");
    if (
      /^features\/[^/]+\/components\//.test(file) &&
      /\/services(?:\/|$)/.test(target)
    )
      fail("La UI usa acciones de hooks, no adaptadores HTTP");
    const own = file.match(/^features\/([^/]+)\//)?.[1],
      other = target.match(/^features\/([^/]+)(?:\/(.*))?$/);
    if (own && other && own !== other[1] && other[2] && other[2] !== "index")
      fail("Entre features usar exclusivamente index.ts público");
  }
  return errors;
}
export function checkArchitecture(root) {
  const files = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = resolve(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.tsx?$/.test(path)) files.push(path);
    }
  }
  walk(root);
  return files.flatMap((file) =>
    inspect(
      relative(root, file).replaceAll("\\", "/"),
      readFileSync(file, "utf8"),
    ),
  );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const errors = checkArchitecture(
    resolve(dirname(fileURLToPath(import.meta.url)), "../src"),
  );
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else console.log("Arquitectura: capas y tipado verificados.");
}
