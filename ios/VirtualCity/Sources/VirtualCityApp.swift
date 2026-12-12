import OSLog
import SwiftUI
import WebKit

@main
struct VirtualCityApp: App {
    var body: some Scene {
        WindowGroup { CityMapScreen() }
    }
}

enum CityLoad: Equatable {
    case loading
    case ready
    case failed(CityLoadIssue)
}

enum CityLoadIssue: Equatable {
    case connection, timeout, server(Int), startup, renderer

    var code: String {
        switch self {
        case .connection: "VC-MAP-01"
        case .timeout: "VC-MAP-02"
        case .server: "VC-MAP-03"
        case .startup: "VC-MAP-04"
        case .renderer: "VC-MAP-05"
        }
    }

    var message: String {
        switch self {
        case .connection: "The city server couldn’t be reached. Check your connection and retry."
        case .timeout: "The city took too long to load. Try again."
        case .server(let status): "The city server returned HTTP \(status). Try again."
        case .startup: "The 3D map couldn’t finish starting. Try again."
        case .renderer: "The 3D map stopped rendering. Retry to reopen it."
        }
    }

    var icon: String {
        switch self {
        case .connection, .timeout, .server: "wifi.exclamationmark"
        case .startup, .renderer: "map"
        }
    }
}

struct CityScreen: View {
    let url: URL
    var map: CityMapSession? = nil
    @State private var state = CityLoad.loading
    @State private var reloadID = UUID()
    @State private var showGoogleNotice = false

    var body: some View {
        ZStack {
            CityWebView(url: url, map: map, state: $state, showGoogleNotice: $showGoogleNotice)
                .id(reloadID)

            switch state {
            case .loading:
                ProgressView("Loading Virtual City…")
                    .padding(16)
                    .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))
                    .allowsHitTesting(false)
            case .failed(let issue):
                ContentUnavailableView {
                    Label("Couldn’t load Virtual City", systemImage: issue.icon)
                } description: {
                    VStack(spacing: 5) {
                        Text(issue.message)
                        Text(issue.code).font(.caption.monospaced()).foregroundStyle(.secondary)
                    }
                } actions: {
                    Button("Retry", action: reload)
                        .buttonStyle(.borderedProminent)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(.background)
            case .ready:
                EmptyView()
            }
        }
        .background(.background)
        .alert("Google sign-in is unavailable in this view", isPresented: $showGoogleNotice) {
            Button("Back to city", action: reload)
        } message: {
            Text("Google requires a separate secure sign-in flow. You can still explore Virtual City as a guest.")
        }
    }

    private func reload() {
        state = .loading
        reloadID = UUID()
    }
}

struct CityWebView: UIViewRepresentable {
    static let origin = URL(string: "https://virtual-city-kappa.vercel.app")!
    static let home = origin.appending(path: "city", directoryHint: .isDirectory)
    private static let authHost = "lozdbjctjjlqdogbjtlx.supabase.co"

    let url: URL
    let map: CityMapSession?
    @Binding var state: CityLoad
    @Binding var showGoogleNotice: Bool

    func makeCoordinator() -> Coordinator {
        Coordinator(url: url, map: map, state: $state, showGoogleNotice: $showGoogleNotice)
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.allowsInlineMediaPlayback = true
        if map != nil {
            configuration.userContentController.add(context.coordinator, name: Coordinator.healthMessage)
            configuration.userContentController.addUserScript(WKUserScript(
                source: CityMapSession.compactMapScript,
                injectionTime: .atDocumentStart,
                forMainFrameOnly: true
            ))
        }
        let webView = WKWebView(frame: .zero, configuration: configuration)
        map?.attach(webView)
        webView.navigationDelegate = context.coordinator
        context.coordinator.start(webView)
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {}

    static func dismantleUIView(_ webView: WKWebView, coordinator: Coordinator) {
        coordinator.invalidate()
        webView.navigationDelegate = nil
        webView.configuration.userContentController.removeScriptMessageHandler(forName: Coordinator.healthMessage)
        webView.stopLoading()
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        static let healthMessage = "virtualCityMapHealth"
        private let log = Logger(subsystem: "fj.virtualcity.iphone", category: "CityMap")
        private let url: URL
        private let map: CityMapSession?
        private weak var view: WKWebView?
        private var currentNavigation: WKNavigation?
        private var loadStartedAt: Date?
        private var didFinishAt: Date?
        private var readySince: Date?
        private var retryUsed = false
        @Binding private var state: CityLoad
        @Binding private var showGoogleNotice: Bool

        init(url: URL, map: CityMapSession?, state: Binding<CityLoad>, showGoogleNotice: Binding<Bool>) {
            self.url = url
            self.map = map
            _state = state
            _showGoogleNotice = showGoogleNotice
        }

        func start(_ webView: WKWebView) {
            view = webView
            loadStartedAt = .now
            didFinishAt = nil
            currentNavigation = webView.load(URLRequest(url: url, timeoutInterval: 50))
        }

        func invalidate() {
            view = nil
            currentNavigation = nil
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            if action.targetFrame?.isMainFrame == false { return .allow }
            guard let url = action.request.url, url.scheme == "https" else { return .cancel }
            let host = url.host?.lowercased()
            let googleAuthorization = host == CityWebView.authHost && url.path == "/auth/v1/authorize"
            if googleAuthorization || host == "accounts.google.com" {
                showGoogleNotice = true
                return .cancel
            }
            guard host == CityWebView.home.host else { return .cancel }
            if map != nil && url.path != CityWebView.home.path && url.path != "/city" { return .cancel }
            if action.targetFrame == nil {
                currentNavigation = webView.load(action.request)
                return .cancel
            }
            return .allow
        }

        func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
            guard view === webView else { return .cancel }
            if response.isForMainFrame, let http = response.response as? HTTPURLResponse, http.statusCode >= 400 {
                fail(.server(http.statusCode), in: webView)
                return .cancel
            }
            return .allow
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            guard view === webView else { return }
            currentNavigation = navigation
            if loadStartedAt == nil { loadStartedAt = .now }
            didFinishAt = nil
            map?.clear(webView)
            state = .loading
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            guard view === webView, currentNavigation === navigation else { return }
            didFinishAt = .now
            if map != nil, let started = loadStartedAt {
                let navElapsed = Date().timeIntervalSince(started)
                log.notice("City document finished loading in \(navElapsed, format: .fixed(precision: 2))s.")
            }
            guard let map else {
                markReady()
                return
            }
            Task {
                let loaded = await map.loadPlaces(webView)
                guard view === webView, currentNavigation === navigation else { return }
                if loaded {
                    markReady()
                } else {
                    fail(.startup, in: webView)
                }
            }
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            handle(error, navigation: navigation, in: webView)
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            handle(error, navigation: navigation, in: webView)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            recoverRenderer(in: webView, reason: "process-terminated")
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == Self.healthMessage, message.frameInfo.isMainFrame,
                  message.frameInfo.securityOrigin.protocol == "https",
                  message.frameInfo.securityOrigin.host == CityWebView.home.host,
                  message.body as? String == "context-lost",
                  let webView = message.webView,
                  let path = webView.url?.path, path == CityWebView.home.path || path == "/city" else { return }
            recoverRenderer(in: webView, reason: "context-lost")
        }

        private func markReady() {
            readySince = .now
            state = .ready
            if map != nil {
                let total = loadStartedAt.map { Date().timeIntervalSince($0) } ?? 0
                let startup = didFinishAt.map { Date().timeIntervalSince($0) } ?? 0
                log.notice("The 3D city map is ready (total=\(total, format: .fixed(precision: 2))s, startup=\(startup, format: .fixed(precision: 2))s).")
            }
        }

        private func recoverRenderer(in webView: WKWebView, reason: String) {
            guard view === webView else { return }
            if case .failed = state { return }
            let uptime = readySince.map { Date().timeIntervalSince($0) } ?? 0
            let hadStableRun = uptime > 30
            if hadStableRun { retryUsed = false }
            guard !retryUsed else {
                log.error("Renderer stopped again (\(reason, privacy: .public), uptime=\(uptime, format: .fixed(precision: 1))s). Showing VC-MAP-05.")
                fail(.renderer, in: webView)
                return
            }
            log.notice("Renderer stopped (\(reason, privacy: .public), uptime=\(uptime, format: .fixed(precision: 1))s). Restarting the city view.")
            retryUsed = true
            readySince = nil
            map?.clear(webView)
            state = .loading
            start(webView)
        }

        private func handle(_ error: Error, navigation: WKNavigation?, in webView: WKWebView) {
            guard view === webView, let navigation, currentNavigation === navigation else { return }
            let nsError = error as NSError
            if nsError.domain == NSURLErrorDomain && nsError.code == NSURLErrorCancelled { return }
            if nsError.domain == WKError.errorDomain && nsError.code == WKError.Code.webContentProcessTerminated.rawValue {
                recoverRenderer(in: webView, reason: "navigation-process-terminated")
                return
            }
            let elapsed = loadStartedAt.map { Date().timeIntervalSince($0) } ?? 0
            log.error("City load failed after \(elapsed, format: .fixed(precision: 2))s: \(nsError.domain, privacy: .public) (\(nsError.code))")
            fail(nsError.code == NSURLErrorTimedOut ? .timeout : .connection, in: webView)
        }

        private func fail(_ issue: CityLoadIssue, in webView: WKWebView) {
            guard view === webView else { return }
            currentNavigation = nil
            readySince = nil
            map?.clear(webView)
            state = .failed(issue)
            log.error("City unavailable: \(issue.code, privacy: .public)")
        }
    }
}
