// Lets `node --test` follow the app's relative imports to their .ts files,
// whether they're written with no extension or, as Vercel needs, with ".js".
import { registerHooks } from "node:module"

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (error) {
      if (specifier.startsWith(".")) return next(`${specifier.replace(/\.js$/, "")}.ts`, context)
      throw error
    }
  },
})
