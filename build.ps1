npx rollup -c rollup.types.config.mjs

npx tsc
npx esbuild ClaicyScriptCompiled/LibraryClaicyScript.js --bundle --format=esm --outfile=ClaicyScriptCompiled/ClaicyScriptPacked.js
npx esbuild .\ClaicyRepl.js --bundle --format=cjs --platform=node --outfile=ClaicyScriptCompiled/ClaicyScriptRepl.js
