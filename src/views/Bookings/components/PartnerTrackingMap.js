import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    GoogleMap,
    Polyline,
    Marker,
    InfoWindow,
    useJsApiLoader,
} from '@react-google-maps/api';
import { Box, CircularProgress, Typography, Paper, Stack, Chip, IconButton, Tooltip } from '@mui/material';
import axios from 'axios';
import { format } from 'date-fns';
import URLS from '../../../URLS';

// ─── SVG helpers ────────────────────────────────────────────────────────────

const dotCircleSvg = (fill = '#18c5bc', stroke = '#ffffff', r = 7) => {
    const s = r * 2 + 8;
    const c = s / 2;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <circle cx="${c}" cy="${c}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-dasharray="3 2"/>
  <circle cx="${c}" cy="${c}" r="${r - 4}" fill="${stroke}" opacity="0.9"/>
</svg>`)}`;
};

const startSvg = () =>
    `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34">
  <circle cx="17" cy="17" r="15" fill="#18c5bc" stroke="#fff" stroke-width="2.5"/>
  <text x="17" y="22" font-family="Arial" font-size="13" font-weight="bold" text-anchor="middle" fill="#fff">S</text>
</svg>`)}`;

const endSvg = () =>
    `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 34 34">
  <circle cx="17" cy="17" r="15" fill="#FA6B57" stroke="#fff" stroke-width="2.5"/>
  <text x="17" y="22" font-family="Arial" font-size="12" font-weight="bold" text-anchor="middle" fill="#fff">END</text>
</svg>`)}`;

const destinationPinSvg = () =>
    `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="38" height="46" viewBox="0 0 38 46">
  <defs><filter id="s"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000" flood-opacity="0.5"/></filter></defs>
  <path d="M19 2C10.716 2 4 8.716 4 17c0 9.5 15 27 15 27S34 26.5 34 17C34 8.716 27.284 2 19 2z"
        fill="#e040fb" stroke="#fff" stroke-width="2" filter="url(#s)"/>
  <circle cx="19" cy="17" r="7" fill="#fff"/>
  <circle cx="19" cy="17" r="3.5" fill="#e040fb"/>
</svg>`)}`;

// ─── Dark map style ──────────────────────────────────────────────────────────

const darkMapStyle = [
    { elementType: 'geometry', stylers: [{ color: '#13192b' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#13192b' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#6b7a99' }] },
    { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#cda97c' }] },
    { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#cda97c' }] },
    { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1a2e20' }] },
    { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#6b9a76' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#212d45' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#151e32' }] },
    { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#7a8499' }] },
    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#304060' }] },
    { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1a2535' }] },
    { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#e8c87a' }] },
    { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2a3350' }] },
    { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#cda97c' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#080e1e' }] },
    { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#2d4a60' }] },
    { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#080e1e' }] },
];

// ─── Sampling interval for waypoint markers ─────────────────────────────────
const WAYPOINT_INTERVAL = 4;  // show a dot every 4 points

// ─── Component ───────────────────────────────────────────────────────────────

const PartnerTrackingMap = ({
    orderId,
    googleMapsApiKey,
    destinationLat,
    destinationLng,
    destinationLabel,
    isCompleted = false,   // pass true for completed orders to skip live polling
}) => {
    const [trace, setTrace] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pollIntervalMs, setPollIntervalMs] = useState(60000);
    const [mapRef, setMapRef] = useState(null);

    // Animated polyline offset (0–100) – drives the flowing dot motion
    const [lineOffset, setLineOffset] = useState(0);
    const animFrameRef = useRef(null);

    // Replay animation state: index into the path array
    const [replayIdx, setReplayIdx] = useState(null);   // null = show full path
    const [isReplaying, setIsReplaying] = useState(false);
    const replayRef = useRef(null);

    // Hover InfoWindow
    const [hoveredPoint, setHoveredPoint] = useState(null); // { pt, label }

    const { isLoaded, loadError } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: googleMapsApiKey || '',
    });

    const onMapLoad = useCallback((map) => {
        setMapRef(map);
    }, []);

    // ── Inject dark-theme CSS for Google Maps InfoWindow ─────────────────────
    useEffect(() => {
        // Remove any old version first
        ['gm-iw-dark-theme', 'gm-iw-dark-theme-v2', 'gm-iw-dark-theme-v3']
            .forEach(id => document.getElementById(id)?.remove());

        const style = document.createElement('style');
        style.id = 'gm-iw-dark-theme-v3';
        style.innerHTML = `
            /* ===== Dark InfoWindow bubble ===== */
            div.gm-style div.gm-style-iw-c {
                background-color: #0a1628 !important;
                padding: 0 !important;
                border-radius: 10px !important;
                box-shadow: 0 6px 24px rgba(0,0,0,0.85), inset 0 0 0 1px rgba(24,197,188,0.25) !important;
            }
            div.gm-style div.gm-style-iw-d {
                background: transparent !important;
                overflow: hidden !important;
                padding: 12px 14px !important;
                max-height: none !important;
            }
            /* Dark tail / arrow */
            div.gm-style div.gm-style-iw-t::after {
                background: linear-gradient(45deg, #0a1628 50%, transparent 51%) !important;
                box-shadow: -2px 2px 3px rgba(0,0,0,0.4) !important;
            }
            /* Close X button */
            div.gm-style div.gm-style-iw-chr {
                background: transparent !important;
            }
            div.gm-style div.gm-style-iw-chr button {
                width: 22px !important;
                height: 22px !important;
                margin: 4px 4px 0 0 !important;
            }
            div.gm-style div.gm-style-iw-chr button span {
                background-color: rgba(24,197,188,0.7) !important;
            }
            /* Content typography helpers */
            .gm-iw-title {
                color: #18c5bc;
                font-size: 12.5px;
                font-weight: 700;
                font-family: Inter, Arial, sans-serif;
                margin: 0 0 3px 0;
                display: block;
            }
            .gm-iw-sub {
                color: rgba(233,255,251,0.72);
                font-size: 11px;
                font-family: Inter, Arial, sans-serif;
                margin: 0;
                display: block;
            }
        `;
        document.head.appendChild(style);
    }, []);

    // ── Fetch trace ─────────────────────────────────────────────────────────
    useEffect(() => {
        const fetchTrace = async () => {
            try {
                const token = JSON.parse(localStorage.getItem('user'))?.token;
                const authHeaders = { Authorization: `Bearer ${token}` };

                const [traceRes, configRes] = await Promise.all([
                    axios.get(URLS.GetTrackingTrace(orderId), { headers: authHeaders }),
                    axios.get(URLS.GetTrackingConfig, { headers: authHeaders }).catch(() => null),
                ]);

                if (traceRes.data.success) {
                    setTrace(traceRes.data.trace || []);
                }

                const intervalMins = Number(configRes?.data?.intervalMinutes || 1);
                if (Number.isFinite(intervalMins) && intervalMins > 0) {
                    setPollIntervalMs(Math.max(15000, intervalMins * 60000));
                }
            } catch (err) {
                console.error('[Tracking] fetch error:', err);
            } finally {
                setLoading(false);
            }
        };

        if (orderId) {
            fetchTrace();
            // For completed orders we still fetch once, but don't keep polling
            if (!isCompleted) {
                const interval = setInterval(fetchTrace, pollIntervalMs);
                return () => clearInterval(interval);
            }
        }
    }, [orderId, pollIntervalMs, isCompleted]);

    // ── Fit map bounds — runs ONCE after data first loads ───────────────────
    const hasFitRef = useRef(false);
    useEffect(() => {
        if (!mapRef || !window?.google || hasFitRef.current) return;

        const pts = trace
            .map(p => ({ lat: Number(p.latitude), lng: Number(p.longitude) }))
            .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));

        const destLat = Number(destinationLat);
        const destLng = Number(destinationLng);
        const hasDest = Number.isFinite(destLat) && Number.isFinite(destLng) && destinationLat !== null;

        const all = [...pts];
        if (hasDest) all.push({ lat: destLat, lng: destLng });

        if (all.length > 1) {
            const bounds = new window.google.maps.LatLngBounds();
            all.forEach(p => bounds.extend(p));
            mapRef.fitBounds(bounds, { top: 70, right: 60, bottom: 60, left: 60 });
            hasFitRef.current = true;
        } else if (all.length === 1) {
            mapRef.setCenter(all[0]);
            mapRef.setZoom(15);
            hasFitRef.current = true;
        }
    }, [mapRef, trace, destinationLat, destinationLng]);

    // ── Animated polyline (flowing dot) ─────────────────────────────────────
    useEffect(() => {
        let start = null;
        const step = (ts) => {
            if (!start) start = ts;
            // Complete one cycle every 1.8 s
            const progress = ((ts - start) % 1800) / 1800;
            setLineOffset(Math.round(progress * 100));
            animFrameRef.current = requestAnimationFrame(step);
        };
        animFrameRef.current = requestAnimationFrame(step);
        return () => {
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        };
    }, []);

    // ── Replay animation ─────────────────────────────────────────────────────
    const startReplay = useCallback(() => {
        if (replayRef.current) clearInterval(replayRef.current);
        setReplayIdx(0);
        setIsReplaying(true);
    }, []);

    useEffect(() => {
        if (!isReplaying || replayIdx === null) return;
        const path = trace
            .map(p => ({ lat: Number(p.latitude), lng: Number(p.longitude) }))
            .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));
        if (path.length === 0) return;

        if (replayIdx >= path.length) {
            setIsReplaying(false);
            setReplayIdx(null);
            return;
        }

        replayRef.current = setTimeout(() => {
            setReplayIdx(prev => prev + 1);
        }, 300); // advance one point every 300 ms

        return () => clearTimeout(replayRef.current);
    }, [isReplaying, replayIdx, trace]);

    // ── Build path arrays ────────────────────────────────────────────────────
    const validPath = trace
        .map(p => ({
            lat: Number(p.latitude),
            lng: Number(p.longitude),
            timestamp: p.timestamp || p.createdAt,
            status: p.status,
        }))
        .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng));

    // During replay, only show up to replayIdx points
    const displayPath = (isReplaying && replayIdx !== null)
        ? validPath.slice(0, replayIdx + 1)
        : validPath;

    const hasDestination =
        Number.isFinite(Number(destinationLat)) &&
        Number.isFinite(Number(destinationLng)) &&
        destinationLat !== null && destinationLng !== null;

    const destPoint = hasDestination
        ? { lat: Number(destinationLat), lng: Number(destinationLng) }
        : null;

    const fullPolyline = (destPoint && !isReplaying)
        ? [...displayPath, destPoint]
        : displayPath;

    const startPoint = displayPath[0] || null;
    const currentPoint = displayPath.length > 0 ? displayPath[displayPath.length - 1] : null;

    // Waypoint markers: every Nth point (not first, not last)
    const waypointMarkers = displayPath
        .slice(1, -1)
        .filter((_, idx) => idx % WAYPOINT_INTERVAL === 0);

    const center = currentPoint || destPoint || { lat: 17.385, lng: 78.4867 };

    // ── Loading / error states ───────────────────────────────────────────────
    if (loading) return (
        <Box display="flex" flexDirection="column" justifyContent="center" alignItems="center"
            height="100%" minHeight="420px" gap={2}>
            <CircularProgress size={32} sx={{ color: '#18c5bc' }} />
            <Typography variant="body2" sx={{ color: 'rgba(233,255,251,0.6)' }}>Fetching route data…</Typography>
        </Box>
    );

    if (loadError || !googleMapsApiKey) return (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center',
            bgcolor: 'rgba(9,29,36,0.96)', borderColor: 'rgba(24,197,188,0.2)', m: 2, borderRadius: '12px' }}>
            <Typography variant="body2" sx={{ color: 'rgba(233,255,251,0.6)' }}>
                Google Maps could not be loaded. Check the API key in Global Settings.
            </Typography>
        </Paper>
    );

    if (!isLoaded) return (
        <Box display="flex" justifyContent="center" alignItems="center" height="100%" minHeight="420px">
            <CircularProgress sx={{ color: '#18c5bc' }} />
        </Box>
    );

    return (
        <Box sx={{ position: 'relative', height: '100%', minHeight: '480px' }}>

            {/* ── Legend ───────────────────────────────────────────────────── */}
            <Box sx={{
                position: 'absolute', top: 10, left: 10, zIndex: 10,
                bgcolor: 'rgba(8,16,32,0.88)', backdropFilter: 'blur(8px)',
                border: '1px solid rgba(24,197,188,0.25)', borderRadius: '10px', p: 1.4,
            }}>
                {[
                    { color: '#18c5bc', label: 'Start', solid: true },
                    { color: 'rgba(24,197,188,0.25)', label: 'Waypoint (hover)', dashed: true, stroke: '#18c5bc' },
                    { label: 'Route', isLine: true },
                    ...(hasDestination ? [{ color: '#e040fb', label: 'Destination', pin: true }] : []),
                    ...(isCompleted ? [{ color: '#FA6B57', label: 'End Point', solid: true }] : []),
                ].map((item, i) => (
                    <Stack key={i} direction="row" spacing={0.8} alignItems="center" mb={i < 4 ? 0.5 : 0}>
                        {item.isLine ? (
                            <Box sx={{ width: 28, height: 3, background: 'repeating-linear-gradient(90deg,#fff 0,#fff 5px,transparent 5px,transparent 11px)', borderRadius: 1 }} />
                        ) : item.pin ? (
                            <Box sx={{ width: 10, height: 14, bgcolor: item.color, borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)', border: '2px solid #fff' }} />
                        ) : item.dashed ? (
                            <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: item.color, border: `2px dashed ${item.stroke}` }} />
                        ) : (
                            <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: item.color, border: '2px solid #fff' }} />
                        )}
                        <Typography variant="caption" sx={{ color: 'rgba(233,255,251,0.8)', fontSize: '0.67rem' }}>
                            {item.label}
                        </Typography>
                    </Stack>
                ))}
            </Box>

            {/* ── Top-right controls ───────────────────────────────────────── */}
            <Box sx={{ position: 'absolute', top: 10, right: 10, zIndex: 10, display: 'flex', flexDirection: 'column', gap: 0.7, alignItems: 'flex-end' }}>
                {/* Stats badge */}
                <Chip
                    label={`${validPath.length} point${validPath.length !== 1 ? 's' : ''} tracked`}
                    size="small"
                    sx={{
                        bgcolor: 'rgba(8,16,32,0.88)', color: '#18c5bc',
                        border: '1px solid rgba(24,197,188,0.3)', fontWeight: 700,
                        fontSize: '0.67rem', backdropFilter: 'blur(6px)',
                    }}
                />
                {/* Replay button */}
                {validPath.length > 1 && (
                    <Tooltip title={isReplaying ? 'Replaying…' : 'Replay journey'} placement="left">
                        <Box
                            onClick={isReplaying ? undefined : startReplay}
                            sx={{
                                cursor: isReplaying ? 'default' : 'pointer',
                                bgcolor: isReplaying ? 'rgba(24,197,188,0.15)' : 'rgba(8,16,32,0.88)',
                                border: `1px solid ${isReplaying ? '#18c5bc' : 'rgba(24,197,188,0.3)'}`,
                                borderRadius: '8px', px: 1.2, py: 0.5, backdropFilter: 'blur(6px)',
                                display: 'flex', alignItems: 'center', gap: 0.6,
                                '&:hover': !isReplaying ? { bgcolor: 'rgba(24,197,188,0.1)' } : {},
                            }}
                        >
                            <Box component="span" sx={{ fontSize: '0.75rem' }}>{isReplaying ? '⏵' : '▶'}</Box>
                            <Typography variant="caption" sx={{ color: '#18c5bc', fontWeight: 700, fontSize: '0.67rem' }}>
                                {isReplaying ? 'Replaying…' : 'Replay'}
                            </Typography>
                        </Box>
                    </Tooltip>
                )}
            </Box>

            {/* ── Google Map ───────────────────────────────────────────────── */}
            <GoogleMap
                mapContainerStyle={{ width: '100%', height: '100%', minHeight: '480px' }}
                center={center}
                zoom={14}
                onLoad={onMapLoad}
                options={{
                    styles: darkMapStyle,
                    disableDefaultUI: false,
                    zoomControl: true,
                    streetViewControl: false,
                    fullscreenControl: true,
                    mapTypeControl: false,
                }}
            >
                {/* ── Animated dotted polyline ─────────────────────────────── */}
                {fullPolyline.length > 1 && (
                    <Polyline
                        path={fullPolyline}
                        options={{
                            strokeColor: '#ffffff',
                            strokeOpacity: 0,
                            strokeWeight: 0,
                            icons: [
                                {
                                    icon: {
                                        path: 'M 0,-1 0,1',
                                        strokeOpacity: 1,
                                        strokeColor: '#ffffff',
                                        strokeWeight: 3,
                                        scale: 5,
                                    },
                                    offset: `${lineOffset}%`,
                                    repeat: '20px',
                                },
                            ],
                        }}
                    />
                )}

                {/* ── Faint base polyline (always visible) ─────────────────── */}
                {fullPolyline.length > 1 && (
                    <Polyline
                        path={fullPolyline}
                        options={{
                            strokeColor: 'rgba(255,255,255,0.15)',
                            strokeOpacity: 1,
                            strokeWeight: 2,
                        }}
                    />
                )}

                {/* ── Start marker ─────────────────────────────────────────── */}
                {startPoint && (
                    <Marker
                        position={startPoint}
                        title="Journey Start"
                        zIndex={60}
                        icon={{
                            url: startSvg(),
                            scaledSize: new window.google.maps.Size(34, 34),
                            anchor: new window.google.maps.Point(17, 17),
                        }}
                    />
                )}

                {/* ── Waypoint markers with hover InfoWindow ───────────────── */}
                {waypointMarkers.map((pt, idx) => {
                    const key = `wp-${idx}`;
                    const isHovered = hoveredPoint?.key === key;
                    const label = pt.timestamp
                        ? format(new Date(pt.timestamp), 'MMM dd, hh:mm a')
                        : `Waypoint ${idx + 1}`;
                    const statusLabel = pt.status ? ` · ${pt.status}` : '';

                    return (
                        <React.Fragment key={key}>
                            <Marker
                                position={{ lat: pt.lat, lng: pt.lng }}
                                title={label}
                                zIndex={30}
                                icon={{
                                    url: dotCircleSvg(
                                        isHovered ? '#ffffff' : '#18c5bc',
                                        isHovered ? '#18c5bc' : '#ffffff',
                                        7
                                    ),
                                    scaledSize: new window.google.maps.Size(22, 22),
                                    anchor: new window.google.maps.Point(11, 11),
                                }}
                                onMouseOver={() => setHoveredPoint({ key, pt, label, statusLabel })}
                                onMouseOut={() => setHoveredPoint(null)}
                            />
                            {isHovered && (
                                <InfoWindow
                                    position={{ lat: pt.lat, lng: pt.lng }}
                                    options={{ disableAutoPan: true, pixelOffset: window?.google ? new window.google.maps.Size(0, -10) : undefined }}
                                    onCloseClick={() => setHoveredPoint(null)}
                                >
                                    <Box>
                                        <span className="gm-iw-title">📍 {label}</span>
                                        {statusLabel && <span className="gm-iw-sub">{statusLabel.replace(' · ', '')}</span>}
                                    </Box>
                                </InfoWindow>
                            )}
                        </React.Fragment>
                    );
                })}

                {/* ── Current / latest position (partner icon) ─────────────── */}
                {currentPoint && !isCompleted && (
                    <Marker
                        position={{ lat: currentPoint.lat, lng: currentPoint.lng }}
                        title="Partner Current Position"
                        zIndex={100}
                        icon={{
                            url: '/assets/tracking/preethi.png',
                            scaledSize: new window.google.maps.Size(50, 50),
                            anchor: new window.google.maps.Point(25, 25),
                        }}
                    />
                )}

                {/* ── End marker (completed orders) ────────────────────────── */}
                {currentPoint && isCompleted && (
                    <Marker
                        position={{ lat: currentPoint.lat, lng: currentPoint.lng }}
                        title="Journey End Point"
                        zIndex={100}
                        icon={{
                            url: endSvg(),
                            scaledSize: new window.google.maps.Size(34, 34),
                            anchor: new window.google.maps.Point(17, 17),
                        }}
                    />
                )}

                {/* ── Replay: animated partner dot ─────────────────────────── */}
                {isReplaying && replayIdx !== null && displayPath[replayIdx] && (
                    <Marker
                        position={{ lat: displayPath[replayIdx].lat, lng: displayPath[replayIdx].lng }}
                        title="Replaying position"
                        zIndex={110}
                        icon={{
                            url: '/assets/tracking/preethi.png',
                            scaledSize: new window.google.maps.Size(50, 50),
                            anchor: new window.google.maps.Point(25, 25),
                        }}
                    />
                )}

                {/* ── Destination pin (customer address) ───────────────────── */}
                {destPoint && (
                    <Marker
                        position={destPoint}
                        title={destinationLabel || 'Customer Location'}
                        zIndex={90}
                        icon={{
                            url: destinationPinSvg(),
                            scaledSize: new window.google.maps.Size(38, 46),
                            anchor: new window.google.maps.Point(19, 46),
                        }}
                        onMouseOver={() => setHoveredPoint({ key: '__dest__', pt: destPoint, label: destinationLabel || 'Customer Location', statusLabel: '' })}
                        onMouseOut={() => setHoveredPoint(null)}
                    />
                )}
                {hoveredPoint?.key === '__dest__' && destPoint && (
                    <InfoWindow
                        position={destPoint}
                        options={{ disableAutoPan: true, pixelOffset: window?.google ? new window.google.maps.Size(0, -50) : undefined }}
                        onCloseClick={() => setHoveredPoint(null)}
                    >
                        <Box>
                            <span className="gm-iw-title" style={{ color: '#e040fb' }}>📌 {destinationLabel || 'Customer Location'}</span>
                            <span className="gm-iw-sub">Booking address</span>
                        </Box>
                    </InfoWindow>
                )}
            </GoogleMap>

            {/* ── No data fallback overlay ─────────────────────────────────── */}
            {validPath.length === 0 && (
                <Box sx={{
                    position: 'absolute', bottom: 60, left: '50%', transform: 'translateX(-50%)',
                    bgcolor: 'rgba(8,16,32,0.92)', border: '1px solid rgba(24,197,188,0.3)',
                    borderRadius: '10px', px: 2.5, py: 1.2, zIndex: 20,
                }}>
                    <Typography variant="caption" sx={{ color: 'rgba(233,255,251,0.65)', fontSize: '0.75rem' }}>
                        {isCompleted
                            ? 'No GPS data was recorded for this completed order.'
                            : 'Waiting for partner to start sharing location…'}
                    </Typography>
                </Box>
            )}
        </Box>
    );
};

export default PartnerTrackingMap;
