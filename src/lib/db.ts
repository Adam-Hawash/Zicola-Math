// @ts-nocheck
import { PrismaClient } from "@prisma/client";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
var globalForPrisma = globalThis;
var _prisma = globalForPrisma._prismaInstance;
var TRANSIENT_RE = new RegExp([
  "database is locked",
  "SQLITE_BUSY",
  "ECONNRESET",
  "CONNRESET",
  "ETIMEDOUT",
  "UND_ERR",
  "UNDICI",
  "fetch failed",
  "fetch error",
  "socket hang up",
  "EPIPE",
  "HPE_",
  "network",
  "connection closed",
  "connection reset",
  "connection refused",
  "connection terminated",
  "ECONNREFUSED",
  "EAI_AGAIN",
  "ENOTFOUND",
  "timed?\\s?out",
  "timeout",
  "HttpError: 5\\d\\d",
  "HTTP 5\\d\\d",
  "500 Internal Server Error",
  "502 Bad Gateway",
  "503 Service Unavailable",
  "504 Gateway",
  "temporarily unavailable",
  "internal server error",
  "libsql.*\\b(500|502|503|504)\\b",
  "untagged enum",
  "did not match any variant"
].join("|"), "i");
function isTransientError(error) {
  if (!error) return false;
  var nodes = [error, error && error.cause, error && error.error, error && error.originalError];
  for (var i = 0; i < nodes.length; i++) {
    var n = nodes[i];
    if (!n) continue;
    var msg = typeof n === "string" ? n : n.message || "";
    var code = n.code || "";
    if (code === "SQLITE_BUSY" || code === "CONNRESET" || code === "ECONNRESET" || code === "ETIMEDOUT" || code === "EPIPE" || code === "EAI_AGAIN" || code === "NETWORK") return true;
    if (msg && TRANSIENT_RE.test(msg)) return true;
  }
  return false;
}
export async function withRetry(fn, retries, delayMs) {
  if (retries === void 0) {
    retries = 3;
  }
  if (delayMs === void 0) {
    delayMs = 200;
  }
  for (var attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (isTransientError(error) && attempt < retries) {
        await new Promise(function(r) {
          setTimeout(r, delayMs * (attempt + 1));
        });
        continue;
      }
      throw error;
    }
  }
  throw new Error("withRetry: unexpected fallthrough");
}
function makeNoopMutex() {
  var noopRelease = function() {
  };
  return {
    acquire: function() {
      return Promise.resolve(noopRelease);
    },
    isLocked: function() {
      return false;
    }
  };
}
function patchAdapterMutex(adapter) {
  try {
    var syms = Object.getOwnPropertySymbols(adapter);
    for (var i = 0; i < syms.length; i++) {
      var v = adapter[syms[i]];
      if (v && typeof v.acquire === "function" && typeof v.release === "function" && typeof v.isLocked === "function") {
        adapter[syms[i]] = makeNoopMutex();
        return true;
      }
    }
  } catch (e) {
  }
  return false;
}
function patchAdapterFactory(factory) {
  var origConnect = factory.connect.bind(factory);
  factory.connect = function() {
    return Promise.resolve(origConnect()).then(function(ad) {
      patchAdapterMutex(ad);
      return ad;
    });
  };
  if (typeof factory.connectToShadowDb === "function") {
    var origShadow = factory.connectToShadowDb.bind(factory);
    factory.connectToShadowDb = function() {
      return Promise.resolve(origShadow()).then(function(ad) {
        patchAdapterMutex(ad);
        return ad;
      });
    };
  }
  return factory;
}
function createPrismaClient() {
  var dbUrl = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "file:./db/custom.db";
  if (!process.env.DATABASE_URL && dbUrl !== "file:./db/custom.db") {
    process.env.DATABASE_URL = dbUrl;
  }
  if (process.env.TURSO_AUTH_TOKEN || dbUrl.indexOf("libsql://") === 0 || dbUrl.indexOf("https://") === 0) {
    var authToken = process.env.TURSO_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN || "";
    var libsqlOpts = { url: dbUrl };
    if (authToken) {
      libsqlOpts.authToken = authToken;
    }
    var adapter = new PrismaLibSQL(libsqlOpts);
    patchAdapterFactory(adapter);
    return new PrismaClient({ adapter, log: [] });
  }
  return new PrismaClient({
    log: process.env.NODE_ENV !== "production" ? ["query"] : []
  });
}
var _resilientDone = /* @__PURE__ */ new WeakSet();
function resilientProxy(prisma) {
  if (!prisma || _resilientDone.has(prisma)) return prisma;
  _resilientDone.add(prisma);
  var modelCache = {};
  var SKIP_PROPS = { then: 1, catch: 1, finally: 1, constructor: 1, toJSON: 1, inspect: 1 };
  return new Proxy(prisma, {
    get: function(target, prop) {
      if (typeof prop !== "string") return Reflect.get(target, prop);
      if (prop.charCodeAt(0) === 36 || prop in SKIP_PROPS) {
        var v = Reflect.get(target, prop);
        return typeof v === "function" ? v.bind(target) : v;
      }
      if (prop in modelCache) return modelCache[prop];
      var orig = Reflect.get(target, prop);
      if (orig === null || orig === void 0) return orig;
      if (typeof orig !== "object" && typeof orig !== "function") return orig;
      var wrapped = new Proxy(orig, {
        get: function(mTarget, mProp) {
          if (typeof mProp !== "string") return Reflect.get(mTarget, mProp);
          if (mProp.charCodeAt(0) === 36 || mProp in SKIP_PROPS) return Reflect.get(mTarget, mProp);
          var mOrig = Reflect.get(mTarget, mProp);
          if (typeof mOrig !== "function") return mOrig;
          var fn = mOrig;
          var bound = function() {
            var args = Array.prototype.slice.call(arguments);
            return withRetry(function() {
              return fn.apply(mTarget, args);
            }, 2, 200);
          };
          try {
            Object.defineProperty(bound, "name", { value: mProp, configurable: true });
          } catch (eD) {
          }
          return bound;
        }
      });
      modelCache[prop] = wrapped;
      return wrapped;
    }
  });
}
var _rawClient = _prisma || createPrismaClient();
export var db = resilientProxy(_rawClient);
if (process.env.NODE_ENV !== "production") {
  globalForPrisma._prismaInstance = _rawClient;
}
export async function safeWrite(fn) {
  return withRetry(fn, 3, 300);
}
