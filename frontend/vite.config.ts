import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { nodePolyfills } from "vite-plugin-node-polyfills";

// https://vitejs.dev/config/
export default defineConfig({
    base: "./",
    plugins: [
        // Node.js polyfills MUST come first (OPNet frontend requirement)
        nodePolyfills({
            globals: {
                Buffer: true,
                global: true,
                process: true,
            },
            overrides: {
                crypto: "crypto-browserify",
            },
        }),
        react(),
    ],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
            global: "global",
            // Browser shim for Node.js fetch - required for opnet
            undici: path.resolve(
                __dirname,
                "node_modules/opnet/src/fetch/fetch-browser.js",
            ),
        },
        mainFields: ["module", "main", "browser"],
        dedupe: [
            "@noble/curves",
            "@noble/hashes",
            "@scure/base",
            "buffer",
            "react",
            "react-dom",
        ],
    },
    build: {
        commonjsOptions: {
            strictRequires: true,
            transformMixedEsModules: true,
        },
        rollupOptions: {
            output: {
                entryFileNames: "[name].js",
                chunkFileNames: "js/[name]-[hash].js",
                assetFileNames: (assetInfo): string => {
                    const name = assetInfo.names?.[0] ?? "";
                    const ext = name.split(".").pop() ?? "";
                    if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
                        return "images/[name][extname]";
                    }
                    if (/woff|woff2|eot|ttf|otf/i.test(ext)) {
                        return "fonts/[name][extname]";
                    }
                    if (/css/i.test(ext)) {
                        return "css/[name][extname]";
                    }
                    return "assets/[name][extname]";
                },
                manualChunks(id: string): string | undefined {
                    if (
                        id.includes("crypto-browserify") ||
                        id.includes("randombytes")
                    ) {
                        return undefined;
                    }
                    if (id.includes("node_modules")) {
                        if (id.includes("@noble/curves")) return "noble-curves";
                        if (id.includes("@noble/hashes")) return "noble-hashes";
                        if (id.includes("@scure/")) return "scure";
                        if (id.includes("@btc-vision/transaction"))
                            return "btc-transaction";
                        if (id.includes("@btc-vision/bitcoin")) return "btc-bitcoin";
                        if (id.includes("@btc-vision/bip32")) return "btc-bip32";
                        if (id.includes("node_modules/opnet")) return "opnet";
                        if (id.includes("ecpair") || id.includes("tiny-secp256k1"))
                            return "bitcoin-utils";
                        if (
                            id.includes("react-dom") ||
                            id.includes("node_modules/react/") ||
                            id.includes("scheduler")
                        ) {
                            return "react-ui";
                        }
                    }
                    return undefined;
                },
            },
            external: [
                "worker_threads",
                "node:sqlite",
                "node:diagnostics_channel",
                "node:async_hooks",
                "node:perf_hooks",
                "node:worker_threads",
            ],
        },
        target: "esnext",
        modulePreload: false,
        cssCodeSplit: false,
        assetsInlineLimit: 10000,
        chunkSizeWarningLimit: 3000,
    },
    optimizeDeps: {
        include: [
            "react",
            "react-dom",
            "buffer",
            "process",
            "stream-browserify",
        ],
        exclude: ["@btc-vision/transaction", "crypto-browserify"],
    },
});
