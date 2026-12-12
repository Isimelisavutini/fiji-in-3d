import Foundation
import OSLog
import WebKit

struct CityPlace: Decodable, Equatable, Identifiable {
    let id: String
    let name: String
    let isCity: Bool

    var isShowcase: Bool { id.hasPrefix("showcase:") }
    var isTown: Bool { id.hasPrefix("town:") }

    var townPoint: CityPoint? {
        guard isTown else { return nil }
        let parts = id.split(separator: ":")
        guard parts.count == 4, let x = Double(parts[2]), let z = Double(parts[3]),
              x.isFinite, z.isFinite else { return nil }
        return CityPoint(x: x, z: z)
    }
}

enum MapLayer: String, CaseIterable {
    case labels, life, detail

    var title: String {
        switch self {
        case .labels: "Street names"
        case .life: "Traffic and people"
        case .detail: "Detailed buildings"
        }
    }
}

@MainActor
@Observable
final class CityMapSession {
    private(set) var places: [CityPlace] = []
    private(set) var layers = Set(MapLayer.allCases)
    private(set) var updatingLayers: Set<MapLayer> = []
    @ObservationIgnored private let log = Logger(subsystem: "fj.virtualcity.iphone", category: "CityMap")
    @ObservationIgnored private weak var webView: WKWebView?
    @ObservationIgnored private var locationRevision = 0
    @ObservationIgnored private var documentRevision = 0
    private static let compactRendering = ProcessInfo.processInfo.physicalMemory < 5 * 1024 * 1024 * 1024

    var isReady: Bool { !places.isEmpty }

    func attach(_ view: WKWebView) {
        webView = view
    }

    func isAttached(_ view: WKWebView) -> Bool {
        webView === view
    }

    func clear(_ view: WKWebView) {
        guard isAttached(view) else { return }
        documentRevision += 1
        places = []
        layers = Set(MapLayer.allCases)
        updatingLayers = []
    }

    func loadPlaces(_ view: WKWebView) async -> Bool {
        let revision = documentRevision
        let startedAt = Date()
        let result = try? await view.callAsyncJavaScript(
            """
            if (!window.__city) {
              await new Promise(resolve => {
                const ready = () => { clearTimeout(timer); resolve(); };
                const timer = setTimeout(() => {
                  removeEventListener('city-ready', ready);
                  resolve();
                }, 50000);
                addEventListener('city-ready', ready, { once: true });
              });
            }
            const select = document.getElementById('goto');
            if (!window.__city || !select) return null;
            return JSON.stringify(Array.from(select.options).filter(option => option.value).map(option => ({
              id: option.value,
              name: option.textContent.trim(),
              isCity: option.value === 'Downtown: Victoria Parade' ||
                (option.value.startsWith('town:') && option.parentElement.firstElementChild === option)
            })));
            """,
            contentWorld: .page
        )
        let elapsed = Date().timeIntervalSince(startedAt)
        guard isAttached(view), documentRevision == revision, let json = result as? String,
              let decoded = try? JSONDecoder().decode([CityPlace].self, from: Data(json.utf8)),
              !decoded.isEmpty else {
            log.error("City startup wait failed after \(elapsed, format: .fixed(precision: 2))s.")
            return false
        }
        places = decoded
        log.notice("Loaded \(decoded.count) city places in \(elapsed, format: .fixed(precision: 2))s (compact=\(Self.compactRendering)).")
        return true
    }

    // Read the point in the same page operation that moves the map to the result.
    func show(_ place: CityPlace, moveCamera: Bool = true) async -> (shown: Bool, point: CityPoint?) {
        guard isReady, let view = webView, view.url?.host == CityWebView.home.host else { return (false, nil) }
        let revision = documentRevision
        let startedAt = Date()
        let lighterTownView = moveCamera && place.isTown && Self.compactRendering
        let result = try? await view.callAsyncJavaScript(
            """
            const select = document.getElementById('goto');
            const city = window.__city;
            if (!city || !select || !Array.from(select.options).some(option => option.value === id)) return null;
            const revision = (window.__vcPlaceRevision || 0) + 1;
            window.__vcPlaceRevision = revision;
            if (id.startsWith('town:')) {
              const [, town, x, z] = id.split(':');
              if (!moveCamera) return [Number(x), Number(z)];
              const detail = document.getElementById('detail');
              const hadDetail = detail ? detail.checked : false;
              const restoreDetail = () => {
                if (!lighterTownView || !detail || !hadDetail || window.__vcPlaceRevision !== revision) return;
                detail.checked = true;
                detail.dispatchEvent(new Event('change', { bubbles: true }));
              };
              if (lighterTownView) {
                if (detail && detail.checked) {
                  detail.checked = false;
                  detail.dispatchEvent(new Event('change', { bubbles: true }));
                }
                // Match the city's disposal of detailed tiles that fall out of range.
                for (const tile of city.tiles.values()) {
                  for (const key of ['near', 'trees']) {
                    if (!tile[key]) continue;
                    city.scene.remove(tile[key]);
                    tile[key].traverse(object => object.geometry?.dispose());
                    tile[key] = null;
                  }
                  if (tile.far) tile.far.visible = true;
                }
                await new Promise(resolve => requestAnimationFrame(resolve));
                if (window.__vcPlaceRevision !== revision) return null;
              }
              let timer;
              try {
                const timeout = new Promise(resolve => { timer = setTimeout(() => resolve(null), 24000); });
                const area = await Promise.race([city.loadArea(town), timeout]);
                if (!area || window.__vcPlaceRevision !== revision) {
                  restoreDetail();
                  return null;
                }
              } catch {
                restoreDetail();
                return null;
              } finally {
                clearTimeout(timer);
              }
            }
            select.value = id;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            if (id.startsWith('showcase:')) return [];
            const point = city.controls.target;
            return point ? [point.x, point.z] : [];
            """,
            arguments: ["id": place.id, "moveCamera": moveCamera, "lighterTownView": lighterTownView],
            contentWorld: .page
        )
        let elapsed = Date().timeIntervalSince(startedAt)
        guard isAttached(view), documentRevision == revision else { return (false, nil) }
        guard let coordinate = result as? [Double] else {
            if place.isTown && moveCamera {
                log.error("Town load failed or timed out for \(place.name, privacy: .public) after \(elapsed, format: .fixed(precision: 2))s.")
            }
            return (false, nil)
        }
        if lighterTownView { setLayer(.detail, enabled: false) }
        if place.isTown && moveCamera {
            log.notice("Town \(place.name, privacy: .public) ready in \(elapsed, format: .fixed(precision: 2))s (compact=\(lighterTownView)).")
        }
        guard coordinate.count == 2, coordinate.allSatisfy(\.isFinite) else { return (true, nil) }
        return (true, CityPoint(x: coordinate[0], z: coordinate[1]))
    }

    func streetLevel() async -> Bool {
        await perform(
            """
            const button = document.getElementById('street');
            if (!button) return false;
            button.click();
            return true;
            """
        ) == true
    }

    func changeLayer(_ layer: MapLayer, enabled: Bool) {
        guard isReady, let view = webView, !updatingLayers.contains(layer) else { return }
        let wasEnabled = layers.contains(layer)
        updatingLayers.insert(layer)
        setLayer(layer, enabled: enabled)
        Task {
            let changed = await perform(
                """
                const input = document.getElementById(id);
                if (!input) return false;
                input.checked = enabled;
                input.dispatchEvent(new Event('change', { bubbles: true }));
                return input.checked === enabled;
                """,
                arguments: ["id": layer.rawValue, "enabled": enabled]
            )
            guard isAttached(view) else { return }
            if changed != true { setLayer(layer, enabled: wasEnabled) }
            updatingLayers.remove(layer)
        }
    }

    private func setLayer(_ layer: MapLayer, enabled: Bool) {
        if enabled {
            layers.insert(layer)
        } else {
            layers.remove(layer)
        }
    }

    // Uses the live city's projection and camera. The fix is used in memory for this view.
    func locate(latitude: Double, longitude: Double, accuracy: Double, recenter: Bool = true,
                driving: Bool = false, course: Double = -1) async -> Bool? {
        locationRevision += 1
        return await perform(
            """
            const city = window.__city;
            if (!city) return null;
            window.__vcLocationRevision = Math.max(window.__vcLocationRevision || 0, revision);
            const { fixToSpot } = await import('/city/account/geo.js');
            const spot = fixToSpot(latitude, longitude);
            if (!spot) return false;
            const THREE = await import('/city/shared/three.js');
            if (window.__vcLocationRevision !== revision) return null;
            let marker = city.scene.getObjectByName('ios-location-dot');
            if (!marker) {
              const dot = document.createElement('canvas');
              dot.width = dot.height = 64;
              const pen = dot.getContext('2d');
              pen.beginPath();
              pen.arc(32, 32, 25, 0, 2 * Math.PI);
              pen.fillStyle = '#0879ff';
              pen.fill();
              pen.strokeStyle = '#ffffff';
              pen.lineWidth = 8;
              pen.stroke();
              marker = new THREE.Sprite(new THREE.SpriteMaterial({
                map: new THREE.CanvasTexture(dot), depthTest: false, depthWrite: false,
                sizeAttenuation: false, toneMapped: false
              }));
              marker.name = 'ios-location-dot';
              marker.scale.set(0.035, 0.035, 1);
              marker.renderOrder = 100;
              city.scene.add(marker);
            }
            const { x, z } = spot;
            const y = city.ground(x, z);
            marker.position.set(x, y + 2, z);
            let ring = city.scene.getObjectByName('ios-location-accuracy');
            if (!ring) {
              ring = new THREE.Mesh(new THREE.RingGeometry(0.91, 1, 48), new THREE.MeshBasicMaterial({
                color: '#1787ff', transparent: true, opacity: 0.65, depthTest: false,
                depthWrite: false, side: THREE.DoubleSide, toneMapped: false
              }));
              ring.name = 'ios-location-accuracy';
              ring.rotation.x = -Math.PI / 2;
              ring.renderOrder = 90;
              city.scene.add(ring);
            }
            ring.position.set(x, y + 0.55, z);
            ring.scale.setScalar(Math.max(3, accuracy));
            if (recenter) {
              const distance = Math.max(100, Math.min(960, accuracy * 2));
              city.controls.target.set(x, y, z);
              if (driving && course >= 0) {
                const heading = course * Math.PI / 180;
                city.camera.position.set(x - Math.sin(heading) * distance * 0.9,
                  y + distance * 0.8, z + Math.cos(heading) * distance * 0.9);
              } else {
                city.camera.position.set(x + distance * 0.55, y + distance * 0.6, z + distance * 0.75);
              }
              city.controls.update();
            }
            return true;
            """,
            arguments: ["latitude": latitude, "longitude": longitude, "accuracy": accuracy,
                        "recenter": recenter, "driving": driving, "course": course, "revision": locationRevision]
        )
    }

    func removeLocation() async {
        locationRevision += 1
        _ = await perform(
            """
            window.__vcLocationRevision = Math.max(window.__vcLocationRevision || 0, revision);
            if (window.__vcLocationRevision !== revision) return true;
            const scene = window.__city.scene;
            for (const name of ['ios-location-dot', 'ios-location-accuracy']) {
              const object = scene.getObjectByName(name);
              if (!object) continue;
              object.removeFromParent();
              if (!object.isSprite) object.geometry?.dispose();
              object.material?.map?.dispose();
              object.material?.dispose();
            }
            return true;
            """, arguments: ["revision": locationRevision]
        )
    }

    func drawTrip(points: [CityPoint] = [], pin: CityPoint? = nil, frame: Bool = false) async {
        let path = points.map { ["x": $0.x, "z": $0.z] }
        let destination: Any = pin.map { ["x": $0.x, "z": $0.z] as Any } ?? NSNull()
        _ = await perform(
            """
            const city = window.__city;
            if (!city) return false;
            const ticket = (window.__vcTripRevision || 0) + 1;
            window.__vcTripRevision = ticket;
            const THREE = await import('/city/shared/three.js');
            if (window.__vcTripRevision !== ticket) return false;
            const old = city.scene.getObjectByName('ios-drive-trip');
            if (old) {
              old.traverse(object => {
                if (!object.isSprite) object.geometry?.dispose();
                object.material?.map?.dispose();
                object.material?.dispose();
              });
              old.removeFromParent();
            }
            const group = new THREE.Group();
            group.name = 'ios-drive-trip';
            if (path.length > 1) {
              const ribbon = (width, colour, order) => {
                const vertices = [];
                for (let i = 1; i < path.length; i++) {
                  const a = path[i - 1], b = path[i];
                  const length = Math.hypot(b.x - a.x, b.z - a.z);
                  if (length < 0.01) continue;
                  const dx = (b.z - a.z) / length * width / 2;
                  const dz = -(b.x - a.x) / length * width / 2;
                  const count = Math.ceil(length / 8);
                  const sample = (fraction, side) => {
                    const x = a.x + (b.x - a.x) * fraction + dx * side;
                    const z = a.z + (b.z - a.z) * fraction + dz * side;
                    return [x, city.ground(x, z) + 0.65, z];
                  };
                  for (let j = 0; j < count; j++) {
                    const al = sample(j / count, -1), ar = sample(j / count, 1);
                    const bl = sample((j + 1) / count, -1), br = sample((j + 1) / count, 1);
                    vertices.push(...al, ...ar, ...bl, ...ar, ...br, ...bl);
                  }
                }
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
                const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
                  color: colour, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false
                }));
                mesh.renderOrder = order;
                group.add(mesh);
              };
              ribbon(11, '#eff7ff', 80);
              ribbon(7.5, '#006bff', 81);
            }
            if (destination) {
              const dot = document.createElement('canvas');
              dot.width = dot.height = 80;
              const ctx = dot.getContext('2d');
              ctx.beginPath();
              ctx.arc(40, 31, 24, Math.PI * 0.9, Math.PI * 2.1);
              ctx.lineTo(40, 70);
              ctx.closePath();
              ctx.fillStyle = '#d73254';
              ctx.fill();
              ctx.strokeStyle = '#fff';
              ctx.lineWidth = 5;
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(40, 30, 8, 0, 2 * Math.PI);
              ctx.fillStyle = '#fff';
              ctx.fill();
              const marker = new THREE.Sprite(new THREE.SpriteMaterial({
                map: new THREE.CanvasTexture(dot), depthTest: false, depthWrite: false,
                sizeAttenuation: false, toneMapped: false
              }));
              marker.center.set(0.5, 0.08);
              marker.scale.set(0.075, 0.075, 1);
              marker.position.set(destination.x, city.ground(destination.x, destination.z) + 2, destination.z);
              marker.renderOrder = 93;
              group.add(marker);
            }
            city.scene.add(group);
            if (frame && path.length > 1) {
              const xs = path.map(p => p.x), zs = path.map(p => p.z);
              const x = (Math.max(...xs) + Math.min(...xs)) / 2;
              const z = (Math.max(...zs) + Math.min(...zs)) / 2;
              const y = city.ground(x, z);
              const d = Math.max(180, Math.max(Math.max(...xs)-Math.min(...xs), Math.max(...zs)-Math.min(...zs)) * 1.65);
              city.controls.target.set(x, y, z);
              city.camera.position.set(x + d * 0.45, y + d, z + d * 0.62);
              city.controls.update();
            }
            return true;
            """, arguments: ["path": path, "destination": destination, "frame": frame]
        )
    }

    private func perform(_ script: String, arguments: [String: Any] = [:]) async -> Bool? {
        guard isReady, let webView,
              webView.url?.host == CityWebView.home.host,
              let result = try? await webView.callAsyncJavaScript(script, arguments: arguments, contentWorld: .page),
              isAttached(webView) else { return nil }
        return result as? Bool
    }

    static let compactMapScript = """
    (() => {
      if (location.origin !== 'https://virtual-city-kappa.vercel.app' ||
          !/^\\/city\\/?$/.test(location.pathname)) return;
      try { localStorage.setItem('vc-guest', '1'); } catch {}
      const compact = \(compactRendering);
      const screenScale = Math.min(window.devicePixelRatio, compact ? 1 : 1.5);
      try { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => screenScale }); } catch {}
      if (compact) {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, options) {
          if (this.id === 'view' && ['webgl', 'webgl2', 'experimental-webgl'].includes(type)) {
            return getContext.call(this, type, { ...options, antialias: false });
          }
          return getContext.apply(this, arguments);
        };
      }
      let rendererTimer;
      let contextLost = false;
      const scheduleContextRecovery = () => {
        clearTimeout(rendererTimer);
        if (!contextLost || document.hidden) return;
        rendererTimer = setTimeout(() => {
          if (contextLost && !document.hidden) {
            window.webkit?.messageHandlers.virtualCityMapHealth?.postMessage('context-lost');
          }
        }, 2500);
      };
      document.addEventListener('webglcontextlost', (event) => {
        if (event.target?.id !== 'view') return;
        event.preventDefault();
        contextLost = true;
        scheduleContextRecovery();
      }, true);
      document.addEventListener('webglcontextrestored', (event) => {
        if (event.target?.id !== 'view') return;
        contextLost = false;
        clearTimeout(rendererTimer);
      }, true);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearTimeout(rendererTimer);
        else scheduleContextRecovery();
      });
      const apply = () => {
        const style = document.createElement('style');
        style.textContent = `
          #hud, #credit, #acct-chip:has(.acct-guest-card),
          #acct-card:has([data-act="guest"]) { display: none !important; }
        `;
        document.documentElement.appendChild(style);
      };
      if (document.documentElement) apply();
      else new MutationObserver((_, observer) => {
        if (!document.documentElement) return;
        observer.disconnect();
        apply();
      }).observe(document, { childList: true });
    })();
    """
}
