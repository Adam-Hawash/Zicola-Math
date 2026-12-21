import { getMyPhone } from "@/lib/my-identity";

const CHUNK_SIZE = 2097150;
const UPLOAD_TIMEOUT = 3e5;
/* (و150 التحصين) هوية الطالب المسجل بتمشي مع كل نداء رفع — السيرفر
   بيرفض رفع حل الواجبات من غير رقم طالب مسجل في الداتا */
function myUploadHeaders() {
  try {
    var ph = getMyPhone();
    return ph ? { "X-My-Phone": String(ph) } : {};
  } catch (e) {
    return {};
  }
}
function uploadWithTimeout(url, options) {
  return Promise.race([
    fetch(url, options),
    new Promise(
      (_, reject) => setTimeout(() => reject(new Error("\u0627\u0646\u062A\u0647\u062A \u0645\u0647\u0644\u0629 \u0627\u0644\u0631\u0641\u0639 - \u062D\u0627\u0648\u0644 \u0645\u0644\u0641 \u0623\u0635\u063A\u0631")), UPLOAD_TIMEOUT)
    )
  ]);
}
async function uploadChunkWithRetry(url, options) {
  try {
    return await uploadWithTimeout(url, options);
  } catch (err) {
    await new Promise((r) => setTimeout(r, 900));
    return uploadWithTimeout(url, options);
  }
}
async function uploadOnce(file, category, onProgress, statusMsg) {
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  const uploadId = crypto.randomUUID();
  if (totalChunks <= 1) {
    if (statusMsg) statusMsg("\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639...");
    const fd = new FormData();
    fd.append("file", file, file.name);
    fd.append("uploadId", uploadId);
    fd.append("chunkIndex", "0");
    fd.append("totalChunks", "1");
    fd.append("fileName", file.name);
    fd.append("category", category);
    const res = await uploadChunkWithRetry("/api/upload/chunk", { method: "POST", body: fd, headers: myUploadHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "\u0641\u0634\u0644 \u0627\u0644\u0631\u0641\u0639");
    verifySize(data, file.size);
    if (onProgress) onProgress(100);
    if (statusMsg) statusMsg("\u062A\u0645 \u0627\u0644\u0631\u0641\u0639 \u0628\u0646\u062C\u0627\u062D!");
    return data;
  }
  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end);
    const fd = new FormData();
    fd.append("file", chunk, file.name);
    fd.append("uploadId", uploadId);
    fd.append("chunkIndex", String(i));
    fd.append("totalChunks", String(totalChunks));
    fd.append("fileName", file.name);
    fd.append("category", category);
    if (statusMsg) statusMsg(`\u062C\u0627\u0631\u064A \u0631\u0641\u0639 \u0627\u0644\u062C\u0632\u0621 ${i + 1} \u0645\u0646 ${totalChunks}...`);
    if (onProgress) onProgress(Math.round((i + 1) / totalChunks * 95));
    const res = await uploadChunkWithRetry("/api/upload/chunk", { method: "POST", body: fd, headers: myUploadHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `\u062E\u0637\u0623 \u0641\u064A \u0631\u0641\u0639 \u0627\u0644\u062C\u0632\u0621 ${i + 1}`);
    if (data.done) {
      verifySize(data, file.size);
      if (onProgress) onProgress(100);
      if (statusMsg) statusMsg("\u062A\u0645 \u0627\u0644\u0631\u0641\u0639 \u0628\u0646\u062C\u0627\u062D!");
      return data;
    }
  }
  throw new Error("\u0641\u0634\u0644 \u0627\u0644\u0631\u0641\u0639 - \u0644\u0645 \u064A\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u0643\u0644 \u0627\u0644\u0623\u062C\u0632\u0627\u0621");
}
function verifySize(data, expected) {
  if (data && typeof data.size === "number" && data.size !== expected) {
    throw new Error("SIZE_MISMATCH:" + data.size + "/" + expected);
  }
}
export async function chunkedUpload(file, category, onProgress, statusMsg) {
  try {
    return await uploadOnce(file, category, onProgress, statusMsg);
  } catch (err) {
    const msg = String(err && err.message ? err.message : "");
    if (msg.indexOf("SIZE_MISMATCH") === 0) {
      if (statusMsg) statusMsg("\u0628\u0646\u0631\u062C\u0651\u0639 \u0627\u0644\u0631\u0641\u0639 \u0645\u0646 \u0627\u0644\u0623\u0648\u0644 \u0639\u0634\u0627\u0646 \u0627\u0644\u0648\u0631\u0642\u0629 \u062A\u0648\u0635\u0644 \u0643\u0627\u0645\u0644\u0629...");
      const retry = await uploadOnce(file, category, onProgress, statusMsg);
      verifySize(retry, file.size);
      return retry;
    }
    throw err;
  }
}
