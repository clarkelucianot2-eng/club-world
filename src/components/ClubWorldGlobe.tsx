import React, { useEffect, useRef, useState } from 'react';
import { Disc3, Globe2, MapPin, Users, X } from 'lucide-react';
import { CLUBS } from '../audio/clubs';
import type { ClubDefinition } from '../types';

interface ClubWorldGlobeProps {
  activeClubId: string;
  playedClubs: string[];
  onSelectClub: (club: ClubDefinition, loadStarter: boolean, autoPlay: boolean) => void;
  onClose: () => void;
}

type EraFilter = 'ALL' | ClubDefinition['era'];

// Rough stylized continent polygons [lat, lon]
const CONTINENTS: [number, number][][] = [
  // North America
  [[70, -162], [68, -120], [58, -94], [52, -56], [42, -70], [25, -80], [18, -95], [10, -83], [16, -104], [32, -118], [52, -130], [61, -150]],
  // South America
  [[10, -75], [8, -55], [-6, -35], [-23, -42], [-35, -56], [-54, -68], [-44, -74], [-18, -71], [-2, -80]],
  // Europe
  [[70, 26], [62, 5], [51, -4], [43, -9], [37, -6], [43, 12], [38, 22], [45, 32], [58, 38], [68, 42]],
  // Africa
  [[35, -6], [36, 12], [31, 32], [12, 44], [0, 42], [-15, 40], [-34, 26], [-34, 18], [-15, 12], [4, 9], [5, -6], [15, -17]],
  // Asia
  [[68, 42], [72, 92], [68, 145], [56, 162], [42, 142], [32, 122], [20, 110], [6, 102], [10, 76], [26, 62], [32, 34], [45, 32], [58, 38]],
  // Australia
  [[-12, 130], [-14, 144], [-26, 153], [-38, 146], [-35, 116], [-22, 114]],
  // UK & Japan accent islands
  [[58, -5], [58, 1], [50, 1], [51, -5]],
  [[44, 141], [38, 141], [32, 130], [35, 136]],
];

const DEG = Math.PI / 180;

function project(
  lat: number,
  lon: number,
  rotLat: number,
  rotLon: number,
  radius: number,
  cx: number,
  cy: number,
): { x: number; y: number; z: number } {
  const phi = lat * DEG;
  const lambda = (lon - rotLon) * DEG;
  const phi0 = rotLat * DEG;

  const cosPhi = Math.cos(phi);
  const x = radius * cosPhi * Math.sin(lambda);
  const y = radius * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * cosPhi * Math.cos(lambda));
  const z = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * cosPhi * Math.cos(lambda);

  return { x: cx + x, y: cy - y, z };
}

export const ClubWorldGlobe: React.FC<ClubWorldGlobeProps> = ({
  activeClubId,
  playedClubs,
  onSelectClub,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>(activeClubId);
  const [eraFilter, setEraFilter] = useState<EraFilter>('ALL');

  const rotRef = useRef({ lat: -14, lon: 22, targetLat: -14, targetLon: 22, dragging: false, lastX: 0, lastY: 0, autoSpin: false });
  const selectedClub = CLUBS.find((c) => c.id === selectedId) || CLUBS[0];

  const visibleClubs =
    eraFilter === 'ALL' ? CLUBS : CLUBS.filter((c) => c.era === eraFilter);

  // Rotate globe toward selected club
  useEffect(() => {
    rotRef.current.targetLat = Math.max(-55, Math.min(55, selectedClub.latLon.lat * 0.72));
    rotRef.current.targetLon = selectedClub.latLon.lon;
  }, [selectedClub]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let pulse = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (
        canvas.width !== Math.max(200, Math.floor(rect.width * dpr)) ||
        canvas.height !== Math.max(200, Math.floor(rect.height * dpr))
      ) {
        canvas.width = Math.max(200, Math.floor(rect.width * dpr));
        canvas.height = Math.max(200, Math.floor(rect.height * dpr));
      }

      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.42;

      const rot = rotRef.current;
      if (!rot.dragging) {
        let dLon = rot.targetLon - rot.lon;
        while (dLon > 180) dLon -= 360;
        while (dLon < -180) dLon += 360;
        rot.lon += dLon * 0.08;
        rot.lat += (rot.targetLat - rot.lat) * 0.08;
      }
      pulse += 0.06;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Sphere shading
      const sphereGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      sphereGrad.addColorStop(0, '#1e2838');
      sphereGrad.addColorStop(0.68, '#0f1622');
      sphereGrad.addColorStop(1, '#070a0f');

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Clip to globe sphere
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Subtle latitude/longitude graticule
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.lineWidth = 0.8;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 6) {
          const p = project(lat, lon, rot.lat, rot.lon, r, cx, cy);
          if (p.z > 0) {
            if (!started) {
              ctx.moveTo(p.x, p.y);
              started = true;
            } else ctx.lineTo(p.x, p.y);
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -80; lat <= 80; lat += 6) {
          const p = project(lat, lon, rot.lat, rot.lon, r, cx, cy);
          if (p.z > 0) {
            if (!started) {
              ctx.moveTo(p.x, p.y);
              started = true;
            } else ctx.lineTo(p.x, p.y);
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Continents
      for (const poly of CONTINENTS) {
        ctx.beginPath();
        let visibleCount = 0;
        poly.forEach(([lat, lon], idx) => {
          const p = project(lat, lon, rot.lat, rot.lon, r, cx, cy);
          if (p.z > -0.15) visibleCount++;
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        if (visibleCount > 1) {
          ctx.fillStyle = 'rgba(51, 65, 85, 0.58)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      // Connection arcs from selected club to others
      const origin = project(selectedClub.latLon.lat, selectedClub.latLon.lon, rot.lat, rot.lon, r, cx, cy);
      if (origin.z > 0) {
        for (const club of CLUBS) {
          if (club.id === selectedClub.id) continue;
          const dest = project(club.latLon.lat, club.latLon.lon, rot.lat, rot.lon, r, cx, cy);
          if (dest.z > 0) {
            ctx.beginPath();
            ctx.moveTo(origin.x, origin.y);
            const mx = (origin.x + dest.x) / 2;
            const my = (origin.y + dest.y) / 2 - 22;
            ctx.quadraticCurveTo(mx, my, dest.x, dest.y);
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.22)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      // Club beacons
      for (const club of CLUBS) {
        const p = project(club.latLon.lat, club.latLon.lon, rot.lat, rot.lon, r, cx, cy);
        if (p.z <= 0) continue;
        const isSel = club.id === selectedClub.id;
        if (isSel) {
          const ringR = 9 + Math.sin(pulse * 2) * 3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = club.theme.accent;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, isSel ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = club.theme.accent;
        ctx.fill();
        ctx.strokeStyle = '#05070a';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = `${isSel ? '700 11px' : '600 9.5px'} "JetBrains Mono", monospace`;
        ctx.fillStyle = isSel ? '#f8fafc' : 'rgba(226, 232, 240, 0.8)';
        ctx.fillText(club.city.toUpperCase(), p.x + 8, p.y + 3);
      }

      ctx.restore();
      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [selectedClub]);

  const handleGlobePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const r = Math.min(rect.width, rect.height) * 0.42;

    // Check if clicking a beacon directly
    const rot = rotRef.current;
    for (const club of CLUBS) {
      const p = project(club.latLon.lat, club.latLon.lon, rot.lat, rot.lon, r, cx, cy);
      if (p.z > 0 && Math.hypot(px - p.x, py - p.y) < 16) {
        setSelectedId(club.id);
        return;
      }
    }

    rot.dragging = true;
    rot.lastX = e.clientX;
    rot.lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  };

  const handleGlobePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rot = rotRef.current;
    if (!rot.dragging) return;
    const dx = e.clientX - rot.lastX;
    const dy = e.clientY - rot.lastY;
    rot.lastX = e.clientX;
    rot.lastY = e.clientY;
    rot.lon -= dx * 0.45;
    rot.lat = Math.max(-65, Math.min(65, rot.lat + dy * 0.4));
    rot.targetLon = rot.lon;
    rot.targetLat = rot.lat;
  };

  const handleGlobePointerUp = () => {
    rotRef.current.dragging = false;
  };

  return (
    <div className="modal-backdrop globe-overlay" role="dialog" aria-modal="true" aria-label="Club World 3D Globe Selector">
      <div className="globe-dialog">
        <div className="globe-header">
          <div className="hw-brand-inline">
            <Globe2 size={18} color="var(--club-accent)" />
            <span>CLUB WORLD GLOBE · 14 VENUES ({playedClubs.length}/14 VISITED)</span>
          </div>
          <div className="seg-group">
            {(['ALL', 'SA UNDERGROUND', '2026 SCENE', 'PS2 CLASSIC'] as const).map((era) => (
              <button
                key={era}
                type="button"
                className={`seg-btn ${eraFilter === era ? 'active' : ''}`}
                onClick={() => setEraFilter(era)}
              >
                {era}
              </button>
            ))}
          </div>
          <button type="button" className="hw-icon-btn" onClick={onClose} aria-label="Close Globe">
            <X size={16} />
          </button>
        </div>

        <div className="globe-body">
          {/* Left 3D Globe */}
          <div className="globe-stage">
            <canvas
              ref={canvasRef}
              onPointerDown={handleGlobePointerDown}
              onPointerMove={handleGlobePointerMove}
              onPointerUp={handleGlobePointerUp}
              onPointerLeave={handleGlobePointerUp}
            />
            <span className="globe-drag-hint">DRAG TO SPIN GLOBE · CLICK BEACON TO LOCK CLUB</span>
          </div>

          {/* Right Club Dossier & Roster */}
          <div className="globe-sidebar">
            <div
              className="club-dossier"
              style={{ ['--dossier-accent' as string]: selectedClub.theme.accent }}
            >
              <div className="dossier-top">
                <div>
                  <div className="dossier-era">{selectedClub.era}</div>
                  <h2>{selectedClub.city}</h2>
                  <div className="dossier-venue">
                    <MapPin size={12} /> {selectedClub.clubName} · {selectedClub.country}
                  </div>
                </div>
                <span className="dossier-bpm">{selectedClub.bpm} BPM</span>
              </div>

              <div className="dossier-genre">
                {selectedClub.genre} <span>· {selectedClub.subgenre}</span>
              </div>

              <p className="dossier-desc">{selectedClub.description}</p>

              <div className="dossier-specs">
                <span>KEY: <strong>{selectedClub.musicalKey}</strong></span>
                <span>DJ: <strong>{selectedClub.residentDj}</strong></span>
                <span><Users size={11} /> <strong>{selectedClub.capacity}</strong></span>
              </div>

              <div className="dossier-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ background: selectedClub.theme.accent }}
                  onClick={() => onSelectClub(selectedClub, true, true)}
                >
                  <Disc3 size={14} /> Load Starter &amp; Drop In
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => onSelectClub(selectedClub, false, false)}
                >
                  Use Crate Only
                </button>
              </div>
            </div>

            <div className="globe-club-list">
              {visibleClubs.map((club) => {
                const isSel = club.id === selectedClub.id;
                const isCur = club.id === activeClubId;
                return (
                  <button
                    key={club.id}
                    type="button"
                    className={`globe-club-row ${isSel ? 'selected' : ''}`}
                    onClick={() => setSelectedId(club.id)}
                  >
                    <span className="cat-pip" style={{ background: club.theme.accent }} />
                    <div className="gcr-info">
                      <strong>
                        {club.city} {isCur ? '· ACTIVE' : ''}
                      </strong>
                      <span>
                        {club.clubName} · {club.genre}
                      </span>
                    </div>
                    <em className="gcr-bpm">{club.bpm}</em>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
