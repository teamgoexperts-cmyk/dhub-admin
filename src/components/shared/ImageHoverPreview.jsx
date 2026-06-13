import React, { useEffect, useRef, useState } from 'react';
import { Avatar, Box, IconButton, Paper, Popper, Tooltip, Typography } from '@mui/material';
import axios from 'axios';
import { URLS } from 'src/Url';

const ABSOLUTE_URL_RE = /^(https?:)?\/\//i;
const HTTP_RE = /^https?:\/\//i;
const DATA_RE = /^data:/i;
const BLOB_RE = /^blob:/i;
const LEADING_SLASH_RE = /^\/+/;
const BACKSLASH_RE = /\\/g;
const EXTENSION_RE = /\.[a-z0-9]{2,5}$/i;
const TECHNICAL_FILE_PREFIX_RE =
  /^(?:compressed-)?(?:(?:\d{10,}-)+|addon-[^-]+-\d{10,}-\d+-|team-[^-]+-\d{10,}-\d+-|sparepart-bill-[^-]+-\d{10,}-\d+-|[a-f0-9]{24}-|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}-)/i;

const getImageUrl = (imagePath) => {
  if (!imagePath) return '';
  // Normalize Windows backslash paths to forward slashes
  const rawPath = String(imagePath).trim().replace(BACKSLASH_RE, '/');
  if (!rawPath) return '';
  if (ABSOLUTE_URL_RE.test(rawPath) || DATA_RE.test(rawPath) || BLOB_RE.test(rawPath)) {
    return rawPath;
  }
  const baseUrl = URLS.FileBase.endsWith('/') ? URLS.FileBase : `${URLS.FileBase}/`;
  return `${baseUrl}${rawPath.replace(LEADING_SLASH_RE, '')}`;
};

const getUploadPath = (imagePath) => {
  if (!imagePath) return '';
  try {
    const rawPath = String(imagePath).trim();
    const pathName = HTTP_RE.test(rawPath) ? new URL(rawPath).pathname : rawPath;
    return decodeURIComponent(pathName).replace(BACKSLASH_RE, '/').replace(LEADING_SLASH_RE, '');
  } catch {
    return '';
  }
};

const sanitizeFileBaseName = (value) =>
  String(value || '')
    .trim()
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 140);

const getReadableRowName = (row, alt) =>
  row?.name ||
  row?.title ||
  row?.serviceName ||
  row?.serviceTitle ||
  row?.brandName ||
  row?.categoryName ||
  row?.subCategoryName ||
  row?.subCategory ||
  row?.planName ||
  row?.providerName ||
  row?.centerName ||
  alt;

const getImageFileName = (imagePath, row, alt) => {
  const uploadPath = getUploadPath(imagePath);
  const fileName = uploadPath.split('/').filter(Boolean).pop();
  if (!fileName) return 'image';

  const cleanedName = fileName
    .replace(/^compressed-/i, '')
    .replace(/^(?:\d{10,}-)+/, '')
    .replace(/^addon-[^-]+-\d{10,}-\d+-/i, '')
    .replace(/^team-[^-]+-\d{10,}-\d+-/i, '')
    .replace(/^sparepart-bill-[^-]+-\d{10,}-\d+-/i, '')
    .replace(/^[a-f0-9]{24}-/i, '')
    .replace(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}-/i, '');

  const ext = fileName.match(EXTENSION_RE)?.[0] || cleanedName.match(EXTENSION_RE)?.[0] || '';
  const rowBaseName = sanitizeFileBaseName(getReadableRowName(row, alt));
  const shouldUseRowName = rowBaseName && TECHNICAL_FILE_PREFIX_RE.test(fileName);

  if (shouldUseRowName) {
    return `${rowBaseName}${ext}`;
  }

  return cleanedName || fileName;
};

const formatImageSize = (bytes) => {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return 'Size unavailable';
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(size < 102400 ? 1 : 0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
};

const getServerImageSize = (row) =>
  row?.mainImageSize ||
  row?.imageSize ||
  row?.size ||
  row?.mainImageMeta?.size ||
  row?.mainImageMetadata?.size ||
  row?.imageMetadata?.size;

const getServerImageResolution = (row) => {
  const width =
    row?.mainImageWidth ||
    row?.imageWidth ||
    row?.width ||
    row?.mainImageMeta?.width ||
    row?.mainImageMetadata?.width ||
    row?.imageMetadata?.width;
  const height =
    row?.mainImageHeight ||
    row?.imageHeight ||
    row?.height ||
    row?.mainImageMeta?.height ||
    row?.mainImageMetadata?.height ||
    row?.imageMetadata?.height;
  return width && height ? `${width} x ${height}` : '';
};

// Inline SVG download icon — no extra icon library import needed
const DownloadSvgIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);

const ImageHoverPreview = ({
  imagePath,
  alt,
  row,
  fallback,
  avatarSx,
  variant,
  previewWidth = 260,
  previewMaxHeight = 170,
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [fileSize, setFileSize] = useState(formatImageSize(getServerImageSize(row)));
  const [resolution, setResolution] = useState(getServerImageResolution(row) || 'Loading...');
  const [downloading, setDownloading] = useState(false);
  const closeTimerRef = useRef(null);

  // fileName is derived from the server-stored path — e.g. "my-service.webp"
  const imageUrl = getImageUrl(imagePath);
  const fileName = getImageFileName(imagePath, row, alt);
  const open = Boolean(anchorEl) && Boolean(imageUrl);

  useEffect(() => {
    setFileSize(formatImageSize(getServerImageSize(row)));
    setResolution(getServerImageResolution(row) || 'Loading...');
  }, [row]);

  useEffect(() => {
    if (!open || !imageUrl || getServerImageSize(row)) return;
    let cancelled = false;

    const loadImageSize = async () => {
      try {
        const uploadPath = getUploadPath(imagePath);
        if (uploadPath) {
          const metadataResponse = await axios.get(URLS.GetFileMetadata, {
            params: { path: uploadPath },
          });
          const metadataSize = metadataResponse.data?.data?.size;
          if (metadataSize) {
            if (!cancelled) setFileSize(formatImageSize(metadataSize));
            return;
          }
        }
        const headResponse = await fetch(imageUrl, { method: 'HEAD' });
        const contentLength = headResponse.headers.get('content-length');
        if (contentLength) {
          if (!cancelled) setFileSize(formatImageSize(contentLength));
          return;
        }
        const imageResponse = await fetch(imageUrl);
        const imageBlob = await imageResponse.blob();
        if (!cancelled) setFileSize(formatImageSize(imageBlob.size));
      } catch {
        if (!cancelled) setFileSize('Size unavailable');
      }
    };

    loadImageSize();
    return () => { cancelled = true; };
  }, [imagePath, imageUrl, open, row]);

  // Small delay so moving from avatar into the popper doesn't close it
  const handleAvatarMouseEnter = (event) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setAnchorEl(event.currentTarget);
  };
  const handleAvatarMouseLeave = () => {
    closeTimerRef.current = setTimeout(() => setAnchorEl(null), 80);
  };
  const handlePopperMouseEnter = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  };
  const handlePopperMouseLeave = () => {
    closeTimerRef.current = setTimeout(() => setAnchorEl(null), 80);
  };

  // Download using a blob URL so Chrome uses our readable name instead of the stored multer name.
  const handleDownload = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!imageUrl || downloading) return;
    setDownloading(true);
    let blobUrl = '';
    try {
      const uploadPath = getUploadPath(imagePath);
      const downloadUrl = uploadPath
        ? `${URLS.DownloadFile}?path=${encodeURIComponent(uploadPath)}&name=${encodeURIComponent(fileName)}`
        : imageUrl;
      let fileResponse = await fetch(downloadUrl, { credentials: 'include' });
      if (!fileResponse.ok && downloadUrl !== imageUrl) {
        fileResponse = await fetch(imageUrl, { credentials: 'include' });
      }
      if (!fileResponse.ok) {
        throw new Error('Failed to download image');
      }

      const fileBlob = await fileResponse.blob();
      blobUrl = URL.createObjectURL(fileBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      if (blobUrl) {
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
      }
      setDownloading(false);
    }
  };

  return (
    <>
      <Avatar
        src={imageUrl}
        alt={alt}
        variant={variant}
        onMouseEnter={handleAvatarMouseEnter}
        onMouseLeave={handleAvatarMouseLeave}
        sx={{ width: 40, height: 40, cursor: imageUrl ? 'zoom-in' : 'default', ...avatarSx }}
      >
        {fallback}
      </Avatar>

      <Popper
        open={open}
        anchorEl={anchorEl}
        placement="right-start"
        sx={{ zIndex: (theme) => theme.zIndex.tooltip + 1, pointerEvents: 'auto' }}
        onMouseEnter={handlePopperMouseEnter}
        onMouseLeave={handlePopperMouseLeave}
      >
        <Paper
          elevation={8}
          sx={{
            width: previewWidth,
            ml: 1,
            p: 1,
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Box
            component="img"
            src={imageUrl}
            alt={alt}
            onLoad={(event) => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              if (naturalWidth && naturalHeight && !getServerImageResolution(row)) {
                setResolution(`${naturalWidth} x ${naturalHeight}`);
              }
            }}
            sx={{
              width: '100%',
              maxHeight: previewMaxHeight,
              objectFit: 'contain',
              display: 'block',
              borderRadius: 1,
              bgcolor: 'grey.100',
            }}
          />

          {/* Filename row with download button */}
          <Box display="flex" alignItems="center" justifyContent="space-between" sx={{ mt: 0.5 }}>
            <Typography variant="subtitle2" noWrap title={fileName} sx={{ flex: 1, mr: 0.5 }}>
              {fileName}
            </Typography>
            <Tooltip title={`Download ${fileName}`} placement="top">
              <IconButton
                size="small"
                onClick={handleDownload}
                disabled={downloading}
                sx={{
                  p: 0.4,
                  color: 'primary.main',
                  '&:hover': { bgcolor: 'primary.lighter', color: 'primary.dark' },
                  flexShrink: 0,
                }}
              >
                <DownloadSvgIcon />
              </IconButton>
            </Tooltip>
          </Box>

          <Typography variant="caption" display="block" color="text.secondary">
            {fileSize}
          </Typography>
          <Typography variant="caption" display="block" color="text.secondary">
            {resolution}
          </Typography>
        </Paper>
      </Popper>
    </>
  );
};

export default ImageHoverPreview;
