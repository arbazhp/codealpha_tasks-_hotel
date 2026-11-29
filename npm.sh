#!/usr/bin/env bash
# Helper to run npm using the bundled Node.js from ChatGPT app
NODE="/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node"
NPM_JS="/Applications/ChatGPT.app/Contents/Resources/cua_node/lib/node_modules/corepack/dist/corepack.js"
"$NODE" "$NPM_JS" npm "$@"
