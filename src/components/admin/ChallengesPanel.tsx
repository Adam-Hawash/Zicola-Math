"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useAppStore } from "@/stores/app-store";
import { useT } from "@/lib/i18n";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Trophy, Plus, Loader2, Trash2, Power, RefreshCw, Video, Film, Link2, Eye, Upload, CalendarDays, GraduationCap } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { chunkedUpload } from "@/lib/chunked-upload";
import { normalizeIntroVideoUrl, introMediaId, introVideoKind, streamableId } from "@/lib/intro-video";
import { ConfigVideoPlayer } from "@/components/landing/ConfigVideoPlayer";
function youTubeId(u) {
  const m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? m[1] : null;
}
export function ChallengesPanel() {
  const T = useT();
  const adminId = useAppStore(function(s) {
    return s.currentAdmin?.id || "";
  });
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoType, setVideoType] = useState("youtube");
  const [activate, setActivate] = useState(true);
  const fileRef = useRef(null);
  const [solutionsOpen, setSolutionsOpen] = useState(null);
  const [solutions, setSolutions] = useState([]);
  const [solutionsLoading, setSolutionsLoading] = useState(false);
  const [introUrl, setIntroUrl] = useState("");
  const [introSaving, setIntroSaving] = useState(false);
  const [introUploading, setIntroUploading] = useState(false);
  const [introStatus, setIntroStatus] = useState("");
  const [introMeta, setIntroMeta] = useState(null);
  const introFileRef = useRef(null);
  const savedIntroRef = useRef("");
  const [teacherUrl, setTeacherUrl] = useState("");
  const [teacherSaving, setTeacherSaving] = useState(false);
  const [teacherUploading, setTeacherUploading] = useState(false);
  const [teacherStatus, setTeacherStatus] = useState("");
  const [teacherMeta, setTeacherMeta] = useState(null);
  const teacherFileRef = useRef(null);
  const savedTeacherRef = useRef("");
  const load = useCallback(async function() {
    if (!adminId) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/challenges?adminId=" + encodeURIComponent(adminId), { cache: "no-store" });
      const data = await res.json();
      setChallenges(Array.isArray(data.challenges) ? data.challenges : []);
    } catch {
    }
    setLoading(false);
  }, [adminId]);
  const refreshIntroMeta = useCallback(function(value) {
    var mediaId = introMediaId(value);
    if (!mediaId) {
      setIntroMeta(null);
      return;
    }
    var adminIdNow = useAppStore.getState().currentAdmin?.id || "";
    fetch("/api/files/" + mediaId + "?meta=1&adminId=" + encodeURIComponent(adminIdNow)).then(function(r) {
      return r.ok ? r.json() : null;
    }).then(function(d) {
      if (d && d.filename) setIntroMeta({ filename: d.filename, createdAt: d.createdAt || null, fileSize: Number(d.fileSize || 0) });
      else setIntroMeta(null);
    }).catch(function() {
      setIntroMeta(null);
    });
  }, []);
  const refreshTeacherMeta = useCallback(function(value) {
    var mediaId = introMediaId(value);
    if (!mediaId) {
      setTeacherMeta(null);
      return;
    }
    var adminIdNow = useAppStore.getState().currentAdmin?.id || "";
    fetch("/api/files/" + mediaId + "?meta=1&adminId=" + encodeURIComponent(adminIdNow)).then(function(r) {
      return r.ok ? r.json() : null;
    }).then(function(d) {
      if (d && d.filename) setTeacherMeta({ filename: d.filename, createdAt: d.createdAt || null, fileSize: Number(d.fileSize || 0) });
      else setTeacherMeta(null);
    }).catch(function() {
      setTeacherMeta(null);
    });
  }, []);
  useEffect(function() {
    fetch("/api/config?fresh=" + Date.now()).then(function(r) {
      return r.json();
    }).then(function(d) {
      var v = d && typeof d.intro_video_url === "string" ? d.intro_video_url : "";
      savedIntroRef.current = v;
      setIntroUrl(v);
      refreshIntroMeta(v);
      var tv = d && typeof d.teacher_video_url === "string" ? d.teacher_video_url : "";
      savedTeacherRef.current = tv;
      setTeacherUrl(tv);
      refreshTeacherMeta(tv);
    }).catch(function() {
    });
  }, [refreshIntroMeta, refreshTeacherMeta]);
  function removeIntroMediaIfOrphan(oldValue) {
    var oldId = introMediaId(oldValue);
    if (!oldId) return;
    var adminIdNow = useAppStore.getState().currentAdmin?.id || "";
    fetch("/api/files/" + oldId + "?adminId=" + encodeURIComponent(adminIdNow), { method: "DELETE" }).catch(function() {
    });
  }
  async function writeIntroConfig(value) {
    const res = await fetch("/api/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intro_video_url: value })
    });
    return res.ok;
  }
  async function saveIntroLink() {
    if (introSaving || introUploading) return;
    var raw = introUrl.trim();
    var normalized = normalizeIntroVideoUrl(raw);
    setIntroSaving(true);
    try {
      var ok = await writeIntroConfig(normalized);
      if (!ok) {
        toast.error("\u0641\u0634\u0644 \u0627\u0644\u062D\u0641\u0638");
        return;
      }
      var prevSaved = savedIntroRef.current;
      if (normalized !== prevSaved) removeIntroMediaIfOrphan(prevSaved);
      savedIntroRef.current = normalized;
      setIntroUrl(normalized);
      refreshIntroMeta(normalized);
      if (!normalized) {
        toast.success("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062A\u0639\u0631\u064A\u0641\u064A \u0627\u062A\u0634\u0627\u0644 \u2014 \u0627\u0644\u0642\u0633\u0645 \u0627\u062E\u062A\u0641\u0649 \u0645\u0646 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629");
      } else {
        toast.success("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062A\u0639\u0631\u064A\u0641\u064A \u0627\u062A\u0633\u062C\u0644 \u2705 \u2014 \u0647\u064A\u0638\u0647\u0631 \u0641\u0648\u0642 \u0641\u064A \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629");
      }
    } catch {
      toast.error("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
    setIntroSaving(false);
  }
  async function uploadIntroFile(file) {
    if (!file) return;
    if (file.type && file.type.indexOf("video/") !== 0) {
      toast.error("\u0627\u062E\u062A\u0627\u0631 \u0645\u0644\u0641 \u0641\u064A\u062F\u064A\u0648 (mp4 / webm / mov)");
      return;
    }
    setIntroUploading(true);
    setIntroStatus("\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639...");
    try {
      const result = await chunkedUpload(file, "videos", function(pct) {
        setIntroStatus("\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639... " + pct + "%");
      }, function(msg) {
        setIntroStatus(msg);
      });
      setIntroStatus("\u062C\u0627\u0631\u064A \u0627\u0644\u062D\u0641\u0638...");
      var ok = await writeIntroConfig(result.filePath);
      if (!ok) {
        toast.error("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u062A\u0631\u0641\u0639 \u0644\u0643\u0646 \u0627\u0644\u062D\u0641\u0638 \u0641\u0634\u0644 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A");
        return;
      }
      var prevSavedFile = savedIntroRef.current;
      if (result.filePath !== prevSavedFile) removeIntroMediaIfOrphan(prevSavedFile);
      savedIntroRef.current = result.filePath;
      setIntroUrl(result.filePath);
      setIntroMeta({ filename: result.filename || file.name, createdAt: (/* @__PURE__ */ new Date()).toISOString(), fileSize: result.size || file.size });
      toast.success("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u062A\u0631\u0641\u0639 \u0648\u0628\u0642\u0649 \u0638\u0627\u0647\u0631 \u0644\u0644\u0637\u0644\u0627\u0628 \u2705");
    } catch (e) {
      toast.error(e?.message || "\u0641\u0634\u0644 \u0631\u0641\u0639 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A");
    }
    setIntroUploading(false);
    setIntroStatus("");
  }
  async function deleteIntro() {
    if (introSaving || introUploading) return;
    if (!introUrl) return;
    if (!window.confirm("\u062D\u0630\u0641 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062A\u0639\u0631\u064A\u0641\u064A\u061F \u0627\u0644\u0642\u0633\u0645 \u0647\u064A\u062E\u062A\u0641\u064A \u0645\u0646 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629.")) return;
    setIntroSaving(true);
    try {
      var ok = await writeIntroConfig("");
      if (!ok) {
        toast.error("\u0641\u0634\u0644 \u0627\u0644\u062D\u0630\u0641");
        return;
      }
      removeIntroMediaIfOrphan(savedIntroRef.current);
      savedIntroRef.current = "";
      setIntroUrl("");
      setIntroMeta(null);
      toast.success("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u062A\u0639\u0631\u064A\u0641\u064A \u0627\u062A\u0645\u0633\u062D \u2705");
    } catch {
      toast.error("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
    setIntroSaving(false);
  }
  async function writeTeacherConfig(value) {
    const res = await fetch("/api/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teacher_video_url: value })
    });
    return res.ok;
  }
  function removeTeacherMediaIfOrphan(oldValue) {
    var oldId = introMediaId(oldValue);
    if (!oldId) return;
    var adminIdNow = useAppStore.getState().currentAdmin?.id || "";
    fetch("/api/files/" + oldId + "?adminId=" + encodeURIComponent(adminIdNow), { method: "DELETE" }).catch(function() {
    });
  }
  async function saveTeacherLink() {
    if (teacherSaving || teacherUploading) return;
    var raw = teacherUrl.trim();
    var normalized = normalizeIntroVideoUrl(raw);
    setTeacherSaving(true);
    try {
      var ok = await writeTeacherConfig(normalized);
      if (!ok) {
        toast.error("\u0641\u0634\u0644 \u0627\u0644\u062D\u0641\u0638");
        return;
      }
      var prevSaved = savedTeacherRef.current;
      if (normalized !== prevSaved) removeTeacherMediaIfOrphan(prevSaved);
      savedTeacherRef.current = normalized;
      setTeacherUrl(normalized);
      refreshTeacherMeta(normalized);
      if (!normalized) {
        toast.success("\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0645\u0633\u062A\u0631 \u0627\u062A\u0634\u0627\u0644 \u2014 \u0627\u0644\u0642\u0633\u0645 \u0627\u062E\u062A\u0641\u0649 \u0645\u0646 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629");
      } else {
        toast.success("\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0645\u0633\u062A\u0631 \u0627\u062A\u0633\u062C\u0644 \u2705 \u2014 \u0647\u064A\u0638\u0647\u0631 \u062A\u062D\u062A \u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0645\u0646\u0635\u0629 \u0641\u064A \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629");
      }
    } catch {
      toast.error("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
    setTeacherSaving(false);
  }
  async function uploadTeacherFile(file) {
    if (!file) return;
    if (file.type && file.type.indexOf("video/") !== 0) {
      toast.error("\u0627\u062E\u062A\u0627\u0631 \u0645\u0644\u0641 \u0641\u064A\u062F\u064A\u0648 (mp4 / webm / mov)");
      return;
    }
    setTeacherUploading(true);
    setTeacherStatus("\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639...");
    try {
      const result = await chunkedUpload(file, "videos", function(pct) {
        setTeacherStatus("\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639... " + pct + "%");
      }, function(msg) {
        setTeacherStatus(msg);
      });
      setTeacherStatus("\u062C\u0627\u0631\u064A \u0627\u0644\u062D\u0641\u0638...");
      var ok = await writeTeacherConfig(result.filePath);
      if (!ok) {
        toast.error("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u062A\u0631\u0641\u0639 \u0644\u0643\u0646 \u0627\u0644\u062D\u0641\u0638 \u0641\u0634\u0644 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A");
        return;
      }
      var prevSavedFile = savedTeacherRef.current;
      if (result.filePath !== prevSavedFile) removeTeacherMediaIfOrphan(prevSavedFile);
      savedTeacherRef.current = result.filePath;
      setTeacherUrl(result.filePath);
      setTeacherMeta({ filename: result.filename || file.name, createdAt: (/* @__PURE__ */ new Date()).toISOString(), fileSize: result.size || file.size });
      toast.success("\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0645\u0633\u062A\u0631 \u0627\u062A\u0631\u0641\u0639 \u0648\u0628\u0642\u0649 \u0638\u0627\u0647\u0631 \u0644\u0644\u0637\u0644\u0627\u0628 \u2705");
    } catch (e) {
      toast.error(e?.message || "\u0641\u0634\u0644 \u0631\u0641\u0639 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A");
    }
    setTeacherUploading(false);
    setTeacherStatus("");
  }
  async function deleteTeacher() {
    if (teacherSaving || teacherUploading) return;
    if (!teacherUrl) return;
    if (!window.confirm("\u062D\u0630\u0641 \u0641\u064A\u062F\u064A\u0648 \u062A\u0639\u0631\u064A\u0641 \u0627\u0644\u0645\u0633\u062A\u0631\u061F \u0627\u0644\u0642\u0633\u0645 \u0647\u064A\u062E\u062A\u0641\u064A \u0645\u0646 \u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629.")) return;
    setTeacherSaving(true);
    try {
      var ok = await writeTeacherConfig("");
      if (!ok) {
        toast.error("\u0641\u0634\u0644 \u0627\u0644\u062D\u0630\u0641");
        return;
      }
      removeTeacherMediaIfOrphan(savedTeacherRef.current);
      savedTeacherRef.current = "";
      setTeacherUrl("");
      setTeacherMeta(null);
      toast.success("\u0641\u064A\u062F\u064A\u0648 \u0627\u0644\u0645\u0633\u062A\u0631 \u0627\u062A\u0645\u0633\u062D \u2705");
    } catch {
      toast.error("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
    setTeacherSaving(false);
  }
  const introKind = introVideoKind(introUrl);
  const introIsStreamable = !!streamableId(introUrl);
  const introKindLabel = introKind === "youtube" ? "\u0644\u064A\u0646\u0643 \u064A\u0648\u062A\u064A\u0648\u0628" : introKind === "drive" ? "\u0644\u064A\u0646\u0643 \u062C\u0648\u062C\u0644 \u062F\u0631\u0627\u064A\u0641" : introKind === "vimeo" ? "\u0644\u064A\u0646\u0643 \u0641\u064A\u0645\u064A\u0648" : introKind === "file" ? "\u0645\u0644\u0641 \u0645\u0631\u0641\u0648\u0639 \u0645\u0646 \u0627\u0644\u062C\u0647\u0627\u0632" : introKind === "link" ? introIsStreamable ? "\u0644\u064A\u0646\u0643 \u0633\u062A\u0631\u064A\u0645\u0627\u0628\u0644 \u2014 \u0628\u064A\u062A\u0634\u063A\u0644 \u0639\u0644\u0649 \u0645\u0634\u063A\u0644 \u0627\u0644\u0645\u0646\u0635\u0629" : "\u0644\u064A\u0646\u0643 \u062E\u0627\u0631\u062C\u064A" : "";
  const teacherKind = introVideoKind(teacherUrl);
  const teacherIsStreamable = !!streamableId(teacherUrl);
  const teacherKindLabel = teacherKind === "youtube" ? "\u0644\u064A\u0646\u0643 \u064A\u0648\u062A\u064A\u0648\u0628" : teacherKind === "drive" ? "\u0644\u064A\u0646\u0643 \u062C\u0648\u062C\u0644 \u062F\u0631\u0627\u064A\u0641" : teacherKind === "vimeo" ? "\u0644\u064A\u0646\u0643 \u0641\u064A\u0645\u064A\u0648" : teacherKind === "file" ? "\u0645\u0644\u0641 \u0645\u0631\u0641\u0648\u0639 \u0645\u0646 \u0627\u0644\u062C\u0647\u0627\u0632" : teacherKind === "link" ? teacherIsStreamable ? "\u0644\u064A\u0646\u0643 \u0633\u062A\u0631\u064A\u0645\u0627\u0628\u0644 \u2014 \u0628\u064A\u062A\u0634\u063A\u0644 \u0639\u0644\u0649 \u0645\u0634\u063A\u0644 \u0627\u0644\u0645\u0646\u0635\u0629" : "\u0644\u064A\u0646\u0643 \u062E\u0627\u0631\u062C\u064A" : "";
  useEffect(function() {
    load();
  }, [load]);
  async function pickFile(file) {
    if (!file) return;
    setUploading(true);
    setUploadStatus("\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639...");
    try {
      const result = await chunkedUpload(file, "videos", function(pct) {
        setUploadStatus("\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639... " + pct + "%");
      }, function(msg) {
        setUploadStatus(msg);
      });
      setVideoUrl(result.filePath);
      setVideoType("file");
      toast.success("\u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u0627\u062A\u0631\u0641\u0639 \u2705");
    } catch (e) {
      toast.error(e?.message || "\u0641\u0634\u0644 \u0631\u0641\u0639 \u0627\u0644\u0641\u064A\u062F\u064A\u0648 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A");
    }
    setUploading(false);
    setUploadStatus("");
  }
  async function createChallenge() {
    if (!adminId) {
      toast.error("\u0645\u0641\u064A\u0634 \u062C\u0644\u0633\u0629 \u0623\u062F\u0645\u0646");
      return;
    }
    if (!title.trim()) {
      toast.error("\u0627\u0643\u062A\u0628 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u062A\u062D\u062F\u064A");
      return;
    }
    if (!videoUrl.trim()) {
      toast.error(videoType === "youtube" ? "\u062D\u0637 \u0644\u064A\u0646\u0643 \u0627\u0644\u064A\u0648\u062A\u064A\u0648\u0628" : "\u0627\u0631\u0641\u0639 \u0645\u0644\u0641 \u0627\u0644\u0641\u064A\u062F\u064A\u0648");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, title: title.trim(), description: desc.trim(), videoUrl: videoUrl.trim(), videoType, active: activate })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "\u0641\u0634\u0644 \u0627\u0644\u062D\u0641\u0638");
        return;
      }
      toast.success(data.message || "\u062A\u0645 \u2705");
      setTitle("");
      setDesc("");
      setVideoUrl("");
      setVideoType("youtube");
      setActivate(true);
      await load();
    } catch {
      toast.error("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u2014 \u062D\u0627\u0648\u0644 \u062A\u0627\u0646\u064A");
    }
    setSaving(false);
  }
  async function toggleActive(c) {
    if (!adminId) return;
    try {
      const res = await fetch("/api/admin/challenges/" + c.id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, active: !c.active })
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "\u0641\u0634\u0644 \u0627\u0644\u062A\u0641\u0639\u064A\u0644");
        return;
      }
      toast.success(c.active ? "\u0627\u0644\u062A\u062D\u062F\u064A \u0627\u062A\u0642\u0641\u0644" : "\u0627\u0644\u062A\u062D\u062F\u064A \u0627\u062A\u0641\u0639\u0644 \u0648\u0623\u0635\u0628\u062D \u0638\u0627\u0647\u0631 \u0644\u0644\u0637\u0644\u0627\u0628 \u2705");
      await load();
    } catch {
      toast.error("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
  }
  async function deleteChallenge(c) {
    if (!adminId) return;
    if (!window.confirm('\u0645\u0633\u062D \u062A\u062D\u062F\u064A "' + c.title + '" \u0646\u0647\u0627\u0626\u064A\u064B\u0627 \u0645\u0639 \u0643\u0644 \u0627\u0644\u062D\u0644\u0648\u0644\u061F')) return;
    try {
      const res = await fetch("/api/admin/challenges/" + c.id + "?adminId=" + encodeURIComponent(adminId), { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "\u0641\u0634\u0644 \u0627\u0644\u0645\u0633\u062D");
        return;
      }
      toast.success("\u0627\u0644\u062A\u062D\u062F\u064A \u0627\u062A\u0645\u0633\u062D \u2705");
      await load();
    } catch {
      toast.error("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
  }
  async function openSolutions(challengeId) {
    setSolutionsOpen(challengeId);
    setSolutionsLoading(true);
    try {
      const res = await fetch("/api/admin/challenges/solutions/" + challengeId + "?adminId=" + encodeURIComponent(adminId), { cache: "no-store" });
      const data = await res.json();
      setSolutions(Array.isArray(data.solutions) ? data.solutions : []);
    } catch {
      setSolutions([]);
    }
    setSolutionsLoading(false);
  }
  async function deleteSolution(id) {
    if (!window.confirm("\u0645\u0633\u062D \u0647\u0630\u0627 \u0627\u0644\u062D\u0644 \u0646\u0647\u0627\u0626\u064A\u064B\u0627\u061F")) return;
    try {
      const res = await fetch("/api/admin/challenges/solutions/" + id + "?adminId=" + encodeURIComponent(adminId), { method: "DELETE" });
      if (!res.ok) {
        toast.error("\u0641\u0634\u0644 \u0627\u0644\u0645\u0633\u062D");
        return;
      }
      toast.success("\u0627\u0644\u062D\u0644 \u0627\u062A\u0645\u0633\u062D \u2705");
      if (solutionsOpen) await openSolutions(solutionsOpen);
    } catch {
      toast.error("\u0641\u0634\u0644 \u0627\u0644\u0627\u062A\u0635\u0627\u0644");
    }
  }
  const activeChallenge = challenges.find(function(c) {
    return c.active;
  });
  return <div className="space-y-6">
      {
    /* ============================================================ */
  }
      {
    /* (Z-1) الفيديو التعريفي — إزاي تستخدم المنصة */
  }
      <Card>
        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-bold text-base sm:text-lg">
              <Eye className="h-5 w-5 text-primary" />
              الفيديو التعريفي — إزاي تستخدم المنصة
            </h3>
            {introKind !== "none" ? <Button
    variant="outline"
    size="sm"
    onClick={deleteIntro}
    disabled={introSaving || introUploading}
    className="min-h-[36px] hover:bg-red-500/10 text-red-600 border-red-200"
  >
                {introSaving && !introUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                حذف الفيديو
              </Button> : null}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            خيارين — لينك أو رفع من الجهاز. لو فاضي الاتنين القسم مش هيظهر للطلاب خالص.
          </p>

          {
    /* الحالة الحالية */
  }
          {introKind !== "none" ? <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 text-white text-[11px] font-black px-2 py-0.5">
                  ● الحالة الحالية
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground text-[11px] font-bold px-2 py-0.5">
                  {introKind === "file" ? <Film className="h-3 w-3" /> : <Link2 className="h-3 w-3" />}
                  {introKindLabel}
                </span>
                {introKind === "file" ? <span className="text-xs font-bold truncate max-w-full">
                    {introMeta?.filename || "\u0641\u064A\u062F\u064A\u0648 \u0645\u0631\u0641\u0648\u0639"}
                    {introMeta?.createdAt ? <span className="text-muted-foreground font-normal"> — {new Date(introMeta.createdAt).toLocaleDateString("ar-EG")}</span> : null}
                  </span> : <span className="text-xs text-muted-foreground truncate max-w-full" dir="ltr">{introUrl}</span>}
              </div>
              {
    /* معاينة سريعة — المشغل الموحد (ستريمابل بيتشغل على مشغلنا كمان) */
  }
              <div className="aspect-video max-h-44 overflow-hidden rounded-lg bg-black">
                <ConfigVideoPlayer url={introUrl} title="معاينة الفيديو التعريفي" />
              </div>
            </div> : <div className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
              مفيش فيديو حاليًا — القسم مخفي تمامًا عن الطلاب. حط لينك أو ارفع ملف وسيبه يظهر.
            </div>}

          {
    /* الخيار الأول: لينك */
  }
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 sm:p-4 space-y-2">
            <Label className="flex items-center gap-1.5 text-sm font-bold">
              <Link2 className="h-4 w-4 text-primary" />
              الخيار الأول: لينك (يوتيوب / جوجل درايف / فيميو)
            </Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
    value={introUrl}
    onChange={function(e) {
      setIntroUrl(e.target.value);
    }}
    placeholder="https://www.youtube.com/watch?v=... أو لينك درايف أو فيميو"
    className="min-h-[44px]"
    dir="ltr"
  />
              <Button onClick={saveIntroLink} disabled={introSaving || introUploading} className="min-h-[44px] font-bold shrink-0">
                {introSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                حفظ اللينك
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">لينك اليوتيوب/الدرايف/فيميو بيتحول أوتوماتيك لصيغة تشغيل جوه المنصة.</p>
          </div>

          {
    /* الخيار التاني: رفع من الجهاز */
  }
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 sm:p-4 space-y-2">
            <Label className="flex items-center gap-1.5 text-sm font-bold">
              <Upload className="h-4 w-4 text-primary" />
              الخيار التاني: رفع فيديو من الجهاز (mp4)
            </Label>
            <input
    ref={introFileRef}
    type="file"
    accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
    className="hidden"
    onChange={function(e) {
      const f = e.target.files?.[0];
      if (f) uploadIntroFile(f);
      e.target.value = "";
    }}
  />
            <div className="flex flex-wrap items-center gap-2">
              <Button
    type="button"
    variant="outline"
    onClick={function() {
      introFileRef.current?.click();
    }}
    disabled={introUploading || introSaving}
    className="min-h-[44px]"
  >
                {introUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
                {introUploading ? introStatus || "\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639..." : "\u0627\u062E\u062A\u0627\u0631 \u0641\u064A\u062F\u064A\u0648 \u0648\u0627\u0631\u0641\u0639\u0647"}
              </Button>
              {introKind === "file" && !introUploading ? <span className="text-xs text-emerald-600 font-bold">✅ الفيديو المرفوع هو المعروض دلوقتي</span> : null}
            </div>
            {introUploading && introStatus ? <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <CalendarDays className="h-3 w-3" /> {introStatus}
              </p> : null}
            <p className="text-[11px] text-muted-foreground">الرفع بنفس نظام المنصة (أجزاء 2MB) — يدعم الفيديوهات الكبيرة، والفيديو بيتعرض تحت عنوان «الفيديو التعريفي» فوق في الرئيسية.</p>
          </div>
        </CardContent>
      </Card>

      {
    /* ============================================================ */
  }
      {
    /* (Z-4) الفيديو التعريفي عن المستر — تحت فيديو المنصة وقبل المعرض */
  }
      <Card>
        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-bold text-base sm:text-lg">
              <GraduationCap className="h-5 w-5 text-primary" />
              الفيديو التعريفي عن المستر
            </h3>
            {teacherKind !== "none" ? <Button
    variant="outline"
    size="sm"
    onClick={deleteTeacher}
    disabled={teacherSaving || teacherUploading}
    className="min-h-[36px] hover:bg-red-500/10 text-red-600 border-red-200"
  >
                {teacherSaving && !teacherUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                حذف الفيديو
              </Button> : null}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            بيظهر تحت فيديو «إزاي تستخدم المنصة» في الصفحة الرئيسية وقبل قسم المعرض — فيديو تعريفي عنك أنت. لو فاضي القسم مش هيظهر خالص.
          </p>

          {
    /* الحالة الحالية */
  }
          {teacherKind !== "none" ? <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 text-white text-[11px] font-black px-2 py-0.5">
                  ● الحالة الحالية
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-muted text-muted-foreground text-[11px] font-bold px-2 py-0.5">
                  {teacherKind === "file" ? <Film className="h-3 w-3" /> : <Link2 className="h-3 w-3" />}
                  {teacherKindLabel}
                </span>
                {teacherKind === "file" ? <span className="text-xs font-bold truncate max-w-full">
                    {teacherMeta?.filename || "\u0641\u064A\u062F\u064A\u0648 \u0645\u0631\u0641\u0648\u0639"}
                    {teacherMeta?.createdAt ? <span className="text-muted-foreground font-normal"> — {new Date(teacherMeta.createdAt).toLocaleDateString("ar-EG")}</span> : null}
                  </span> : <span className="text-xs text-muted-foreground truncate max-w-full" dir="ltr">{teacherUrl}</span>}
              </div>
              {
    /* معاينة سريعة — المشغل الموحد (ستريمابل بيتشغل على مشغلنا كمان) */
  }
              <div className="aspect-video max-h-44 overflow-hidden rounded-lg bg-black">
                <ConfigVideoPlayer url={teacherUrl} title="معاينة فيديو المستر" />
              </div>
            </div> : <div className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
              مفيش فيديو حاليًا — القسم مخفي تمامًا عن الطلاب. حط لينك أو ارفع ملف وسيبه يظهر.
            </div>}

          {
    /* الخيار الأول: لينك */
  }
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 sm:p-4 space-y-2">
            <Label className="flex items-center gap-1.5 text-sm font-bold">
              <Link2 className="h-4 w-4 text-primary" />
              الخيار الأول: لينك (يوتيوب / جوجل درايف / فيميو / ستريمابل)
            </Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
    value={teacherUrl}
    onChange={function(e) {
      setTeacherUrl(e.target.value);
    }}
    placeholder="https://www.youtube.com/watch?v=... أو لينك درايف أو ستريمابل"
    className="min-h-[44px]"
    dir="ltr"
  />
              <Button onClick={saveTeacherLink} disabled={teacherSaving || teacherUploading} className="min-h-[44px] font-bold shrink-0">
                {teacherSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                حفظ اللينك
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">أي لينك معروف بيتحول أوتوماتيك لصيغة تشغيل جوه المنصة (حتى لينك ستريمابل اللي كان بيبان أسود).</p>
          </div>

          {
    /* الخيار التاني: رفع من الجهاز */
  }
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 sm:p-4 space-y-2">
            <Label className="flex items-center gap-1.5 text-sm font-bold">
              <Upload className="h-4 w-4 text-primary" />
              الخيار التاني: رفع فيديو من الجهاز (mp4)
            </Label>
            <input
    ref={teacherFileRef}
    type="file"
    accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
    className="hidden"
    onChange={function(e) {
      const f = e.target.files?.[0];
      if (f) uploadTeacherFile(f);
      e.target.value = "";
    }}
  />
            <div className="flex flex-wrap items-center gap-2">
              <Button
    type="button"
    variant="outline"
    onClick={function() {
      teacherFileRef.current?.click();
    }}
    disabled={teacherUploading || teacherSaving}
    className="min-h-[44px]"
  >
                {teacherUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
                {teacherUploading ? teacherStatus || "\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639..." : "\u0627\u062E\u062A\u0627\u0631 \u0641\u064A\u062F\u064A\u0648 \u0648\u0627\u0631\u0641\u0639\u0647"}
              </Button>
              {teacherKind === "file" && !teacherUploading ? <span className="text-xs text-emerald-600 font-bold">✅ الفيديو المرفوع هو المعروض دلوقتي</span> : null}
            </div>
            {teacherUploading && teacherStatus ? <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <CalendarDays className="h-3 w-3" /> {teacherStatus}
              </p> : null}
            <p className="text-[11px] text-muted-foreground">الرفع بنفس نظام المنصة (أجزاء 2MB) — الفيديو بيتعرض تحت عنوان «تعرّف على مستر أحمد شعبان» في الرئيسية.</p>
          </div>
        </CardContent>
      </Card>

      {
    /* إنشاء تحدي جديد */
  }
      <Card>
        <CardContent className="p-4 sm:p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-bold text-base sm:text-lg">
            <Plus className="h-5 w-5 text-primary" />
            تحدي جديد
          </h3>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>عنوان التحدي *</Label>
              <Input value={title} onChange={function(e) {
    setTitle(e.target.value);
  }} placeholder="مثال: تحدي الأسبوع — مسألة الهندسة" className="min-h-[44px]" />
            </div>
            <div className="space-y-1.5">
              <Label>نوع الفيديو</Label>
              <div className="flex gap-2">
                <Button type="button" variant={videoType === "youtube" ? "default" : "outline"} onClick={function() {
    setVideoType("youtube");
  }} className="min-h-[44px] flex-1">
                  <Link2 className="h-4 w-4" /> لينك يوتيوب
                </Button>
                <Button type="button" variant={videoType === "file" ? "default" : "outline"} onClick={function() {
    setVideoType("file");
  }} className="min-h-[44px] flex-1">
                  <Film className="h-4 w-4" /> ملف فيديو
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>وصف التحدي (اختياري)</Label>
            <Textarea value={desc} onChange={function(e) {
    setDesc(e.target.value);
  }} placeholder="اكتب تعليمات التحدي للطلاب..." rows={2} />
          </div>

          {videoType === "youtube" ? <div className="space-y-1.5">
              <Label>لينك اليوتيوب *</Label>
              <Input value={videoUrl} onChange={function(e) {
    setVideoUrl(e.target.value);
  }} placeholder="https://www.youtube.com/watch?v=..." className="min-h-[44px]" dir="ltr" />
            </div> : <div className="space-y-1.5">
              <Label>ملف الفيديو *</Label>
              <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v" className="hidden" onChange={function(e) {
    const f = e.target.files?.[0];
    if (f) pickFile(f);
  }} />
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={function() {
    fileRef.current?.click();
  }} disabled={uploading} className="min-h-[44px]">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
                  {uploading ? uploadStatus || "\u062C\u0627\u0631\u064A \u0627\u0644\u0631\u0641\u0639..." : "\u0627\u062E\u062A\u0627\u0631 \u0641\u064A\u062F\u064A\u0648 \u0648\u0627\u0631\u0641\u0639\u0647"}
                </Button>
                {videoUrl && videoType === "file" ? <span className="text-xs text-emerald-600 font-bold">✅ الفيديو جاهز</span> : null}
              </div>
            </div>}

          <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input type="checkbox" checked={activate} onChange={function(e) {
    setActivate(e.target.checked);
  }} className="h-4 w-4 accent-emerald-600" />
            فعّل التحدي فورًا (يظهر للطلاب في الصفحة الرئيسية — ويقفل أي تحدي سابق)
          </label>

          <Button onClick={createChallenge} disabled={saving || uploading} className="min-h-[44px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
            إنشاء التحدي
          </Button>
        </CardContent>
      </Card>

      {
    /* قايمة التحديات */
  }
      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="flex items-center gap-2 font-bold text-base sm:text-lg">
              <Video className="h-5 w-5 text-primary" />
              التحديات ({challenges.length})
            </h3>
            <Button variant="outline" size="sm" onClick={load} className="min-h-[36px]">
              <RefreshCw className="h-4 w-4" /> تحديث
            </Button>
          </div>

          {loading ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div> : challenges.length === 0 ? <p className="text-sm text-muted-foreground py-4">لسه مفيش تحديات — اعمل أول تحدي من فوق.</p> : <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {challenges.map(function(c) {
    return <div key={c.id} className={"rounded-xl border p-3 sm:p-4 " + (c.active ? "border-emerald-500/50 bg-emerald-500/5" : "border-border")}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={"inline-flex items-center gap-1 text-[11px] font-black px-2 py-0.5 rounded-full " + (c.active ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground")}>
                        {c.active ? "\u25CF \u0645\u0641\u0639\u0651\u0644 \u0627\u0644\u0622\u0646" : "\u0645\u0642\u0641\u0648\u0644"}
                      </span>
                      <span className="font-bold text-sm sm:text-base">{c.title}</span>
                      <span className="text-xs text-muted-foreground">{c.solutionsCount} حل</span>
                      <div className="ms-auto flex items-center gap-1.5">
                        <Button variant="outline" size="sm" onClick={function() {
      openSolutions(c.id);
    }} className="min-h-[36px]">
                          الحلول
                        </Button>
                        <Button variant="outline" size="sm" onClick={function() {
      toggleActive(c);
    }} title={c.active ? "\u0625\u0642\u0641\u0627\u0644 \u0627\u0644\u062A\u062D\u062F\u064A" : "\u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u062A\u062D\u062F\u064A"} className="min-h-[36px]">
                          <Power className={"h-4 w-4 " + (c.active ? "text-emerald-600" : "")} />
                        </Button>
                        <Button variant="outline" size="sm" onClick={function() {
      deleteChallenge(c);
    }} className="min-h-[36px] hover:bg-red-500/10">
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                    {c.description ? <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{c.description}</p> : null}
                  </div>;
  })}
            </div>}
          {activeChallenge ? <p className="text-xs text-muted-foreground mt-3">التحدي المفعّل بيظهر للطلاب في قسم «تحديات المستر» في الصفحة الرئيسية.</p> : null}
        </CardContent>
      </Card>

      {
    /* دايلوج الحلول */
  }
      <Dialog open={!!solutionsOpen} onOpenChange={function(o) {
    if (!o) setSolutionsOpen(null);
  }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              حلول الطلاب — بترتيب الوصول
            </DialogTitle>
          </DialogHeader>
          {solutionsLoading ? <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div> : solutions.length === 0 ? <p className="text-sm text-muted-foreground py-4">لسه مفيش حلول على التحدي ده.</p> : <ol className="space-y-3">
              {solutions.map(function(s, i) {
    return <li key={s.id} className="rounded-xl border p-3">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="inline-flex items-center justify-center min-w-[24px] h-[24px] px-1.5 rounded-full bg-amber-500/15 text-amber-600 text-xs font-black">{i + 1}</span>
                      <span className="font-bold text-sm">{s.studentName}</span>
                      {s.phone ? <span className="text-[11px] text-muted-foreground" dir="ltr">{s.phone}</span> : null}
                      <button onClick={function() {
      deleteSolution(s.id);
    }} className="ms-auto text-red-500 hover:bg-red-500/10 rounded-lg p-1.5" title="مسح الحل">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{s.content}</p>
                  </li>;
  })}
            </ol>}
        </DialogContent>
      </Dialog>
    </div>;
}
export default ChallengesPanel;
