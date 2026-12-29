import { defineConfig } from "@antelopejs/interface-core/config";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";

const API_PORT = 5023;
const JWT_SECRET = "test-jwt-secret-of-at-least-32-bytes";
const HTML_RENDER_SECRET = "test-html-render-secret";
const MONGO_BINARY_VERSION = "8.0.8";

let mongod: MongoMemoryReplSet;

export default defineConfig({
  name: "dms-module-test",
  cacheFolder: ".antelope/cache",
  logging: { channelFilter: { "*": "warn" } },
  modules: {
    example: {
      source: { type: "local", path: ".", installCommand: [] },
      config: {},
    },
    dms: {
      source: {
        type: "package",
        package: "@antelopejs/dms",
        version: "0.34.0",
      },
      config: {
        clientBaseUrl: `http://127.0.0.1:${API_PORT}`,
        auth: { jwtSecret: JWT_SECRET },
        htmlRender: { serviceSecret: HTML_RENDER_SECRET },
      },
    },
    mongodb: {
      source: {
        type: "package",
        package: "@antelopejs/mongodb",
        version: "1.11.0",
      },
    },
    "event-store-database": {
      source: {
        type: "package",
        package: "@antelopejs/event-store-database",
        version: "0.2.0",
      },
    },
    "auth-jwt": {
      source: {
        type: "package",
        package: "@antelopejs/auth-jwt",
        version: "1.4.0",
      },
      config: { secret: JWT_SECRET },
    },
    "file-storage-local": {
      source: {
        type: "package",
        package: "@antelopejs/file-storage-local",
        version: "0.4.0",
      },
    },
    nodemailer: {
      source: {
        type: "package",
        package: "@antelopejs/nodemailer",
        version: "0.2.0",
      },
      config: {
        host: "127.0.0.1",
        port: 1,
        secure: false,
        defaults: { from: "module@test.local" },
      },
    },
    api: {
      source: {
        type: "package",
        package: "@antelopejs/api",
        version: "1.11.1",
      },
      config: {
        servers: [{ protocol: "http", host: "127.0.0.1", port: API_PORT }],
        publicBaseUrl: `http://127.0.0.1:${API_PORT}`,
      },
    },
  },
  test: {
    folder: "dist/test",
    async setup() {
      mongod = await MongoMemoryReplSet.create({
        replSet: { count: 1 },
        binary: { version: MONGO_BINARY_VERSION },
      });
      return {
        modules: {
          mongodb: {
            config: { url: mongod.getUri(), database: "dms-module-test" },
          },
          "file-storage-local": {
            config: {
              storagePath: ".antelope/file-storage",
              baseUrl: `http://127.0.0.1:${API_PORT}`,
              defaultVisibility: "private",
            },
          },
        },
      };
    },
    async cleanup() {
      await mongod?.stop();
    },
  },
});
