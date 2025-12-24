// src/utils/fileIcons.js
import React from "react";
import {
  Description as FileIcon,
  PictureAsPdf as PdfIcon,
  InsertDriveFile as DocIcon,
  Image as ImageIcon,
  TableChart as XlsIcon,
  Slideshow as PptIcon,
  Folder as FolderIcon,
  Code as CodeIcon,
  AudioFile as AudioIcon,
  VideoFile as VideoIcon,
  Archive as ArchiveIcon,
} from "@mui/icons-material";

export const getFileIcon = (fileType) => {
  if (!fileType) return <FileIcon color="action" />;

  const type = fileType.toLowerCase();

  if (type.includes("pdf")) {
    return <PdfIcon color="error" />;
  }

  if (
    type.includes("word") ||
    type.includes("document") ||
    type.endsWith("doc") ||
    type.endsWith("docx")
  ) {
    return <DocIcon color="primary" />;
  }

  if (
    type.includes("excel") ||
    type.includes("spreadsheet") ||
    type.endsWith("xls") ||
    type.endsWith("xlsx")
  ) {
    return <XlsIcon color="success" />;
  }

  if (
    type.includes("powerpoint") ||
    type.includes("presentation") ||
    type.endsWith("ppt") ||
    type.endsWith("pptx")
  ) {
    return <PptIcon color="warning" />;
  }

  if (type.startsWith("image/")) {
    return <ImageIcon color="primary" />;
  }

  if (type.startsWith("audio/")) {
    return <AudioIcon color="action" />;
  }

  if (type.startsWith("video/")) {
    return <VideoIcon color="action" />;
  }

  if (type.includes("zip") || type.includes("rar") || type.includes("7z")) {
    return <ArchiveIcon color="action" />;
  }

  if (
    type.includes("text/") ||
    type.includes("javascript") ||
    type.includes("json") ||
    type.includes("html") ||
    type.includes("css")
  ) {
    return <CodeIcon color="action" />;
  }

  return <FileIcon color="action" />;
};
